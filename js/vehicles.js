import * as THREE from 'three';

const ROAD_Y = 0.02;
const LANE_MIN_S = -56;
const LANE_MAX_S = 56;
const LANE_LENGTH = LANE_MAX_S - LANE_MIN_S; // 112 units spanning tunnel-to-tunnel
const TUNNEL_HIDE_S = 54.5; // Completely hidden inside the 49..65 highway tunnels
const STOP_LINE_S = -5.1; // Right before the zebra crosswalks & stop lines at +/-5.0

// Right-hand driving lane definitions matching environment.js (roadWidth = 8, lanes at +/-2)
const LANE_CONFIGS = {
  SOUTH: {
    direction: 'SOUTH',
    axis: 'NS',
    rotationY: 0,
    toWorld: (s) => ({ x: -2, z: s }),
  },
  NORTH: {
    direction: 'NORTH',
    axis: 'NS',
    rotationY: Math.PI,
    toWorld: (s) => ({ x: 2, z: -s }),
  },
  EAST: {
    direction: 'EAST',
    axis: 'EW',
    rotationY: Math.PI / 2,
    toWorld: (s) => ({ x: s, z: 2 }),
  },
  WEST: {
    direction: 'WEST',
    axis: 'EW',
    rotationY: -Math.PI / 2,
    toWorld: (s) => ({ x: -s, z: -2 }),
  },
};

const VEHICLE_PRESETS = [
  // Southbound lane (x = -2, moving +Z)
  { type: 'bus', direction: 'SOUTH', s: -44, color: 0xf59e0b, maxSpeed: 6.0 },
  { type: 'car', direction: 'SOUTH', s: -24, color: 0xef4444, maxSpeed: 8.6 },
  { type: 'car', direction: 'SOUTH', s: -12, color: 0x6366f1, maxSpeed: 8.1 },
  { type: 'car', direction: 'SOUTH', s: 16, color: 0x3b82f6, maxSpeed: 8.2 },

  // Northbound lane (x = +2, moving -Z)
  { type: 'car', direction: 'NORTH', s: -46, color: 0x10b981, maxSpeed: 8.4 },
  { type: 'bus', direction: 'NORTH', s: -22, color: 0x0ea5e9, maxSpeed: 5.8 },
  { type: 'car', direction: 'NORTH', s: 18, color: 0xeab308, maxSpeed: 8.8 },
  { type: 'car', direction: 'NORTH', s: 36, color: 0x22d3ee, maxSpeed: 8.3 },

  // Eastbound lane (z = +2, moving +X)
  { type: 'car', direction: 'EAST', s: -42, color: 0x8b5cf6, maxSpeed: 8.5 },
  { type: 'car', direction: 'EAST', s: -18, color: 0xf97316, maxSpeed: 8.0 },
  { type: 'bus', direction: 'EAST', s: 18, color: 0xdc2626, maxSpeed: 6.1 },
  { type: 'car', direction: 'EAST', s: 38, color: 0x84cc16, maxSpeed: 8.4 },

  // Westbound lane (z = -2, moving -X)
  { type: 'bus', direction: 'WEST', s: -45, color: 0x14b8a6, maxSpeed: 5.9 },
  { type: 'car', direction: 'WEST', s: -20, color: 0xe2e8f0, maxSpeed: 8.7 },
  { type: 'car', direction: 'WEST', s: 14, color: 0xec4899, maxSpeed: 8.3 },
  { type: 'car', direction: 'WEST', s: 36, color: 0xfbbf24, maxSpeed: 8.6 },

  // Emergency Ambulance (starts in Northbound lane, triggers signal preemption)
  { type: 'ambulance', direction: 'NORTH', s: -36, color: 0xf8fafc, maxSpeed: 11.2, isEmergency: true },
];

/**
 * Creates a glossy metallic automotive MeshStandardMaterial for vehicle bodywork.
 *
 * @param {number} colorHex
 * @returns {THREE.MeshStandardMaterial}
 */
function createBodyMaterial(colorHex) {
  return new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.22,
    metalness: 0.45,
  });
}

let cachedVehicleAssets = null;

/**
 * Lazily builds shared sculpted ExtrudeGeometries and LED marquee textures for vehicles.
 */
