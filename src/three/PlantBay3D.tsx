import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { VesselLiquidCrystalHud } from '../components/overview/VesselLiquidCrystalHud';
import { AlarmRecord } from '../data/alarms';
import { VesselData } from '../data/vessels';
import { resolveVesselUtilityStates } from '../services/monitoring/monitoringAdapter';
import { CleanroomFallback2D } from './CleanroomFallback2D';
import { createPlantMaterialLibrary } from './materials';
import {
  buildPharmaceuticalVessel3D,
  FIRST_FLOOR_DECK_Y,
  FIRST_FLOOR_SLAB_BOTTOM_Y,
  updateVessel3DVisuals,
  Vessel3DHandle,
} from './vesselMeshBuilder';

export type BayLayoutMode =
  | 'storage-row-3'
  | 'storage-row-4'
  | 'suite-2'
  | 'sugar-storage-2'
  | 'sugar-hero'
  | 'plant-overview-15';

interface PlantBay3DProps {
  vessels: VesselData[];
  alarms?: AlarmRecord[];
  mode: BayLayoutMode;
  fullWidth?: boolean;
  className?: string;
}

let cachedSoftwareGl: boolean | null = null;

function isSoftwareRendererContext(
  gl: WebGLRenderingContext | WebGL2RenderingContext
): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

interface LayoutSlot {
  x: number;
  y: number;
  z: number;
  holeRadius: number;
  shellRadius: number;
}

function getVesselShellRadius(vessel: VesselData): number {
  if (vessel.category === 'manufacturing') return 0.74;
  if (vessel.category === 'sugar') return 0.72;
  if (vessel.category === 'storage') return 0.66;
  return 0.68;
}

function computeVesselSlot(
  vessel: VesselData,
  index: number,
  mode: BayLayoutMode
): LayoutSlot {
  const shellRadius = getVesselShellRadius(vessel);
  const holeRadius = shellRadius + 0.04;

  if (mode === 'storage-row-3') {
    const rowXs = [-1.95, 0.0, 1.95];
    return {
      x: rowXs[index] ?? 0,
      y: 0,
      z: 0,
      holeRadius,
      shellRadius,
    };
  }

  if (mode === 'storage-row-4') {
    const rowXs = [-2.85, -0.95, 0.95, 2.85];
    return {
      x: rowXs[index] ?? 0,
      y: 0,
      z: 0,
      holeRadius,
      shellRadius,
    };
  }

  if (mode === 'suite-2') {
    const isMfg = vessel.category === 'manufacturing';
    return {
      x: isMfg ? 1.42 : -1.42,
      y: 0,
      z: 0,
      holeRadius,
      shellRadius,
    };
  }

  if (mode === 'sugar-storage-2') {
    const isStorage = vessel.category === 'storage';
    return {
      x: isStorage ? 1.4 : -1.4,
      y: 0,
      z: 0,
      holeRadius,
      shellRadius,
    };
  }

  if (mode === 'sugar-hero') {
    return {
      x: -0.15,
      y: 0,
      z: 0,
      holeRadius,
      shellRadius,
    };
  }

  // 'plant-overview-15': Stretched symmetric wide two-wing layout across 4K viewport
  if (vessel.suiteNumber === 1) {
    const isMfg = vessel.category === 'manufacturing';
    return { x: isMfg ? -5.95 : -8.7, y: 0, z: -4.15, holeRadius, shellRadius };
  }
  if (vessel.suiteNumber === 2) {
    const isMfg = vessel.category === 'manufacturing';
    return { x: isMfg ? -0.25 : -3.0, y: 0, z: -4.15, holeRadius, shellRadius };
  }
  if (vessel.suiteNumber === 3) {
    const isMfg = vessel.category === 'manufacturing';
    return { x: isMfg ? 5.45 : 2.7, y: 0, z: -4.15, holeRadius, shellRadius };
  }
  if (vessel.category === 'sugar') {
    return { x: 8.55, y: 0, z: -4.15, holeRadius, shellRadius };
  }

  const stNum = parseInt(vessel.tag.replace(/\D/g, ''), 10) || index + 1;
  const stIdx = Math.max(0, Math.min(7, stNum - 1));
  const storageXs = [-6.72, -4.83, -2.94, -1.05, 1.05, 2.94, 4.83, 6.72];
  return {
    x: storageXs[stIdx] ?? 0,
    y: 0,
    z: 2.55,
    holeRadius,
    shellRadius,
  };
}

function getCameraRig(mode: BayLayoutMode, fullWidth = false): {
  pos: [number, number, number];
  target: [number, number, number];
  fov: number;
  driftX: number;
  driftY: number;
} {
  switch (mode) {
    case 'storage-row-3':
      return {
        pos: [0.0, 3.35, 9.45],
        target: [0.0, 2.22, -0.1],
        fov: 36,
        driftX: 0.12,
        driftY: 0.035,
      };
    case 'storage-row-4':
      return {
        pos: [0.0, 3.38, 10.35],
        target: [0.0, 2.22, -0.1],
        fov: 36,
        driftX: 0.12,
        driftY: 0.035,
      };
    case 'suite-2':
      return {
        pos: [0.0, 3.35, 9.55],
        target: [0.0, 2.24, -0.1],
        fov: 37,
        driftX: 0.12,
        driftY: 0.035,
      };
    case 'sugar-storage-2':
      return {
        pos: [0.0, 3.35, 9.45],
        target: [0.0, 2.22, -0.1],
        fov: 37,
        driftX: 0.12,
        driftY: 0.035,
      };
    case 'sugar-hero':
      return {
        pos: [0.2, 3.25, 8.2],
        target: [0.0, 2.2, -0.1],
        fov: 36,
        driftX: 0.12,
        driftY: 0.035,
      };
    case 'plant-overview-15':
      if (fullWidth) {
        return {
          pos: [0.0, 12.4, 13.6],
          target: [0.0, 2.48, -0.52],
          fov: 38.6,
          driftX: 0.05,
          driftY: 0.015,
        };
      }
      return {
        pos: [0.0, 13.6, 14.2],
        target: [0.0, 2.32, -0.68],
        fov: 39.0,
        driftX: 0.05,
        driftY: 0.015,
      };
  }
}

function getVesselShortLabel(vessel: VesselData): string {
  if (vessel.category === 'manufacturing') {
    return `Suite ${vessel.suiteNumber} Manufacturing`;
  }
  if (vessel.category === 'service') {
    return `Suite ${vessel.suiteNumber} Service`;
  }
  if (vessel.category === 'sugar') return 'Sugar Area';
  const num = vessel.tag.replace(/\D/g, '');
  return `Storage ${parseInt(num, 10)}`;
}

