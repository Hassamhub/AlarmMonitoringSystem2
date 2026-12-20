import * as THREE from 'three';
import { VesselCategory } from '../data/thresholds';
import { VesselData } from '../data/vessels';
import { PlantMaterialLibrary } from './materials';

export const FIRST_FLOOR_SLAB_BOTTOM_Y = 1.98;
export const FIRST_FLOOR_DECK_Y = 2.14;

export interface Vessel3DHandle {
  vesselId: string;
  category: VesselCategory;
  root: THREE.Group;
  propellerShaftGroup: THREE.Group;
  couplingGroup: THREE.Group;
  liquidBodyMesh: THREE.Mesh;
  meniscusGroup: THREE.Group;
  liquidBodyMat: THREE.MeshStandardMaterial;
  meniscusMat: THREE.MeshStandardMaterial;
  liquidBaseY: number;
  liquidFullHeight: number;
  currentFillRatio: number;
  chamberMat: THREE.MeshStandardMaterial;
  motorStatusMat: THREE.MeshStandardMaterial;
  patliteGreen: THREE.MeshStandardMaterial;
  patliteAmber: THREE.MeshStandardMaterial;
  patliteRed: THREE.MeshStandardMaterial;
  floorHaloMaterial: THREE.MeshBasicMaterial;
  deckHaloMaterial: THREE.MeshBasicMaterial;
  alarmPadMaterial: THREE.MeshBasicMaterial;
  alarmFloorPad: THREE.Mesh;
  alarmDeckPad: THREE.Mesh;
  alarmCollarRing: THREE.Mesh;
  alarmRingMaterial: THREE.MeshStandardMaterial;
  alarmBeaconGlow: THREE.Mesh;
  alarmBeaconGlowMat: THREE.MeshBasicMaterial;
  beaconLight: THREE.PointLight | null;
  thermalBandMaterial: THREE.MeshStandardMaterial | null;
  pumpRotor: THREE.Group | null;
  topAnchorY: number;
  dispose: () => void;
}

const COLOR_GREEN_ON = new THREE.Color('#22997A');
const COLOR_RED_ON = new THREE.Color('#D63E3E');
const COLOR_OFF = new THREE.Color('#3C4854');
const COLOR_STOPPED_RING = new THREE.Color('#64748B');
const COLOR_OFFLINE = new THREE.Color('#737F8C');
const COLOR_HEAT = new THREE.Color('#D59A36');
const COLOR_COOL = new THREE.Color('#315F7D');
const COLOR_JACKET_NEUTRAL = new THREE.Color('#9AA8B5');
const COLOR_CHAMBER_LIT = new THREE.Color('#F3F8FC');
const COLOR_CHAMBER_LIT_EMISSIVE = new THREE.Color('#DCECF7');
const COLOR_CHAMBER_IDLE = new THREE.Color('#9BAAB7');

function buildDishedHeadProfile(
  radius: number,
  headHeight: number,
  isTop: boolean,
  collarHeight: number
): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  const arcSteps = 14;

  if (!isTop) {
    for (let i = 0; i <= arcSteps; i++) {
      const t = i / arcSteps;
      const angle = t * (Math.PI / 2);
      const r = Math.sin(angle) * radius;
      const y = -Math.cos(angle) * headHeight + headHeight;
      pts.push(new THREE.Vector2(r, y));
    }
    if (collarHeight > 0) {
      pts.push(new THREE.Vector2(radius, headHeight + collarHeight));
    }
  } else {
    if (collarHeight > 0) {
      pts.push(new THREE.Vector2(radius, 0));
      pts.push(new THREE.Vector2(radius, collarHeight));
    }
    for (let i = 0; i <= arcSteps; i++) {
      const t = i / arcSteps;
      const angle = t * (Math.PI / 2);
      const r = Math.cos(angle) * radius;
      const y = collarHeight + Math.sin(angle) * headHeight;
      pts.push(new THREE.Vector2(Math.max(0.14, r), y));
    }
    pts.push(new THREE.Vector2(0.14, collarHeight + headHeight + 0.04));
  }

  return pts;
}

/**
 * Contoured hydrofoil marine propeller blade lying in the horizontal XZ plane.
 */
function createHorizontalPropellerBladeGeometry(bladeRadius: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0.02, -0.02);
  shape.quadraticCurveTo(bladeRadius * 0.42, -0.062, bladeRadius * 0.84, -0.072);
  shape.quadraticCurveTo(bladeRadius * 1.04, -0.02, bladeRadius * 0.96, 0.042);
  shape.quadraticCurveTo(bladeRadius * 0.56, 0.078, 0.02, 0.022);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.rotateX(Math.PI / 2);
  return geo;
}

/**
 * Builds a well-proportioned two-story 316L stainless pharmaceutical vessel (~1.9:1 aspect ratio,
 * protruding ~3.5 ft above the First-Floor deck):
 * - Matching bright interior cutaway inspection windows in BOTH Ground Floor (lower half) and
 *   First Floor (upper half).
 * - Continuous central vertical agitator shaft carrying dual horizontal 3-blade marine
 *   propellers (lower propeller + upper propeller) spinning in sync.
 * - Translucent blue pharmaceutical liquid fill with animated wave meniscus when running.
 * Strictly excludes numeric tank level readouts or scales.
 */