function getVehicleSharedAssets() {
  if (cachedVehicleAssets) return cachedVehicleAssets;

  // 1. Sculpted Sedan Profile (total length ~3.32 + bevel = 3.40, centered on X/Z)
  const carShape = new THREE.Shape();
  carShape.moveTo(-1.64, 0.24);
  carShape.lineTo(1.64, 0.24);
  carShape.lineTo(1.64, 0.54);
  carShape.lineTo(1.52, 0.64);
  carShape.lineTo(0.76, 0.74); // Sloped aerodynamic hood
  carShape.lineTo(0.28, 1.22); // Angled windshield
  carShape.lineTo(-0.72, 1.22); // Sleek roofline
  carShape.lineTo(-1.28, 0.78); // Fastback rear glass
  carShape.lineTo(-1.64, 0.72); // Trunk deck
  carShape.closePath();

  const carBodyGeo = new THREE.ExtrudeGeometry(carShape, {
    depth: 1.54,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.045,
    bevelThickness: 0.045,
  });
  carBodyGeo.center();
  carBodyGeo.rotateY(-Math.PI / 2);
  carBodyGeo.computeBoundingBox();
  carBodyGeo.translate(0, 0.22 - carBodyGeo.boundingBox.min.y, 0);

  // 2. Sculpted Transit Bus Profile (length ~5.72 + bevel = 5.80)
  const busShape = new THREE.Shape();
  busShape.moveTo(-2.84, 0.28);
  busShape.lineTo(2.84, 0.28);
  busShape.lineTo(2.86, 0.92);
  busShape.lineTo(2.72, 1.84); // Raked panoramic front windshield
  busShape.lineTo(2.55, 1.96);
  busShape.lineTo(-2.72, 1.96);
  busShape.lineTo(-2.84, 1.84);
  busShape.closePath();

  const busBodyGeo = new THREE.ExtrudeGeometry(busShape, {
    depth: 1.82,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.045,
    bevelThickness: 0.045,
  });
  busBodyGeo.center();
  busBodyGeo.rotateY(-Math.PI / 2);
  busBodyGeo.computeBoundingBox();
  busBodyGeo.translate(0, 0.28 - busBodyGeo.boundingBox.min.y, 0);

  // 3. Sculpted Ambulance Front Cab Profile
  const cabShape = new THREE.Shape();
  cabShape.moveTo(-0.56, 0.26);
  cabShape.lineTo(0.56, 0.26);
  cabShape.lineTo(0.56, 0.68);
  cabShape.lineTo(0.18, 0.8);
  cabShape.lineTo(-0.18, 1.28);
  cabShape.lineTo(-0.56, 1.28);
  cabShape.closePath();

  const ambCabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 1.58,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.035,
    bevelThickness: 0.035,
  });
  ambCabGeo.center();
  ambCabGeo.rotateY(-Math.PI / 2);
  ambCabGeo.computeBoundingBox();
  ambCabGeo.translate(0, 0.26 - ambCabGeo.boundingBox.min.y, 1.34);

  // 4. Bus LED Destination Marquee Texture
  const marqueeCanvas = document.createElement('canvas');
  marqueeCanvas.width = 256;
  marqueeCanvas.height = 64;
  const mCtx = marqueeCanvas.getContext('2d');
  mCtx.fillStyle = '#090d16';
  mCtx.fillRect(0, 0, 256, 64);
  mCtx.fillStyle = '#fbbf24';
  mCtx.font = 'bold 28px sans-serif';
  mCtx.textAlign = 'center';
  mCtx.fillText('104  SMART EXPRESS', 128, 43);
  const marqueeTex = new THREE.CanvasTexture(marqueeCanvas);
  marqueeTex.colorSpace = THREE.SRGBColorSpace;

  cachedVehicleAssets = {
    carBodyGeo,
    busBodyGeo,
    ambCabGeo,
    marqueeMat: new THREE.MeshBasicMaterial({ map: marqueeTex }),
    darkTrim: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.3 }),
    chromeMat: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.85 }),
    hvacMat: new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.5, metalness: 0.25 }),
    amberMarker: new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
  };
  return cachedVehicleAssets;
}

/**
 * Enables shadow casting and receiving on all meshes in a group.
 *
 * @param {THREE.Object3D} root
 */
function enableShadows(root) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

/**
 * Builds 4 rotating wheels using TorusGeometry tires and rim spokes
 * so wheel spin is clearly visible while moving.
 *
 * @param {{ xOffset: number, zFront: number, zRear: number, radius: number, tube: number }} spec
 * @param {THREE.Material} tireMat
 * @param {THREE.Material} rimMat
 * @returns {THREE.Group[]} Array of wheel pivot groups (rotate around local X)
 */