export const PlantBay3D: React.FC<PlantBay3DProps> = ({
  vessels,
  alarms = [],
  mode,
  fullWidth = false,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const vesselsRef = useRef<VesselData[]>(vessels);
  const fullWidthRef = useRef<boolean>(fullWidth);
  const forceResizeRef = useRef<(() => void) | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const vesselIdsKey = useMemo(
    () => vessels.map((v) => v.id).join(','),
    [vessels]
  );

  useEffect(() => {
    vesselsRef.current = vessels;
  }, [vessels]);

  useEffect(() => {
    fullWidthRef.current = fullWidth;
    if (mode !== 'plant-overview-15') return;
    // Sync renderer dimensions and projection matrix during & after the 500ms sidebar transition
    const tMid = window.setTimeout(() => forceResizeRef.current?.(), 260);
    const tEnd = window.setTimeout(() => forceResizeRef.current?.(), 540);
    return () => {
      window.clearTimeout(tMid);
      window.clearTimeout(tEnd);
    };
  }, [fullWidth, mode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    // Acquire a single WebGL context directly without probing/losing throwaway contexts
    const canvas = document.createElement('canvas');
    const onCreationError = (e: Event) => {
      e.preventDefault();
    };
    canvas.addEventListener('webglcontextcreationerror', onCreationError);

    const glAttrs: WebGLContextAttributes = {
      antialias: cachedSoftwareGl !== true,
      alpha: false,
      depth: true,
      stencil: true,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: false,
    };

    let gl: WebGL2RenderingContext | WebGLRenderingContext | null = null;
    try {
      gl =
        (canvas.getContext('webgl2', glAttrs) as WebGL2RenderingContext | null) ||
        (canvas.getContext('webgl', glAttrs) as WebGLRenderingContext | null);
    } catch {
      gl = null;
    }
    canvas.removeEventListener('webglcontextcreationerror', onCreationError);

    if (!gl || gl.isContextLost()) {
      setWebglFailed(true);
      return;
    }

    const isSoftwareGl = isSoftwareRendererContext(gl);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        context: gl,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    setWebglFailed(false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    let viewWidth = Math.max(1, container.clientWidth);
    let viewHeight = Math.max(1, container.clientHeight);
    renderer.setSize(viewWidth, viewHeight, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const mats = createPlantMaterialLibrary(renderer);

    const scene = new THREE.Scene();
    const cleanroomBg = '#C8D4DF';
    scene.background = new THREE.Color(cleanroomBg);
    scene.fog = new THREE.Fog(
      cleanroomBg,
      mode === 'plant-overview-15' ? 30 : 16,
      mode === 'plant-overview-15' ? 58 : 34
    );
    scene.environment = mats.studioEnvMap;

    const rig = getCameraRig(mode, fullWidthRef.current);
    const initAspect = viewWidth / viewHeight;
    const initZoom = 1.0;
    const camera = new THREE.PerspectiveCamera(rig.fov, initAspect, 0.1, 100);
    camera.position.set(...rig.pos);
    camera.zoom = initZoom;
    camera.lookAt(...rig.target);
    camera.updateProjectionMatrix();

    const curCamPos = new THREE.Vector3(...rig.pos);
    const curCamTarget = new THREE.Vector3(...rig.target);
    const goalCamPos = new THREE.Vector3(...rig.pos);
    const goalCamTarget = new THREE.Vector3(...rig.target);
    let curFov = rig.fov;
    let curZoom = initZoom;

    const hemiLight = new THREE.HemisphereLight('#FFFFFF', '#7D92A6', 1.24);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFFBF4', 1.9);
    keyLight.position.set(6, 15, 9);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      const d = mode === 'plant-overview-15' ? 15.5 : 6.4;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 38;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const groundFill = new THREE.DirectionalLight('#EDF5FC', 1.05);
    groundFill.position.set(-4, 1.5, 10);
    scene.add(groundFill);

    const rimLight = new THREE.DirectionalLight('#C8E2F7', 0.9);
    rimLight.position.set(-7, 8, -7);
    scene.add(rimLight);

    const stageGeos: THREE.BufferGeometry[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      stageGeos.push(g);
      return g;
    };

    const localPipeMats: THREE.Material[] = [];
    const trackPipeMat = <T extends THREE.Material>(m: T): T => {
      localPipeMats.push(m);
      return m;
    };

    interface UtilityValveVisual {
      vesselId: string;
      utility: 'steam' | 'cooling';
      valveHandleGroup: THREE.Group;
      statusIndicatorMat: THREE.MeshStandardMaterial;
      postValvePipeMat: THREE.MeshStandardMaterial;
    }
    const utilityValveVisuals: UtilityValveVisual[] = [];

    const slottedVessels = vesselsRef.current.map((v, idx) => ({
      vessel: v,
      slot: computeVesselSlot(v, idx, mode),
    }));

    // 1. Ground-Floor Sealed Epoxy Cleanroom Floor
    const floorSize = mode === 'plant-overview-15' ? 68 : 28;
    const floorGeo = trackGeo(new THREE.PlaneGeometry(floorSize, floorSize));
    const floorMesh = new THREE.Mesh(floorGeo, mats.floorTile);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // 2. Cleanroom Rear Wall & Framed Corridor Observation Windows
    const addCleanroomWall = (
      x: number,
      z: number,
      w: number,
      h: number,
      d: number,
      windows: Array<{ localX: number; y: number; winW: number; winH: number }> = []
    ) => {
      const wallGeo = trackGeo(new THREE.BoxGeometry(w, h, d));
      const wall = new THREE.Mesh(wallGeo, mats.cleanroomWall);
      wall.position.set(x, h / 2, z);
      wall.receiveShadow = true;
      scene.add(wall);

      const coveGeo = trackGeo(new THREE.BoxGeometry(w + 0.02, 0.14, d + 0.04));
      const groundCove = new THREE.Mesh(coveGeo, mats.polishedChrome);
      groundCove.position.set(x, 0.07, z);
      scene.add(groundCove);

      const firstFloorCove = new THREE.Mesh(coveGeo, mats.polishedChrome);
      firstFloorCove.position.set(x, FIRST_FLOOR_DECK_Y + 0.07, z);
      scene.add(firstFloorCove);

      windows.forEach((win) => {
        const wx = x + win.localX;
        const wz = z + d / 2 + 0.015;

        // Recessed dark architectural corridor backing + distant corridor light strip
        const backGeo = trackGeo(new THREE.PlaneGeometry(win.winW, win.winH));
        const backPane = new THREE.Mesh(backGeo, mats.corridorBacking);
        backPane.position.set(wx, win.y, wz - 0.008);
        scene.add(backPane);

        const lightStripGeo = trackGeo(
          new THREE.PlaneGeometry(win.winW * 0.86, win.winH * 0.12)
        );
        const lightStrip = new THREE.Mesh(lightStripGeo, mats.corridorLightPanel);
        lightStrip.position.set(wx, win.y + win.winH * 0.34, wz - 0.004);
        scene.add(lightStrip);

        const gGeo = trackGeo(new THREE.PlaneGeometry(win.winW, win.winH));
        const glass = new THREE.Mesh(gGeo, mats.cleanroomWindowGlass);
        glass.position.set(wx, win.y, wz + 0.004);
        scene.add(glass);

        const fhGeo = trackGeo(new THREE.BoxGeometry(win.winW + 0.09, 0.055, 0.055));
        const fvGeo = trackGeo(new THREE.BoxGeometry(0.055, win.winH + 0.09, 0.055));
        const topF = new THREE.Mesh(fhGeo, mats.darkMachinedSteel);
        topF.position.set(wx, win.y + win.winH / 2, wz + 0.012);
        const botF = new THREE.Mesh(fhGeo, mats.darkMachinedSteel);
        botF.position.set(wx, win.y - win.winH / 2, wz + 0.012);
        const leftF = new THREE.Mesh(fvGeo, mats.darkMachinedSteel);
        leftF.position.set(wx - win.winW / 2, win.y, wz + 0.012);
        const rightF = new THREE.Mesh(fvGeo, mats.darkMachinedSteel);
        rightF.position.set(wx + win.winW / 2, win.y, wz + 0.012);
        const centerMullion = new THREE.Mesh(fvGeo, mats.darkMachinedSteel);
        centerMullion.scale.set(0.65, 1, 0.75);
        centerMullion.position.set(wx, win.y, wz + 0.01);
        scene.add(topF, botF, leftF, rightF, centerMullion);
      });
    };

    // 3. Cleanroom Side Partition Wall (with full 4-sided corridor-backed glazing)
    const addSidePartitionWall = (
      x: number,
      zCenter: number,
      depth: number,
      height: number,
      glassCurtain = false
    ) => {
      if (glassCurtain) {
        const railGeo = trackGeo(new THREE.BoxGeometry(0.07, 0.07, depth));
        const botRail = new THREE.Mesh(railGeo, mats.polishedChrome);
        botRail.position.set(x, 0.035, zCenter);
        const midRail = new THREE.Mesh(railGeo, mats.polishedChrome);
        midRail.position.set(x, FIRST_FLOOR_DECK_Y + 0.035, zCenter);
        const topRail = new THREE.Mesh(railGeo, mats.polishedChrome);
        topRail.position.set(x, height - 0.035, zCenter);
        scene.add(botRail, midRail, topRail);

        const postGeo = trackGeo(new THREE.BoxGeometry(0.06, height, 0.06));
        const frontPost = new THREE.Mesh(postGeo, mats.polishedChrome);
        frontPost.position.set(x, height / 2, zCenter + depth / 2 - 0.03);
        const backPost = new THREE.Mesh(postGeo, mats.polishedChrome);
        backPost.position.set(x, height / 2, zCenter - depth / 2 + 0.03);
        scene.add(frontPost, backPost);

        const glassGeo = trackGeo(new THREE.BoxGeometry(0.02, height - 0.14, depth - 0.12));
        const glassPane = new THREE.Mesh(glassGeo, mats.cleanroomWindowGlass);
        glassPane.position.set(x, height / 2, zCenter);
        scene.add(glassPane);
        return;
      }

      const pGeo = trackGeo(new THREE.BoxGeometry(0.16, height, depth));
      const pWall = new THREE.Mesh(pGeo, mats.cleanroomWall);
      pWall.position.set(x, height / 2, zCenter);
      pWall.receiveShadow = true;
      pWall.castShadow = true;
      scene.add(pWall);

      const trimGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.09, depth + 0.02));
      const frontTrim = new THREE.Mesh(trimGeo, mats.polishedChrome);
      frontTrim.position.set(x, FIRST_FLOOR_SLAB_BOTTOM_Y + 0.08, zCenter);
      scene.add(frontTrim);

      // Ground-floor & First-floor recessed corridor observation windows with full 4-sided frames
      const addSideWindow = (winY: number, winH: number) => {
        const winD = depth * 0.62;
        const innerOffset = x < 0 ? 0.082 : -0.082;

        const backGeo = trackGeo(new THREE.BoxGeometry(0.015, winH, winD));
        const backing = new THREE.Mesh(backGeo, mats.corridorBacking);
        backing.position.set(x + innerOffset * 0.92, winY, zCenter);
        scene.add(backing);

        const stripGeo = trackGeo(new THREE.BoxGeometry(0.018, winH * 0.12, winD * 0.85));
        const strip = new THREE.Mesh(stripGeo, mats.corridorLightPanel);
        strip.position.set(x + innerOffset * 0.95, winY + winH * 0.34, zCenter);
        scene.add(strip);

        const winGeo = trackGeo(new THREE.BoxGeometry(0.012, winH, winD));
        const glass = new THREE.Mesh(winGeo, mats.cleanroomWindowGlass);
        glass.position.set(x + innerOffset * 1.05, winY, zCenter);
        scene.add(glass);

        const hFrameGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.05, winD + 0.08));
        const vFrameGeo = trackGeo(new THREE.BoxGeometry(0.045, winH + 0.08, 0.05));
        const mTop = new THREE.Mesh(hFrameGeo, mats.darkMachinedSteel);
        mTop.position.set(x + innerOffset, winY + winH / 2, zCenter);
        const mBot = new THREE.Mesh(hFrameGeo, mats.darkMachinedSteel);
        mBot.position.set(x + innerOffset, winY - winH / 2, zCenter);
        const mFront = new THREE.Mesh(vFrameGeo, mats.darkMachinedSteel);
        mFront.position.set(x + innerOffset, winY, zCenter + winD / 2);
        const mBack = new THREE.Mesh(vFrameGeo, mats.darkMachinedSteel);
        mBack.position.set(x + innerOffset, winY, zCenter - winD / 2);
        scene.add(mTop, mBot, mFront, mBack);
      };

      addSideWindow(1.12, 0.88);
      addSideWindow(FIRST_FLOOR_DECK_Y + 1.08, 1.02);
    };

    // 4. Cutaway First-Floor Mezzanine Slab with Circular Vessel Openings & Structural Steel Fascia
    const addMezzanineDeck = (
      xMin: number,
      xMax: number,
      zMin: number,
      zMax: number,
      holes: Array<{ x: number; z: number; r: number }>,
      columnXs: number[]
    ) => {
      const slabThickness = FIRST_FLOOR_DECK_Y - FIRST_FLOOR_SLAB_BOTTOM_Y;
      const shape = new THREE.Shape();
      shape.moveTo(xMin, -zMax);
      shape.lineTo(xMax, -zMax);
      shape.lineTo(xMax, -zMin);
      shape.lineTo(xMin, -zMin);
      shape.closePath();

      holes.forEach((h) => {
        if (h.x > xMin && h.x < xMax && h.z > zMin && h.z < zMax) {
          const holePath = new THREE.Path();
          holePath.absarc(h.x, -h.z, h.r, 0, Math.PI * 2, true);
          shape.holes.push(holePath);
        }
      });

      const slabGeo = trackGeo(
        new THREE.ExtrudeGeometry(shape, {
          depth: slabThickness,
          bevelEnabled: false,
          curveSegments: 32,
        })
      );
      const slab = new THREE.Mesh(slabGeo, [mats.mezzanineSlab, mats.darkMachinedSteel]);
      slab.rotation.x = -Math.PI / 2;
      slab.position.y = FIRST_FLOOR_SLAB_BOTTOM_Y;
      slab.receiveShadow = true;
      slab.castShadow = true;
      scene.add(slab);

      const spanW = xMax - xMin;
      const cx = (xMin + xMax) / 2;
      const fasciaGeo = trackGeo(new THREE.BoxGeometry(spanW, slabThickness + 0.016, 0.032));
      const fascia = new THREE.Mesh(fasciaGeo, mats.polishedChrome);
      fascia.position.set(cx, FIRST_FLOOR_SLAB_BOTTOM_Y + slabThickness / 2, zMax + 0.015);
      scene.add(fascia);

      const trimLineGeo = trackGeo(new THREE.BoxGeometry(spanW, 0.028, 0.04));
      const topTrim = new THREE.Mesh(trimLineGeo, mats.darkMachinedSteel);
      topTrim.position.set(cx, FIRST_FLOOR_DECK_Y - 0.008, zMax + 0.018);
      const botTrim = new THREE.Mesh(trimLineGeo, mats.darkMachinedSteel);
      botTrim.position.set(cx, FIRST_FLOOR_SLAB_BOTTOM_Y + 0.006, zMax + 0.018);
      scene.add(topTrim, botTrim);

      const colGeo = trackGeo(
        new THREE.CylinderGeometry(0.056, 0.056, FIRST_FLOOR_SLAB_BOTTOM_Y, 14)
      );
      const colPadGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.11, 0.045, 14));
      columnXs.forEach((colX) => {
        const col = new THREE.Mesh(colGeo, mats.polishedChrome);
        col.position.set(colX, FIRST_FLOOR_SLAB_BOTTOM_Y / 2, zMax - 0.14);
        col.castShadow = true;
        scene.add(col);

        const pad = new THREE.Mesh(colPadGeo, mats.darkMachinedSteel);
        pad.position.set(colX, 0.022, zMax - 0.14);
        scene.add(pad);
      });
    };

    const addCleanroomCeiling = (
      cx: number,
      zCenter: number,
      width: number,
      depth: number,
      y: number,
      trofferCount: number
    ) => {
      const soffitGeo = trackGeo(new THREE.BoxGeometry(width, 0.12, depth));
      const soffit = new THREE.Mesh(soffitGeo, mats.ceilingSoffit);
      soffit.position.set(cx, y + 0.06, zCenter);
      scene.add(soffit);

      const trofferW = Math.min(1.5, (width * 0.72) / Math.max(1, trofferCount));
      const trofferGeo = trackGeo(new THREE.PlaneGeometry(trofferW, depth * 0.36));
      const frameGeo = trackGeo(new THREE.BoxGeometry(trofferW + 0.08, 0.03, depth * 0.36 + 0.08));
      for (let i = 0; i < trofferCount; i++) {
        const offset =
          trofferCount === 1
            ? 0
            : ((i / (trofferCount - 1)) - 0.5) * (width * 0.62);
        const frame = new THREE.Mesh(frameGeo, mats.polishedChrome);
        frame.position.set(cx + offset, y - 0.008, zCenter + 0.12);
        const panel = new THREE.Mesh(trofferGeo, mats.ceilingLedDiffuser);
        panel.rotation.x = Math.PI / 2;
        panel.position.set(cx + offset, y - 0.024, zCenter + 0.12);
        scene.add(frame, panel);
      }
    };

    // 5. Overhead Sanitary & Utility Headers + Swept Drop Lines
    const addHeaderLine = (
      p1: [number, number, number],
      p2: [number, number, number],
      r = 0.05,
      pipeMat: THREE.Material = mats.pipeSteel
    ) => {
      const v1 = new THREE.Vector3(...p1);
      const v2 = new THREE.Vector3(...p2);
      const dist = v1.distanceTo(v2);
      const pipeGeo = trackGeo(new THREE.CylinderGeometry(r, r, dist, 16));
      const pipe = new THREE.Mesh(pipeGeo, pipeMat);
      pipe.position.copy(v1).add(v2).multiplyScalar(0.5);
      pipe.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        v2.clone().sub(v1).normalize()
      );
      pipe.castShadow = true;
      scene.add(pipe);

      // Stainless ceiling hanger clamps along header span
      const ceilingTopY = mode === 'plant-overview-15' ? 5.15 : 5.38;
      const hangerCount = Math.max(2, Math.round(dist / 2.6));
      const clampGeo = trackGeo(new THREE.CylinderGeometry(r + 0.014, r + 0.014, 0.045, 16));
      const rodHeight = Math.max(0.18, ceilingTopY - v1.y);
      const rodGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, rodHeight, 8));
      for (let i = 0; i < hangerCount; i++) {
        const t = hangerCount === 1 ? 0.5 : 0.1 + (i / (hangerCount - 1)) * 0.8;
        const px = THREE.MathUtils.lerp(v1.x, v2.x, t);
        const py = THREE.MathUtils.lerp(v1.y, v2.y, t);
        const pz = THREE.MathUtils.lerp(v1.z, v2.z, t);

        const clamp = new THREE.Mesh(clampGeo, mats.polishedChrome);
        clamp.position.set(px, py, pz);
        clamp.quaternion.copy(pipe.quaternion);
        scene.add(clamp);

        const rod = new THREE.Mesh(rodGeo, mats.polishedChrome);
        rod.position.set(px, py + rodHeight * 0.5, pz);
        scene.add(rod);
      }
    };

    const addSweptDropPipe = (
      headerPoint: [number, number, number],
      vesselPortPoint: [number, number, number],
      r = 0.032,
      pipeMat: THREE.Material = mats.pipeSteel,
      valveMat: THREE.Material = mats.actuatorBlue
    ) => {
      const [hx, hy, hz] = headerPoint;
      const [vx, vy, vz] = vesselPortPoint;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(hx, hy, hz),
        new THREE.Vector3(vx, hy - 0.14, (hz + vz) * 0.5),
        new THREE.Vector3(vx, hy - 0.44, vz),
        new THREE.Vector3(vx, vy, vz),
      ]);
      const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 22, r, 14, false));
      const tube = new THREE.Mesh(tubeGeo, pipeMat);
      tube.castShadow = true;
      scene.add(tube);

      // Clean inline isolation valve & chrome port collar
      const valveBodyGeo = trackGeo(new THREE.CylinderGeometry(r * 1.45, r * 1.45, 0.09, 14));
      const valveBody = new THREE.Mesh(valveBodyGeo, mats.polishedChrome);
      valveBody.position.set(vx, hy - 0.54, vz);
      scene.add(valveBody);

      const valveGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.075, 14));
      const valve = new THREE.Mesh(valveGeo, valveMat);
      valve.position.set(vx + 0.055, hy - 0.54, vz);
      valve.rotation.z = Math.PI / 2;
      scene.add(valve);

      const collarGeo = trackGeo(new THREE.CylinderGeometry(r * 1.6, r * 1.6, 0.03, 16));
      const collar = new THREE.Mesh(collarGeo, mats.polishedChrome);
      collar.position.set(vx, vy + 0.02, vz);
      scene.add(collar);
    };

    // Steam & Cooling utility drops with inline industrial OPEN/CLOSED valve AFTER bend and BEFORE vessel inlet
    const addUtilityDropWithValve = (
      vesselId: string,
      utility: 'steam' | 'cooling',
      headerPoint: [number, number, number],
      vesselPortPoint: [number, number, number],
      r = 0.032
    ) => {
      const [hx, hy, hz] = headerPoint;
      const [vx, vy, vz] = vesselPortPoint;
      const bendEndY = hy - 0.44;
      const valveY = Math.min(bendEndY - 0.12, vy + 0.54);
      const basePipeMat =
        utility === 'steam' ? mats.steamPipeRed : mats.coolingPipeBlue;

      // 1. Pre-valve solid header-to-valve segment (including the 90-deg sweep bend)
      const preCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(hx, hy, hz),
        new THREE.Vector3(vx, hy - 0.14, (hz + vz) * 0.5),
        new THREE.Vector3(vx, bendEndY, vz),
        new THREE.Vector3(vx, valveY + 0.055, vz),
      ]);
      const preTubeGeo = trackGeo(new THREE.TubeGeometry(preCurve, 20, r, 14, false));
      const preTube = new THREE.Mesh(preTubeGeo, basePipeMat);
      preTube.castShadow = true;
      scene.add(preTube);

      // 2. Post-valve vertical segment from valve down to vessel inlet port (independently controlled)
      const postTopY = valveY - 0.055;
      const postLen = Math.max(0.18, postTopY - vy);
      const postValvePipeMat = trackPipeMat(basePipeMat.clone());
      const postTubeGeo = trackGeo(new THREE.CylinderGeometry(r * 1.08, r * 1.08, postLen, 16));
      const postTube = new THREE.Mesh(postTubeGeo, postValvePipeMat);
      postTube.position.set(vx, vy + postLen * 0.5, vz);
      postTube.castShadow = true;
      scene.add(postTube);

      // 3. Industrial sanitary valve body + top/bottom tri-clamp flanges
      const spoolGeo = trackGeo(new THREE.CylinderGeometry(r * 1.75, r * 1.75, 0.12, 16));
      const spool = new THREE.Mesh(spoolGeo, mats.polishedChrome);
      spool.position.set(vx, valveY, vz);
      spool.castShadow = true;
      scene.add(spool);

      const flangeGeo = trackGeo(new THREE.CylinderGeometry(r * 2.25, r * 2.25, 0.026, 16));
      const topFlange = new THREE.Mesh(flangeGeo, mats.darkMachinedSteel);
      topFlange.position.set(vx, valveY + 0.06, vz);
      const botFlange = new THREE.Mesh(flangeGeo, mats.darkMachinedSteel);
      botFlange.position.set(vx, valveY - 0.06, vz);
      scene.add(topFlange, botFlange);

      const statusIndicatorMat = trackPipeMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color('#334155'),
          emissive: new THREE.Color('#000000'),
          emissiveIntensity: 0,
          metalness: 0.28,
          roughness: 0.25,
        })
      );

      // Illuminated status collar ring around valve spool
      const statusRingGeo = trackGeo(new THREE.TorusGeometry(r * 1.92, 0.02, 10, 22));
      const statusRing = new THREE.Mesh(statusRingGeo, statusIndicatorMat);
      statusRing.rotation.x = Math.PI / 2;
      statusRing.position.set(vx, valveY, vz);
      scene.add(statusRing);

      // Front-facing valve stem boss & rotating quarter-turn lever (vertical = OPEN, horizontal = CLOSED)
      const stemZ = vz + r * 1.75 + 0.025;
      const stemGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.055, 14));
      const stem = new THREE.Mesh(stemGeo, mats.darkMachinedSteel);
      stem.rotation.x = Math.PI / 2;
      stem.position.set(vx, valveY, stemZ);
      scene.add(stem);

      const valveHandleGroup = new THREE.Group();
      valveHandleGroup.position.set(vx, valveY, stemZ + 0.032);
      scene.add(valveHandleGroup);

      const leverGeo = trackGeo(new THREE.BoxGeometry(0.185, 0.038, 0.026));
      const leverMesh = new THREE.Mesh(leverGeo, statusIndicatorMat);
      valveHandleGroup.add(leverMesh);

      const capGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.052, 0.03));
      const leftCap = new THREE.Mesh(capGeo, mats.darkMachinedSteel);
      leftCap.position.set(-0.084, 0, 0);
      const rightCap = new THREE.Mesh(capGeo, mats.darkMachinedSteel);
      rightCap.position.set(0.084, 0, 0);
      valveHandleGroup.add(leftCap, rightCap);

      const hubGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.034, 14));
      const hub = new THREE.Mesh(hubGeo, mats.polishedChrome);
      hub.rotation.x = Math.PI / 2;
      valveHandleGroup.add(hub);

      // Vessel port tri-clamp collar at inlet
      const collarGeo = trackGeo(new THREE.CylinderGeometry(r * 1.65, r * 1.65, 0.03, 16));
      const collar = new THREE.Mesh(collarGeo, mats.polishedChrome);
      collar.position.set(vx, vy + 0.02, vz);
      scene.add(collar);

      utilityValveVisuals.push({
        vesselId,
        utility,
        valveHandleGroup,
        statusIndicatorMat,
        postValvePipeMat,
      });
    };

    const getPortFlangeY = (shellRadius: number) =>
      3.0 + shellRadius * 0.3 * 0.75 + 0.06;

    const holes = slottedVessels.map((item) => ({
      x: item.slot.x,
      z: item.slot.z,
      r: item.slot.holeRadius,
    }));

    if (mode === 'storage-row-3') {
      addCleanroomWall(0, -2.0, 7.1, 5.42, 0.24, [
        { localX: -1.6, y: 1.15, winW: 2.0, winH: 0.95 },
        { localX: 1.6, y: 1.15, winW: 2.0, winH: 0.95 },
        { localX: -1.6, y: 3.35, winW: 2.0, winH: 1.05 },
        { localX: 1.6, y: 3.35, winW: 2.0, winH: 1.05 },
      ]);
      addSidePartitionWall(-3.47, -0.35, 3.3, 5.42, false);
      addSidePartitionWall(3.47, -0.35, 3.3, 5.42, false);

      addMezzanineDeck(-3.39, 3.39, -1.88, 1.32, holes, [-3.15, 3.15]);
      addCleanroomCeiling(0, -0.35, 7.1, 3.4, 5.38, 3);

      addHeaderLine([-3.0, 4.64, -0.95], [3.0, 4.64, -0.95], 0.052);
      addHeaderLine([-3.0, 4.92, -0.95], [3.0, 4.92, -0.95], 0.042);
      slottedVessels.forEach(({ slot }) => {
        const portY = getPortFlangeY(slot.shellRadius);
        addSweptDropPipe(
          [slot.x + slot.shellRadius * 0.45, 4.64, -0.95],
          [slot.x + slot.shellRadius * 0.45, portY, slot.z]
        );
      });
    } else if (mode === 'storage-row-4') {
      addCleanroomWall(0, -2.0, 8.9, 5.42, 0.24, [
        { localX: -2.05, y: 1.15, winW: 2.35, winH: 0.95 },
        { localX: 2.05, y: 1.15, winW: 2.35, winH: 0.95 },
        { localX: -2.05, y: 3.35, winW: 2.35, winH: 1.05 },
        { localX: 2.05, y: 3.35, winW: 2.35, winH: 1.05 },
      ]);
      addSidePartitionWall(-4.37, -0.35, 3.3, 5.42, false);
      addSidePartitionWall(4.37, -0.35, 3.3, 5.42, false);

      addMezzanineDeck(-4.29, 4.29, -1.88, 1.32, holes, [-4.05, 4.05]);
      addCleanroomCeiling(0, -0.35, 8.9, 3.4, 5.38, 3);

      addHeaderLine([-3.9, 4.64, -0.95], [3.9, 4.64, -0.95], 0.052);
      addHeaderLine([-3.9, 4.92, -0.95], [3.9, 4.92, -0.95], 0.042);
      slottedVessels.forEach(({ slot }) => {
        const portY = getPortFlangeY(slot.shellRadius);
        addSweptDropPipe(
          [slot.x + slot.shellRadius * 0.45, 4.64, -0.95],
          [slot.x + slot.shellRadius * 0.45, portY, slot.z]
        );
      });
    } else if (mode === 'suite-2') {
      addCleanroomWall(0, -2.0, 6.4, 5.42, 0.24, [
        { localX: -1.45, y: 1.15, winW: 1.9, winH: 0.95 },
        { localX: 1.45, y: 1.15, winW: 1.9, winH: 0.95 },
        { localX: -1.45, y: 3.35, winW: 1.9, winH: 1.05 },
        { localX: 1.45, y: 3.35, winW: 1.9, winH: 1.05 },
      ]);
      addSidePartitionWall(-3.12, -0.35, 3.3, 5.42, false);
      addSidePartitionWall(3.12, -0.35, 3.3, 5.42, false);

      addMezzanineDeck(-3.04, 3.04, -1.88, 1.32, holes, [-2.82, 2.82]);
      addCleanroomCeiling(0, -0.35, 6.4, 3.4, 5.38, 2);

      // Dedicated Steam (Red) + Cooling (Blue) dual overhead pipelines elevated cleanly above floating labels
      addHeaderLine([-2.72, 4.64, -0.92], [2.72, 4.64, -0.92], 0.05, mats.steamPipeRed);
      addHeaderLine([-2.72, 4.92, -1.14], [2.72, 4.92, -1.14], 0.05, mats.coolingPipeBlue);
      slottedVessels.forEach(({ vessel, slot }) => {
        const portY = getPortFlangeY(slot.shellRadius);
        const steamPortX = slot.x - slot.shellRadius * 0.45;
        const coolingPortX = slot.x + slot.shellRadius * 0.45;
        addUtilityDropWithValve(
          vessel.id,
          'steam',
          [steamPortX, 4.64, -0.92],
          [steamPortX, portY, slot.z],
          0.032
        );
        addUtilityDropWithValve(
          vessel.id,
          'cooling',
          [coolingPortX, 4.92, -1.14],
          [coolingPortX, portY, slot.z],
          0.032
        );
      });
    } else if (mode === 'sugar-storage-2') {
      addCleanroomWall(0, -2.0, 6.3, 5.42, 0.24, [
        { localX: -1.45, y: 1.15, winW: 1.85, winH: 0.95 },
        { localX: 1.45, y: 1.15, winW: 1.85, winH: 0.95 },
        { localX: -1.45, y: 3.35, winW: 1.85, winH: 1.05 },
        { localX: 1.45, y: 3.35, winW: 1.85, winH: 1.05 },
      ]);
      addSidePartitionWall(-3.07, -0.35, 3.3, 5.42, false);
      // Cleanroom glass curtain dividing Sugar Area from Storage Vessel 8
      addSidePartitionWall(0, -0.35, 3.2, 5.42, true);
      addSidePartitionWall(3.07, -0.35, 3.3, 5.42, false);

      addMezzanineDeck(-2.99, 2.99, -1.88, 1.32, holes, [-2.75, 2.75]);
      addCleanroomCeiling(0, -0.35, 6.3, 3.4, 5.38, 2);

      // Dedicated Steam (Red) + Cooling (Blue) pipelines for Sugar Vessel (SG-01)
      addHeaderLine([-2.72, 4.64, -0.92], [-0.15, 4.64, -0.92], 0.05, mats.steamPipeRed);
      addHeaderLine([-2.72, 4.92, -1.14], [-0.15, 4.92, -1.14], 0.05, mats.coolingPipeBlue);
      // Sanitary stainless headers for Storage Vessel 8 (ST-08)
      addHeaderLine([0.15, 4.64, -0.95], [2.72, 4.64, -0.95], 0.052);
      addHeaderLine([0.15, 4.92, -0.95], [2.72, 4.92, -0.95], 0.042);

      slottedVessels.forEach(({ vessel, slot }) => {
        const portY = getPortFlangeY(slot.shellRadius);
        if (vessel.category === 'sugar') {
          const steamPortX = slot.x - slot.shellRadius * 0.45;
          const coolingPortX = slot.x + slot.shellRadius * 0.45;
          addUtilityDropWithValve(
            vessel.id,
            'steam',
            [steamPortX, 4.64, -0.92],
            [steamPortX, portY, slot.z],
            0.032
          );
          addUtilityDropWithValve(
            vessel.id,
            'cooling',
            [coolingPortX, 4.92, -1.14],
            [coolingPortX, portY, slot.z],
            0.032
          );
        } else {
          addSweptDropPipe(
            [slot.x + slot.shellRadius * 0.45, 4.64, -0.95],
            [slot.x + slot.shellRadius * 0.45, portY, slot.z]
          );
        }
      });
    } else if (mode === 'sugar-hero') {
      addCleanroomWall(0, -2.0, 4.8, 5.42, 0.24, [
        { localX: -1.05, y: 1.15, winW: 1.4, winH: 0.95 },
        { localX: 1.05, y: 1.15, winW: 1.4, winH: 0.95 },
        { localX: -1.05, y: 3.35, winW: 1.4, winH: 1.05 },
        { localX: 1.05, y: 3.35, winW: 1.4, winH: 1.05 },
      ]);
      addSidePartitionWall(-2.32, -0.35, 3.3, 5.42, false);
      addSidePartitionWall(2.32, -0.35, 3.3, 5.42, false);

      addMezzanineDeck(-2.24, 2.24, -1.88, 1.32, holes, [-2.02, 2.02]);
      addCleanroomCeiling(0, -0.35, 4.8, 3.4, 5.38, 2);

      addHeaderLine([-1.85, 4.64, -0.92], [1.85, 4.64, -0.92], 0.05, mats.steamPipeRed);
      addHeaderLine([-1.85, 4.92, -1.14], [1.85, 4.92, -1.14], 0.05, mats.coolingPipeBlue);
      slottedVessels.forEach(({ vessel, slot }) => {
        const portY = getPortFlangeY(slot.shellRadius);
        const steamPortX = slot.x - slot.shellRadius * 0.45;
        const coolingPortX = slot.x + slot.shellRadius * 0.45;
        addUtilityDropWithValve(
          vessel.id,
          'steam',
          [steamPortX, 4.64, -0.92],
          [steamPortX, portY, slot.z],
          0.032
        );
        addUtilityDropWithValve(
          vessel.id,
          'cooling',
          [coolingPortX, 4.92, -1.14],
          [coolingPortX, portY, slot.z],
          0.032
        );
      });
    } else if (mode === 'plant-overview-15') {
      addCleanroomWall(-0.08, -5.75, 21.2, 5.15, 0.24, []);

      addSidePartitionWall(-10.6, -4.05, 3.3, 5.15, false);
      addSidePartitionWall(-4.48, -4.05, 3.2, 5.15, true);
      addSidePartitionWall(1.22, -4.05, 3.2, 5.15, true);
      addSidePartitionWall(7.0, -4.05, 3.2, 5.15, true);
      addSidePartitionWall(10.45, -4.05, 3.3, 5.15, false);

      const rearHoles = holes.filter((h) => h.z < 0);
      addMezzanineDeck(
        -10.5,
        10.35,
        -5.6,
        -2.45,
        rearHoles,
        [-10.15, 10.0]
      );

      const frontHoles = holes.filter((h) => h.z > 0);
      addMezzanineDeck(
        -7.78,
        7.78,
        1.3,
        3.8,
        frontHoles,
        [-7.48, 0.0, 7.48]
      );

      const aisleGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.03, 2.5));
      const aisleMarker = new THREE.Mesh(aisleGeo, mats.darkMachinedSteel);
      aisleMarker.position.set(0.0, 0.015, 2.55);
      scene.add(aisleMarker);

      // Dual Red Steam & Blue Cooling Utility Headers spanning Suites 1–3 AND Sugar Area (SV-01..SG-01)
      addHeaderLine([-9.95, 4.46, -4.86], [9.85, 4.46, -4.86], 0.052, mats.steamPipeRed);
      addHeaderLine([-9.95, 4.74, -5.08], [9.85, 4.74, -5.08], 0.052, mats.coolingPipeBlue);
      // Stainless sanitary header for Storage Bays
      addHeaderLine([-7.48, 4.48, 1.55], [7.48, 4.48, 1.55], 0.048);

      slottedVessels.forEach(({ vessel, slot }) => {
        if (
          vessel.category === 'service' ||
          vessel.category === 'manufacturing' ||
          vessel.category === 'sugar'
        ) {
          const portY = getPortFlangeY(slot.shellRadius);
          const steamPortX = slot.x - slot.shellRadius * 0.45;
          const coolingPortX = slot.x + slot.shellRadius * 0.45;
          addUtilityDropWithValve(
            vessel.id,
            'steam',
            [steamPortX, 4.46, -4.86],
            [steamPortX, portY, slot.z],
            0.03
          );
          addUtilityDropWithValve(
            vessel.id,
            'cooling',
            [coolingPortX, 4.74, -5.08],
            [coolingPortX, portY, slot.z],
            0.03
          );
        }
      });
    }

    const handles: Vessel3DHandle[] = [];
    const worldAnchors: Array<{ vesselId: string; pos: THREE.Vector3 }> = [];
    const enablePointLight = mode !== 'plant-overview-15' && !isSoftwareGl;

    slottedVessels.forEach(({ vessel, slot }) => {
      const handle = buildPharmaceuticalVessel3D(vessel, mats, {
        enablePointLight,
      });
      handle.root.position.set(slot.x, slot.y, slot.z);
      scene.add(handle.root);
      handles.push(handle);

      // Anchor HUD cleanly ABOVE the vessel motor/Patlite; in overview, position back-row
      // cards cleanly above the Steam/Cooling pipelines with safe top viewport headroom
      const anchorY =
        mode === 'plant-overview-15'
          ? slot.z < 0
            ? handle.topAnchorY + 0.88
            : handle.topAnchorY - 0.1
          : handle.topAnchorY - 0.16;
      worldAnchors.push({
        vesselId: vessel.id,
        pos: new THREE.Vector3(slot.x, anchorY, slot.z),
      });
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      if (!container) return;
      viewWidth = Math.max(1, container.clientWidth);
      viewHeight = Math.max(1, container.clientHeight);
      camera.aspect = viewWidth / viewHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(viewWidth, viewHeight, false);
    };
    forceResizeRef.current = handleResize;
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const onContextRestored = () => {
      setWebglFailed(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const clock = new THREE.Clock();
    const projVec = new THREE.Vector3();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const glCtx = renderer.getContext() as WebGL2RenderingContext;
      if (disposed || glCtx.isContextLost()) return;
      const sync = glCtx.fenceSync
        ? glCtx.fenceSync(glCtx.SYNC_GPU_COMMANDS_COMPLETE, 0)
        : null;
      glCtx.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed || glCtx.isContextLost()) {
          try {
            glCtx.deleteSync(sync);
          } catch {
            // ignore on lost context
          }
          return;
        }
        const state = glCtx.getSyncParameter(sync, glCtx.SYNC_STATUS);
        if (state === glCtx.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          glCtx.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      if (renderer.getContext().isContextLost()) {
        setWebglFailed(true);
        return;
      }

      const delta = Math.min(0.1, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      const targetRig = getCameraRig(mode, fullWidthRef.current);
      const goalZoom = 1.0;

      goalCamPos.set(...targetRig.pos);
      goalCamTarget.set(...targetRig.target);

      const camAlpha = reducedMotion ? 1 : Math.min(1, delta * 5.0);
      curCamPos.lerp(goalCamPos, camAlpha);
      curCamTarget.lerp(goalCamTarget, camAlpha);

      let projDirty = false;
      if (Math.abs(targetRig.fov - curFov) > 0.01) {
        curFov += (targetRig.fov - curFov) * camAlpha;
        camera.fov = curFov;
        projDirty = true;
      } else if (camera.fov !== targetRig.fov) {
        curFov = targetRig.fov;
        camera.fov = targetRig.fov;
        projDirty = true;
      }
      if (Math.abs(goalZoom - curZoom) > 0.001) {
        curZoom += (goalZoom - curZoom) * camAlpha;
        camera.zoom = curZoom;
        projDirty = true;
      } else if (camera.zoom !== goalZoom) {
        curZoom = goalZoom;
        camera.zoom = goalZoom;
        projDirty = true;
      }
      if (projDirty) {
        camera.updateProjectionMatrix();
      }

      if (!reducedMotion) {
        camera.position.set(
          curCamPos.x + Math.sin(elapsed * 0.22) * targetRig.driftX,
          curCamPos.y + Math.cos(elapsed * 0.18) * targetRig.driftY,
          curCamPos.z
        );
      } else {
        camera.position.copy(curCamPos);
      }
      camera.lookAt(curCamTarget);

      const currentList = vesselsRef.current;
      for (let i = 0; i < handles.length; i++) {
        const h = handles[i];
        const vData = currentList.find((item) => item.id === h.vesselId);
        if (vData) {
          updateVessel3DVisuals(h, vData, mats, elapsed, delta, reducedMotion);
        }
      }

      const blinkOn = reducedMotion ? true : (elapsed * 1.9) % 1 < 0.55;
      for (let i = 0; i < utilityValveVisuals.length; i++) {
        const uv = utilityValveVisuals[i];
        const vData = currentList.find((item) => item.id === uv.vesselId);
        if (!vData) continue;

        const valveStates = resolveVesselUtilityStates(vData);
        const isOpen =
          uv.utility === 'steam' ? valveStates.steamOpen : valveStates.coolingOpen;

        // Vertical handle aligned with pipe = OPEN; Horizontal perpendicular bar = CLOSED
        uv.valveHandleGroup.rotation.z = isOpen ? Math.PI / 2 : 0;

        if (isOpen) {
          uv.statusIndicatorMat.color.setHex(0x10b981);
          uv.statusIndicatorMat.emissive.setHex(0x22d38a);
          uv.statusIndicatorMat.emissiveIntensity = 0.9;
        } else {
          uv.statusIndicatorMat.color.setHex(0x334155);
          uv.statusIndicatorMat.emissive.setHex(0x000000);
          uv.statusIndicatorMat.emissiveIntensity = 0;
        }

        if (uv.utility === 'steam') {
          if (isOpen) {
            if (blinkOn) {
              uv.postValvePipeMat.color.setHex(0xff3b3b);
              uv.postValvePipeMat.emissive.setHex(0xff1e1e);
              uv.postValvePipeMat.emissiveIntensity = 1.35;
            } else {
              uv.postValvePipeMat.color.setHex(0x6e1b1b);
              uv.postValvePipeMat.emissive.setHex(0x2a0707);
              uv.postValvePipeMat.emissiveIntensity = 0.08;
            }
          } else {
            uv.postValvePipeMat.color.setHex(0xc83535);
            uv.postValvePipeMat.emissive.setHex(0x000000);
            uv.postValvePipeMat.emissiveIntensity = 0;
          }
        } else {
          if (isOpen) {
            if (blinkOn) {
              uv.postValvePipeMat.color.setHex(0x38a8ff);
              uv.postValvePipeMat.emissive.setHex(0x0084ff);
              uv.postValvePipeMat.emissiveIntensity = 1.35;
            } else {
              uv.postValvePipeMat.color.setHex(0x143e68);
              uv.postValvePipeMat.emissive.setHex(0x061b30);
              uv.postValvePipeMat.emissiveIntensity = 0.08;
            }
          } else {
            uv.postValvePipeMat.color.setHex(0x226db4);
            uv.postValvePipeMat.emissive.setHex(0x000000);
            uv.postValvePipeMat.emissiveIntensity = 0;
          }
        }
      }

      renderer.render(scene, camera);

      for (let i = 0; i < worldAnchors.length; i++) {
        const anchor = worldAnchors[i];
        const el = labelRefs.current[anchor.vesselId];
        if (!el) continue;
        projVec.copy(anchor.pos).project(camera);
        const px = (projVec.x * 0.5 + 0.5) * viewWidth;
        const rawPy = (-projVec.y * 0.5 + 0.5) * viewHeight;
        // Clamp card anchor inside safe top viewport bounds so full card (ID, Product, RUN) never clips
        const minSafePy = mode === 'plant-overview-15' ? (el.offsetHeight || 0) + 6 : 0;
        const py = Math.max(minSafePy, rawPy);
        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.opacity = projVec.z <= 1 ? '1' : '0';
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      forceResizeRef.current = null;
      ro.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      handles.forEach((h) => h.dispose());
      stageGeos.forEach((g) => g.dispose());
      localPipeMats.forEach((m) => m.dispose());
      mats.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [mode, vesselIdsKey]);

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#DCE4EB] ${className}`}>
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Crisp Overhead Projected Vessel Tags (only when 3D canvas is active) */}
      {!webglFailed && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {vessels.map((vessel) => {
          const isOffline = !vessel.commOk;
          const isAlarm = vessel.commOk && vessel.status === 'alarm';
          const isRunning = vessel.commOk && vessel.runState === 'running' && !isAlarm;

          const accent = isOffline
            ? 'bg-[#737F8C]'
            : isAlarm
              ? 'bg-white'
              : isRunning
                ? 'bg-[#22997A]'
                : 'bg-[#94A3B8]';

          const cardChrome = isAlarm
            ? 'bg-[#B93838]/95 text-white border-[#FCA5A5] shadow-[0_3px_10px_rgba(185,56,56,0.3)]'
            : isOffline
              ? 'bg-[#4E5A65]/95 text-white border-white/25 shadow-sm'
              : isRunning
                ? 'bg-[#183B56]/95 text-white border-[#22997A]/80 shadow-sm'
                : 'bg-[#4A5866]/92 text-white/90 border-white/20 shadow-sm';

          if (mode === 'plant-overview-15') {
            return (
              <div
                key={vessel.id}
                ref={(el) => {
                  labelRefs.current[vessel.id] = el;
                }}
                style={{ opacity: 0, zIndex: isAlarm ? 20 : 10 }}
                className="absolute top-0 left-0"
              >
                <VesselLiquidCrystalHud vessel={vessel} alarms={alarms} />
              </div>
            );
          }

          return (
            <div
              key={vessel.id}
              ref={(el) => {
                labelRefs.current[vessel.id] = el;
              }}
              style={{ opacity: 0, zIndex: isAlarm ? 20 : 10 }}
              className={`absolute top-0 left-0 flex items-stretch border rounded-[3px] overflow-hidden ${cardChrome}`}
            >
              <span className={`w-1 shrink-0 ${accent}`} />
              <div className="flex items-center gap-1.5 px-2.5 py-[4px] whitespace-nowrap">
                <span className="font-mono-tabular text-[0.78rem] font-extrabold leading-none tracking-tight">
                  {vessel.tag}
                </span>
                <span
                  className={`text-[0.72rem] font-medium leading-none ${
                    isAlarm ? 'text-white' : 'text-white/88'
                  }`}
                >
                  {getVesselShortLabel(vessel)}
                </span>
                {isAlarm ? (
                  <span className="ml-0.5 px-1.5 py-[2px] rounded-[2px] bg-[#FFE4E4] text-[#B91C1C] text-[0.64rem] font-extrabold tracking-wider uppercase leading-none">
                    ALARM
                  </span>
                ) : isOffline ? (
                  <span className="ml-0.5 px-1.5 py-[2px] rounded-[2px] bg-black/25 text-white/95 text-[0.64rem] font-bold tracking-wider uppercase leading-none">
                    OFFLINE
                  </span>
                ) : isRunning ? (
                  <span className="ml-0.5 px-1.5 py-[2px] rounded-[2px] bg-[#22997A] text-white text-[0.64rem] font-bold tracking-wider uppercase leading-none">
                    RUNNING
                  </span>
                ) : (
                  <span className="ml-0.5 px-1.5 py-[2px] rounded-[2px] bg-[#334155] text-white/92 text-[0.64rem] font-bold tracking-wider uppercase leading-none">
                    STOPPED
                  </span>
                )}
              </div>
            </div>
          );
        })}
        </div>
      )}

      {webglFailed && (
        <div className="absolute inset-0 w-full h-full">
          <CleanroomFallback2D vessels={vessels} alarms={alarms} mode={mode} />
        </div>
      )}
    </div>
  );
};
