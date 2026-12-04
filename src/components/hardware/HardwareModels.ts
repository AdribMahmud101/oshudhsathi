import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export interface HardwareSceneHandles {
  root: THREE.Group;
  stirrerGroup: THREE.Group;
  cupGroup: THREE.Group;
  sensorClipGroup: THREE.Group;
  arduinoGroup: THREE.Group;
  waterVortexMesh: THREE.Mesh;
  waterMat: THREE.MeshPhysicalMaterial;
  updateWaterVortex: (depthFactor: number) => void;
  rippleRing: THREE.Mesh;
  stirBarGroup: THREE.Group;
  rpmDialGroup: THREE.Group;
  tabletGroup: THREE.Group;
  tabletMat: THREE.MeshStandardMaterial;
  irOuterConeMat: THREE.MeshBasicMaterial;
  irCoreConeMat: THREE.MeshBasicMaterial;
  sensorLedMat: THREE.MeshBasicMaterial;
  arduinoTxLedMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

// ============================================================================
// PROCEDURAL MICRO-TEXTURES (Zero external files, 100% deterministic Canvas2D)
// ============================================================================

function createBrushedAluminumMaps(maxAniso: number) {
  const size = 512;
  const cx = size / 2;
  const cy = size / 2;

  // 1. Albedo Canvas (Rich machined dark-silver aluminum for high contrast against white pill)
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const baseGrad = aCtx.createRadialGradient(cx, cy, 12, cx, cy, size / 2);
  baseGrad.addColorStop(0, '#B7C5C2');
  baseGrad.addColorStop(0.65, '#97A8A5');
  baseGrad.addColorStop(1, '#7B8E8B');
  aCtx.fillStyle = baseGrad;
  aCtx.fillRect(0, 0, size, size);

  // 2. Roughness + Bump Canvas (Linear grayscale concentric machined grooves)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#555555';
  rCtx.fillRect(0, 0, size, size);

  for (let r = 4; r < size / 2; r += 1.25) {
    const wave = Math.sin(r * 1.9) * 0.5 + Math.cos(r * 0.53) * 0.5;
    const alShade = Math.round(145 + wave * 24);
    aCtx.strokeStyle = `rgba(${alShade}, ${alShade + 9}, ${alShade + 7}, 0.42)`;
    aCtx.lineWidth = 1;
    aCtx.beginPath();
    aCtx.arc(cx, cy, r, 0, Math.PI * 2);
    aCtx.stroke();

    const rShade = Math.round(78 + wave * 42);
    rCtx.strokeStyle = `rgb(${rShade}, ${rShade}, ${rShade})`;
    rCtx.lineWidth = 1;
    rCtx.beginPath();
    rCtx.arc(cx, cy, r, 0, Math.PI * 2);
    rCtx.stroke();
  }

  // Subtle laser-etched magnetic center crosshair & alignment ring
  aCtx.strokeStyle = 'rgba(15, 31, 28, 0.34)';
  aCtx.lineWidth = 2;
  aCtx.beginPath();
  aCtx.moveTo(cx - 42, cy);
  aCtx.lineTo(cx + 42, cy);
  aCtx.moveTo(cx, cy - 42);
  aCtx.lineTo(cx, cy + 42);
  aCtx.stroke();

  aCtx.beginPath();
  aCtx.arc(cx, cy, 88, 0, Math.PI * 2);
  aCtx.strokeStyle = 'rgba(15, 118, 110, 0.45)';
  aCtx.setLineDash([8, 6]);
  aCtx.lineWidth = 2;
  aCtx.stroke();
  aCtx.setLineDash([]);

  aCtx.beginPath();
  aCtx.arc(cx, cy, 178, 0, Math.PI * 2);
  aCtx.strokeStyle = 'rgba(15, 31, 28, 0.25)';
  aCtx.lineWidth = 1.5;
  aCtx.stroke();

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const roughBumpMap = new THREE.CanvasTexture(roughCanvas);
  roughBumpMap.anisotropy = maxAniso;

  return { map, roughBumpMap };
}

function createBeakerGraduationsTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Place crisp volumetric graduation scale facing front-left camera angle
  const scaleX = 270;
  ctx.strokeStyle = 'rgba(15, 31, 28, 0.72)';
  ctx.fillStyle = 'rgba(15, 31, 28, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.font = '700 18px "JetBrains Mono", monospace';

  // Vertical spine
  ctx.beginPath();
  ctx.moveTo(scaleX, 95);
  ctx.lineTo(scaleX, 445);
  ctx.stroke();

  // Minor & Major volume ticks (25mL..200mL)
  const majors: { y: number; label: string }[] = [
    { y: 120, label: '200 mL' },
    { y: 205, label: '150 mL' },
    { y: 290, label: '100 mL' },
    { y: 375, label: '50 mL' },
  ];

  for (let y = 120; y <= 430; y += 17) {
    const isMajor = majors.some((m) => Math.abs(m.y - y) < 3);
    ctx.beginPath();
    ctx.moveTo(scaleX, y);
    ctx.lineTo(scaleX + (isMajor ? 28 : 14), y);
    ctx.lineWidth = isMajor ? 2.6 : 1.6;
    ctx.stroke();
  }

  majors.forEach((m) => {
    ctx.fillText(m.label, scaleX + 36, m.y + 6);
  });

  // Subtle borosilicate beaker label
  ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = 'rgba(15, 31, 28, 0.55)';
  ctx.fillText('BORO 3.3 · 250mL', scaleX - 6, 80);

  // Precision dashed 3.5 cm IR Sensor Alignment Line wrapping around beaker at y ≈ 0.65 / 1.96 => v ≈ 0.33 => canvasY ≈ 342
  const sensorLineY = 342;
  ctx.strokeStyle = 'rgba(15, 118, 110, 0.88)';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(0, sensorLineY);
  ctx.lineTo(w, sensorLineY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp label badge printed directly on glass wall near front
  ctx.fillStyle = 'rgba(15, 118, 110, 0.94)';
  ctx.fillRect(scaleX - 185, sensorLineY - 26, 175, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.fillText('3.5 cm IR SENSOR LINE', scaleX - 177, sensorLineY - 11);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createArduinoPcbTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Deep teal solder mask (#0B4F6C)
  ctx.fillStyle = '#0B4F6C';
  ctx.fillRect(0, 0, w, h);

  // Subtle lighter copper trace routing underneath solder mask
  ctx.strokeStyle = '#136A8E';
  ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    const py = 54 + i * 28;
    ctx.beginPath();
    ctx.moveTo(26, py);
    ctx.lineTo(74, py);
    ctx.lineTo(106, 256 + (i - 7) * 6);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w - 26, py);
    ctx.lineTo(w - 74, py);
    ctx.lineTo(w - 106, 256 + (i - 7) * 6);
    ctx.stroke();
  }

  // White silkscreen border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // Gold-plated pin header rings along both sides
  const leftLabels = ['D13', '3V3', 'REF', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', '5V', 'RST', 'GND', 'VIN'];
  const rightLabels = ['D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'GND', 'RST', 'RX0', 'TX1'];

  ctx.font = '700 11px "JetBrains Mono", monospace';
  for (let i = 0; i < 15; i++) {
    const py = 46 + i * 28;
    // Left gold ring
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.arc(24, py, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14201E';
    ctx.beginPath();
    ctx.arc(24, py, 3.8, 0, Math.PI * 2);
    ctx.fill();

    // Right gold ring
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.arc(w - 24, py, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14201E';
    ctx.beginPath();
    ctx.arc(w - 24, py, 3.8, 0, Math.PI * 2);
    ctx.fill();

    // Silkscreen labels
    ctx.fillStyle = '#F1F5F9';
    ctx.textAlign = 'left';
    ctx.fillText(leftLabels[i], 38, py + 4);
    ctx.textAlign = 'right';
    ctx.fillText(rightLabels[i], w - 38, py + 4);
  }

  // Center silkscreen branding
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('NANO v3.0', w / 2, 118);
  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.fillStyle = '#BAE6FD';
  ctx.fillText('10Hz PULSE Counter', w / 2, 136);
  ctx.fillText('TX  RX  PWR  L', w / 2, 378);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createQreSensorPcbTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // SparkFun matte-crimson solder mask (#991B1B)
  ctx.fillStyle = '#991B1B';
  ctx.fillRect(0, 0, w, h);

  // Subtle darker crimson traces
  ctx.strokeStyle = '#7F1D1D';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // White silkscreen outline & SparkFun markings
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 16, w - 32, h - 32);

  // 3 Gold bottom pad vias (OUT, VCC, GND)
  const labels = ['OUT', 'VCC', 'GND'];
  labels.forEach((lbl, idx) => {
    const px = 64 + idx * 64;
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.arc(px, 212, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#271212';
    ctx.beginPath();
    ctx.arc(px, 212, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(lbl, px, 188);
  });

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('QRE1113GR', w / 2, 62);
  ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#FECACA';
  ctx.fillText('IR OPTICAL', w / 2, 86);

  // Mounting hole top-center
  ctx.fillStyle = '#EAB308';
  ctx.beginPath();
  ctx.arc(w / 2, 128, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1E2927';
  ctx.beginPath();
  ctx.arc(w / 2, 128, 9, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createControlPanelTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#172321';
  ctx.fillRect(0, 0, w, h);

  // Subtle machined bezel border
  ctx.strokeStyle = '#2D413D';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // RPM Scale Arc around left dial position (x = 148, y = 66)
  const dx = 148;
  const dy = 66;
  ctx.strokeStyle = '#5EEAD4';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const a = (-Math.PI * 1.25) + (i / 10) * (Math.PI * 1.5);
    const r0 = 36;
    const r1 = i % 2 === 0 ? 45 : 41;
    ctx.beginPath();
    ctx.moveTo(dx + Math.cos(a) * r0, dy + Math.sin(a) * r0);
    ctx.lineTo(dx + Math.cos(a) * r1, dy + Math.sin(a) * r1);
    ctx.stroke();
  }

  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('RPM', dx, 116);
  ctx.fillText('0', dx - 44, 98);
  ctx.fillText('1200', dx + 48, 98);

  // Center instrument badge
  ctx.fillStyle = '#E6F5F2';
  ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('OSHUDHSATHI', 230, 54);
  ctx.fillStyle = '#5EEAD4';
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.fillText('MAGNETIC STIRRER', 230, 74);

  // Power label on right
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PWR', 432, 102);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  // Deep realistic studio contact shadow under stirrer base (#0F2925)
  const g1 = ctx.createRadialGradient(215, 256, 38, 215, 256, 195);
  g1.addColorStop(0, 'rgba(15, 41, 37, 0.56)');
  g1.addColorStop(0.55, 'rgba(15, 41, 37, 0.28)');
  g1.addColorStop(1, 'rgba(15, 41, 37, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, size, size);

  // Secondary contact shadow under Arduino Nano dock tray on right
  const g2 = ctx.createRadialGradient(395, 274, 14, 395, 274, 88);
  g2.addColorStop(0, 'rgba(15, 41, 37, 0.45)');
  g2.addColorStop(0.6, 'rgba(15, 41, 37, 0.16)');
  g2.addColorStop(1, 'rgba(15, 41, 37, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// MAIN HARDWARE ASSEMBLY BUILDER
// ============================================================================

export function buildPillHardwareAssembly(
  isSoftwareGl: boolean,
  maxAniso: number,
): HardwareSceneHandles {
  const disposables: { dispose: () => void }[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.push(t);
    return t;
  };

  const root = new THREE.Group();

  // Seamless matte-porcelain studio floor plane + soft contact shadow
  const floorGeo = trackGeo(new THREE.CircleGeometry(14, 64));
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd0deda,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = -0.01;
  floorMesh.receiveShadow = !isSoftwareGl;
  root.add(floorMesh);

  const contactTex = trackTex(createContactShadowTexture());
  const contactGeo = trackGeo(new THREE.PlaneGeometry(6.6, 5.8));
  const contactMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    }),
  );
  const contactPlane = new THREE.Mesh(contactGeo, contactMat);
  contactPlane.rotation.x = -Math.PI / 2;
  contactPlane.position.set(0.45, 0.002, 0.05);
  root.add(contactPlane);

  // =========================================================================
  // 1. MAGNETIC STIRRER CHASSIS (Two-tone laboratory titanium & dark graphite)
  // =========================================================================
  const stirrerGroup = new THREE.Group();
  root.add(stirrerGroup);

  // 4 dark silicone rubber feet with subtle chamfered rings seated at y = 0
  const rubberMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x111a18, roughness: 0.92, metalness: 0.02 }),
  );
  const footGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.175, 0.085, 24));
  const footPositions: [number, number][] = [
    [-1.02, -1.02],
    [1.02, -1.02],
    [-1.02, 1.02],
    [1.02, 1.02],
  ];
  footPositions.forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, rubberMat);
    foot.position.set(fx, 0.042, fz);
    foot.castShadow = !isSoftwareGl;
    stirrerGroup.add(foot);
  });

  // Lower dark anodized graphite plinth skirt (eliminates white-on-white washout!)
  const lowerPlinthGeo = trackGeo(new RoundedBoxGeometry(2.58, 0.18, 2.58, 5, 0.05));
  const graphiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d2b28,
      roughness: 0.56,
      metalness: 0.22,
    }),
  );
  const lowerPlinth = new THREE.Mesh(lowerPlinthGeo, graphiteMat);
  lowerPlinth.position.y = 0.16;
  lowerPlinth.castShadow = !isSoftwareGl;
  lowerPlinth.receiveShadow = !isSoftwareGl;
  stirrerGroup.add(lowerPlinth);

  // Upper chamfered satin ceramic-titanium body (warm cool-slate tone with clear depth)
  const upperBodyGeo = trackGeo(new RoundedBoxGeometry(2.64, 0.39, 2.64, 6, 0.085));
  const upperBodyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbe5e2,
      roughness: 0.34,
      metalness: 0.1,
      clearcoat: 0.35,
      clearcoatRoughness: 0.28,
    }),
  );
  const upperBody = new THREE.Mesh(upperBodyGeo, upperBodyMat);
  upperBody.position.y = 0.43;
  upperBody.castShadow = !isSoftwareGl;
  upperBody.receiveShadow = !isSoftwareGl;
  stirrerGroup.add(upperBody);

  // Precision dark teal-anodized recessed collar surrounding aluminum stirring plate
  const collarGeo = trackGeo(new THREE.CylinderGeometry(1.04, 1.08, 0.06, 64));
  const collarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x133834,
      roughness: 0.36,
      metalness: 0.55,
    }),
  );
  const collarMesh = new THREE.Mesh(collarGeo, collarMat);
  collarMesh.position.set(0, 0.635, -0.08);
  stirrerGroup.add(collarMesh);

  // Brushed Aluminum Stirrer Plate with procedural concentric hairlines (albedo + roughnessMap + bumpMap)
  const alumMaps = createBrushedAluminumMaps(maxAniso);
  trackTex(alumMaps.map);
  trackTex(alumMaps.roughBumpMap);

  const deckGeo = trackGeo(new THREE.CylinderGeometry(0.96, 0.99, 0.068, 64));
  const deckMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd0dbd8,
      map: alumMaps.map,
      roughnessMap: alumMaps.roughBumpMap,
      bumpMap: alumMaps.roughBumpMap,
      bumpScale: 0.008,
      metalness: 0.85,
      roughness: 0.28,
      clearcoat: 0.22,
    }),
  );
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.position.set(0, 0.662, -0.08);
  deckMesh.receiveShadow = !isSoftwareGl;
  stirrerGroup.add(deckMesh);

  // Angled Front Control Fascia with printed RPM markings
  const fasciaTex = trackTex(createControlPanelTexture(maxAniso));
  const fasciaGeo = trackGeo(new RoundedBoxGeometry(2.08, 0.42, 0.14, 4, 0.025));
  const fasciaSideMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x14201e, roughness: 0.58, metalness: 0.2 }),
  );
  const fasciaFrontMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: fasciaTex,
      roughness: 0.42,
      metalness: 0.18,
    }),
  );
  const fasciaMesh = new THREE.Mesh(fasciaGeo, [
    fasciaSideMat,
    fasciaSideMat,
    fasciaSideMat,
    fasciaSideMat,
    fasciaFrontMat,
    fasciaSideMat,
  ]);
  fasciaMesh.position.set(0, 0.37, 1.31);
  fasciaMesh.rotation.x = -0.24;
  stirrerGroup.add(fasciaMesh);

  // Knurled Metallic RPM Dial (Machined core + 24 actual vertical grip ridges!)
  const rpmDialGroup = new THREE.Group();
  rpmDialGroup.position.set(-0.44, 0.37, 1.4);
  rpmDialGroup.rotation.x = Math.PI / 2 - 0.24;
  stirrerGroup.add(rpmDialGroup);

  const knurlMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2a3835, roughness: 0.32, metalness: 0.82 }),
  );
  const dialCoreGeo = trackGeo(new THREE.CylinderGeometry(0.135, 0.148, 0.13, 32));
  const dialCore = new THREE.Mesh(dialCoreGeo, knurlMetalMat);
  rpmDialGroup.add(dialCore);

  // 24 procedural knurl ridges around the knob circumference
  const ridgeGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.115, 0.014));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const ridge = new THREE.Mesh(ridgeGeo, knurlMetalMat);
    ridge.position.set(Math.cos(a) * 0.138, 0, Math.sin(a) * 0.138);
    ridge.rotation.y = -a;
    rpmDialGroup.add(ridge);
  }

  // Brushed chrome cap + teal indicator notch
  const chromeCapGeo = trackGeo(new THREE.CylinderGeometry(0.112, 0.118, 0.026, 32));
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.18, metalness: 0.94 }),
  );
  const chromeCap = new THREE.Mesh(chromeCapGeo, chromeMat);
  chromeCap.position.y = 0.072;
  rpmDialGroup.add(chromeCap);

  const notchGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.024, 0.088));
  const notchMat = trackMat(
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#14B8A6').multiplyScalar(1.35), toneMapped: false }),
  );
  const notchMesh = new THREE.Mesh(notchGeo, notchMat);
  notchMesh.position.set(0, 0.085, -0.05);
  rpmDialGroup.add(notchMesh);

  // Recessed Power LED Bezel + HDR Glowing Emerald Power LED (Selective Bloom > 1.5)
  const ledBezelGeo = trackGeo(new THREE.TorusGeometry(0.044, 0.012, 12, 24));
  const ledBezel = new THREE.Mesh(ledBezelGeo, chromeMat);
  ledBezel.position.set(0.71, 0.39, 1.385);
  ledBezel.rotation.x = -0.24;
  stirrerGroup.add(ledBezel);

  const powerLedGeo = trackGeo(new THREE.SphereGeometry(0.032, 16, 16));
  const powerLedMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#10B981').multiplyScalar(2.1),
      toneMapped: false,
    }),
  );
  const powerLed = new THREE.Mesh(powerLedGeo, powerLedMat);
  powerLed.position.set(0.71, 0.39, 1.382);
  stirrerGroup.add(powerLed);

  // =========================================================================
  // 2. TRUE REFRACTIVE LAB BEAKER (LatheGeometry) + GRADUATED OVERLAY + VORTEX
  // =========================================================================
  const cupGroup = new THREE.Group();
  cupGroup.position.set(0, 0.696, -0.08);
  root.add(cupGroup);

  // Sculpted double-wall borosilicate beaker profile (curved bottom fillet, slight lab taper, rolled top lip)
  const cupProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.64, 0.0),
    new THREE.Vector2(0.71, 0.02),
    new THREE.Vector2(0.745, 0.075),
    new THREE.Vector2(0.752, 0.16),
    new THREE.Vector2(0.778, 1.88),
    new THREE.Vector2(0.805, 1.94),
    new THREE.Vector2(0.808, 1.975),
    new THREE.Vector2(0.782, 1.995),
    new THREE.Vector2(0.755, 1.975),
    new THREE.Vector2(0.746, 1.89),
    new THREE.Vector2(0.72, 0.16),
    new THREE.Vector2(0.708, 0.095),
    new THREE.Vector2(0.66, 0.065),
    new THREE.Vector2(0.001, 0.06),
  ];
  const cupGeo = trackGeo(new THREE.LatheGeometry(cupProfile, 64));
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4fbfa,
      roughness: 0.055,
      metalness: 0.0,
      transmission: isSoftwareGl ? 0 : 0.95,
      transparent: true,
      opacity: isSoftwareGl ? 0.32 : 1.0,
      ior: 1.48,
      thickness: 0.22,
      attenuationColor: new THREE.Color('#D5ECE8'),
      attenuationDistance: 3.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.65,
      depthWrite: false,
    }),
  );
  const cupMesh = new THREE.Mesh(cupGeo, glassMat);
  cupMesh.renderOrder = 6;
  cupGroup.add(cupMesh);

  // Subtle dark-teal glass-edge refraction rim at the rolled lip & thick glass base
  const rimAccentGeo = trackGeo(new THREE.TorusGeometry(0.782, 0.012, 10, 64));
  const rimAccentMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x7cb6b0,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    }),
  );
  const rimAccent = new THREE.Mesh(rimAccentGeo, rimAccentMat);
  rimAccent.rotation.x = Math.PI / 2;
  rimAccent.position.y = 1.985;
  rimAccent.renderOrder = 7;
  cupGroup.add(rimAccent);

  // Separate thin transparent cylinder overlay with crisp graduated scale ticks (50mL, 100mL, 3.5 cm IR Sensor Line)
  const gradTex = trackTex(createBeakerGraduationsTexture(maxAniso));
  const gradGeo = trackGeo(new THREE.CylinderGeometry(0.784, 0.758, 1.82, 64, 1, true));
  const gradMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: gradTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.92,
      side: THREE.FrontSide,
    }),
  );
  const gradOverlay = new THREE.Mesh(gradGeo, gradMat);
  gradOverlay.position.y = 1.02;
  gradOverlay.rotation.y = -0.35;
  gradOverlay.renderOrder = 8;
  cupGroup.add(gradOverlay);

  // =========================================================================
  // INNER WATER VOLUME (Dynamic Parabolic Vortex Dip + Dynamic Turbidity)
  // =========================================================================
  const radialSegs = 56;
  const buildWaterProfile = (vortexDepth: number): THREE.Vector2[] => {
    const d = THREE.MathUtils.clamp(vortexDepth, 0.08, 0.68);
    return [
      new THREE.Vector2(0.001, 0.068),
      new THREE.Vector2(0.705, 0.068),
      new THREE.Vector2(0.728, 1.48),
      new THREE.Vector2(0.62, 1.475),
      new THREE.Vector2(0.46, 1.445 - d * 0.14),
      new THREE.Vector2(0.32, 1.40 - d * 0.36),
      new THREE.Vector2(0.20, 1.35 - d * 0.62),
      new THREE.Vector2(0.10, 1.31 - d * 0.86),
      new THREE.Vector2(0.03, 1.29 - d * 0.98),
      new THREE.Vector2(0.001, 1.285 - d),
    ];
  };

  const waterGeo = trackGeo(new THREE.LatheGeometry(buildWaterProfile(0.24), radialSegs));
  const waterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#BFECE8'),
      roughness: 0.075,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const waterVortexMesh = new THREE.Mesh(waterGeo, waterMat);
  waterVortexMesh.renderOrder = 3;
  cupGroup.add(waterVortexMesh);

  // Zero-allocation dynamic vortex vertex updater (deepens parabolic dip as RPM spins up)
  const profileLen = 10;
  let lastDepth = 0.24;
  const updateWaterVortex = (depthFactor: number) => {
    if (Math.abs(depthFactor - lastDepth) < 0.004) return;
    lastDepth = depthFactor;
    const pts = buildWaterProfile(depthFactor);
    const pos = waterGeo.attributes.position as THREE.BufferAttribute;
    // LatheGeometry stores (radialSegs + 1) columns of profileLen vertices
    for (let s = 0; s <= radialSegs; s++) {
      for (let p = 0; p < profileLen; p++) {
        const idx = s * profileLen + p;
        pos.setY(idx, pts[p].y);
      }
    }
    pos.needsUpdate = true;
    waterGeo.computeVertexNormals();
  };

  // Surface splash ripple ring
  const rippleGeo = trackGeo(new THREE.RingGeometry(0.14, 0.22, 36));
  const rippleMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x14b8a6,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const rippleRing = new THREE.Mesh(rippleGeo, rippleMat);
  rippleRing.rotation.x = -Math.PI / 2;
  rippleRing.position.y = 1.44;
  rippleRing.renderOrder = 5;
  cupGroup.add(rippleRing);

  // Magnetic PTFE Stir Bar (crisp warm-white capsule with central pivot ridge)
  const stirBarGroup = new THREE.Group();
  stirBarGroup.position.set(0, 0.125, 0);
  cupGroup.add(stirBarGroup);

  const ptfeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfafafa,
      roughness: 0.2,
      metalness: 0.02,
      clearcoat: 0.65,
    }),
  );
  const stirCapsuleGeo = trackGeo(new THREE.CapsuleGeometry(0.052, 0.34, 10, 24));
  const stirCapsule = new THREE.Mesh(stirCapsuleGeo, ptfeMat);
  stirCapsule.rotation.z = Math.PI / 2;
  stirBarGroup.add(stirCapsule);

  const stirPivotGeo = trackGeo(new THREE.TorusGeometry(0.058, 0.011, 10, 24));
  const stirPivot = new THREE.Mesh(stirPivotGeo, ptfeMat);
  stirPivot.rotation.y = Math.PI / 2;
  stirBarGroup.add(stirPivot);

  // =========================================================================
  // 3. COMPOSITE TABLET MESH (High contrast warm-ivory pharmaceutical tablet)
  // =========================================================================
  const tabletGroup = new THREE.Group();
  tabletGroup.position.set(0, 2.42, 0);
  cupGroup.add(tabletGroup);

  const tabletMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#F5EFE2'),
      roughness: 0.42,
      metalness: 0.02,
    }),
  );
  const tabletBodyGeo = trackGeo(new THREE.CylinderGeometry(0.148, 0.148, 0.072, 32));
  const tabletBody = new THREE.Mesh(tabletBodyGeo, tabletMat);
  tabletGroup.add(tabletBody);

  const tabletBevelGeo = trackGeo(new THREE.TorusGeometry(0.136, 0.016, 12, 32));
  const tabletTopRim = new THREE.Mesh(tabletBevelGeo, tabletMat);
  tabletTopRim.rotation.x = Math.PI / 2;
  tabletTopRim.position.y = 0.032;
  tabletGroup.add(tabletTopRim);

  const tabletBotRim = new THREE.Mesh(tabletBevelGeo, tabletMat);
  tabletBotRim.rotation.x = Math.PI / 2;
  tabletBotRim.position.y = -0.032;
  tabletGroup.add(tabletBotRim);

  const scoreGeo = trackGeo(new THREE.BoxGeometry(0.25, 0.014, 0.018));
  const scoreMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xbcb3a2, roughness: 0.78 }),
  );
  const scoreLine = new THREE.Mesh(scoreGeo, scoreMat);
  scoreLine.position.y = 0.038;
  tabletGroup.add(scoreLine);

  // =========================================================================
  // 4. QRE1113GR OPTICAL SENSOR RIG (Matte-Charcoal 3D-Printed Bracket + Crimson PCB)
  // =========================================================================
  const sensorClipGroup = new THREE.Group();
  sensorClipGroup.position.set(0, 0.696, -0.08);
  root.add(sensorClipGroup);

  const bracketMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e2927,
      roughness: 0.72,
      metalness: 0.08,
    }),
  );

  // Top saddle hooking securely over rolled glass lip
  const rimHookGeo = trackGeo(new RoundedBoxGeometry(0.26, 0.11, 0.26, 3, 0.02));
  const rimHook = new THREE.Mesh(rimHookGeo, bracketMat);
  rimHook.position.set(0.83, 2.01, 0);
  sensorClipGroup.add(rimHook);

  const innerHookGeo = trackGeo(new RoundedBoxGeometry(0.065, 0.24, 0.19, 3, 0.015));
  const innerHook = new THREE.Mesh(innerHookGeo, bracketMat);
  innerHook.position.set(0.715, 1.9, 0);
  sensorClipGroup.add(innerHook);

  // Thumbscrew tensioner on outer top clip
  const screwMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.86 }),
  );
  const thumbScrewGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.08, 18));
  const thumbScrew = new THREE.Mesh(thumbScrewGeo, screwMat);
  thumbScrew.rotation.z = Math.PI / 2;
  thumbScrew.position.set(0.98, 2.01, 0);
  sensorClipGroup.add(thumbScrew);

  // Vertical reinforced mounting rail down to 3.5 cm sensor line (y = 0.65)
  const railGeo = trackGeo(new RoundedBoxGeometry(0.095, 1.5, 0.21, 3, 0.02));
  const railMesh = new THREE.Mesh(railGeo, bracketMat);
  railMesh.position.set(0.9, 1.29, 0);
  sensorClipGroup.add(railMesh);

  // Sensor protective cradle flush at y = 0.65
  const cradleGeo = trackGeo(new RoundedBoxGeometry(0.15, 0.46, 0.38, 3, 0.022));
  const cradleMesh = new THREE.Mesh(cradleGeo, bracketMat);
  cradleMesh.position.set(0.87, 0.65, 0);
  sensorClipGroup.add(cradleMesh);

  // SparkFun QRE1113GR Matte-Crimson PCB with procedural silkscreen & gold vias
  const qreTex = trackTex(createQreSensorPcbTexture(maxAniso));
  const qrePcbGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.38, 0.32));
  const qreSideMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.46, metalness: 0.15 }),
  );
  const qreFaceMat = trackMat(
    new THREE.MeshStandardMaterial({ map: qreTex, roughness: 0.42, metalness: 0.18 }),
  );
  const qrePcb = new THREE.Mesh(qrePcbGeo, [
    qreFaceMat,
    qreFaceMat,
    qreSideMat,
    qreSideMat,
    qreSideMat,
    qreSideMat,
  ]);
  qrePcb.position.set(0.812, 0.65, 0);
  sensorClipGroup.add(qrePcb);

  // Dual glossy-black IR emitter / photodiode lenses facing inward through the glass wall
  const irHousingGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.13, 0.17));
  const irHousingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0b0f14, roughness: 0.18, metalness: 0.3 }),
  );
  const irHousing = new THREE.Mesh(irHousingGeo, irHousingMat);
  irHousing.position.set(0.778, 0.65, 0);
  sensorClipGroup.add(irHousing);

  const lensDomeGeo = trackGeo(new THREE.SphereGeometry(0.026, 14, 14));
  const lensDomeMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x1e1b4b, roughness: 0.06, metalness: 0.1, clearcoat: 1 }),
  );
  const emitterDome = new THREE.Mesh(lensDomeGeo, lensDomeMat);
  emitterDome.position.set(0.758, 0.65, -0.04);
  sensorClipGroup.add(emitterDome);
  const detectorDome = new THREE.Mesh(lensDomeGeo, lensDomeMat);
  detectorDome.position.set(0.758, 0.65, 0.04);
  sensorClipGroup.add(detectorDome);

  // Blinking HDR SMD Detection LED (Selective Bloom > 1.5)
  const sensorLedGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.055, 0.055));
  const sensorLedMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#14B8A6').multiplyScalar(1.8),
      toneMapped: false,
    }),
  );
  const sensorLed = new THREE.Mesh(sensorLedGeo, sensorLedMat);
  sensorLed.position.set(0.955, 0.74, 0.065);
  sensorClipGroup.add(sensorLed);

  // Soft Dual-Layer Volumetric IR Sensing Cone projecting horizontally through water column
  const irOuterGeo = trackGeo(new THREE.ConeGeometry(0.28, 1.38, 32, 1, true));
  const irOuterConeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#14B8A6').multiplyScalar(1.4),
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  const irOuterCone = new THREE.Mesh(irOuterGeo, irOuterConeMat);
  irOuterCone.rotation.z = -Math.PI / 2;
  irOuterCone.position.set(0.08, 0.65, 0);
  irOuterCone.renderOrder = 5;
  sensorClipGroup.add(irOuterCone);

  const irCoreGeo = trackGeo(new THREE.ConeGeometry(0.11, 1.36, 24, 1, true));
  const irCoreConeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#5EEAD4').multiplyScalar(1.85),
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  const irCoreCone = new THREE.Mesh(irCoreGeo, irCoreConeMat);
  irCoreCone.rotation.z = -Math.PI / 2;
  irCoreCone.position.set(0.09, 0.65, 0);
  irCoreCone.renderOrder = 5;
  sensorClipGroup.add(irCoreCone);

  // =========================================================================
  // 5. ARDUINO NANO BOARD (Procedural PCB, ATmega QFP with Silver Pins, USB-C, Braided Cable)
  // =========================================================================
  const arduinoGroup = new THREE.Group();
  arduinoGroup.position.set(1.82, 0, 0.18);
  root.add(arduinoGroup);

  // Dark matte silicone dock tray
  const trayGeo = trackGeo(new RoundedBoxGeometry(0.8, 0.13, 1.46, 4, 0.03));
  const trayMesh = new THREE.Mesh(trayGeo, graphiteMat);
  trayMesh.position.y = 0.065;
  trayMesh.castShadow = !isSoftwareGl;
  trayMesh.receiveShadow = !isSoftwareGl;
  arduinoGroup.add(trayMesh);

  // Deep teal Arduino Nano PCB with procedural silkscreen & gold vias
  const nanoTex = trackTex(createArduinoPcbTexture(maxAniso));
  const nanoPcbGeo = trackGeo(new THREE.BoxGeometry(0.5, 0.052, 1.18));
  const nanoEdgeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x073b52, roughness: 0.45, metalness: 0.15 }),
  );
  const nanoTopMat = trackMat(
    new THREE.MeshStandardMaterial({ map: nanoTex, roughness: 0.34, metalness: 0.22 }),
  );
  const nanoPcb = new THREE.Mesh(nanoPcbGeo, [
    nanoEdgeMat,
    nanoEdgeMat,
    nanoTopMat,
    nanoEdgeMat,
    nanoEdgeMat,
    nanoEdgeMat,
  ]);
  nanoPcb.position.y = 0.165;
  arduinoGroup.add(nanoPcb);

  // Matte-black central ATmega328P QFP chip + metallic silver IC lead pins
  const chipGroup = new THREE.Group();
  chipGroup.position.set(0, 0.205, 0.02);
  chipGroup.rotation.y = Math.PI / 4;
  arduinoGroup.add(chipGroup);

  const chipBodyGeo = trackGeo(new THREE.BoxGeometry(0.185, 0.038, 0.185));
  const chipBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f1318, roughness: 0.38, metalness: 0.18 }),
  );
  chipGroup.add(new THREE.Mesh(chipBodyGeo, chipBodyMat));

  const silverPinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.94 }),
  );
  const icLeadGeo = trackGeo(new THREE.BoxGeometry(0.225, 0.012, 0.01));
  for (let i = -3; i <= 3; i++) {
    const offset = i * 0.022;
    const leadX = new THREE.Mesh(icLeadGeo, silverPinMat);
    leadX.position.set(0, -0.01, offset);
    chipGroup.add(leadX);

    const leadZ = new THREE.Mesh(icLeadGeo, silverPinMat);
    leadZ.rotation.y = Math.PI / 2;
    leadZ.position.set(offset, -0.01, 0);
    chipGroup.add(leadZ);
  }

  // Tactile reset button
  const rstBaseGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.025, 0.07));
  const rstBase = new THREE.Mesh(rstBaseGeo, silverPinMat);
  rstBase.position.set(0, 0.2, -0.26);
  arduinoGroup.add(rstBase);
  const rstCapGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.025, 16));
  const rstCap = new THREE.Mesh(rstCapGeo, ptfeMat);
  rstCap.position.set(0, 0.218, -0.26);
  arduinoGroup.add(rstCap);

  // Brushed Silver USB-C Shell on front end
  const usbGeo = trackGeo(new RoundedBoxGeometry(0.22, 0.095, 0.24, 3, 0.022));
  const usbMesh = new THREE.Mesh(usbGeo, chromeMat);
  usbMesh.position.set(0, 0.225, 0.51);
  arduinoGroup.add(usbMesh);

  // Dark inner USB-C cavity
  const usbPortGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.045, 0.02));
  const usbPort = new THREE.Mesh(usbPortGeo, rubberMat);
  usbPort.position.set(0, 0.225, 0.625);
  arduinoGroup.add(usbPort);

  // Gold pin header pins along both rails
  const pinPostGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.075, 0.018));
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.25, metalness: 0.9 }),
  );
  for (let i = 0; i < 12; i++) {
    const pz = -0.44 + i * 0.078;
    const pL = new THREE.Mesh(pinPostGeo, goldMat);
    pL.position.set(-0.2, 0.215, pz);
    arduinoGroup.add(pL);
    const pR = new THREE.Mesh(pinPostGeo, goldMat);
    pR.position.set(0.2, 0.215, pz);
    arduinoGroup.add(pR);
  }

  // Blinking HDR Amber TX Serial LED (Selective Bloom > 1.5)
  const txLedGeo = trackGeo(new THREE.BoxGeometry(0.042, 0.028, 0.042));
  const arduinoTxLedMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#F59E0B').multiplyScalar(1.8),
      toneMapped: false,
    }),
  );
  const txLed = new THREE.Mesh(txLedGeo, arduinoTxLedMat);
  txLed.position.set(0.1, 0.205, 0.28);
  arduinoGroup.add(txLed);

  // Black Dupont crimp connector housing on Arduino side
  const dupontGeo = trackGeo(new THREE.BoxGeometry(0.075, 0.14, 0.19));
  const dupontMesh = new THREE.Mesh(dupontGeo, rubberMat);
  dupontMesh.position.set(-0.2, 0.25, -0.34);
  arduinoGroup.add(dupontMesh);

  // Realistic braided 3-wire curved TubeGeometry jumper harness connecting QRE1113GR to Arduino
  const wireColors = [0xdc2626, 0x1e293b, 0xeab308];
  wireColors.forEach((hex, idx) => {
    const phase = (idx * Math.PI * 2) / 3;
    const pts: THREE.Vector3[] = [];
    const steps = 20;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      // Smooth catenary spline from QRE1113GR bottom cradle (-0.86, 1.32, -0.26) to Dupont header (-0.2, 0.31, -0.34)
      const x = THREE.MathUtils.lerp(-0.88, -0.2, t);
      const yBase = THREE.MathUtils.lerp(1.26, 0.31, Math.pow(t, 0.85)) - Math.sin(t * Math.PI) * 0.18;
      const zBase = THREE.MathUtils.lerp(-0.26, -0.34, t) - Math.sin(t * Math.PI) * 0.12;
      // Subtle helical braid twist along middle of harness
      const braidAmp = Math.sin(t * Math.PI) * 0.022;
      const twist = t * Math.PI * 7 + phase;
      pts.push(
        new THREE.Vector3(
          x + Math.cos(twist) * braidAmp * 0.5,
          yBase + Math.sin(twist) * braidAmp,
          zBase + Math.cos(twist) * braidAmp,
        ),
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 36, 0.013, 8, false));
    const tubeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.52, metalness: 0.06 }),
    );
    arduinoGroup.add(new THREE.Mesh(tubeGeo, tubeMat));
  });

  return {
    root,
    stirrerGroup,
    cupGroup,
    sensorClipGroup,
    arduinoGroup,
    waterVortexMesh,
    waterMat,
    updateWaterVortex,
    rippleRing,
    stirBarGroup,
    rpmDialGroup,
    tabletGroup,
    tabletMat,
    irOuterConeMat,
    irCoreConeMat,
    sensorLedMat,
    arduinoTxLedMat,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