export function buildPharmaceuticalVessel3D(
  vessel: VesselData,
  mats: PlantMaterialLibrary,
  options: { enablePointLight: boolean }
): Vessel3DHandle {
  const root = new THREE.Group();
  root.name = `vessel_${vessel.id}`;

  const geometries: THREE.BufferGeometry[] = [];
  const localMaterials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMaterials.push(m);
    return m;
  };

  const isStorage = vessel.category === 'storage';
  const isMfg = vessel.category === 'manufacturing';
  const isSugar = vessel.category === 'sugar';

  // Sturdy, non-stretched pharmaceutical vessel proportions (~1.9:1 height-to-width)
  const radius = isMfg ? 0.74 : isSugar ? 0.72 : isStorage ? 0.66 : 0.68;
  const headHeight = radius * 0.3;
  const shellOriginY = 0.38;
  const topTangentY = 3.0;
  const topDomeY = topTangentY + headHeight; // ~3.20 (~3.5 ft above FIRST_FLOOR_DECK_Y = 2.14)

  const lowWinBotY = shellOriginY + headHeight + 0.06; // ~0.65
  const lowWinTopY = FIRST_FLOOR_SLAB_BOTTOM_Y - 0.14; // 1.84
  const lowWinH = lowWinTopY - lowWinBotY;
  const lowWinMidY = (lowWinBotY + lowWinTopY) * 0.5;

  const upWinBotY = FIRST_FLOOR_DECK_Y + 0.14; // 2.28
  const upWinTopY = topTangentY - 0.08; // 2.92
  const upWinH = upWinTopY - upWinBotY;
  const upWinMidY = (upWinBotY + upWinTopY) * 0.5;

  const windowHalfAngle = 0.62; // Wide, clean front inspection window (~71 deg arc)
  const groundBodyMidY = (lowWinBotY + lowWinTopY) * 0.5;

  // 1. Ground Floor Contact Shadow & Status Floor Ring
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(radius * 2.9, radius * 2.9));
  const shadowPlane = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.008;
  root.add(shadowPlane);

  const floorHaloMaterial = trackMat(
    new THREE.MeshBasicMaterial({
      color: COLOR_GREEN_ON.clone(),
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
    })
  );
  const haloGeo = trackGeo(new THREE.RingGeometry(radius * 0.96, radius * 1.16, 48));
  const haloMesh = new THREE.Mesh(haloGeo, floorHaloMaterial);
  haloMesh.rotation.x = -Math.PI / 2;
  haloMesh.position.y = 0.014;
  root.add(haloMesh);

  // Translucent pulsing alert zone pads on BOTH Ground Floor & First Floor when in alarm/warning
  const alarmPadMaterial = trackMat(
    new THREE.MeshBasicMaterial({
      color: COLOR_RED_ON.clone(),
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const floorPadGeo = trackGeo(new THREE.CircleGeometry(radius * 1.32, 48));
  const alarmFloorPad = new THREE.Mesh(floorPadGeo, alarmPadMaterial);
  alarmFloorPad.rotation.x = -Math.PI / 2;
  alarmFloorPad.position.y = 0.011;
  alarmFloorPad.visible = false;
  root.add(alarmFloorPad);

  // 2. Ground Floor Stanchion Legs + Bottom Sanitary Flush Valve
  const legRadius = radius * 0.78;
  const legSpan = shellOriginY + headHeight * 0.58;
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.038, legSpan, 14));
  const padGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.088, 0.036, 14));

  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const lx = Math.cos(angle) * legRadius;
    const lz = Math.sin(angle) * legRadius;

    const leg = new THREE.Mesh(legGeo, mats.polishedChrome);
    leg.position.set(lx, legSpan / 2, lz);
    leg.castShadow = true;
    root.add(leg);

    const pad = new THREE.Mesh(padGeo, mats.darkMachinedSteel);
    pad.position.set(lx, 0.018, lz);
    root.add(pad);
  }

  const valveStemGeo = trackGeo(new THREE.CylinderGeometry(0.056, 0.056, 0.18, 16));
  const valveStem = new THREE.Mesh(valveStemGeo, mats.polishedChrome);
  valveStem.position.y = shellOriginY - 0.09;
  root.add(valveStem);

  const dischargeElbowGeo = trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.3, 14));
  const dischargePipe = new THREE.Mesh(dischargeElbowGeo, mats.pipeSteel);
  dischargePipe.rotation.z = Math.PI / 2;
  dischargePipe.position.set(0.15, shellOriginY - 0.17, 0);
  root.add(dischargePipe);

  const actuatorBodyGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 16));
  const bottomActuator = new THREE.Mesh(actuatorBodyGeo, mats.actuatorBlue);
  bottomActuator.position.set(-0.1, shellOriginY - 0.13, 0);
  bottomActuator.rotation.z = Math.PI / 2;
  root.add(bottomActuator);

  // 3. Outer 316L Stainless Shell (Bottom head + Ground window wrap + Waist band + Upper window wrap + Top dome)
  const lowerHeadProfile = buildDishedHeadProfile(
    radius,
    headHeight,
    false,
    lowWinBotY - (shellOriginY + headHeight)
  );
  const lowerHeadGeo = trackGeo(new THREE.LatheGeometry(lowerHeadProfile, 48));
  const lowerHead = new THREE.Mesh(lowerHeadGeo, mats.brushedSteel);
  lowerHead.position.y = shellOriginY;
  lowerHead.castShadow = true;
  lowerHead.receiveShadow = true;
  root.add(lowerHead);

  // Ground-Floor open-front cylindrical wrap
  const lowWrapGeo = trackGeo(
    new THREE.CylinderGeometry(
      radius,
      radius,
      lowWinH,
      44,
      1,
      false,
      windowHalfAngle,
      Math.PI * 2 - windowHalfAngle * 2
    )
  );
  const lowWrap = new THREE.Mesh(lowWrapGeo, mats.brushedSteel);
  lowWrap.position.y = lowWinMidY;
  lowWrap.castShadow = true;
  lowWrap.receiveShadow = true;
  root.add(lowWrap);

  // Solid Waist Belt spanning across the First-Floor slab penetration (y = 1.84..2.28)
  const waistH = upWinBotY - lowWinTopY;
  const waistGeo = trackGeo(new THREE.CylinderGeometry(radius, radius, waistH, 48));
  const waistMesh = new THREE.Mesh(waistGeo, mats.brushedSteel);
  waistMesh.position.y = (lowWinTopY + upWinBotY) * 0.5;
  waistMesh.castShadow = true;
  waistMesh.receiveShadow = true;
  root.add(waistMesh);

  // First-Floor open-front cylindrical wrap (mirrors the lower half inspection opening!)
  const upWrapGeo = trackGeo(
    new THREE.CylinderGeometry(
      radius,
      radius,
      upWinH,
      44,
      1,
      false,
      windowHalfAngle,
      Math.PI * 2 - windowHalfAngle * 2
    )
  );
  const upWrap = new THREE.Mesh(upWrapGeo, mats.brushedSteel);
  upWrap.position.y = upWinMidY;
  upWrap.castShadow = true;
  upWrap.receiveShadow = true;
  root.add(upWrap);

  // Top ASME Dished Head Dome
  const topDomeProfile = buildDishedHeadProfile(
    radius,
    headHeight,
    true,
    topTangentY - upWinTopY
  );
  const topDomeGeo = trackGeo(new THREE.LatheGeometry(topDomeProfile, 48));
  const topDome = new THREE.Mesh(topDomeGeo, mats.brushedSteel);
  topDome.position.y = upWinTopY;
  topDome.castShadow = true;
  topDome.receiveShadow = true;
  root.add(topDome);

  // 4. Clean Bright Sanitary Interior Liner (matches reference white/silver internal chamber)
  const chamberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#F3F7FA'),
      emissive: new THREE.Color('#E8F1F7'),
      emissiveIntensity: 0.22,
      metalness: 0.12,
      roughness: 0.45,
      side: THREE.BackSide,
    })
  );
  const interiorHeight = upWinTopY - lowWinBotY + 0.12;
  const chamberGeo = trackGeo(
    new THREE.CylinderGeometry(radius * 0.91, radius * 0.91, interiorHeight, 32, 1, false)
  );
  const chamber = new THREE.Mesh(chamberGeo, chamberMat);
  chamber.position.y = (lowWinBotY + upWinTopY) * 0.5;
  root.add(chamber);

  const chamberFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#E2ECF3'),
      metalness: 0.2,
      roughness: 0.45,
    })
  );
  const chamberFloorGeo = trackGeo(new THREE.CircleGeometry(radius * 0.91, 28));
  const chamberFloor = new THREE.Mesh(chamberFloorGeo, chamberFloorMat);
  chamberFloor.rotation.x = -Math.PI / 2;
  chamberFloor.position.y = lowWinBotY - 0.03;
  root.add(chamberFloor);

  // 5. Continuous Vertical Agitator Shaft + Dual Moving Marine Propellers (Lower Half + Upper Half)
  const propellerShaftGroup = new THREE.Group();
  root.add(propellerShaftGroup);

  const shaftTopY = upWinTopY + 0.08;
  const shaftBotY = lowWinBotY + 0.1;
  const shaftLen = shaftTopY - shaftBotY;
  const shaftGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.03, shaftLen, 16));
  const mainShaft = new THREE.Mesh(shaftGeo, mats.darkMachinedSteel);
  mainShaft.position.y = (shaftTopY + shaftBotY) * 0.5;
  propellerShaftGroup.add(mainShaft);

  const addHorizontalPropeller = (propY: number, bladeScale: number) => {
    const hubGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.062, 0.11, 18));
    const propHub = new THREE.Mesh(hubGeo, mats.darkMachinedSteel);
    propHub.position.y = propY;
    propellerShaftGroup.add(propHub);

    const bladeLen = radius * bladeScale;
    const propBladeGeo = trackGeo(createHorizontalPropellerBladeGeometry(bladeLen));
    for (let b = 0; b < 3; b++) {
      const carrier = new THREE.Group();
      carrier.position.y = propY;
      carrier.rotation.y = (b * Math.PI * 2) / 3;

      const blade = new THREE.Mesh(propBladeGeo, mats.darkMachinedSteel);
      blade.position.set(0.035, 0, 0);
      blade.rotation.x = 0.44;
      carrier.add(blade);
      propellerShaftGroup.add(carrier);
    }
  };

  // Lower-half moving marine propeller
  addHorizontalPropeller(lowWinBotY + 0.28, 0.62);
  // Upper-half moving marine propeller (so First-Floor upper half matches lower half!)
  addHorizontalPropeller(upWinBotY + 0.24, 0.54);

  // 6. Translucent Pharmaceutical Liquid Column + Animated Meniscus Band (matches attached image)
  const liquidBaseY = lowWinBotY - 0.03;
  const liquidFullHeight = upWinTopY - 0.16 - liquidBaseY; // fills through lower half up into upper half!

  const liquidBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#77AFCF'),
      emissive: new THREE.Color('#4B8EB5'),
      emissiveIntensity: 0.12,
      roughness: 0.22,
      metalness: 0.05,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    })
  );
  const liquidGeo = trackGeo(
    new THREE.CylinderGeometry(radius * 0.89, radius * 0.89, 1.0, 32, 1, false)
  );
  liquidGeo.translate(0, 0.5, 0); // anchor bottom at y = 0 so scale.y grows upward cleanly
  const liquidBodyMesh = new THREE.Mesh(liquidGeo, liquidBodyMat);
  liquidBodyMesh.position.y = liquidBaseY;
  liquidBodyMesh.renderOrder = 2;
  root.add(liquidBodyMesh);

  // Darker wavy top meniscus band (mirrors attached reference wave band)
  const meniscusGroup = new THREE.Group();
  meniscusGroup.position.y = liquidBaseY + liquidFullHeight;
  root.add(meniscusGroup);

  const meniscusMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#4A8CB2'),
      emissive: new THREE.Color('#357296'),
      emissiveIntensity: 0.15,
      roughness: 0.18,
      metalness: 0.08,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    })
  );
  const meniscusRimGeo = trackGeo(
    new THREE.CylinderGeometry(radius * 0.895, radius * 0.895, 0.068, 32, 1, false)
  );
  const meniscusRim = new THREE.Mesh(meniscusRimGeo, meniscusMat);
  meniscusRim.renderOrder = 3;
  meniscusGroup.add(meniscusRim);

  // 7. Tempered Borosilicate Inspection Windows + Polished Stainless Mullions (Lower + Upper)
  const addWindowFrame = (winMidY: number, winBotY: number, winTopY: number, winH: number) => {
    const winWidth = Math.sin(windowHalfAngle) * radius * 2;
    const winZ = Math.cos(windowHalfAngle) * radius + 0.015;

    const glassGeo = trackGeo(
      new THREE.CylinderGeometry(
        radius + 0.008,
        radius + 0.008,
        winH - 0.03,
        24,
        1,
        true,
        -windowHalfAngle + 0.03,
        (windowHalfAngle - 0.03) * 2
      )
    );
    const glassPane = new THREE.Mesh(glassGeo, mats.sightGlass);
    glassPane.position.y = winMidY;
    glassPane.renderOrder = 5;
    root.add(glassPane);

    const postGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, winH + 0.02, 12));
    const leftPost = new THREE.Mesh(postGeo, mats.polishedChrome);
    leftPost.position.set(-winWidth * 0.5, winMidY, winZ - 0.01);
    const rightPost = new THREE.Mesh(postGeo, mats.polishedChrome);
    rightPost.position.set(winWidth * 0.5, winMidY, winZ - 0.01);
    root.add(leftPost, rightPost);

    const rimArcGeo = trackGeo(
      new THREE.TorusGeometry(radius + 0.01, 0.018, 10, 26, windowHalfAngle * 2)
    );
    const topArc = new THREE.Mesh(rimArcGeo, mats.polishedChrome);
    topArc.rotation.x = Math.PI / 2;
    topArc.rotation.z = Math.PI / 2 - windowHalfAngle;
    topArc.position.y = winTopY;

    const botArc = new THREE.Mesh(rimArcGeo, mats.polishedChrome);
    botArc.rotation.x = Math.PI / 2;
    botArc.rotation.z = Math.PI / 2 - windowHalfAngle;
    botArc.position.y = winBotY;
    root.add(topArc, botArc);
  };

  addWindowFrame(lowWinMidY, lowWinBotY, lowWinTopY, lowWinH);
  addWindowFrame(upWinMidY, upWinBotY, upWinTopY, upWinH);

  // Weld Seam Rings
  const weldRingGeo = trackGeo(new THREE.TorusGeometry(radius + 0.008, 0.012, 10, 48));
  const botWeld = new THREE.Mesh(weldRingGeo, mats.polishedChrome);
  botWeld.rotation.x = Math.PI / 2;
  botWeld.position.y = shellOriginY + headHeight;
  root.add(botWeld);

  const topWeld = new THREE.Mesh(weldRingGeo, mats.polishedChrome);
  topWeld.rotation.x = Math.PI / 2;
  topWeld.position.y = topTangentY;
  root.add(topWeld);

  // 8. First-Floor Deck Penetration Collar, Gusset Lugs & Status Ring (y = 2.14)
  const deckCollarGeo = trackGeo(
    new THREE.CylinderGeometry(radius + 0.095, radius + 0.095, 0.048, 44)
  );
  const deckCollar = new THREE.Mesh(deckCollarGeo, mats.polishedChrome);
  deckCollar.position.y = FIRST_FLOOR_DECK_Y + 0.024;
  deckCollar.receiveShadow = true;
  root.add(deckCollar);

  const lugGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.13, 0.052));
  for (let i = 0; i < 4; i++) {
    const la = (i * Math.PI) / 2 + Math.PI / 4;
    const lug = new THREE.Mesh(lugGeo, mats.darkMachinedSteel);
    lug.position.set(
      Math.cos(la) * (radius + 0.038),
      FIRST_FLOOR_DECK_Y + 0.09,
      Math.sin(la) * (radius + 0.038)
    );
    lug.rotation.y = -la;
    root.add(lug);
  }

  const deckHaloMaterial = trackMat(
    new THREE.MeshBasicMaterial({
      color: COLOR_GREEN_ON.clone(),
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    })
  );
  const deckHaloGeo = trackGeo(new THREE.RingGeometry(radius + 0.1, radius + 0.23, 48));
  const deckHaloMesh = new THREE.Mesh(deckHaloGeo, deckHaloMaterial);
  deckHaloMesh.rotation.x = -Math.PI / 2;
  deckHaloMesh.position.y = FIRST_FLOOR_DECK_Y + 0.014;
  root.add(deckHaloMesh);

  const deckPadGeo = trackGeo(new THREE.RingGeometry(radius + 0.06, radius + 0.38, 48));
  const alarmDeckPad = new THREE.Mesh(deckPadGeo, alarmPadMaterial);
  alarmDeckPad.rotation.x = -Math.PI / 2;
  alarmDeckPad.position.y = FIRST_FLOOR_DECK_Y + 0.012;
  alarmDeckPad.visible = false;
  root.add(alarmDeckPad);

  // Glowing 3D collar rim torus highlight visible from all angles on First Floor
  const alarmRingMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: COLOR_RED_ON.clone(),
      emissive: COLOR_RED_ON.clone(),
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  const alarmCollarGeo = trackGeo(new THREE.TorusGeometry(radius + 0.105, 0.024, 12, 48));
  const alarmCollarRing = new THREE.Mesh(alarmCollarGeo, alarmRingMaterial);
  alarmCollarRing.rotation.x = Math.PI / 2;
  alarmCollarRing.position.y = FIRST_FLOOR_DECK_Y + 0.056;
  alarmCollarRing.visible = false;
  root.add(alarmCollarRing);

  // 9. Ground-Floor Thermal Dimple Jacket Bands & Jacket Control Valve (Mfg, Service, Sugar)
  let thermalBandMaterial: THREE.MeshStandardMaterial | null = null;
  if (!isStorage) {
    thermalBandMaterial = trackMat(
      new THREE.MeshStandardMaterial({
        color: COLOR_JACKET_NEUTRAL.clone(),
        emissive: new THREE.Color('#000000'),
        emissiveIntensity: 0.28,
        metalness: 0.72,
        roughness: 0.24,
      })
    );
    const jBeadGeo = trackGeo(new THREE.TorusGeometry(radius + 0.024, 0.02, 12, 44));
    const topBead = new THREE.Mesh(jBeadGeo, thermalBandMaterial);
    topBead.rotation.x = Math.PI / 2;
    topBead.position.y = lowWinTopY + 0.05;
    root.add(topBead);

    const botBead = new THREE.Mesh(jBeadGeo, thermalBandMaterial);
    botBead.rotation.x = Math.PI / 2;
    botBead.position.y = lowWinBotY - 0.03;
    root.add(botBead);

    const stubGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.18, 14));
    const stub = new THREE.Mesh(stubGeo, mats.pipeSteel);
    stub.rotation.z = Math.PI / 2;
    stub.position.set(-radius - 0.08, groundBodyMidY - 0.26, 0.04);
    root.add(stub);

    const actCylGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.11, 16));
    const actCyl = new THREE.Mesh(actCylGeo, mats.actuatorBlue);
    actCyl.position.set(-radius - 0.14, groundBodyMidY - 0.16, 0.04);
    root.add(actCyl);
  }

  // 10. Top Dome Details: Tri-Clamp Process Ports, Coupling Lantern, Washdown Drive Motor & Patlite
  const portNeckGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.072, 0.11, 18));
  const portFlangeGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.025, 18));
  for (const px of [-radius * 0.45, radius * 0.45]) {
    const pNeck = new THREE.Mesh(portNeckGeo, mats.polishedChrome);
    pNeck.position.set(px, topDomeY - headHeight * 0.25, 0);
    const pFlange = new THREE.Mesh(portFlangeGeo, mats.darkMachinedSteel);
    pFlange.position.set(px, topDomeY - headHeight * 0.25 + 0.06, 0);
    root.add(pNeck, pFlange);
  }

  const sealGeo = trackGeo(new THREE.CylinderGeometry(0.135, 0.165, 0.09, 22));
  const seal = new THREE.Mesh(sealGeo, mats.polishedChrome);
  seal.position.y = topDomeY + 0.045;
  root.add(seal);

  const strutGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.13, 10));
  for (let s = 0; s < 3; s++) {
    const sa = (s * Math.PI * 2) / 3 + 0.45;
    const strut = new THREE.Mesh(strutGeo, mats.darkMachinedSteel);
    strut.position.set(Math.cos(sa) * 0.105, topDomeY + 0.15, Math.sin(sa) * 0.105);
    root.add(strut);
  }

  const couplingGroup = new THREE.Group();
  couplingGroup.position.y = topDomeY + 0.15;
  root.add(couplingGroup);

  const coupCoreGeo = trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.11, 18));
  const coupCore = new THREE.Mesh(coupCoreGeo, mats.polishedChrome);
  couplingGroup.add(coupCore);

  const collarRingGeo = trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.04, 18));
  const collarRing = new THREE.Mesh(collarRingGeo, mats.motorEnamel);
  couplingGroup.add(collarRing);

  const indexLugGeo = trackGeo(new THREE.BoxGeometry(0.15, 0.036, 0.02));
  const indexLug = new THREE.Mesh(indexLugGeo, mats.polishedChrome);
  couplingGroup.add(indexLug);

  const gearboxGeo = trackGeo(new THREE.CylinderGeometry(0.155, 0.138, 0.16, 22));
  const gearbox = new THREE.Mesh(gearboxGeo, mats.darkMachinedSteel);
  gearbox.position.y = topDomeY + 0.295;
  gearbox.castShadow = true;
  root.add(gearbox);

  const motorGeo = trackGeo(new THREE.CylinderGeometry(0.165, 0.165, 0.28, 24));
  const motor = new THREE.Mesh(motorGeo, mats.motorEnamel);
  motor.position.y = topDomeY + 0.515;
  motor.castShadow = true;
  root.add(motor);

  const motorFlangeGeo = trackGeo(new THREE.CylinderGeometry(0.172, 0.172, 0.026, 24));
  const motorBotCap = new THREE.Mesh(motorFlangeGeo, mats.polishedChrome);
  motorBotCap.position.y = topDomeY + 0.38;
  const motorTopCap = new THREE.Mesh(motorFlangeGeo, mats.polishedChrome);
  motorTopCap.position.y = topDomeY + 0.65;
  root.add(motorBotCap, motorTopCap);

  const motorDomeGeo = trackGeo(
    new THREE.SphereGeometry(0.165, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2)
  );
  const motorDome = new THREE.Mesh(motorDomeGeo, mats.motorEnamel);
  motorDome.scale.set(1, 0.4, 1);
  motorDome.position.y = topDomeY + 0.662;
  root.add(motorDome);

  // Machine-Mounted Illuminated Status Collar Ring & Front Pilot Lamp (Green = Running, Red = Alarm, Off = Stopped)
  const motorStatusMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: COLOR_OFF.clone(),
      emissive: COLOR_OFF.clone(),
      emissiveIntensity: 0.1,
      roughness: 0.2,
    })
  );
  const statusRingGeo = trackGeo(new THREE.TorusGeometry(0.175, 0.018, 12, 28));
  const statusRing = new THREE.Mesh(statusRingGeo, motorStatusMat);
  statusRing.rotation.x = Math.PI / 2;
  statusRing.position.y = topDomeY + 0.405;
  root.add(statusRing);

  const pilotLampGeo = trackGeo(new THREE.SphereGeometry(0.036, 14, 12));
  const pilotLamp = new THREE.Mesh(pilotLampGeo, motorStatusMat);
  pilotLamp.position.set(0, topDomeY + 0.53, 0.162);
  root.add(pilotLamp);

  // Patlite 3-Tier Stack-Light Tower
  const mastGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 12));
  const mast = new THREE.Mesh(mastGeo, mats.polishedChrome);
  mast.position.set(-0.24, topDomeY + 0.44, 0);
  root.add(mast);

  const patliteGreen = trackMat(
    new THREE.MeshStandardMaterial({
      color: COLOR_OFF.clone(),
      emissive: COLOR_OFF.clone(),
      emissiveIntensity: 0.2,
      roughness: 0.18,
    })
  );
  const patliteAmber = trackMat(
    new THREE.MeshStandardMaterial({
      color: COLOR_OFF.clone(),
      emissive: COLOR_OFF.clone(),
      emissiveIntensity: 0.2,
      roughness: 0.18,
    })
  );
  const patliteRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: COLOR_OFF.clone(),
      emissive: COLOR_OFF.clone(),
      emissiveIntensity: 0.2,
      roughness: 0.18,
    })
  );

  const tierGeo = trackGeo(new THREE.CylinderGeometry(0.056, 0.056, 0.075, 18));
  const spacerGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.013, 18));

  const tierGreen = new THREE.Mesh(tierGeo, patliteGreen);
  tierGreen.position.set(-0.24, topDomeY + 0.62, 0);
  root.add(tierGreen);

  const sp1 = new THREE.Mesh(spacerGeo, mats.darkMachinedSteel);
  sp1.position.set(-0.24, topDomeY + 0.663, 0);
  root.add(sp1);

  const tierAmber = new THREE.Mesh(tierGeo, patliteAmber);
  tierAmber.position.set(-0.24, topDomeY + 0.706, 0);
  root.add(tierAmber);

  const sp2 = new THREE.Mesh(spacerGeo, mats.darkMachinedSteel);
  sp2.position.set(-0.24, topDomeY + 0.749, 0);
  root.add(sp2);

  const tierRed = new THREE.Mesh(tierGeo, patliteRed);
  tierRed.position.set(-0.24, topDomeY + 0.792, 0);
  root.add(tierRed);

  const capGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.018, 18));
  const stackCap = new THREE.Mesh(capGeo, mats.darkMachinedSteel);
  stackCap.position.set(-0.24, topDomeY + 0.838, 0);
  root.add(stackCap);

  // Pulsing crimson beacon halo sphere around red Patlite tier during active alarm
  const alarmBeaconGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#E84545'),
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  const glowSphereGeo = trackGeo(new THREE.SphereGeometry(0.15, 18, 14));
  const alarmBeaconGlow = new THREE.Mesh(glowSphereGeo, alarmBeaconGlowMat);
  alarmBeaconGlow.position.set(-0.24, topDomeY + 0.792, 0);
  alarmBeaconGlow.visible = false;
  root.add(alarmBeaconGlow);

  let beaconLight: THREE.PointLight | null = null;
  if (options.enablePointLight) {
    beaconLight = new THREE.PointLight('#287A68', 0.35, 4.2, 1.5);
    beaconLight.position.set(-0.24, topDomeY + 0.82, 0.22);
    root.add(beaconLight);
  }

  // Sugar Vessel Ground-Floor Recirculation Loop & Centrifugal Pump
  let pumpRotor: THREE.Group | null = null;
  if (isSugar) {
    const loopCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(radius - 0.04, lowWinBotY + 0.06, 0),
      new THREE.Vector3(radius + 0.3, lowWinBotY + 0.06, 0),
      new THREE.Vector3(radius + 0.3, lowWinTopY - 0.08, 0),
      new THREE.Vector3(radius - 0.04, lowWinTopY - 0.08, 0),
    ]);
    const loopGeo = trackGeo(new THREE.TubeGeometry(loopCurve, 28, 0.044, 14, false));
    const loopPipe = new THREE.Mesh(loopGeo, mats.pipeSteel);
    loopPipe.castShadow = true;
    root.add(loopPipe);

    const pumpHousingGeo = trackGeo(new THREE.CylinderGeometry(0.135, 0.135, 0.11, 20));
    const pumpHousing = new THREE.Mesh(pumpHousingGeo, mats.motorEnamel);
    pumpHousing.rotation.x = Math.PI / 2;
    pumpHousing.position.set(radius + 0.3, groundBodyMidY, 0);
    root.add(pumpHousing);

    pumpRotor = new THREE.Group();
    pumpRotor.position.set(radius + 0.3, groundBodyMidY, 0.075);
    const rotorBarGeo = trackGeo(new THREE.BoxGeometry(0.15, 0.026, 0.016));
    const bar1 = new THREE.Mesh(rotorBarGeo, mats.polishedChrome);
    const bar2 = new THREE.Mesh(rotorBarGeo, mats.polishedChrome);
    bar2.rotation.z = Math.PI / 2;
    pumpRotor.add(bar1, bar2);
    root.add(pumpRotor);
  }

  const initialRatio = vessel.commOk && vessel.runState === 'running' ? 1.0 : 0.22;
  liquidBodyMesh.scale.y = liquidFullHeight * initialRatio;
  meniscusGroup.position.y = liquidBaseY + liquidFullHeight * initialRatio;

  return {
    vesselId: vessel.id,
    category: vessel.category,
    root,
    propellerShaftGroup,
    couplingGroup,
    liquidBodyMesh,
    meniscusGroup,
    liquidBodyMat,
    meniscusMat,
    liquidBaseY,
    liquidFullHeight,
    currentFillRatio: initialRatio,
    chamberMat,
    motorStatusMat,
    patliteGreen,
    patliteAmber,
    patliteRed,
    floorHaloMaterial,
    deckHaloMaterial,
    alarmPadMaterial,
    alarmFloorPad,
    alarmDeckPad,
    alarmCollarRing,
    alarmRingMaterial,
    alarmBeaconGlow,
    alarmBeaconGlowMat,
    beaconLight,
    thermalBandMaterial,
    pumpRotor,
    topAnchorY: topDomeY + 1.06,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      localMaterials.forEach((m) => m.dispose());
    },
  };
}