function createWheels(spec, tireMat, rimMat) {
  const { xOffset, zFront, zRear, radius, tube } = spec;
  const wheelY = radius + tube;

  const tireGeo = new THREE.TorusGeometry(radius, tube, 12, 22);
  const rimGeo = new THREE.CylinderGeometry(radius * 0.7, radius * 0.7, tube * 1.35, 14);
  const spokeGeoA = new THREE.BoxGeometry(tube * 1.58, radius * 1.25, 0.055);
  const spokeGeoB = new THREE.BoxGeometry(tube * 1.58, 0.055, radius * 1.25);

  const positions = [
    [-xOffset, wheelY, zFront],
    [xOffset, wheelY, zFront],
    [-xOffset, wheelY, zRear],
    [xOffset, wheelY, zRear],
  ];

  return positions.map(([x, y, z]) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);

    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.y = Math.PI / 2;
    pivot.add(tire);

    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.z = Math.PI / 2;
    pivot.add(rim);

    const spokeA = new THREE.Mesh(spokeGeoA, rimMat);
    const spokeB = new THREE.Mesh(spokeGeoB, rimMat);
    pivot.add(spokeA, spokeB);

    return pivot;
  });
}

/**
 * Creates a smooth procedural CanvasTexture for soft ground headlight light pools,
 * fading from warm yellow near the bumper to fully transparent at all edges.
 *
 * @returns {THREE.CanvasTexture}
 */
function createHeadlightPoolTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 256, 256);

  // When PlaneGeometry is rotated -PI/2 around X, canvas top (y=0) is near the bumper (-Z local)
  // and canvas bottom (y=256) extends forward (+Z local).
  ctx.save();
  ctx.translate(128, 36);
  ctx.scale(1.05, 1.85);
  const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 112);
  grad.addColorStop(0.0, 'rgba(255, 245, 190, 0.42)');
  grad.addColorStop(0.32, 'rgba(255, 245, 190, 0.24)');
  grad.addColorStop(0.68, 'rgba(255, 245, 190, 0.08)');
  grad.addColorStop(1.0, 'rgba(255, 245, 190, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 112, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Attaches a soft, flat ground light pool (PlaneGeometry at y = 0.035 world)
 * in front of a vehicle (+Z).
 *
 * @param {THREE.Group} group
 * @param {number} halfLength
 * @param {number} width
 * @param {THREE.Material} poolMat
 * @returns {THREE.Mesh[]}
 */
function attachHeadlightPool(group, halfLength, width, poolMat) {
  const poolLength = 5.4;
  const poolWidth = Math.max(3.2, width * 2.0);
  const poolGeo = new THREE.PlaneGeometry(poolWidth, poolLength);
  const pool = new THREE.Mesh(poolGeo, poolMat);
  pool.rotation.x = -Math.PI / 2;
  // Vehicle group sits at ROAD_Y (0.02), so local y = 0.015 places the pool at world y = 0.035
  pool.position.set(0, 0.015, halfLength + poolLength * 0.44);
  pool.visible = false;
  group.add(pool);
  return [pool];
}

/**
 * Builds a 3D car mesh group facing local +Z.
 *
 * @param {number} colorHex
 * @param {object} sharedMaterials
 * @returns {{ mesh: THREE.Group, wheels: THREE.Group[], beams: THREE.Mesh[], halfLength: number, wheelRadius: number }}
 */
function buildCarMesh(colorHex, sharedMaterials) {
  const group = new THREE.Group();
  const bodyMat = createBodyMaterial(colorHex);
  const assets = getVehicleSharedAssets();

  const width = 1.65;
  const length = 3.4;
  const wheelOuterRadius = 0.36;

  // Sculpted aerodynamic sedan body
  const body = new THREE.Mesh(assets.carBodyGeo, bodyMat);
  group.add(body);

  // Tinted window greenhouse (protrudes cleanly at windshield, side windows, and rear glass)
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.34, 1.38), sharedMaterials.glass);
  sideGlass.position.set(0, 0.96, -0.22);
  const frontWindshield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.48, 0.06), sharedMaterials.glass);
  frontWindshield.position.set(0, 0.96, 0.54);
  frontWindshield.rotation.x = -0.78;
  const rearWindshield = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.44, 0.06), sharedMaterials.glass);
  rearWindshield.position.set(0, 0.98, -1.0);
  rearWindshield.rotation.x = 0.85;
  group.add(sideGlass, frontWindshield, rearWindshield);

  // Front radiator grille, lower bumpers, and side mirrors
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.2, 0.06), assets.darkTrim);
  grille.position.set(0, 0.42, 1.67);
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 0.12), assets.darkTrim);
  frontBumper.position.set(0, 0.28, 1.66);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.15, 0.12), assets.darkTrim);
  rearBumper.position.set(0, 0.3, -1.66);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.04), assets.chromeMat);
  plate.position.set(0, 0.38, -1.69);
  group.add(grille, frontBumper, rearBumper, plate);

  for (const sx of [-0.88, 0.88]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.13), bodyMat);
    mirror.position.set(sx, 0.84, 0.38);
    group.add(mirror);
  }

  // Wrap-around LED headlights (+Z front) & full-width taillight bar (-Z rear)
  const headGeo = new THREE.BoxGeometry(0.32, 0.1, 0.07);
  for (const xSide of [-0.56, 0.56]) {
    const headlight = new THREE.Mesh(headGeo, sharedMaterials.headlight);
    headlight.position.set(xSide, 0.56, 1.66);
    group.add(headlight);
  }
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.09, 0.06), sharedMaterials.taillight);
  tailBar.position.set(0, 0.64, -1.67);
  group.add(tailBar);

  const wheels = createWheels(
    { xOffset: width / 2 + 0.01, zFront: 1.02, zRear: -1.02, radius: 0.26, tube: 0.1 },
    sharedMaterials.tire,
    sharedMaterials.rim
  );
  wheels.forEach((w) => group.add(w));

  enableShadows(group);
  const beams = attachHeadlightPool(group, length / 2, width, sharedMaterials.lightPool);

  return {
    mesh: group,
    wheels,
    beams,
    halfLength: length / 2,
    wheelRadius: wheelOuterRadius,
  };
}

