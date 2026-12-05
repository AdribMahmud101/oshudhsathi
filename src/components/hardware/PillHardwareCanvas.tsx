import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import readerImage from '../../assets/optical-reader.webp';
import {
  GROVER_BAD,
  GROVER_OK,
  HARDWARE_BOM_CALLOUTS,
  TOTAL_BINS,
  type PillSampleId,
} from '../../data/groverDataset';
import type { Lang } from '../../data/triageCases';
import { buildPillHardwareAssembly } from './HardwareModels';
import { PillParticleCloud } from './PillParticleCloud';

const MODEL_Y_OFFSET = 0.26;
const OVERVIEW_POSITION: [number, number, number] = [4.75, 3.65, 6.15];
const OVERVIEW_TARGET: [number, number, number] = [0.42, 1.35, 0];

interface PillHardwareCanvasProps {
  lang: Lang;
  sample: PillSampleId;
  progress: number; // 0..1
  opticalHits: number;
  isPlaying: boolean;
  exploded: boolean;
  presetTrigger: number;
}

interface ProjectedPin {
  id: string;
  anchorX: number;
  anchorY: number;
  labelX: number;
  labelY: number;
  visible: boolean;
}

const _projVec = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _clearWaterColor = new THREE.Color('#BFECE8');
const _milkyWaterColor = new THREE.Color('#EFF7F6');
const _okTabletColor = new THREE.Color('#F5EFE2');
const _badTabletColor = new THREE.Color('#EFE0BE');
const _tealHdr = new THREE.Color('#14B8A6');
const _tealCoreHdr = new THREE.Color('#5EEAD4');
const _redHdr = new THREE.Color('#EF4444');
const _redCoreHdr = new THREE.Color('#FCA5A5');
const _amberHdr = new THREE.Color('#F59E0B');

const MAX_OK_CUMULATIVE = GROVER_OK.reduce((a, b) => a + b, 0);

function getCumulativeParticleRatio(sample: PillSampleId, progress: number): number {
  const arr = sample === 'ok' ? GROVER_OK : GROVER_BAD;
  const maxIdx = Math.min(TOTAL_BINS - 1, Math.floor(progress * (TOTAL_BINS - 1)));
  let sum = 0;
  for (let i = 0; i <= maxIdx; i++) {
    sum += arr[i];
  }
  return THREE.MathUtils.clamp(sum / MAX_OK_CUMULATIVE, 0, 1);
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Builds a procedural 4-Lightformer Studio HDRI environment texture in code
 * (Overhead softbox, left cool-daylight rim strip, right warm-neutral bounce card,
 * and subtle low fill ring underneath for glass base refraction).
 */
function buildProceduralStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#1E2C2A');

  const envDisposables: { dispose: () => void }[] = [];
  const addLightformer = (
    geo: THREE.BufferGeometry,
    hex: string,
    intensity: number,
    pos: [number, number, number],
    lookAt: [number, number, number],
  ) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(hex).multiplyScalar(intensity),
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
    envDisposables.push(geo, mat);
  };

  // 1. Overhead softbox (rect, intensity 2.2, white #FFFFFF, tilted slightly forward)
  addLightformer(new THREE.PlaneGeometry(7.5, 4.8), '#FFFFFF', 2.2, [0, 6.2, 1.4], [0, 0, 0]);

  // 2. Left cool-daylight rim strip (#E0F2FE, intensity 3.5) -> vertical glass specular highlight
  addLightformer(new THREE.PlaneGeometry(1.4, 7.2), '#E0F2FE', 3.5, [-6.5, 2.2, 1.8], [0, 1.2, 0]);

  // 3. Right warm-neutral bounce card (#FFF7ED, intensity 1.6)
  addLightformer(new THREE.PlaneGeometry(4.5, 5.2), '#FFF7ED', 1.6, [6.5, 2.4, 1.0], [0, 1.0, 0]);

  // 4. Subtle low fill ring underneath to catch cup base refraction
  addLightformer(new THREE.RingGeometry(1.6, 4.2, 48), '#E6F5F2', 1.15, [0, -3.5, 0], [0, 1, 0]);

  // Extra rear rim strip for crisp silhouette separation on glass & aluminum bevels
  addLightformer(new THREE.PlaneGeometry(6.0, 1.6), '#F0FDFA', 1.9, [0.4, 3.6, -6.4], [0, 1.2, 0]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(envScene, 0.028);
  pmrem.dispose();
  envDisposables.forEach((d) => d.dispose());
  return envRT;
}

