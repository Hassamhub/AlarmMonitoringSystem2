import * as THREE from 'three';

export interface PlantMaterialLibrary {
  studioEnvMap: THREE.Texture;
  brushedSteel: THREE.MeshPhysicalMaterial;
  polishedChrome: THREE.MeshStandardMaterial;
  darkMachinedSteel: THREE.MeshStandardMaterial;
  motorEnamel: THREE.MeshStandardMaterial;
  actuatorBlue: THREE.MeshStandardMaterial;
  safetyYellow: THREE.MeshStandardMaterial;
  cleanroomWall: THREE.MeshStandardMaterial;
  cleanroomWindowGlass: THREE.MeshStandardMaterial;
  corridorBacking: THREE.MeshStandardMaterial;
  corridorLightPanel: THREE.MeshStandardMaterial;
  ceilingSoffit: THREE.MeshStandardMaterial;
  ceilingLedDiffuser: THREE.MeshStandardMaterial;
  floorTile: THREE.MeshStandardMaterial;
  mezzanineSlab: THREE.MeshStandardMaterial;
  skidDeck: THREE.MeshStandardMaterial;
  pipeSteel: THREE.MeshStandardMaterial;
  steamPipeRed: THREE.MeshStandardMaterial;
  coolingPipeBlue: THREE.MeshStandardMaterial;
  sightGlass: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  fluidNormal: THREE.MeshStandardMaterial;
  fluidAlarm: THREE.MeshStandardMaterial;
  fluidOffline: THREE.MeshStandardMaterial;
  dispose: () => void;
}

/**
 * High-contrast pharmaceutical cleanroom HDRI environment map.
 * Combines bright overhead cleanroom LED diffuser arrays with darker
 * mid-horizon structural bands so 316L brushed stainless steel shows crisp
 * metallic specular contrast on a bright architectural stage.
 */
