import * as THREE from 'three';
import type { PillSampleId } from '../../data/groverDataset';

export const MAX_FLAKES = 300;
export const MAX_BUBBLES = 48;

interface FlakeSeed {
  angleOffset: number;
  radiusNorm: number;
  heightNorm: number;
  speedMul: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  tumbleMul: number;
  wobbleFreq: number;
  wobblePhase: number;
}

interface BubbleSeed {
  angleOffset: number;
  radius: number;
  phase: number;
  riseSpeed: number;
  size: number;
}

// Module-scope reusable helpers (zero GC inside animation loop)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

/**
 * Builds an irregular low-poly icosahedron shard geometry so suspended pill particles
 * read as crisp pharmaceutical flakes rather than uniform spheres.
 */
function createIrregularFlakeGeometry(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(0.022, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const hash = Math.sin(x * 87.3 + y * 51.7 + z * 113.1) * 0.5 + 0.5;
    const deform = 0.72 + hash * 0.56;
    pos.setXYZ(i, x * deform * 1.25, y * deform * 0.62, z * deform * 1.05);
  }
  geo.computeVertexNormals();
  return geo;
}

export class PillParticleCloud {
  public readonly group: THREE.Group;
  public readonly flakeMesh: THREE.InstancedMesh;
  public readonly bubbleMesh: THREE.InstancedMesh;

  private readonly flakeGeo: THREE.BufferGeometry;
  private readonly flakeMat: THREE.MeshStandardMaterial;
  private readonly bubbleGeo: THREE.BufferGeometry;
  private readonly bubbleMat: THREE.MeshPhysicalMaterial;

  private readonly flakeSeeds: FlakeSeed[] = [];
  private readonly bubbleSeeds: BubbleSeed[] = [];
  private lastSampleColor: PillSampleId | null = null;