/**
 * Builds a realistic modern Smart Transit Bus mesh group facing local +Z.
 */
function buildBusMesh(colorHex, sharedMaterials) {
  const group = new THREE.Group();
  const bodyMat = createBodyMaterial(colorHex);
  const assets = getVehicleSharedAssets();

  const width = 1.92;
  const length = 5.8;
  const wheelOuterRadius = 0.44;

  // Sculpted transit bus body shell
  const body = new THREE.Mesh(assets.busBodyGeo, bodyMat);
  group.add(body);

  // Dark lower skirt trim & bumpers
  const lowerSkirt = new THREE.Mesh(new THREE.BoxGeometry(1.93, 0.22, 5.66), assets.darkTrim);
  lowerSkirt.position.set(0, 0.38, 0);
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.22, 0.14), assets.darkTrim);
  frontBumper.position.set(0, 0.38, 2.86);
  group.add(lowerSkirt, frontBumper);

  // Panoramic front windshield & rear window
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.78, 0.08), sharedMaterials.glass);
  frontGlass.position.set(0, 1.32, 2.79);
  frontGlass.rotation.x = -0.14;
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 0.08), sharedMaterials.glass);
  rearGlass.position.set(0, 1.42, -2.85);
  group.add(frontGlass, rearGlass);

  // Glowing LED destination marquee above front windshield
  const marquee = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.26), assets.marqueeMat);
  marquee.position.set(0, 1.82, 2.83);
  group.add(marquee);

  // 5 individual framed passenger windows along each side + folding boarding door
  const sidePaneGeo = new THREE.BoxGeometry(1.94, 0.58, 0.82);
  for (const wz of [-2.1, -1.1, -0.1, 0.9, 1.85]) {
    const pane = new THREE.Mesh(sidePaneGeo, sharedMaterials.glass);
    pane.position.set(0, 1.38, wz);
    group.add(pane);
  }
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.32, 0.72), assets.darkTrim);
  doorFrame.position.set(0.95, 1.02, 1.85);
  group.add(doorFrame);

  // Rooftop dual HVAC pods & electric battery fairing
  const hvacA = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.18, 1.55), assets.hvacMat);
  hvacA.position.set(0, 2.06, 0.65);
  const hvacB = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.16, 1.25), assets.hvacMat);
  hvacB.position.set(0, 2.05, -1.35);
  group.add(hvacA, hvacB);

  // Extended transit side mirrors
  for (const sx of [-1.04, 1.04]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.14), assets.darkTrim);
    mirror.position.set(sx, 1.35, 2.75);
    group.add(mirror);
  }

  // Headlights, amber clearance markers & vertical taillights
  const headGeo = new THREE.BoxGeometry(0.34, 0.14, 0.08);
  const tailGeo = new THREE.BoxGeometry(0.22, 0.42, 0.08);
  for (const xSide of [-0.66, 0.66]) {
    const headlight = new THREE.Mesh(headGeo, sharedMaterials.headlight);
    headlight.position.set(xSide, 0.62, 2.88);
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.06), assets.amberMarker);
    marker.position.set(xSide, 1.9, 2.82);
    const taillight = new THREE.Mesh(tailGeo, sharedMaterials.taillight);
    taillight.position.set(xSide, 0.76, -2.87);
    group.add(headlight, marker, taillight);
  }

  const wheels = createWheels(
    { xOffset: width / 2 + 0.01, zFront: 1.8, zRear: -1.8, radius: 0.32, tube: 0.12 },
    sharedMaterials.tire,
    sharedMaterials.rim
  );
  wheels.forEach((w) => group.add(w));

  enableShadows(group);
  const beams = attachHeadlightPool(group, length / 2, width, sharedMaterials.lightPool);

  return {
    mesh: group,
    wheels,
    beams,
    halfLength: length / 2,
    wheelRadius: wheelOuterRadius,
  };
}