function createCleanroomStudioEnv(renderer: THREE.WebGLRenderer): THREE.Texture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#FFFFFF');
  grad.addColorStop(0.22, '#D2DFE9');
  grad.addColorStop(0.45, '#536A7E');
  grad.addColorStop(0.5, '#253849');
  grad.addColorStop(0.55, '#728596');
  grad.addColorStop(1.0, '#BCC8D2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Crisp studio softbox columns for cylindrical 316L highlights
  const addLightStrip = (x: number, y: number, sw: number, sh: number, alpha: number) => {
    const g = ctx.createLinearGradient(x, y, x + sw, y);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.25, `rgba(255,255,255,${alpha})`);
    g.addColorStop(0.75, `rgba(255,255,255,${alpha})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, sw, sh);
  };

  addLightStrip(28, 12, 72, 112, 0.96);
  addLightStrip(152, 18, 48, 104, 0.88);
  addLightStrip(268, 10, 96, 118, 0.98);
  addLightStrip(416, 20, 56, 98, 0.85);

  // Dark vertical contrast mullions so curved steel edges read sharply
  ctx.fillStyle = 'rgba(20, 38, 54, 0.65)';
  ctx.fillRect(114, 52, 24, 96);
  ctx.fillRect(222, 52, 30, 96);
  ctx.fillRect(380, 52, 24, 96);

  const equirect = new THREE.CanvasTexture(canvas);
  equirect.colorSpace = THREE.SRGBColorSpace;
  equirect.mapping = THREE.EquirectangularReflectionMapping;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envTarget = pmrem.fromEquirectangular(equirect);
  equirect.dispose();
  pmrem.dispose();

  return envTarget.texture;
}

function createBrushedSteelMaps(): {
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#424242';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    const streak = 48 + Math.floor(Math.sin(y * 0.9) * 14 + ((y * 29) % 19));
    ctx.fillStyle = `rgb(${streak},${streak},${streak})`;
    ctx.fillRect(0, y, size, 1);
  }

  const roughnessMap = new THREE.CanvasTexture(canvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 5);

  const bumpMap = new THREE.CanvasTexture(canvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 5);

  return { roughnessMap, bumpMap };
}

function createCleanroomEpoxyFloorTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Realistic pharmaceutical self-leveling quartz-epoxy grey-blue flooring
  ctx.fillStyle = '#B7C6D4';
  ctx.fillRect(0, 0, size, size);

  // Subtle terrazzo mineral aggregate flecks
  for (let i = 0; i < 820; i++) {
    const shade =
      i % 4 === 0
        ? 'rgba(255,255,255,0.28)'
        : i % 4 === 1
          ? 'rgba(58,80,100,0.18)'
          : 'rgba(140,160,178,0.22)';
    ctx.fillStyle = shade;
    ctx.fillRect((i * 73) % size, (i * 137) % size, 2, 2);
  }

  // Heat-welded cleanroom flooring seams
  ctx.strokeStyle = '#92A5B6';
  ctx.lineWidth = 3;
  const step = size / 4;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

function createWallPanelTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Two-tone sterile GMP architectural wall panel (crisp upper slate-ice + deeper wainscoting dado)
  const upperGrad = ctx.createLinearGradient(0, 0, 0, size * 0.64);
  upperGrad.addColorStop(0, '#D4E0EA');
  upperGrad.addColorStop(1, '#C1CFD9');
  ctx.fillStyle = upperGrad;
  ctx.fillRect(0, 0, size, size * 0.64);

  const lowerGrad = ctx.createLinearGradient(0, size * 0.64, 0, size);
  lowerGrad.addColorStop(0, '#AEBFD0');
  lowerGrad.addColorStop(1, '#9EB1C3');
  ctx.fillStyle = lowerGrad;
  ctx.fillRect(0, size * 0.64, size, size * 0.36);

  // Horizontal brushed aluminum crash-rail / dado divider
  ctx.fillStyle = '#879BAE';
  ctx.fillRect(0, size * 0.635, size, 12);
  ctx.fillStyle = '#E6EEF5';
  ctx.fillRect(0, size * 0.635, size, 3);

  // Vertical modular cleanroom panel gasket seams + highlight bevel
  for (let x = 0; x <= size; x += size / 4) {
    ctx.fillStyle = '#92A5B6';
    ctx.fillRect(Math.max(0, x - 2), 0, 4, size);
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fillRect(Math.min(size - 2, x + 2), 0, 2, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(4, 1);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(24, 44, 62, 0.48)');
  grad.addColorStop(0.55, 'rgba(24, 44, 62, 0.16)');
  grad.addColorStop(1, 'rgba(24, 44, 62, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlantMaterialLibrary(
  renderer: THREE.WebGLRenderer
): PlantMaterialLibrary {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const studioEnvMap = createCleanroomStudioEnv(renderer);
  const { roughnessMap, bumpMap } = createBrushedSteelMaps();
  const floorTex = createCleanroomEpoxyFloorTexture();
  const wallTex = createWallPanelTexture();
  const shadowTex = createContactShadowTexture();

  roughnessMap.anisotropy = maxAniso;
  bumpMap.anisotropy = maxAniso;
  floorTex.anisotropy = maxAniso;
  wallTex.anisotropy = maxAniso;

  const brushedSteel = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#DCE5EC'),
    metalness: 0.88,
    roughness: 0.21,
    roughnessMap,
    bumpMap,
    bumpScale: 0.002,
    anisotropy: 0.82,
    clearcoat: 0.22,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.25,
  });

  const polishedChrome = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#F0F5F9'),
    metalness: 0.95,
    roughness: 0.11,
    envMapIntensity: 1.35,
  });

  const darkMachinedSteel = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#394B5B'),
    metalness: 0.72,
    roughness: 0.42,
    envMapIntensity: 0.95,
  });

  const motorEnamel = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1A3D5C'),
    metalness: 0.42,
    roughness: 0.34,
    envMapIntensity: 0.9,
  });

  const actuatorBlue = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2E6790'),
    metalness: 0.38,
    roughness: 0.36,
    envMapIntensity: 0.85,
  });

  const safetyYellow = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#D59A36'),
    metalness: 0.18,
    roughness: 0.48,
    envMapIntensity: 0.65,
  });

  const cleanroomWall = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.64,
    metalness: 0.08,
    envMapIntensity: 0.48,
  });

  const cleanroomWindowGlass = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8AB7D4'),
    metalness: 0.22,
    roughness: 0.05,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    envMapIntensity: 1.45,
  });

  const corridorBacking = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#22374A'),
    roughness: 0.72,
    metalness: 0.12,
    envMapIntensity: 0.3,
  });

  const corridorLightPanel = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#DDEEFF'),
    emissive: new THREE.Color('#CDE4F7'),
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });

  const ceilingSoffit = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#BAC9D6'),
    roughness: 0.68,
    metalness: 0.1,
    envMapIntensity: 0.4,
  });

  const ceilingLedDiffuser = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#FFFFFF'),
    emissive: new THREE.Color('#EDF6FF'),
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });

  const floorTile = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.24,
    metalness: 0.08,
    envMapIntensity: 0.68,
  });

  const mezzanineSlab = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#B5C4D2'),
    map: floorTex,
    roughness: 0.28,
    metalness: 0.1,
    envMapIntensity: 0.6,
  });

  const skidDeck = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8A99A6'),
    metalness: 0.75,
    roughness: 0.42,
    envMapIntensity: 0.85,
  });

  const pipeSteel = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#D4DFE7'),
    metalness: 0.92,
    roughness: 0.16,
    envMapIntensity: 1.25,
  });

  const steamPipeRed = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#C83535'),
    metalness: 0.42,
    roughness: 0.26,
    envMapIntensity: 0.95,
  });

  const coolingPipeBlue = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#226DB4'),
    metalness: 0.42,
    roughness: 0.26,
    envMapIntensity: 0.95,
  });

  const sightGlass = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#D0E9F8'),
    metalness: 0.18,
    roughness: 0.06,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    envMapIntensity: 1.4,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
  });

  const fluidNormal = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#326F8D'),
    metalness: 0.1,
    roughness: 0.28,
    transparent: true,
    opacity: 0.82,
  });

  const fluidAlarm = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#B54343'),
    metalness: 0.1,
    roughness: 0.28,
    transparent: true,
    opacity: 0.85,
  });

  const fluidOffline = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#737F8C'),
    metalness: 0.05,
    roughness: 0.6,
    transparent: true,
    opacity: 0.65,
  });

  const textures = [
    studioEnvMap,
    roughnessMap,
    bumpMap,
    floorTex,
    wallTex,
    shadowTex,
  ];

  return {
    studioEnvMap,
    brushedSteel,
    polishedChrome,
    darkMachinedSteel,
    motorEnamel,
    actuatorBlue,
    safetyYellow,
    cleanroomWall,
    cleanroomWindowGlass,
    corridorBacking,
    corridorLightPanel,
    ceilingSoffit,
    ceilingLedDiffuser,
    floorTile,
    mezzanineSlab,
    skidDeck,
    pipeSteel,
    steamPipeRed,
    coolingPipeBlue,
    sightGlass,
    contactShadow,
    fluidNormal,
    fluidAlarm,
    fluidOffline,
    dispose: () => {
      brushedSteel.dispose();
      polishedChrome.dispose();
      darkMachinedSteel.dispose();
      motorEnamel.dispose();
      actuatorBlue.dispose();
      safetyYellow.dispose();
      cleanroomWall.dispose();
      cleanroomWindowGlass.dispose();
      corridorBacking.dispose();
      corridorLightPanel.dispose();
      ceilingSoffit.dispose();
      ceilingLedDiffuser.dispose();
      floorTile.dispose();
      mezzanineSlab.dispose();
      skidDeck.dispose();
      pipeSteel.dispose();
      steamPipeRed.dispose();
      coolingPipeBlue.dispose();
      sightGlass.dispose();
      contactShadow.dispose();
      fluidNormal.dispose();
      fluidAlarm.dispose();
      fluidOffline.dispose();
      textures.forEach((t) => t.dispose());
    },
  };
}