export function updateVessel3DVisuals(
  handle: Vessel3DHandle,
  vessel: VesselData,
  _mats: PlantMaterialLibrary,
  elapsedSec: number,
  deltaSec: number,
  reducedMotion: boolean
) {
  const isRunning = vessel.commOk && vessel.runState === 'running';

  // Smoothly fill liquid column when running, settle low when idle
  const targetRatio = !vessel.commOk ? 0.16 : isRunning ? 1.0 : 0.2;
  const lerpAlpha = Math.min(1, deltaSec * 2.5);
  handle.currentFillRatio += (targetRatio - handle.currentFillRatio) * lerpAlpha;
  const filledH = handle.liquidFullHeight * handle.currentFillRatio;

  handle.liquidBodyMesh.scale.y = Math.max(0.05, filledH);
  handle.meniscusGroup.position.y = handle.liquidBaseY + filledH;

  if (isRunning && !reducedMotion) {
    const rpm = vessel.rpm ?? 40;
    const radPerSec = Math.min(10.0, Math.max(1.5, (rpm / 60) * 3.4));
    // Vertical agitator shaft + BOTH upper & lower marine propellers spin in sync around Y
    handle.propellerShaftGroup.rotation.y += radPerSec * deltaSec;
    handle.couplingGroup.rotation.y += radPerSec * deltaSec;

    // Gentle fluid meniscus agitation wave
    handle.meniscusGroup.rotation.z = Math.sin(elapsedSec * 3.1) * 0.032;
    handle.meniscusGroup.rotation.x = Math.cos(elapsedSec * 2.4) * 0.024;
    handle.liquidBodyMat.opacity = 0.48 + 0.04 * Math.sin(elapsedSec * 2.2);

    if (handle.pumpRotor) {
      handle.pumpRotor.rotation.z -= radPerSec * 1.4 * deltaSec;
    }
  } else {
    handle.meniscusGroup.rotation.z = 0;
    handle.meniscusGroup.rotation.x = 0;
    handle.liquidBodyMat.opacity = vessel.commOk ? 0.34 : 0.22;
  }

  if (handle.thermalBandMaterial) {
    if (!vessel.commOk || vessel.thermalState === 'off') {
      handle.thermalBandMaterial.color.copy(COLOR_JACKET_NEUTRAL);
      handle.thermalBandMaterial.emissive.setHex(0x000000);
      handle.thermalBandMaterial.emissiveIntensity = 0;
    } else if (vessel.thermalState === 'heating') {
      handle.thermalBandMaterial.color.copy(COLOR_HEAT);
      handle.thermalBandMaterial.emissive.copy(COLOR_HEAT);
      handle.thermalBandMaterial.emissiveIntensity = reducedMotion
        ? 0.45
        : 0.32 + 0.18 * Math.sin(elapsedSec * 2.4);
    } else if (vessel.thermalState === 'cooling') {
      handle.thermalBandMaterial.color.copy(COLOR_COOL);
      handle.thermalBandMaterial.emissive.copy(COLOR_COOL);
      handle.thermalBandMaterial.emissiveIntensity = reducedMotion
        ? 0.35
        : 0.24 + 0.14 * Math.sin(elapsedSec * 2.0);
    } else {
      handle.thermalBandMaterial.color.copy(COLOR_GREEN_ON);
      handle.thermalBandMaterial.emissive.copy(COLOR_GREEN_ON);
      handle.thermalBandMaterial.emissiveIntensity = 0.2;
    }
  }

  const isAlarm = vessel.commOk && vessel.status === 'alarm';

  // Interior Chamber Illumination: Bright backlit interior when RUNNING, visibly darkened when STOPPED
  if (isRunning) {
    handle.chamberMat.color.copy(COLOR_CHAMBER_LIT);
    handle.chamberMat.emissive.copy(COLOR_CHAMBER_LIT_EMISSIVE);
    handle.chamberMat.emissiveIntensity = 0.34;
  } else {
    handle.chamberMat.color.copy(COLOR_CHAMBER_IDLE);
    handle.chamberMat.emissive.setHex(0x000000);
    handle.chamberMat.emissiveIntensity = 0.0;
  }

  const setTier = (
    mat: THREE.MeshStandardMaterial,
    active: boolean,
    color: THREE.Color,
    intensity: number
  ) => {
    if (active) {
      mat.color.copy(color);
      mat.emissive.copy(color);
      mat.emissiveIntensity = intensity;
    } else {
      mat.color.copy(COLOR_OFF);
      mat.emissive.copy(COLOR_OFF);
      mat.emissiveIntensity = 0.06;
    }
  };

  const redPulse =
    isAlarm && !reducedMotion
      ? 0.9 + 1.2 * (0.5 + 0.5 * Math.sin(elapsedSec * 5.2))
      : 1.5;

  // Strictly Binary Green (Running Good) vs Red (Alarm) vs Dark/Off (Stopped)
  setTier(handle.patliteRed, isAlarm, COLOR_RED_ON, redPulse);
  setTier(handle.patliteAmber, false, COLOR_OFF, 0.06);
  setTier(handle.patliteGreen, isRunning && !isAlarm, COLOR_GREEN_ON, 1.45);

  if (isAlarm) {
    handle.motorStatusMat.color.copy(COLOR_RED_ON);
    handle.motorStatusMat.emissive.copy(COLOR_RED_ON);
    handle.motorStatusMat.emissiveIntensity = redPulse;
  } else if (isRunning) {
    handle.motorStatusMat.color.copy(COLOR_GREEN_ON);
    handle.motorStatusMat.emissive.copy(COLOR_GREEN_ON);
    handle.motorStatusMat.emissiveIntensity = 1.45;
  } else {
    handle.motorStatusMat.color.copy(COLOR_OFF);
    handle.motorStatusMat.emissive.setHex(0x000000);
    handle.motorStatusMat.emissiveIntensity = 0.0;
  }

  const haloColor = !vessel.commOk
    ? COLOR_OFFLINE
    : isAlarm
      ? COLOR_RED_ON
      : isRunning
        ? COLOR_GREEN_ON
        : COLOR_STOPPED_RING;

  const haloOpacity = isAlarm
    ? 0.8 + 0.2 * Math.sin(elapsedSec * 5.2)
    : isRunning
      ? 0.88
      : 0.34;

  handle.floorHaloMaterial.color.copy(haloColor);
  handle.floorHaloMaterial.opacity = haloOpacity;
  handle.deckHaloMaterial.color.copy(haloColor);
  handle.deckHaloMaterial.opacity = haloOpacity;

  // Floor & Deck Zone Pads: Subtle solid green glow when running normally, pulsing red when in alarm, hidden when stopped
  const showPad = isAlarm || (isRunning && vessel.commOk);
  handle.alarmFloorPad.visible = showPad;
  handle.alarmDeckPad.visible = showPad;
  handle.alarmCollarRing.visible = isAlarm || isRunning;
  handle.alarmBeaconGlow.visible = isAlarm;

  if (isAlarm) {
    const pulse = reducedMotion ? 0.8 : 0.5 + 0.5 * Math.sin(elapsedSec * 5.2);
    handle.alarmPadMaterial.color.copy(COLOR_RED_ON);
    handle.alarmPadMaterial.opacity = 0.2 + 0.24 * pulse;
    handle.alarmRingMaterial.color.copy(COLOR_RED_ON);
    handle.alarmRingMaterial.emissive.copy(COLOR_RED_ON);
    handle.alarmRingMaterial.emissiveIntensity = 1.1 + 1.5 * pulse;
    handle.alarmBeaconGlowMat.opacity = 0.28 + 0.38 * pulse;
    const gScale = 0.9 + 0.45 * pulse;
    handle.alarmBeaconGlow.scale.setScalar(gScale);
  } else if (isRunning) {
    handle.alarmPadMaterial.color.copy(COLOR_GREEN_ON);
    handle.alarmPadMaterial.opacity = 0.14;
    handle.alarmRingMaterial.color.copy(COLOR_GREEN_ON);
    handle.alarmRingMaterial.emissive.copy(COLOR_GREEN_ON);
    handle.alarmRingMaterial.emissiveIntensity = 0.65;
  }

  if (handle.beaconLight) {
    handle.beaconLight.color.copy(haloColor);
    handle.beaconLight.intensity = isAlarm ? redPulse * 2.6 : isRunning ? 0.45 : 0.02;
  }
}