/**
 * Builds a realistic Emergency Ambulance mesh group facing local +Z,
 * with sculpted cab, push bumper, medical module crosses/windows, and flashing LED lightbar + grille strobes.
 */
function buildAmbulanceMesh(colorHex, sharedMaterials) {
  const group = new THREE.Group();
  const bodyMat = createBodyMaterial(colorHex);
  const assets = getVehicleSharedAssets();
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x450a0a,
    roughness: 0.3,
  });
  const hiVisMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });

  const width = 1.76;
  const length = 3.9;
  const wheelOuterRadius = 0.36;

  // Rear medical module + chamfered roof cap + sculpted front cab
  const box = new THREE.Mesh(new THREE.BoxGeometry(width, 1.24, 2.68), bodyMat);
  box.position.set(0, 0.9, -0.58);
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(width * 0.92, 0.1, 2.56), bodyMat);
  roofCap.position.set(0, 1.55, -0.58);
  const cab = new THREE.Mesh(assets.ambCabGeo, bodyMat);
  group.add(box, roofCap, cab);

  // Sloped cab windshield, cab side windows, and rear ambulance door windows
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.48, 0.07), sharedMaterials.glass);
  windshield.position.set(0, 1.02, 1.38);
  windshield.rotation.x = -0.68;
  const cabSideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.34, 0.56), sharedMaterials.glass);
  cabSideGlass.position.set(0, 1.02, 1.08);
  const rearDoorGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.06), sharedMaterials.glass);
  rearDoorGlassL.position.set(-0.36, 1.12, -1.93);
  const rearDoorGlassR = rearDoorGlassL.clone();
  rearDoorGlassR.position.x = 0.36;
  const doorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.16, 0.05), assets.darkTrim);
  doorSeam.position.set(0, 0.88, -1.93);
  group.add(windshield, cabSideGlass, rearDoorGlassL, rearDoorGlassR, doorSeam);

  // Reflective red + high-visibility yellow emergency stripes
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(width + 0.03, 0.2, 2.7), stripeMat);
  stripe.position.set(0, 0.68, -0.58);
  const hiVisStripe = new THREE.Mesh(new THREE.BoxGeometry(width + 0.035, 0.06, 2.7), hiVisMat);
  hiVisStripe.position.set(0, 0.55, -0.58);
  group.add(stripe, hiVisStripe);

  // Red medical crosses on roof AND both left/right module walls
  const roofCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.04, 0.22), stripeMat);
  roofCrossH.position.set(0, 1.61, -0.58);
  const roofCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.72), stripeMat);
  roofCrossV.position.set(0, 1.61, -0.58);
  const sideCrossH = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.16, 0.52), stripeMat);
  sideCrossH.position.set(0, 1.18, -0.58);
  const sideCrossV = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.52, 0.16), stripeMat);
  sideCrossV.position.set(0, 1.18, -0.58);
  group.add(roofCrossH, roofCrossV, sideCrossH, sideCrossV);

  // Heavy-duty front grille, push bumper & side mirrors
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.06), assets.darkTrim);
  grille.position.set(0, 0.5, 1.92);
  const pushBumper = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.2, 0.14), assets.darkTrim);
  pushBumper.position.set(0, 0.34, 1.93);
  group.add(grille, pushBumper);

  for (const sx of [-0.9, 0.9]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.12), assets.darkTrim);
    mirror.position.set(sx, 0.98, 1.24);
    group.add(mirror);
  }

  // Headlights & taillights
  const lightGeo = new THREE.BoxGeometry(0.28, 0.14, 0.08);
  for (const xSide of [-0.56, 0.56]) {
    const headlight = new THREE.Mesh(lightGeo, sharedMaterials.headlight);
    headlight.position.set(xSide, 0.56, 1.93);
    const taillight = new THREE.Mesh(lightGeo, sharedMaterials.taillight);
    taillight.position.set(xSide, 0.56, -1.93);
    group.add(headlight, taillight);
  }

  // Aerodynamic Rooftop Lightbar + synced front grille strobes + PointLight
  const lightBar = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 0.3), assets.darkTrim);
  lightBar.position.set(0, 1.62, 0.55);
  group.add(lightBar);

  const redBeaconMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
  const blueBeaconMat = new THREE.MeshBasicMaterial({ color: 0x1d4ed8 });
  const beaconGeo = new THREE.BoxGeometry(0.46, 0.13, 0.24);

  const redBeacon = new THREE.Mesh(beaconGeo, redBeaconMat);
  redBeacon.position.set(-0.34, 1.69, 0.55);
  const blueBeacon = new THREE.Mesh(beaconGeo, blueBeaconMat);
  blueBeacon.position.set(0.34, 1.69, 0.55);

  const grilleStrobeGeo = new THREE.BoxGeometry(0.16, 0.07, 0.07);
  const redStrobe = new THREE.Mesh(grilleStrobeGeo, redBeaconMat);
  redStrobe.position.set(-0.26, 0.5, 1.94);
  const blueStrobe = new THREE.Mesh(grilleStrobeGeo, blueBeaconMat);
  blueStrobe.position.set(0.26, 0.5, 1.94);
  group.add(redBeacon, blueBeacon, redStrobe, blueStrobe);

  const sirenLight = new THREE.PointLight(0xff1111, 2.4, 15, 1.4);
  sirenLight.position.set(0, 1.95, 0.55);
  group.add(sirenLight);

  const wheels = createWheels(
    { xOffset: width / 2 + 0.01, zFront: 1.25, zRear: -1.15, radius: 0.26, tube: 0.1 },
    sharedMaterials.tire,
    sharedMaterials.rim
  );
  wheels.forEach((w) => group.add(w));

  enableShadows(group);
  const beams = attachHeadlightPool(group, length / 2, width, sharedMaterials.lightPool);

  return {
    mesh: group,
    wheels,
    beams,
    halfLength: length / 2,
    wheelRadius: wheelOuterRadius,
    siren: { redBeaconMat, blueBeaconMat, sirenLight },
  };
}