export function PillHardwareCanvas({
  lang,
  sample,
  progress,
  opticalHits,
  isPlaying,
  exploded,
  presetTrigger,
}: PillHardwareCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [pins, setPins] = useState<ProjectedPin[]>([]);

  const stateRef = useRef({
    sample,
    progress,
    opticalHits,
    isPlaying,
    exploded,
  });
  stateRef.current = { sample, progress, opticalHits, isPlaying, exploded };

  const resettingCamera = useRef(false);

  useEffect(() => {
    if (presetTrigger > 0) resettingCamera.current = true;
  }, [presetTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog('#CFDCD8', 11.5, 22);

    // Procedural 4-Lightformer Studio HDRI
    const envRT = buildProceduralStudioEnvironment(renderer);
    scene.environment = envRT.texture;

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 45);
    camera.position.set(...OVERVIEW_POSITION);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...OVERVIEW_TARGET);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minDistance = 2.0;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI / 2.04;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.update();

    // Cancel scripted camera transition immediately if judge drags manually
    const onControlStart = () => {
      resettingCamera.current = false;
    };
    controls.addEventListener('start', onControlStart);

    // Balanced Studio 3-Point Key / Cool Fill / Rim Rig
    const hemiLight = new THREE.HemisphereLight(0xeef6f8, 0xaec2be, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.65);
    keyLight.position.set(4.6, 7.2, 4.4);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -3.4;
      keyLight.shadow.camera.right = 3.4;
      keyLight.shadow.camera.top = 3.4;
      keyLight.shadow.camera.bottom = -3.4;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      keyLight.shadow.radius = 3.5;
    }
    scene.add(keyLight);

    const coolRimLight = new THREE.DirectionalLight(0xe0f2fe, 0.95);
    coolRimLight.position.set(-5.2, 3.8, -2.5);
    scene.add(coolRimLight);

    const warmBounce = new THREE.DirectionalLight(0xfff7ed, 0.55);
    warmBounce.position.set(4.4, 1.8, -3.4);
    scene.add(warmBounce);

    // Build Procedural Hardware Twin + 300-Flake Particle Cloud
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const hw = buildPillHardwareAssembly(isSoftwareGl, maxAniso);
    hw.root.position.y = MODEL_Y_OFFSET;
    scene.add(hw.root);

    const particleCloud = new PillParticleCloud();
    hw.cupGroup.add(particleCloud.group);

    // Selective Bloom Post-Processing (GPU only; luminanceThreshold = 1.05 so only HDR LEDs & IR beam bloom)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let composerRT: THREE.WebGLRenderTarget | null = null;

    if (!isSoftwareGl) {
      composerRT = new THREE.WebGLRenderTarget(width, height, {
        type: THREE.HalfFloatType,
        samples: 4,
      });
      composer = new EffectComposer(renderer, composerRT);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.38, // subtle selective bloom intensity
        0.45, // smooth soft radius
        1.05, // strict threshold so whites NEVER bloom — only toneMapped=false HDR LEDs & IR beam!
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.fov = camera.aspect < 1.2 ? 43 : 35;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) {
        composer.setSize(w, h);
      }
      if (bloomPass) {
        bloomPass.resolution.set(w, h);
      }
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    let prevTime = performance.now();
    let spinTime = 0;
    let explodeFactor = 0;
    let vortexDepth = 0.22;
    let pinUpdateAcc = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 70);
          }
        };
        frameId = window.setTimeout(poll, 6);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      const st = stateRef.current;

      if (resettingCamera.current) {
        _targetCamPos.set(...OVERVIEW_POSITION);
        _targetLookAt.set(...OVERVIEW_TARGET);
        const dampLambda = 6.2;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, dampLambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, dampLambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, dampLambda, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLookAt.x, dampLambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLookAt.y, dampLambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLookAt.z, dampLambda, dt);

        if (
          camera.position.distanceTo(_targetCamPos) < 0.025 &&
          controls.target.distanceTo(_targetLookAt) < 0.02
        ) {
          resettingCamera.current = false;
        }
      }

      // Ease components apart when the parts view is open.
      const targetExplode = st.exploded ? 1 : 0;
      explodeFactor = THREE.MathUtils.damp(explodeFactor, targetExplode, 6.2, dt);

      hw.stirrerGroup.position.y = -explodeFactor * 0.22;
      hw.cupGroup.position.y = 0.696 + explodeFactor * 0.44;
      hw.sensorClipGroup.position.y = 0.696 + explodeFactor * 0.72;
      hw.sensorClipGroup.position.x = explodeFactor * 0.36;
      hw.arduinoGroup.position.x = 1.82 + explodeFactor * 0.42;
      hw.arduinoGroup.position.y = explodeFactor * 0.16;

      // 3. Stirrer RPM & Dynamic Parabolic Water Vortex Dip
      const isActiveStir = st.isPlaying || st.progress > 0;
      const stirSpeed = isActiveStir ? 13.5 : 2.6;
      spinTime += dt * (st.isPlaying ? 1.0 : st.progress > 0 ? 0.58 : 0.25);

      hw.stirBarGroup.rotation.y += dt * stirSpeed;
      hw.waterVortexMesh.rotation.y += dt * (stirSpeed * 0.28);
      hw.rpmDialGroup.rotation.y = THREE.MathUtils.damp(
        hw.rpmDialGroup.rotation.y,
        isActiveStir ? -1.05 : 0.45,
        5.5,
        dt,
      );

      // Deepen vortex funnel dynamically as RPM ramps up
      const targetVortexDepth = isActiveStir ? 0.56 : 0.16;
      vortexDepth = THREE.MathUtils.damp(vortexDepth, targetVortexDepth, 3.8, dt);
      hw.updateWaterVortex(vortexDepth);

      // 4. Dynamic Water Turbidity (milky-white opacity 0.38->0.64 for GROVER_OK; clear 0.38->0.42 for GROVER_BAD)
      const cumRatio = getCumulativeParticleRatio(st.sample, st.progress);
      if (st.sample === 'ok') {
        const targetOpacity = THREE.MathUtils.lerp(0.38, 0.64, Math.pow(cumRatio, 0.65));
        hw.waterMat.opacity = THREE.MathUtils.damp(hw.waterMat.opacity, targetOpacity, 4.5, dt);
        hw.waterMat.color.lerpColors(_clearWaterColor, _milkyWaterColor, Math.pow(cumRatio, 0.7));
      } else {
        const targetOpacity = THREE.MathUtils.lerp(0.38, 0.42, cumRatio);
        hw.waterMat.opacity = THREE.MathUtils.damp(hw.waterMat.opacity, targetOpacity, 4.5, dt);
        hw.waterMat.color.lerpColors(_clearWaterColor, _milkyWaterColor, cumRatio * 0.15);
      }

      // 5. Physical Pill Erosion & Vortex Tumbling
      const p = st.progress;
      hw.tabletMat.color.copy(st.sample === 'ok' ? _okTabletColor : _badTabletColor);

      if (p <= 0.001) {
        hw.tabletGroup.position.set(0, 2.42 + Math.sin(now * 0.0032) * 0.03, 0);
        hw.tabletGroup.rotation.set(0.32, now * 0.0009, 0.14);
        hw.tabletGroup.scale.setScalar(1.0);
        hw.tabletMat.roughness = 0.4;
        (hw.rippleRing.material as THREE.MeshBasicMaterial).opacity = 0;
      } else if (p < 0.025) {
        const dropT = p / 0.025;
        const eased = 1 - Math.pow(1 - dropT, 3);
        hw.tabletGroup.position.set(0, THREE.MathUtils.lerp(2.42, 0.52, eased), 0);
        hw.tabletGroup.rotation.set(dropT * 3.2, dropT * 2.1, dropT * 1.4);
        hw.tabletGroup.scale.setScalar(1.0);
        hw.tabletMat.roughness = 0.45;
        const rippleMat = hw.rippleRing.material as THREE.MeshBasicMaterial;
        rippleMat.opacity = Math.sin(dropT * Math.PI) * 0.78;
        hw.rippleRing.scale.setScalar(0.85 + dropT * 2.5);
      } else {
        (hw.rippleRing.material as THREE.MeshBasicMaterial).opacity = 0;

        if (st.sample === 'ok') {
          // Rapidly dissolves 1.0 -> 0.12 with increasing surface roughness
          const erosionT = THREE.MathUtils.clamp((p - 0.025) / 0.28, 0, 1);
          const tabletScale = THREE.MathUtils.lerp(1.0, 0.12, Math.pow(erosionT, 0.76));
          hw.tabletMat.roughness = THREE.MathUtils.lerp(0.42, 0.9, erosionT);
          const orbitAngle = spinTime * 4.4;
          const orbitRadius = 0.22 * (1 - erosionT * 0.35);
          hw.tabletGroup.position.set(
            Math.cos(orbitAngle) * orbitRadius,
            0.22 + Math.sin(spinTime * 3.6) * 0.11 + erosionT * 0.1,
            Math.sin(orbitAngle) * orbitRadius,
          );
          hw.tabletGroup.rotation.set(spinTime * 3.5, spinTime * 2.7, spinTime * 2.0);
          hw.tabletGroup.scale.setScalar(tabletScale);
        } else {
          // Keep the tablet near the bottom in the low-shedding profile
          const lateShrink = THREE.MathUtils.clamp((p - 0.42) / 0.58, 0, 1);
          const tabletScale = THREE.MathUtils.lerp(0.98, 0.85, lateShrink);
          hw.tabletMat.roughness = 0.78;
          const orbitAngle = spinTime * 1.7;
          hw.tabletGroup.position.set(
            Math.cos(orbitAngle) * 0.18,
            0.17 + Math.abs(Math.sin(spinTime * 2.1)) * 0.035,
            Math.sin(orbitAngle) * 0.18,
          );
          hw.tabletGroup.rotation.set(0.18 + Math.sin(spinTime * 1.6) * 0.3, orbitAngle, 0.14);
          hw.tabletGroup.scale.setScalar(tabletScale);
        }
      }

      // 6. 300-Instance Swirling Flakes + Rising Micro-Bubbles
      particleCloud.update(st.opticalHits, p, st.sample, spinTime);

      // 7. Optical IR Cone & Selective-Bloom HDR LEDs synchronized with currentBinParticleCount
      const hitNorm = THREE.MathUtils.clamp(st.opticalHits / 380, 0, 1);
      const beamActive = p > 0.012;
      const isAlertRed = st.sample === 'bad' && p > 0.22;

      const pulseFreq = 0.01 + hitNorm * 0.048;
      const pulseOsc = 0.5 + 0.5 * Math.sin(now * pulseFreq);

      const outerBase = isAlertRed ? _redHdr : _tealHdr;
      const coreBase = isAlertRed ? _redCoreHdr : _tealCoreHdr;

      const hdrBeamMult = beamActive ? 1.15 + hitNorm * 1.45 * (0.6 + 0.4 * pulseOsc) : 0.75;
      hw.irOuterConeMat.color.copy(outerBase).multiplyScalar(hdrBeamMult);
      hw.irOuterConeMat.opacity = beamActive ? 0.08 + hitNorm * 0.24 * (0.55 + 0.45 * pulseOsc) : 0.055;

      hw.irCoreConeMat.color.copy(coreBase).multiplyScalar(hdrBeamMult * 1.25);
      hw.irCoreConeMat.opacity = beamActive ? 0.11 + hitNorm * 0.32 * (0.5 + 0.5 * pulseOsc) : 0.07;

      const ledMult = beamActive ? 1.25 + hitNorm * 2.2 * pulseOsc : 0.65;
      hw.sensorLedMat.color.copy(outerBase).multiplyScalar(ledMult);

      // Arduino Nano Amber TX LED blinks faster during high particle counts
      const txBlinkRate = 0.014 + hitNorm * 0.06;
      const txOn = beamActive && (st.isPlaying || hitNorm > 0.02) ? Math.sin(now * txBlinkRate) > 0 : false;
      hw.arduinoTxLedMat.color.copy(_amberHdr).multiplyScalar(txOn ? 2.4 : 0.45);

      controls.update();

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      // Project 3D BOM Callout anchors + clean offset label positions for crisp SVG leader lines
      pinUpdateAcc += dt;
      if (st.exploded && pinUpdateAcc > 0.04) {
        pinUpdateAcc = 0;
        const w = container.clientWidth;
        const h = container.clientHeight;
        const labelOffsets: Record<string, [number, number]> = {
          sensor: [52, -46],
          arduino: [42, -52],
          stirrer: [-48, -42],
        };
        const projected: ProjectedPin[] = HARDWARE_BOM_CALLOUTS.map((spec) => {
          _projVec.set(
            THREE.MathUtils.lerp(spec.anchor[0], spec.explodedAnchor[0], explodeFactor),
            THREE.MathUtils.lerp(spec.anchor[1], spec.explodedAnchor[1], explodeFactor) + MODEL_Y_OFFSET,
            THREE.MathUtils.lerp(spec.anchor[2], spec.explodedAnchor[2], explodeFactor),
          );
          _projVec.project(camera);
          const ax = (_projVec.x * 0.5 + 0.5) * w;
          const ay = (-_projVec.y * 0.5 + 0.5) * h;
          const [ox, oy] = labelOffsets[spec.id] ?? [35, -45];
          const lx = THREE.MathUtils.clamp(ax + ox, 98, w - 98);
          const ly = THREE.MathUtils.clamp(ay + oy, 64, h - 140);
          return {
            id: spec.id,
            anchorX: ax,
            anchorY: ay,
            labelX: lx,
            labelY: ly,
            visible: _projVec.z < 1,
          };
        });
        setPins(projected);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      controls.removeEventListener('start', onControlStart);
      resizeObserver.disconnect();
      controls.dispose();
      particleCloud.dispose();
      hw.dispose();
      envRT.dispose();
      composerRT?.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <figure className="relative w-full h-full bg-[#D5E1DE]">
        <img className="w-full h-full object-contain" src={readerImage} width={1060} height={845}
          alt={lang === 'bn' ? 'অপটিক্যাল রিডারের মডেল' : 'Model of the optical reader'} />
        <figcaption className="absolute inset-x-0 bottom-0 px-3 py-2 text-center text-xs font-semibold text-[#0F1F1C] bg-[#D5E1DE]">
          {lang === 'bn' ? 'এই ব্রাউজারে থ্রিডি ভিউ পাওয়া যাচ্ছে না।' : '3D view unavailable in this browser.'}
        </figcaption>
      </figure>
    );
  }

  return (
    <div className="relative w-full h-full select-none">
      {/* Dedicated isolated WebGL canvas mount */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Projected 3D Engineering Callout Pins with Crisp Thin Leader Lines (Exploded BOM) */}
      {exploded && (
        <div className="hardware-pins absolute inset-0 pointer-events-none overflow-hidden">
          <svg className="absolute inset-0 w-full h-full" aria-hidden="true">
            {pins.map((p) => {
              if (!p.visible) return null;
              return (
                <g key={`line-${p.id}`}>
                  <line
                    x1={p.anchorX}
                    y1={p.anchorY}
                    x2={p.labelX}
                    y2={p.labelY}
                    stroke="#0F766E"
                    strokeWidth="1.25"
                    strokeDasharray="3 2.5"
                    opacity="0.85"
                  />
                  <circle
                    cx={p.anchorX}
                    cy={p.anchorY}
                    r="4"
                    fill="#0F766E"
                    stroke="#FFFFFF"
                    strokeWidth="1.8"
                  />
                </g>
              );
            })}
          </svg>

          {HARDWARE_BOM_CALLOUTS.map((spec) => {
            const p = pins.find((item) => item.id === spec.id);
            if (!p || !p.visible) return null;
            return (
              <div
                key={spec.id}
                style={{
                  transform: `translate(${Math.round(p.labelX)}px, ${Math.round(p.labelY)}px) translate(-50%, -50%)`,
                }}
                className="absolute top-0 left-0 will-change-transform"
              >
                <div className="hardware-pin">
                  <strong>{spec.title[lang]}</strong>
                </div>
              </div>
            );
          })}

        </div>
      )}
    </div>
  );
}