  constructor() {
    this.group = new THREE.Group();

    this.flakeGeo = createIrregularFlakeGeometry();
    this.flakeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.02,
      flatShading: true,
    });
    this.flakeMesh = new THREE.InstancedMesh(this.flakeGeo, this.flakeMat, MAX_FLAKES);
    this.flakeMesh.frustumCulled = false;
    this.flakeMesh.renderOrder = 4;
    this.group.add(this.flakeMesh);

    this.bubbleGeo = new THREE.SphereGeometry(0.014, 10, 10);
    this.bubbleMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.05,
      metalness: 0.0,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    this.bubbleMesh = new THREE.InstancedMesh(this.bubbleGeo, this.bubbleMat, MAX_BUBBLES);
    this.bubbleMesh.frustumCulled = false;
    this.bubbleMesh.renderOrder = 4;
    this.group.add(this.bubbleMesh);

    // Deterministic seeded PRNG for repeatable scientific visuals
    let seed = 2026089;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < MAX_FLAKES; i++) {
      this.flakeSeeds.push({
        angleOffset: rand() * Math.PI * 2,
        radiusNorm: 0.2 + Math.pow(rand(), 0.7) * 0.8,
        heightNorm: rand(),
        speedMul: 0.72 + rand() * 0.96,
        scaleX: 0.65 + rand() * 0.95,
        scaleY: 0.55 + rand() * 0.85,
        scaleZ: 0.65 + rand() * 0.95,
        tumbleMul: 1.2 + rand() * 2.6,
        wobbleFreq: 1.1 + rand() * 2.2,
        wobblePhase: rand() * Math.PI * 2,
      });
    }

    for (let i = 0; i < MAX_BUBBLES; i++) {
      this.bubbleSeeds.push({
        angleOffset: rand() * Math.PI * 2,
        radius: 0.05 + rand() * 0.24,
        phase: rand(),
        riseSpeed: 0.35 + rand() * 0.45,
        size: 0.55 + rand() * 0.85,
      });
    }

    this.applyPalette('ok');
    this.update(0, 0, 'ok', 0);
  }

  private applyPalette(sample: PillSampleId) {
    if (this.lastSampleColor === sample) return;
    this.lastSampleColor = sample;
    for (let i = 0; i < MAX_FLAKES; i++) {
      const mix = (i % 9) / 8;
      if (sample === 'ok') {
        // High-contrast crisp pharmaceutical chalk-white with subtle aqua-teal refraction tint
        _color.setHex(0xffffff).lerp(new THREE.Color(0x99f6e4), mix * 0.38);
      } else {
        // Dense cream/amber pressed milk-powder clumps
        _color.setHex(0xfde68a).lerp(new THREE.Color(0xd97706), mix * 0.55);
      }
      this.flakeMesh.setColorAt(i, _color);
    }
    if (this.flakeMesh.instanceColor) {
      this.flakeMesh.instanceColor.needsUpdate = true;
    }
  }

  /**
   * Updates 300 swirling flakes + rising micro-bubble stream in exact sync with Grover Lab bin data.
   */
  public update(
    opticalHits: number,
    progress: number,
    sample: PillSampleId,
    spinTime: number,
  ) {
    this.applyPalette(sample);

    const dropReady = progress > 0.014;
    let activeFlakes = 0;
    if (dropReady) {
      if (sample === 'ok') {
        activeFlakes = Math.min(
          MAX_FLAKES,
          Math.round((opticalHits / 408) * MAX_FLAKES * 1.18) + (opticalHits > 2 ? 14 : 0),
        );
      } else {
        activeFlakes = Math.min(82, Math.round(opticalHits * 2.4));
      }
    }

    const angularBase = spinTime * (sample === 'ok' ? 4.1 : 2.1);

    for (let i = 0; i < MAX_FLAKES; i++) {
      if (i >= activeFlakes) {
        _dummy.position.set(0, -10, 0);
        _dummy.scale.setScalar(0.0001);
        _dummy.updateMatrix();
        this.flakeMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      const s = this.flakeSeeds[i];
      const angle = s.angleOffset + angularBase * s.speedMul;
      const verticalWave = Math.sin(spinTime * s.wobbleFreq + s.wobblePhase) * 0.12;
      const y = THREE.MathUtils.clamp(
        sample === 'bad'
          ? 0.13 + s.heightNorm * 0.58 + verticalWave * 0.45
          : 0.13 + s.heightNorm * 1.2 + verticalWave,
        0.11,
        1.35,
      );

      // Conical vortex funnel profile r(y): narrows tightly toward the bottom magnetic stir bar
      const funnelMaxR = THREE.MathUtils.lerp(0.32, 0.68, THREE.MathUtils.clamp((y - 0.1) / 1.25, 0, 1));
      const r = THREE.MathUtils.clamp(s.radiusNorm * funnelMaxR, 0.09, 0.67);

      _dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      _dummy.rotation.set(
        angle * 0.65 * s.tumbleMul,
        angle * 0.9 * s.tumbleMul,
        s.wobblePhase + spinTime * s.tumbleMul,
      );

      const sizeFactor = sample === 'bad' ? 1.38 : 0.96;
      _dummy.scale.set(
        s.scaleX * sizeFactor,
        s.scaleY * sizeFactor,
        s.scaleZ * sizeFactor,
      );
      _dummy.updateMatrix();
      this.flakeMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.flakeMesh.instanceMatrix.needsUpdate = true;

    // Subtle rising micro-bubble stream during active erosion (strong in GROVER_OK minutes 1..18)
    const erosionActivity =
      dropReady && sample === 'ok'
        ? THREE.MathUtils.clamp(1 - Math.abs(progress - 0.14) / 0.24, 0, 1) * (opticalHits > 4 ? 1 : 0.2)
        : dropReady && sample === 'bad' && opticalHits > 5
          ? 0.22
          : 0;
    const activeBubbles = Math.round(erosionActivity * MAX_BUBBLES);

    for (let i = 0; i < MAX_BUBBLES; i++) {
      if (i >= activeBubbles) {
        _dummy.position.set(0, -10, 0);
        _dummy.scale.setScalar(0.0001);
        _dummy.updateMatrix();
        this.bubbleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      const b = this.bubbleSeeds[i];
      const life = (b.phase + spinTime * b.riseSpeed) % 1;
      const y = 0.22 + life * 1.12;
      const swirl = b.angleOffset + spinTime * 3.2 + life * 4.5;
      const r = b.radius * (0.65 + life * 0.85);
      _dummy.position.set(Math.cos(swirl) * r, y, Math.sin(swirl) * r);
      _dummy.rotation.set(0, 0, 0);
      const fadeScale = Math.sin(life * Math.PI) * b.size;
      _dummy.scale.setScalar(Math.max(0.001, fadeScale));
      _dummy.updateMatrix();
      this.bubbleMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.bubbleMesh.instanceMatrix.needsUpdate = true;
  }

  public dispose() {
    this.flakeGeo.dispose();
    this.flakeMat.dispose();
    this.bubbleGeo.dispose();
    this.bubbleMat.dispose();
  }
}