/**
 * Syncs a vehicle's Three.js world position from its 1D lane coordinate `s`.
 *
 * @param {object} vehicle
 */
function syncVehicleTransform(vehicle) {
  const { x, z } = vehicle.lane.toWorld(vehicle.s);
  vehicle.mesh.position.set(x, ROAD_Y, z);
}

/**
 * Computes whether a vehicle should stop for the upcoming traffic signal.
 *
 * @param {object} vehicle
 * @param {number} distToStopLine
 * @param {object} trafficController
 * @returns {boolean}
 */
function shouldStopAtSignal(vehicle, distToStopLine, trafficController) {
  if (!trafficController || distToStopLine < -0.05) {
    return false;
  }

  const lightState = trafficController.getState(vehicle.direction);
  if (lightState === 'RED') {
    return true;
  }
  if (lightState === 'YELLOW') {
    // Stop on yellow if far enough to decelerate comfortably before the stop line
    const stoppingDist = (vehicle.speed * vehicle.speed) / (2 * vehicle.decel);
    return distToStopLine > Math.max(2.0, stoppingDist * 0.85);
  }
  return false;
}

/**
 * Checks whether any vehicle on the perpendicular axis (NS vs EW) currently
 * overlaps the central intersection zone ([-5.0, +5.0]).
 *
 * @param {object} vehicle
 * @param {object} lanes
 * @returns {boolean}
 */
function isCrossTrafficInIntersection(vehicle, lanes) {
  const myAxis = vehicle.lane.axis;
  for (const dir of Object.keys(lanes)) {
    const laneVehicles = lanes[dir];
    for (const other of laneVehicles) {
      if (other.lane.axis === myAxis) continue;
      const otherFront = other.s + other.halfLength;
      const otherRear = other.s - other.halfLength;
      if (otherFront > -4.9 && otherRear < 4.9) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Checks whether a perpendicular vehicle is currently occupying the exact center box [-3.8, +3.8].
 */
function isCrossTrafficBlockingCenter(vehicle, lanes) {
  const myAxis = vehicle.lane.axis;
  for (const dir of Object.keys(lanes)) {
    for (const other of lanes[dir]) {
      if (other.lane.axis === myAxis) continue;
      const otherFront = other.s + other.halfLength;
      const otherRear = other.s - other.halfLength;
      if (otherFront > -3.8 && otherRear < 3.8) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Finds the bumper-to-bumper distance to the nearest vehicle directly ahead in the same lane,
 * accounting for seamless wrap-around at city boundaries.
 *
 * @param {object} vehicle
 * @param {Array} laneVehicles
 * @returns {number}
 */
function getLeadBumperGap(vehicle, laneVehicles) {
  let minGap = Infinity;

  for (const other of laneVehicles) {
    if (other === vehicle) continue;
    const centerDelta = (other.s - vehicle.s + LANE_LENGTH) % LANE_LENGTH;
    const bumperGap = centerDelta - vehicle.halfLength - other.halfLength;
    if (bumperGap < minGap) {
      minGap = bumperGap;
    }
  }

  return minGap;
}

/**
 * Updates all vehicles for one frame: traffic light stop/go, intersection clearance check,
 * car-following spacing, smooth acceleration/deceleration, boundary wrapping, wheel rotation,
 * and emergency sirens.
 *
 * @param {object} vehicleSystem
 * @param {number} deltaTime
 * @param {number} [elapsedTime=0]
 */
export function updateVehicles(vehicleSystem, deltaTime, elapsedTime = 0) {
  if (!vehicleSystem || typeof deltaTime !== 'number' || deltaTime <= 0) return;

  const dt = Math.min(deltaTime, 0.1);
  const { lanes, trafficController } = vehicleSystem;
  const minFollowGap = 2.6;
  const sirenPhase = Math.floor(elapsedTime * 7) % 2 === 0;

  for (const direction of Object.keys(lanes)) {
    const laneVehicles = lanes[direction];

    for (const vehicle of laneVehicles) {
      // Flash emergency rooftop red/blue beacons and PointLight
      if (vehicle.siren) {
        vehicle.siren.redBeaconMat.color.setHex(sirenPhase ? 0xff1111 : 0x450a0a);
        vehicle.siren.blueBeaconMat.color.setHex(sirenPhase ? 0x172554 : 0x3b82f6);
        vehicle.siren.sirenLight.color.setHex(sirenPhase ? 0xff1111 : 0x3b82f6);
      }

      const frontS = vehicle.s + vehicle.halfLength;
      const distToStopLine = STOP_LINE_S - frontS;

      const mustStopForLight = shouldStopAtSignal(vehicle, distToStopLine, trafficController);
      const crossInIntersection =
        vehicle.s >= -18 &&
        vehicle.s <= 5.2 &&
        distToStopLine >= -0.05 &&
        isCrossTrafficInIntersection(vehicle, lanes);

      let lightGap = mustStopForLight || crossInIntersection ? Math.max(0, distToStopLine) : Infinity;

      // Ensure emergency vehicles slow down safely if a cross-traffic vehicle is blocking the center box
      if (
        vehicle.isEmergency &&
        distToStopLine < -0.05 &&
        frontS < -2.4 &&
        isCrossTrafficBlockingCenter(vehicle, lanes)
      ) {
        lightGap = Math.min(lightGap, Math.max(0, -2.6 - frontS));
      }

      const leadBumperGap = getLeadBumperGap(vehicle, laneVehicles);
      const followGap = leadBumperGap - minFollowGap;

      const effectiveGap = Math.min(lightGap, followGap);

      let targetSpeed = vehicle.maxSpeed;
      if (effectiveGap <= 0.05) {
        targetSpeed = 0;
      } else if (effectiveGap < 18) {
        targetSpeed = Math.min(
          vehicle.maxSpeed,
          Math.sqrt(2 * (vehicle.decel * 0.72) * effectiveGap)
        );
      }

      if (vehicle.speed < targetSpeed) {
        vehicle.speed = Math.min(targetSpeed, vehicle.speed + vehicle.accel * dt);
      } else if (vehicle.speed > targetSpeed) {
        vehicle.speed = Math.max(targetSpeed, vehicle.speed - vehicle.decel * dt);
      }

      let ds = vehicle.speed * dt;
      if (effectiveGap < Infinity) {
        ds = Math.min(ds, Math.max(0, effectiveGap));
        if (effectiveGap <= 0.02) {
          vehicle.speed = 0;
        }
      }

      vehicle.s += ds;
      if (vehicle.s > LANE_MAX_S) {
        vehicle.s -= LANE_LENGTH;
      }

      // Hide only while deep inside the dark tunnel portal so wrapping is invisible
      vehicle.mesh.visible = Math.abs(vehicle.s) < TUNNEL_HIDE_S;
      syncVehicleTransform(vehicle);

      // Rotate all 4 wheels proportionally to distance traveled
      if (ds > 0) {
        const wheelAngleDelta = ds / vehicle.wheelRadius;
        for (const wheelPivot of vehicle.wheels) {
          wheelPivot.rotation.x += wheelAngleDelta;
        }
      }
    }
  }
}

/**
 * Spawns multiple distinct 3D cars, buses, and an emergency ambulance aligned inside
 * the 4 road lanes defined in environment.js and returns the vehicle simulation system.
 *
 * @param {THREE.Scene} scene
 * @param {object} trafficController
 * @returns {{
 *   group: THREE.Group,
 *   vehicles: Array,
 *   lanes: object,
 *   trafficController: object,
 *   setHeadlightsEnabled: (enabled: boolean) => void,
 *   triggerEmergencyDemo: () => void,
 *   update: (dt: number, elapsedTime?: number) => void
 * }}
 */
export function createVehicles(scene, trafficController) {
  const vehiclesGroup = new THREE.Group();
  vehiclesGroup.name = 'vehicles-group';

  const sharedMaterials = {
    tire: new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85, metalness: 0.1 }),
    rim: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.8 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.55 }),
    headlight: new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    taillight: new THREE.MeshBasicMaterial({ color: 0xdc2626 }),
    lightPool: new THREE.MeshBasicMaterial({
      map: createHeadlightPoolTexture(),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  };

  const lanes = {
    SOUTH: [],
    NORTH: [],
    EAST: [],
    WEST: [],
  };
  const vehicles = [];

  for (let i = 0; i < VEHICLE_PRESETS.length; i++) {
    const preset = VEHICLE_PRESETS[i];
    const lane = LANE_CONFIGS[preset.direction];
    const built =
      preset.type === 'bus'
        ? buildBusMesh(preset.color, sharedMaterials)
        : preset.type === 'ambulance'
          ? buildAmbulanceMesh(preset.color, sharedMaterials)
          : buildCarMesh(preset.color, sharedMaterials);

    built.mesh.name = `${preset.type}-${preset.direction.toLowerCase()}-${i + 1}`;
    built.mesh.rotation.y = lane.rotationY;

    const vehicle = {
      id: built.mesh.name,
      type: preset.type,
      isEmergency: Boolean(preset.isEmergency),
      direction: preset.direction,
      lane,
      s: preset.s,
      speed: preset.maxSpeed * 0.6,
      maxSpeed: preset.maxSpeed,
      accel: preset.type === 'bus' ? 3.0 : preset.type === 'ambulance' ? 6.0 : 4.2,
      decel: preset.type === 'bus' ? 5.8 : 7.2,
      halfLength: built.halfLength,
      wheelRadius: built.wheelRadius,
      mesh: built.mesh,
      wheels: built.wheels,
      beams: built.beams || [],
      siren: built.siren || null,
    };

    syncVehicleTransform(vehicle);
    vehiclesGroup.add(vehicle.mesh);
    vehicles.push(vehicle);
    lanes[preset.direction].push(vehicle);
  }

  scene.add(vehiclesGroup);

  const system = {
    group: vehiclesGroup,
    vehicles,
    lanes,
    trafficController,
    setHeadlightsEnabled(enabled) {
      const visible = Boolean(enabled);
      sharedMaterials.headlight.color.setHex(visible ? 0xffffff : 0xfef08a);
      for (const v of vehicles) {
        for (const beam of v.beams) {
          beam.visible = visible;
        }
      }
    },
    triggerEmergencyDemo() {
      const ambulance = vehicles.find((v) => v.isEmergency);
      if (!ambulance) return;

      // Dispatch ambulance just outside the 16-unit detection threshold so preemption activates immediately
      const dispatchS = -17.5;
      if (ambulance.s < -20 || ambulance.s > 4.5) {
        // Ensure no other vehicle in the same lane overlaps the dispatch position
        for (const other of lanes[ambulance.direction]) {
          if (other !== ambulance && Math.abs(other.s - dispatchS) < 5.5) {
            other.s = dispatchS - 8;
            if (other.s < LANE_MIN_S) other.s += LANE_LENGTH;
            syncVehicleTransform(other);
          }
        }
        ambulance.s = dispatchS;
        ambulance.speed = ambulance.maxSpeed;
        syncVehicleTransform(ambulance);
      }
    },
    update(deltaTime, elapsedTime = 0) {
      updateVehicles(system, deltaTime, elapsedTime);
    },
  };

  return system;
}
