import * as THREE from 'three';

/** Selectable buildings (each one is a THREE.Group). Used by interaction.js for raycasting. */
const buildings = [];

/** Facade materials whose window lights are switched on at night. */
const nightMaterials = [];

/** Wind turbine rotors that spin every frame. */
const rotors = [];

/** Flashing beacons (e.g., Fire Station & Telecom Spire) animated in updateBuildings. */
const flashingBeacons = [];

/** Animated EV charge-level LED bars updated every frame. */
const evChargeBars = [];

/** Smart Grid conduit materials and traveling energy pulse spheres. */
let conduitMaterial = null;
let pulseSphereMaterial = null;
const pulseTracks = [];

/** Live Smart Grid state updated in setBuildingsNightMode and updateBuildings. */
let isNightMode = false;
let currentGenerationKw = 5200;
let currentConsumptionKw = 3580;
let currentGridStatus = 'Optimal';

const textureLoader = new THREE.TextureLoader();

/** Shared plain materials for roofs, slabs and small details. */
const roofMaterial = new THREE.MeshLambertMaterial({ color: 0xb4b7ba });
const concreteMaterial = new THREE.MeshLambertMaterial({ color: 0xd2d4d6 });
const darkMetalMaterial = new THREE.MeshStandardMaterial({
  color: 0x6b727a,
  roughness: 0.6,
  metalness: 0.2,
});

/**
 * Facade styles. cols/rows = window cells inside one texture file,
 * cellW/cellH = size of one window cell in scene units.
 */
const FACADE_STYLES = {
  glass: { file: 'facade_glass', cols: 8, rows: 8, cellW: 1.5, cellH: 1.6, roughness: 0.28, metalness: 0.15 },
  concrete: { file: 'facade_concrete', cols: 6, rows: 8, cellW: 2.0, cellH: 1.5, roughness: 0.85, metalness: 0 },
  brick: { file: 'facade_brick', cols: 4, rows: 6, cellW: 1.8, cellH: 1.7, roughness: 0.9, metalness: 0 },
};

/**
 * Loads an external PNG texture from /textures and repeats it.
 *
 * @param {string} file - File name inside the textures folder
 * @param {number} repeatX - Horizontal repeat count
 * @param {number} repeatY - Vertical repeat count
 * @returns {THREE.Texture}
 */
function loadTexture(file, repeatX, repeatY) {
  const texture = textureLoader.load('textures/' + file);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Builds a textured facade material sized so whole windows fit the wall.
 * The emissive map holds the lit windows and is only visible at night.
 *
 * @param {string} style - 'glass' | 'concrete' | 'brick'
 * @param {number} width - Wall width in scene units
 * @param {number} height - Wall height in scene units
 * @param {number} [tint] - Hex color multiplied with the texture
 * @returns {THREE.MeshStandardMaterial}
 */
function createFacadeMaterial(style, width, height, tint = 0xffffff) {
  const s = FACADE_STYLES[style];
  const columns = Math.max(1, Math.round(width / s.cellW));
  const floors = Math.max(1, Math.round(height / s.cellH));
  const repeatX = columns / s.cols;
  const repeatY = floors / s.rows;

  // The tint is brightened a little because the scene lights are soft
  const color = new THREE.Color(tint).multiplyScalar(1.3);

  const material = new THREE.MeshStandardMaterial({
    color,
    map: loadTexture(s.file + '.png', repeatX, repeatY),
    emissive: 0xffffff,
    emissiveMap: loadTexture(s.file + '_emissive.png', repeatX, repeatY),
    emissiveIntensity: 0,
    roughness: s.roughness,
    metalness: s.metalness,
  });
  nightMaterials.push(material);
  return material;
}

/** Adds one shadow-casting mesh to a parent group. */
function addMesh(parent, geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Adds a box with textured walls and a plain roof/floor. */
function addFacadeBox(group, width, height, depth, style, x, y, z, tint) {
  const sideX = createFacadeMaterial(style, depth, height, tint);
  const sideZ = createFacadeMaterial(style, width, height, tint);
  const materials = [sideX, sideX, roofMaterial, roofMaterial, sideZ, sideZ];
  return addMesh(group, new THREE.BoxGeometry(width, height, depth), materials, x, y, z);
}

/** Formats a building's live energy label for Day vs Night mode. */
function formatBuildingEnergy(info, isNight) {
  const activeKw = isNight ? info.nightEnergyKw : info.dayEnergyKw;
  const altKw = isNight ? info.dayEnergyKw : info.nightEnergyKw;
  const activeLabel = isNight ? 'Night' : 'Day';
  const altLabel = isNight ? 'Day' : 'Night';
  if (info.isGenerator) {
    return `+${activeKw} kW (${activeLabel} · ${altLabel}: +${altKw} kW)`;
  }
  return `${activeKw} kW (${activeLabel} · ${altLabel}: ${altKw} kW)`;
}

/** Syncs every building's displayed energy string with the current Day/Night state. */
function syncBuildingEnergyProfiles() {
  for (const group of buildings) {
    const data = group.userData;
    if (typeof data.dayEnergyKw === 'number' && typeof data.nightEnergyKw === 'number') {
      data.energy = formatBuildingEnergy(data, isNightMode);
    }
  }
}

/** Creates an empty building group carrying the data shown in the info card. */
function createBuildingGroup(scene, info, x, z, rotationY = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;
  const userData = { isBuilding: true, ...info };
  if (typeof userData.dayEnergyKw === 'number' && typeof userData.nightEnergyKw === 'number') {
    userData.energy = formatBuildingEnergy(userData, isNightMode);
  }
  group.userData = userData;
  scene.add(group);
  buildings.push(group);
  return group;
}

/** Glass skyscraper: podium, main tower, setback upper tier, plant room, antenna and entrance canopy. */
function createSkyscraper(scene, x, z, height, name) {
  const group = createBuildingGroup(scene, {
    name,
    type: 'Skyscraper',
    function: 'Offices and commercial space',
    dayEnergyKw: Math.round(height * 16),
    nightEnergyKw: Math.round(height * 22),
    status: 'Operational',
  }, x, z);

  const podiumHeight = 3.6;
  const towerHeight = height - podiumHeight;
  const upperHeight = Math.round(height * 0.2);

  addFacadeBox(group, 8, podiumHeight, 8, 'concrete', 0, podiumHeight / 2, 0, 0xc9ccd0);
  addFacadeBox(group, 5.4, towerHeight, 5.4, 'glass', 0, podiumHeight + towerHeight / 2, 0);
  addFacadeBox(group, 3.8, upperHeight, 3.8, 'glass', 0, height + upperHeight / 2, 0);
  addMesh(group, new THREE.BoxGeometry(2, 1, 2), concreteMaterial, 0, height + upperHeight + 0.5, 0);
  addMesh(group, new THREE.CylinderGeometry(0.06, 0.12, 5, 8), darkMetalMaterial, 0, height + upperHeight + 3.5, 0);
  addMesh(group, new THREE.BoxGeometry(4, 0.25, 2.2), concreteMaterial, 0, 2.5, 4.9);
  return group;
}

/** Hospital: main block, side wing, entrance canopy, red cross sign and rooftop helipad. */
function createHospital(scene, x, z) {
  const group = createBuildingGroup(scene, {
    name: 'City Hospital',
    type: 'Hospital',
    function: 'Emergency and medical care',
    dayEnergyKw: 540,
    nightEnergyKw: 720,
    status: 'Operational',
  }, x, z);

  addFacadeBox(group, 14, 8, 7, 'concrete', 0, 4, 0, 0xf3f6f8);
  addFacadeBox(group, 5, 5.5, 8, 'concrete', 9.5, 2.75, 0.5, 0xe8ecef);

  const redMaterial = new THREE.MeshStandardMaterial({ color: 0xd62839, roughness: 0.5, emissive: 0x330000 });
  addMesh(group, new THREE.BoxGeometry(2.2, 0.6, 0.12), redMaterial, 0, 7, 3.56);
  addMesh(group, new THREE.BoxGeometry(0.6, 2.2, 0.12), redMaterial, 0, 7, 3.56);

  addMesh(group, new THREE.BoxGeometry(4.4, 0.3, 2.6), concreteMaterial, 0, 3.2, 4.8);
  addMesh(group, new THREE.CylinderGeometry(0.15, 0.15, 3.2, 12), concreteMaterial, -1.9, 1.6, 5.9);
  addMesh(group, new THREE.CylinderGeometry(0.15, 0.15, 3.2, 12), concreteMaterial, 1.9, 1.6, 5.9);

  const padMaterial = new THREE.MeshLambertMaterial({ color: 0x5c6166 });
  addMesh(group, new THREE.CylinderGeometry(2.6, 2.6, 0.2, 32), padMaterial, -3.5, 8.1, 0);
  const ringMaterial = new THREE.MeshStandardMaterial({ color: 0xf2c94c, roughness: 0.6 });
  const ring = addMesh(group, new THREE.TorusGeometry(2.1, 0.1, 8, 40), ringMaterial, -3.5, 8.22, 0);
  ring.rotation.x = Math.PI / 2;
  return group;
}

/** Police station: flat roof slab, entrance steps, flagpole with flag and a blue beacon. */
function createPoliceStation(scene, x, z) {
  const group = createBuildingGroup(scene, {
    name: 'Police Station',
    type: 'Police Station',
    function: 'Public safety and emergency response',
    dayEnergyKw: 260,
    nightEnergyKw: 370,
    status: 'Operational',
  }, x, z);

  addFacadeBox(group, 11, 5.5, 7, 'concrete', 0, 2.75, 0, 0xaebed4);
  addMesh(group, new THREE.BoxGeometry(11.8, 0.4, 7.8), roofMaterial, 0, 5.7, 0);
  addMesh(group, new THREE.BoxGeometry(3, 0.2, 1.6), concreteMaterial, 0, 0.1, 4.3);
  addMesh(group, new THREE.BoxGeometry(2.4, 0.2, 0.9), concreteMaterial, 0, 0.3, 4.0);

  addMesh(group, new THREE.CylinderGeometry(0.06, 0.08, 5.5, 8), darkMetalMaterial, 4.5, 8.65, 2.5);
  const flagMaterial = new THREE.MeshLambertMaterial({ color: 0x1d3f8a, side: THREE.DoubleSide });
  addMesh(group, new THREE.BoxGeometry(1.3, 0.75, 0.04), flagMaterial, 5.15, 10.8, 2.5);

  const beaconMaterial = new THREE.MeshStandardMaterial({
    color: 0x3a86ff,
    emissive: 0x1a4fcc,
    emissiveIntensity: 0.8,
    roughness: 0.3,
  });
  addMesh(group, new THREE.SphereGeometry(0.4, 20, 20), beaconMaterial, -3.5, 6.3, 0);
  return group;
}

/** Smart power plant: turbine hall, cooling towers, chimney, solar panel field and a spinning wind turbine. */
function createPowerPlant(scene, x, z) {
  const group = createBuildingGroup(scene, {
    name: 'Smart Power Plant',
    type: 'Power Plant',
    function: 'Renewable energy generation for the city',
    dayEnergyKw: 7200,
    nightEnergyKw: 6600,
    isGenerator: true,
    status: 'Operational',
  }, x, z);

  addFacadeBox(group, 11, 6, 8, 'concrete', 0, 3, 0, 0x9aa3a8);
  addMesh(group, new THREE.BoxGeometry(11.6, 0.4, 8.6), roofMaterial, 0, 6.2, 0);

  const towerMaterial = new THREE.MeshLambertMaterial({ color: 0xc4c8ca });
  addMesh(group, new THREE.CylinderGeometry(1.5, 2.2, 10, 28), towerMaterial, -9, 5, -2);
  addMesh(group, new THREE.CylinderGeometry(1.5, 2.2, 10, 28), towerMaterial, -9, 5, 3.5);

  addMesh(group, new THREE.CylinderGeometry(0.45, 0.7, 13, 16), concreteMaterial, 7, 6.5, -3);
  const stripeMaterial = new THREE.MeshLambertMaterial({ color: 0xc0392b });
  addMesh(group, new THREE.CylinderGeometry(0.5, 0.55, 1.2, 16), stripeMaterial, 7, 12.4, -3);

  const panelMaterial = new THREE.MeshPhongMaterial({
    map: loadTexture('solar_panel.png', 3, 2),
    shininess: 90,
    specular: 0x7799bb,
  });
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const px = -4.4 + col * 2.9;
      const pz = 7.5 + row * 2.2;
      const panel = addMesh(group, new THREE.BoxGeometry(2.4, 0.1, 1.5), panelMaterial, px, 0.8, pz);
      panel.rotation.x = -0.45;
      addMesh(group, new THREE.CylinderGeometry(0.06, 0.06, 0.8, 6), darkMetalMaterial, px, 0.4, pz + 0.3);
    }
  }

  const turbine = new THREE.Group();
  turbine.position.set(13, 0, 5);
  group.add(turbine);
  const whitePaint = new THREE.MeshStandardMaterial({ color: 0xf1f3f4, roughness: 0.45 });
  addMesh(turbine, new THREE.CylinderGeometry(0.22, 0.4, 12, 16), whitePaint, 0, 6, 0);
  addMesh(turbine, new THREE.BoxGeometry(0.7, 0.7, 1.5), whitePaint, 0, 12.2, 0.2);

  const rotor = new THREE.Group();
  rotor.position.set(0, 12.2, 1.1);
  turbine.add(rotor);
  addMesh(rotor, new THREE.SphereGeometry(0.32, 16, 16), whitePaint, 0, 0, 0);
  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI * 2) / 3;
    addMesh(arm, new THREE.BoxGeometry(0.28, 4.8, 0.07), whitePaint, 0, 2.6, 0);
    rotor.add(arm);
  }
  rotors.push(rotor);
  return group;
}

/** Residential brick block: roof slab, rooftop stair box and water tank, entrance canopy with posts. */
function createResidentialBlock(scene, x, z, name, floors) {
  const group = createBuildingGroup(scene, {
    name,
    type: 'Residential Block',
    function: 'Apartments for residents',
    dayEnergyKw: floors * 38,
    nightEnergyKw: floors * 62,
    status: 'Operational',
  }, x, z, Math.PI);

  const height = floors * 1.7;
  addFacadeBox(group, 7, height, 7, 'brick', 0, height / 2, 0);
  addMesh(group, new THREE.BoxGeometry(7.5, 0.35, 7.5), roofMaterial, 0, height + 0.17, 0);
  addMesh(group, new THREE.BoxGeometry(2, 1.4, 2), concreteMaterial, 1.8, height + 1.05, 1.8);
  addMesh(group, new THREE.CylinderGeometry(0.8, 0.8, 1.4, 16), darkMetalMaterial, -1.8, height + 1.05, -1.8);
  addMesh(group, new THREE.BoxGeometry(2.8, 0.25, 1.6), concreteMaterial, 0, 2.4, 4.2);
  addMesh(group, new THREE.CylinderGeometry(0.1, 0.1, 2.3, 8), concreteMaterial, -1.2, 1.15, 4.8);
  addMesh(group, new THREE.CylinderGeometry(0.1, 0.1, 2.3, 8), concreteMaterial, 1.2, 1.15, 4.8);
  return group;
}

/** Smart Innovation Hub / Data Center: glass tech campus with glowing cyan server strips and satellite dish. */
function createInnovationHub(scene, x, z) {
  const group = createBuildingGroup(scene, {
    name: 'Smart Innovation Hub',
    type: 'Data & AI Center',
    function: 'City cloud & IoT telemetry',
    dayEnergyKw: 980,
    nightEnergyKw: 1220,
    status: 'Operational',
  }, x, z, Math.PI / 2);

  addFacadeBox(group, 11, 9, 8, 'glass', 0, 4.5, 0, 0x7dd3fc);
  addMesh(group, new THREE.BoxGeometry(11.6, 0.4, 8.6), roofMaterial, 0, 9.2, 0);

  const cyanGlow = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  addMesh(group, new THREE.BoxGeometry(11.2, 0.22, 8.2), cyanGlow, 0, 8.85, 0);
  addMesh(group, new THREE.CylinderGeometry(0.15, 0.2, 2.2, 8), darkMetalMaterial, 2.5, 10.4, 0);
  const dish = addMesh(group, new THREE.SphereGeometry(1.1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), concreteMaterial, 2.5, 11.4, 0);
  dish.rotation.x = Math.PI * 0.72;
  return group;
}

/** Smart Vertical Farm: tiered glass eco-tower with warm grow-light levels and rooftop micro-turbine. */
function createVerticalFarm(scene, x, z) {
  const group = createBuildingGroup(scene, {
    name: 'Eco Vertical Farm',
    type: 'Smart Agriculture',
    function: 'Hydroponic urban food supply',
    dayEnergyKw: 480,
    nightEnergyKw: 790,
    status: 'Operational',
  }, x, z, -Math.PI / 2);

  addFacadeBox(group, 9, 5, 9, 'glass', 0, 2.5, 0, 0x86efac);
  addFacadeBox(group, 7, 5, 7, 'glass', 0, 7.5, 0, 0xbbf7d0);
  addMesh(group, new THREE.BoxGeometry(9.5, 0.3, 9.5), roofMaterial, 0, 5.1, 0);
  addMesh(group, new THREE.BoxGeometry(7.5, 0.3, 7.5), roofMaterial, 0, 10.1, 0);

  const growMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xec4899,
    emissiveIntensity: 0.65,
    roughness: 0.4,
  });
  addMesh(group, new THREE.BoxGeometry(7.2, 0.18, 7.2), growMat, 0, 5.3, 0);
  return group;
}

/** Smart Mobility Hub: modern EV transit & charging terminal with solar roof canopy. */
function createMobilityHub(scene, x, z) {
  const group = createBuildingGroup(scene, {
    name: 'Smart Mobility Hub',
    type: 'EV Transit Center',
    function: 'Autonomous shuttle & EV hub',
    dayEnergyKw: 620,
    nightEnergyKw: 840,
    status: 'Operational',
  }, x, z, -Math.PI / 2);

  addFacadeBox(group, 10, 6, 7, 'concrete', 0, 3, 0, 0xdbeafe);
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.3, metalness: 0.4 });
  addMesh(group, new THREE.BoxGeometry(12, 0.35, 9), canopyMat, 0, 6.2, 0);
  const greenLed = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.9,
  });
  addMesh(group, new THREE.BoxGeometry(11.6, 0.14, 8.6), greenLed, 0, 5.98, 0);
  return group;
}

/** Smart Science & Culture Dome: futuristic geodesic-style glass dome on stone podium. */
function createScienceDome(scene, x, z) {
  const group = createBuildingGroup(scene, {
    name: 'Smart Science Dome',
    type: 'Civic & Research',
    function: 'Public exhibitions & STEM center',
    dayEnergyKw: 390,
    nightEnergyKw: 540,
    status: 'Operational',
  }, x, z, Math.PI / 2);

  addFacadeBox(group, 11, 2.2, 11, 'concrete', 0, 1.1, 0, 0xe2e8f0);
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.3,
    flatShading: true,
  });
  addMesh(group, new THREE.IcosahedronGeometry(4.6, 1), domeMat, 0, 2.2, 0);
  return group;
}

/**
 * Creates a crisp CanvasTexture for building signage or digital billboards.
 *
 * @param {string} title - Primary headline text
 * @param {string} [subtitle] - Optional secondary line
 * @param {object} [options]
 * @returns {THREE.CanvasTexture}
 */
function createSignTexture(title, subtitle = '', options = {}) {
  const {
    width = 512,
    height = 192,
    bgTop = '#0f172a',
    bgBottom = '#1e293b',
    accent = '#38bdf8',
    textColor = '#f8fafc',
  } = options;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = subtitle ? 'bold 50px "Segoe UI", sans-serif' : 'bold 56px "Segoe UI", sans-serif';
  ctx.fillText(title, width / 2, subtitle ? height * 0.4 : height * 0.5);

  if (subtitle) {
    ctx.fillStyle = accent;
    ctx.font = 'bold 28px "Segoe UI", sans-serif';
    ctx.fillText(subtitle, width / 2, height * 0.72);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Smart School: wide two-story building, courtyard/sports court, rooftop solar panels, and school sign. */
function createSmartSchool(scene, x, z) {
  const group = createBuildingGroup(scene, {
    name: 'Smart School',
    type: 'Education Facility',
    function: 'Primary & STEM smart education campus',
    dayEnergyKw: 210,
    nightEnergyKw: 280,
    status: 'Operational',
  }, x, z, Math.PI);

  // Two-story main academic building at local rear (-Z)
  addFacadeBox(group, 8.6, 3.6, 3.4, 'concrete', 0, 1.8, -1.6, 0xf3e4cc);
  addMesh(group, new THREE.BoxGeometry(9.0, 0.3, 3.8), roofMaterial, 0, 3.75, -1.6);

  // Entrance canopy & pillars facing courtyard (+Z)
  addMesh(group, new THREE.BoxGeometry(3.2, 0.22, 1.2), concreteMaterial, 0, 2.2, 0.65);
  addMesh(group, new THREE.CylinderGeometry(0.08, 0.08, 2.1, 8), concreteMaterial, -1.3, 1.05, 1.1);
  addMesh(group, new THREE.CylinderGeometry(0.08, 0.08, 2.1, 8), concreteMaterial, 1.3, 1.05, 1.1);

  // School signage board above entrance
  const signTex = createSignTexture('SMART SCHOOL', 'STEM & SOLAR CAMPUS', {
    bgTop: '#1e3a8a',
    bgBottom: '#172554',
    accent: '#facc15',
  });
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: 0xffffff,
    emissiveMap: signTex,
    emissiveIntensity: 0,
    roughness: 0.4,
  });
  nightMaterials.push(signMat);
  addMesh(group, new THREE.BoxGeometry(4.2, 0.95, 0.14), signMat, 0, 3.05, 0.15);

  // Rooftop solar panels
  const solarMat = new THREE.MeshPhongMaterial({
    map: loadTexture('solar_panel.png', 2, 1),
    shininess: 85,
    specular: 0x7799bb,
  });
  for (let i = -1; i <= 1; i++) {
    const px = i * 2.5;
    const panel = addMesh(group, new THREE.BoxGeometry(2.0, 0.08, 1.3), solarMat, px, 4.2, -1.6);
    panel.rotation.x = 0.38;
    addMesh(group, new THREE.CylinderGeometry(0.05, 0.05, 0.45, 6), darkMetalMaterial, px, 3.98, -1.8);
  }

  // Courtyard & multi-use sports court at local front (+Z)
  const courtBorderMat = new THREE.MeshLambertMaterial({ color: 0x9ca3af });
  const courtMat = new THREE.MeshLambertMaterial({ color: 0x2e7d32 });
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  addMesh(group, new THREE.BoxGeometry(8.6, 0.06, 3.4), courtBorderMat, 0, 0.03, 1.85);
  addMesh(group, new THREE.BoxGeometry(7.8, 0.08, 2.8), courtMat, 0, 0.04, 1.85);
  addMesh(group, new THREE.BoxGeometry(0.08, 0.09, 2.7), lineMat, 0, 0.045, 1.85);
  const centerCircle = addMesh(group, new THREE.RingGeometry(0.42, 0.48, 24), lineMat, 0, 0.09, 1.85);
  centerCircle.rotation.x = -Math.PI / 2;

  // Two basketball hoops at opposite court ends
  const hoopMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
  for (const dir of [-1, 1]) {
    addMesh(group, new THREE.CylinderGeometry(0.05, 0.06, 1.7, 8), darkMetalMaterial, dir * 3.75, 0.85, 1.85);
    addMesh(group, new THREE.BoxGeometry(0.08, 0.55, 0.75), concreteMaterial, dir * 3.6, 1.65, 1.85);
    const rim = addMesh(group, new THREE.TorusGeometry(0.16, 0.03, 8, 16), hoopMat, dir * 3.4, 1.5, 1.85);
    rim.rotation.x = Math.PI / 2;
  }

  return group;
}

/** Fire & Rescue Station: red/concrete hall, wide garage bay doors, watch tower and flashing red beacon. */
function createFireStation(scene, x, z) {
  const group = createBuildingGroup(scene, {
    name: 'Fire & Rescue Station',
    type: 'Emergency Services',
    function: 'Rapid fire suppression & rescue dispatch',
    dayEnergyKw: 240,
    nightEnergyKw: 350,
    status: 'On Standby',
  }, x, z);

  // Main red apparatus bay + concrete upper crew wing
  addFacadeBox(group, 8.4, 3.8, 6.2, 'concrete', 0, 1.9, 0, 0xb92b27);
  addFacadeBox(group, 5.2, 2.2, 4.6, 'concrete', -1.4, 4.9, -0.5, 0xd9dde2);
  addMesh(group, new THREE.BoxGeometry(8.8, 0.3, 6.6), roofMaterial, 0, 3.95, 0);
  addMesh(group, new THREE.BoxGeometry(5.6, 0.25, 5.0), roofMaterial, -1.4, 6.1, -0.5);

  // 3 wide garage bay doors on the front (+Z) facade
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.4 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
  for (const bx of [-2.5, 0, 2.5]) {
    addMesh(group, new THREE.BoxGeometry(2.05, 2.5, 0.14), frameMat, bx, 1.25, 3.1);
    addMesh(group, new THREE.BoxGeometry(1.85, 2.35, 0.18), doorMat, bx, 1.2, 3.12);
    // Horizontal roll-up door ribs
    for (let ry = 0.55; ry <= 2.15; ry += 0.4) {
      addMesh(group, new THREE.BoxGeometry(1.78, 0.05, 0.22), darkMetalMaterial, bx, ry, 3.13);
    }
  }

  // Station header signage
  const fireSignTex = createSignTexture('FIRE & RESCUE', 'UNIT 01 • RAPID RESPONSE', {
    bgTop: '#7f1d1d',
    bgBottom: '#450a0a',
    accent: '#fbbf24',
  });
  const fireSignMat = new THREE.MeshStandardMaterial({
    map: fireSignTex,
    emissive: 0xffffff,
    emissiveMap: fireSignTex,
    emissiveIntensity: 0,
    roughness: 0.4,
  });
  nightMaterials.push(fireSignMat);
  addMesh(group, new THREE.BoxGeometry(5.8, 0.78, 0.14), fireSignMat, 0, 3.25, 3.16);

  // Hose/watch tower on right side + flashing red beacon
  addFacadeBox(group, 2.1, 4.4, 2.1, 'concrete', 2.8, 6.1, -1.5, 0xb92b27);
  addMesh(group, new THREE.BoxGeometry(2.4, 0.25, 2.4), roofMaterial, 2.8, 8.4, -1.5);
  addMesh(group, new THREE.CylinderGeometry(0.14, 0.18, 0.6, 12), darkMetalMaterial, 2.8, 8.8, -1.5);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff2222,
    emissive: 0xff0000,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  addMesh(group, new THREE.SphereGeometry(0.32, 16, 16), beaconMat, 2.8, 9.25, -1.5);
  flashingBeacons.push({ material: beaconMat, speed: 6.0, phase: 0 });

  return group;
}

/** Smart Shopping Mall: modern commercial complex with glass atrium and glowing digital billboard. */
function createSmartMall(scene, x, z) {
  const group = createBuildingGroup(scene, {
    name: 'Smart Shopping Mall',
    type: 'Commercial Complex',
    function: 'Retail, dining, and smart climate hub',
    dayEnergyKw: 560,
    nightEnergyKw: 840,
    status: 'Operational',
  }, x, z);

  // Two-tier commercial podium
  addFacadeBox(group, 7.4, 4.2, 9.2, 'concrete', 0, 2.1, 0, 0xdbe2ea);
  addFacadeBox(group, 6.6, 3.2, 8.2, 'glass', 0, 5.8, 0, 0xbfd8ec);
  addMesh(group, new THREE.BoxGeometry(7.8, 0.3, 9.6), roofMaterial, 0, 4.3, 0);
  addMesh(group, new THREE.BoxGeometry(7.0, 0.25, 8.6), roofMaterial, 0, 7.5, 0);

  // Central glowing glass atrium & skylight ribs on roof + front entrance glass bay
  const atriumMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0xfde68a,
    emissiveIntensity: 0.08,
    roughness: 0.15,
    metalness: 0.25,
    transparent: true,
    opacity: 0.85,
  });
  nightMaterials.push(atriumMat);
  addMesh(group, new THREE.CylinderGeometry(2.1, 2.4, 1.9, 8), atriumMat, 0, 8.45, 0);
  addMesh(group, new THREE.BoxGeometry(3.4, 3.4, 1.4), atriumMat, 0, 1.7, 4.7);
  addMesh(group, new THREE.BoxGeometry(4.0, 0.25, 1.8), darkMetalMaterial, 0, 3.5, 4.85);

  // Glowing digital billboard (CanvasTexture) mounted on East (+X) / front corner
  const billboardTex = createSignTexture('SMART MALL', 'ECO PLAZA • OPEN 24/7', {
    width: 512,
    height: 256,
    bgTop: '#090d16',
    bgBottom: '#1e1b4b',
    accent: '#22d3ee',
    textColor: '#fde047',
  });
  const billboardMat = new THREE.MeshStandardMaterial({
    map: billboardTex,
    emissive: 0xffffff,
    emissiveMap: billboardTex,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  addMesh(group, new THREE.BoxGeometry(0.24, 2.6, 4.8), darkMetalMaterial, 3.72, 6.0, 1.2);
  addMesh(group, new THREE.BoxGeometry(0.12, 2.3, 4.4), billboardMat, 3.84, 6.0, 1.2);

  return group;
}

/** City Data & Telecom Center: high-tech hub with rooftop satellite dishes and communications spire. */
function createDataCenter(scene, x, z) {
  const group = createBuildingGroup(scene, {
    name: 'City Data & Telecom Center',
    type: 'Telecom & Data Hub',
    function: 'Cloud compute, 5G routing & city telemetry',
    dayEnergyKw: 680,
    nightEnergyKw: 810,
    status: 'Operational',
  }, x, z);

  // Main fortified server hall + upper network operations deck
  addFacadeBox(group, 7.8, 5.2, 8.6, 'concrete', 0, 2.6, 0, 0x6f8299);
  addFacadeBox(group, 5.4, 2.6, 5.8, 'glass', 0, 6.5, 0, 0x8fb8de);
  addMesh(group, new THREE.BoxGeometry(8.2, 0.32, 9.0), roofMaterial, 0, 5.35, 0);
  addMesh(group, new THREE.BoxGeometry(5.8, 0.28, 6.2), roofMaterial, 0, 7.9, 0);

  // Rooftop chiller units
  for (const cx of [-2.9, 2.9]) {
    addMesh(group, new THREE.BoxGeometry(1.1, 0.85, 2.2), darkMetalMaterial, cx, 5.9, -2.5);
  }

  // Two parabolic rooftop satellite dishes
  const dishMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.35,
    metalness: 0.3,
    side: THREE.DoubleSide,
  });
  for (const [dx, dz, rotY] of [[-1.6, 1.6, 0.5], [1.6, -1.6, -0.4]]) {
    const dishGroup = new THREE.Group();
    dishGroup.position.set(dx, 8.05, dz);
    dishGroup.rotation.y = rotY;

    addMesh(dishGroup, new THREE.CylinderGeometry(0.12, 0.18, 0.9, 10), darkMetalMaterial, 0, 0.45, 0);
    const bowl = addMesh(
      dishGroup,
      new THREE.SphereGeometry(0.95, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.38),
      dishMat,
      0,
      1.1,
      0
    );
    bowl.rotation.x = Math.PI * 0.68;
    addMesh(dishGroup, new THREE.CylinderGeometry(0.03, 0.03, 0.75, 6), darkMetalMaterial, 0, 1.35, 0.35);
    group.add(dishGroup);
  }

  // Tall communications spire with glowing status beacon
  addMesh(group, new THREE.CylinderGeometry(0.28, 0.55, 2.4, 8), darkMetalMaterial, 0, 9.2, 0);
  addMesh(group, new THREE.CylinderGeometry(0.06, 0.18, 6.2, 8), darkMetalMaterial, 0, 13.4, 0);
  const spireRingMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.1,
  });
  const ring1 = addMesh(group, new THREE.TorusGeometry(0.45, 0.06, 8, 24), spireRingMat, 0, 11.4, 0);
  ring1.rotation.x = Math.PI / 2;
  const ring2 = addMesh(group, new THREE.TorusGeometry(0.32, 0.05, 8, 24), spireRingMat, 0, 13.2, 0);
  ring2.rotation.x = Math.PI / 2;

  const spireBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.4,
  });
  addMesh(group, new THREE.SphereGeometry(0.22, 14, 14), spireBeaconMat, 0, 16.6, 0);
  flashingBeacons.push({ material: spireBeaconMat, speed: 3.2, phase: 1.4 });

  return group;
}

/**
 * Smart EV Charging Hub: solar canopy, painted green EV bays, charger pedestals,
 * and animated green charge-level LED indicator bars.
 */
function createEVChargingStation(scene, x, z, name, rotationY = 0) {
  const group = createBuildingGroup(scene, {
    name,
    type: 'EV Charging Hub',
    function: 'Fast-charging smart electric vehicle station',
    dayEnergyKw: 140,
    nightEnergyKw: 240,
    status: 'Charging Active',
  }, x, z, rotationY);

  // Concrete pad & 2 green EV bay markings
  const padMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const bayMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
  addMesh(group, new THREE.BoxGeometry(3.4, 0.08, 2.6), padMat, 0, 0.04, 0);
  addMesh(group, new THREE.BoxGeometry(1.15, 0.09, 2.0), bayMat, -0.82, 0.05, 0.1);
  addMesh(group, new THREE.BoxGeometry(1.15, 0.09, 2.0), bayMat, 0.82, 0.05, 0.1);

  // Canopy pillars & angled solar canopy roof
  addMesh(group, new THREE.CylinderGeometry(0.08, 0.1, 2.4, 10), darkMetalMaterial, -1.45, 1.24, -0.95);
  addMesh(group, new THREE.CylinderGeometry(0.08, 0.1, 2.4, 10), darkMetalMaterial, 1.45, 1.24, -0.95);
  const canopy = addMesh(group, new THREE.BoxGeometry(3.5, 0.14, 2.3), concreteMaterial, 0, 2.48, -0.05);
  canopy.rotation.x = 0.08;

  // Glowing green canopy accent strip
  const stripMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.7,
  });
  addMesh(group, new THREE.BoxGeometry(3.52, 0.12, 0.1), stripMat, 0, 2.38, 1.08);

  // Two EV charger pedestals with 4 animated green charge-level LED bars each
  const pedestalMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });

  [-0.82, 0.82].forEach((px, stationIdx) => {
    addMesh(group, new THREE.BoxGeometry(0.42, 1.45, 0.32), pedestalMat, px, 0.76, -0.85);
    addMesh(group, new THREE.BoxGeometry(0.32, 0.75, 0.04), screenMat, px, 0.92, -0.68);

    const segments = [];
    for (let s = 0; s < 4; s++) {
      const ledMat = new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x22c55e,
        emissiveIntensity: 1.0,
        roughness: 0.25,
      });
      addMesh(group, new THREE.BoxGeometry(0.22, 0.1, 0.05), ledMat, px, 0.65 + s * 0.16, -0.66);
      segments.push(ledMat);
    }
    evChargeBars.push({ segments, phaseOffset: stationIdx * 1.1 + x * 0.2 });
  });

  return group;
}

/**
 * Builds orthogonal 90-degree curbside Smart Grid power conduits along outer sidewalk edges
 * (x = +/-6.15, z = +/-6.15) with traveling energy pulse spheres.
 *
 * @param {THREE.Scene} scene
 */
function createSmartGridConduits(scene) {
  const conduitGroup = new THREE.Group();
  conduitGroup.name = 'smart-grid-conduits';

  conduitMaterial = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.75,
    roughness: 0.3,
    metalness: 0.2,
  });

  pulseSphereMaterial = new THREE.MeshStandardMaterial({
    color: 0x86efac,
    emissive: 0x4ade80,
    emissiveIntensity: 1.6,
    roughness: 0.15,
  });

  const y = 0.05;
  const radius = 0.06;
  const jointGeo = new THREE.SphereGeometry(0.068, 8, 8);
  const pulseGeo = new THREE.SphereGeometry(0.13, 10, 10);

  // Strictly orthogonal (X-only or Z-only) paths routed along outer sidewalk edges (+/-6.15)
  const paths = [
    // Trunk from Smart Power Plant to SE sidewalk corner
    [[14.5, 17], [6.15, 17], [6.15, 6.15]],
    // SE branch to Smart School
    [[6.15, 6.15], [6.15, 32.2], [26.9, 32.2]],
    // SW branch (crosses South road orthogonally along z = +6.15) to Residential Blocks
    [[6.15, 6.15], [-6.15, 6.15], [-6.15, 15], [-10.3, 15]],
    [[-6.15, 15], [-6.15, 29], [-10.3, 29]],
    // NE branch (crosses East road orthogonally along x = +6.15, skirts North sidewalk z = -6.15 around parking lot)
    [[6.15, 6.15], [6.15, -6.15], [16.5, -6.15], [16.5, -9.5]],
    [[16.5, -9.5], [16.5, -16], [15.0, -16]],
    [[6.15, -6.15], [6.15, -22], [20, -22], [20, -29.1]],
    [[20, -22], [31.5, -22], [31.5, -27.2]],
    // NW branch (crosses North road orthogonally along z = -6.15) to EV Hub, Mall, Tech Tower & Data Center
    [[6.15, -6.15], [-6.15, -6.15], [-6.15, -14], [-8.2, -14]],
    [[-6.15, -14], [-6.15, -21], [-11.2, -21], [-11.2, -22.7]],
    [[-11.2, -21], [-20, -21], [-20, -26]],
    [[-20, -21], [-30.5, -21], [-30.5, -24.1]],
  ];

  const addedJoints = new Set();

  for (const waypoints of paths) {
    const segments = [];
    let totalLength = 0;

    for (let i = 0; i < waypoints.length - 1; i++) {
      const [x1, z1] = waypoints[i];
      const [x2, z2] = waypoints[i + 1];
      const p1 = new THREE.Vector3(x1, y, z1);
      const p2 = new THREE.Vector3(x2, y, z2);
      const len = p1.distanceTo(p2);
      if (len < 0.001) continue;

      const tubeGeo = new THREE.TubeGeometry(new THREE.LineCurve3(p1, p2), 2, radius, 8, false);
      const tubeMesh = new THREE.Mesh(tubeGeo, conduitMaterial);
      tubeMesh.receiveShadow = true;
      conduitGroup.add(tubeMesh);

      for (const [jx, jz] of [[x1, z1], [x2, z2]]) {
        const key = `${jx.toFixed(2)},${jz.toFixed(2)}`;
        if (!addedJoints.has(key)) {
          addedJoints.add(key);
          const joint = new THREE.Mesh(jointGeo, conduitMaterial);
          joint.position.set(jx, y, jz);
          conduitGroup.add(joint);
        }
      }

      segments.push({ p1, p2, len, startDist: totalLength });
      totalLength += len;
    }

    if (segments.length > 0 && totalLength > 0) {
      const pulsesPerPath = totalLength > 20 ? 2 : 1;
      for (let p = 0; p < pulsesPerPath; p++) {
        const sphere = new THREE.Mesh(pulseGeo, pulseSphereMaterial);
        sphere.position.copy(segments[0].p1);
        conduitGroup.add(sphere);
        pulseTracks.push({
          sphere,
          segments,
          totalLength,
          offset: p / pulsesPerPath,
          speed: 5.5,
        });
      }
    }
  }

  scene.add(conduitGroup);
}

/** Solar Microgrid Field: battery storage bank, inverter station, and solar array. */
function createSolarMicrogrid(scene, x, z) {
  const group = createBuildingGroup(scene, {
    name: 'Solar Microgrid Park',
    type: 'Clean Energy Array',
    function: 'Distributed solar capture & grid battery storage',
    dayEnergyKw: 1800,
    nightEnergyKw: 650,
    isGenerator: true,
    status: 'Operational',
  }, x, z);

  addFacadeBox(group, 4.2, 2.4, 3.2, 'concrete', -2.8, 1.2, -2.2, 0xb8c4cf);
  addMesh(group, new THREE.BoxGeometry(4.5, 0.25, 3.5), roofMaterial, -2.8, 2.5, -2.2);

  // Grid battery containers
  const batteryMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 });
  for (const bx of [1.2, 3.4]) {
    addMesh(group, new THREE.BoxGeometry(1.7, 1.8, 3.0), batteryMat, bx, 0.9, -2.2);
  }

  // Solar panel array
  const solarMat = new THREE.MeshPhongMaterial({
    map: loadTexture('solar_panel.png', 2, 1),
    shininess: 85,
    specular: 0x7799bb,
  });
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const px = -3.4 + col * 3.4;
      const pz = 1.2 + row * 2.4;
      const panel = addMesh(group, new THREE.BoxGeometry(2.7, 0.1, 1.6), solarMat, px, 0.85, pz);
      panel.rotation.x = -0.42;
      addMesh(group, new THREE.CylinderGeometry(0.06, 0.06, 0.8, 6), darkMetalMaterial, px, 0.4, pz + 0.3);
    }
  }
  return group;
}

/** Automated Logistics Hub: wide warehouse bay, loading docks, and rooftop solar. */
function createLogisticsHub(scene, x, z) {
  const group = createBuildingGroup(scene, {
    name: 'Automated Logistics Hub',
    type: 'Smart Logistics',
    function: 'EV fleet dispatch & automated supply depot',
    dayEnergyKw: 320,
    nightEnergyKw: 430,
    status: 'Operational',
  }, x, z);

  addFacadeBox(group, 9.6, 4.2, 7.2, 'concrete', 0, 2.1, 0, 0xc4cdd5);
  addMesh(group, new THREE.BoxGeometry(10.0, 0.3, 7.6), roofMaterial, 0, 4.35, 0);
  const dockDoorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
  for (const dx of [-3.0, -1.0, 1.0, 3.0]) {
    addMesh(group, new THREE.BoxGeometry(1.4, 2.2, 0.14), dockDoorMat, dx, 1.1, 3.64);
  }
  return group;
}

/** City Smart Stadium: tiered bowl stands, green pitch, and 4 floodlight towers. */
function createSmartStadium(scene, x, z) {
  const group = createBuildingGroup(scene, {
    name: 'City Smart Stadium',
    type: 'Sports & Events Arena',
    function: 'Community stadium with smart LED floodlights',
    dayEnergyKw: 340,
    nightEnergyKw: 860,
    status: 'Operational',
  }, x, z);

  const pitchMat = new THREE.MeshLambertMaterial({ color: 0x2e8b57 });
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  addMesh(group, new THREE.BoxGeometry(8.6, 0.12, 11.4), pitchMat, 0, 0.06, 0);
  addMesh(group, new THREE.BoxGeometry(8.2, 0.14, 0.1), lineMat, 0, 0.07, 0);
  const circle = addMesh(group, new THREE.RingGeometry(1.1, 1.24, 28), lineMat, 0, 0.15, 0);
  circle.rotation.x = -Math.PI / 2;

  // Tiered stands around all 4 sides
  const standMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.7 });
  for (const dir of [-1, 1]) {
    addMesh(group, new THREE.BoxGeometry(1.8, 2.4, 13.8), standMat, dir * 5.2, 1.2, 0);
    addMesh(group, new THREE.BoxGeometry(1.1, 1.5, 12.6), seatMat, dir * 4.7, 1.0, 0);
    addMesh(group, new THREE.BoxGeometry(11.8, 2.4, 1.8), standMat, 0, 1.2, dir * 6.5);
    addMesh(group, new THREE.BoxGeometry(10.6, 1.5, 1.1), seatMat, 0, 1.0, dir * 6.0);
  }

  // 4 stadium floodlight towers (glow in Night Mode)
  const floodMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0xfef9c3,
    emissiveIntensity: 0,
    roughness: 0.25,
  });
  nightMaterials.push(floodMat);
  for (const [tx, tz] of [[-5.6, -6.8], [5.6, -6.8], [-5.6, 6.8], [5.6, 6.8]]) {
    addMesh(group, new THREE.CylinderGeometry(0.14, 0.22, 6.8, 10), darkMetalMaterial, tx, 3.4, tz);
    addMesh(group, new THREE.BoxGeometry(1.2, 0.65, 0.4), floodMat, tx, 6.9, tz);
  }
  return group;
}

/** Botanical Conservatory: translucent glass dome pavilion & garden base. */
function createBotanicalDome(scene, x, z) {
  const group = createBuildingGroup(scene, {
    name: 'Botanical Conservatory',
    type: 'Eco & Green Space',
    function: 'Climate-controlled urban greenhouse & park',
    dayEnergyKw: 160,
    nightEnergyKw: 270,
    status: 'Operational',
  }, x, z);

  addMesh(group, new THREE.CylinderGeometry(4.4, 4.7, 0.8, 24), concreteMaterial, 0, 0.4, 0);
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0xa7f3d0,
    emissive: 0x34d399,
    emissiveIntensity: 0.05,
    roughness: 0.15,
    metalness: 0.2,
    transparent: true,
    opacity: 0.82,
  });
  nightMaterials.push(domeMat);
  addMesh(
    group,
    new THREE.SphereGeometry(4.1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    domeMat,
    0,
    0.8,
    0
  );
  // Decorative greenery core visible inside the glass dome
  const foliageMat = new THREE.MeshLambertMaterial({ color: 0x16a34a });
  addMesh(group, new THREE.ConeGeometry(1.4, 2.8, 10), foliageMat, 0, 2.0, 0);
  return group;
}

/**
 * Builds every smart building and places it in its own city block,
 * keeping clear of the roads and sidewalks created in environment.js.
 *
 * @param {THREE.Scene} scene
 * @returns {THREE.Group[]} The list of selectable buildings
 */
export function createBuildings(scene) {
  // North-west block: business, commercial & telecom district
  createSkyscraper(scene, -14, -14, 26, 'Central Tower');
  createSkyscraper(scene, -28, -12, 20, 'Business Tower');
  createSkyscraper(scene, -20, -30, 23, 'Tech Tower');
  createSmartMall(scene, -11.2, -27.5);
  createDataCenter(scene, -30.5, -28.5);
  createEVChargingStation(scene, -8.2, -14, 'Commercial EV Charging Hub', Math.PI / 2);
  createSkyscraper(scene, -47, -18, 17, 'Innovation Tower');
  createSolarMicrogrid(scene, -47, -40);

  // North-east block: public services & medical hub (keeps clear of parking lot at (10.5, -12.5))
  createHospital(scene, 22, -16);
  createPoliceStation(scene, 20, -33);
  createFireStation(scene, 31.5, -31);
  createEVChargingStation(scene, 16.5, -9.5, 'Hospital EV Charging Hub', 0);
  createSkyscraper(scene, 47, -20, 15, 'University Tech Wing');
  createLogisticsHub(scene, 47, -40);

  // South-east block: energy, education & sports
  createPowerPlant(scene, 20, 17);
  createSmartSchool(scene, 31.2, 32.2);
  createSmartStadium(scene, 48, 24);
  createBotanicalDome(scene, 47, 45);

  // South-west block: housing
  createResidentialBlock(scene, -14, 15, 'Residential Block A', 6);
  createResidentialBlock(scene, -27, 15, 'Residential Block B', 5);
  createResidentialBlock(scene, -14, 29, 'Residential Block C', 7);
  createResidentialBlock(scene, -28, 30, 'Residential Block D', 4);
  createResidentialBlock(scene, -46, 18, 'Residential Block E', 5);
  createResidentialBlock(scene, -46, 32, 'Residential Block F', 6);
  createResidentialBlock(scene, -46, 46, 'Residential Block G', 4);

  // Outer North/South Smart Districts (widely spaced for an open, uncluttered city)
  createInnovationHub(scene, -30, -68);
  createMobilityHub(scene, 30, -68);
  createVerticalFarm(scene, 30, 68);
  createScienceDome(scene, -30, 68);

  // Orthogonal Smart Grid power conduits connecting Power Plant to city blocks
  createSmartGridConduits(scene);
  syncBuildingEnergyProfiles();
  updateGridTelemetry(0);

  return buildings;
}

/**
 * Switches the lit windows and grid mode on or off. Called by dayNight.js when the mode changes.
 *
 * @param {boolean} isNight
 */
export function setBuildingsNightMode(isNight) {
  isNightMode = Boolean(isNight);
  nightMaterials.forEach((material) => {
    material.emissiveIntensity = isNightMode ? 1.0 : 0;
  });
  syncBuildingEnergyProfiles();
  updateGridTelemetry(0);
}

/** Updates live Smart Grid telemetry by summing every building's Day/Night kW profile. */
function updateGridTelemetry(elapsedSeconds) {
  let genBase = 0;
  let consBase = 0;

  for (const group of buildings) {
    const data = group.userData;
    const kw = isNightMode ? data.nightEnergyKw : data.dayEnergyKw;
    if (typeof kw !== 'number') continue;
    if (data.isGenerator) {
      genBase += kw;
    } else {
      consBase += kw;
    }
  }

  const wave = Math.sin(elapsedSeconds * 0.9);
  const demandWave = Math.cos(elapsedSeconds * 0.7);

  currentGenerationKw = Math.round((genBase || 5200) + wave * 75);
  currentConsumptionKw = Math.round((consBase || 3560) + demandWave * 70);
  currentGridStatus = currentConsumptionKw / Math.max(1, currentGenerationKw) >= 0.88 ? 'High Load' : 'Optimal';
}

/**
 * Returns live Smart Grid telemetry metrics for the HUD.
 *
 * @returns {{ generationKw: number, consumptionKw: number, netKw: number, loadPercent: number, status: 'Optimal' | 'High Load', isNight: boolean }}
 */
export function getGridStats() {
  return {
    generationKw: currentGenerationKw,
    consumptionKw: currentConsumptionKw,
    netKw: currentGenerationKw - currentConsumptionKw,
    loadPercent: Math.round((currentConsumptionKw / Math.max(1, currentGenerationKw)) * 100),
    status: currentGridStatus,
    isNight: isNightMode,
  };
}

/**
 * Animates wind turbine rotors, flashing beacons, EV charge-level LED bars,
 * Smart Grid conduit colors, and traveling energy pulse spheres.
 *
 * @param {number} elapsedSeconds - Time since the page loaded, in seconds
 */
export function updateBuildings(elapsedSeconds) {
  rotors.forEach((rotor) => {
    rotor.rotation.z = elapsedSeconds * 1.4;
  });

  // Flashing emergency/telecom beacons
  flashingBeacons.forEach(({ material, speed, phase }) => {
    const pulse = 0.5 + 0.5 * Math.sin(elapsedSeconds * speed + phase);
    material.emissiveIntensity = 0.25 + pulse * 1.6;
  });

  // EV charging station sequential green LED bars
  evChargeBars.forEach(({ segments, phaseOffset }) => {
    const level = ((elapsedSeconds * 1.4 + phaseOffset) % (segments.length + 1));
    segments.forEach((ledMat, idx) => {
      const lit = idx < Math.floor(level);
      ledMat.color.setHex(lit ? 0x4ade80 : 0x14532d);
      ledMat.emissive.setHex(lit ? 0x22c55e : 0x052e16);
      ledMat.emissiveIntensity = lit ? 1.35 : 0.15;
    });
  });

  // Smart Grid conduit Day (green) vs Night (pulsing amber/red)
  if (conduitMaterial && pulseSphereMaterial) {
    if (isNightMode) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsedSeconds * 4.2);
      const amber = new THREE.Color(0xf59e0b);
      const red = new THREE.Color(0xef4444);
      const mixed = amber.clone().lerp(red, pulse);
      conduitMaterial.color.copy(mixed);
      conduitMaterial.emissive.copy(mixed);
      conduitMaterial.emissiveIntensity = 0.75 + pulse * 0.55;

      pulseSphereMaterial.color.setHex(0xfde047);
      pulseSphereMaterial.emissive.copy(mixed);
      pulseSphereMaterial.emissiveIntensity = 1.6;
    } else {
      conduitMaterial.color.setHex(0x22c55e);
      conduitMaterial.emissive.setHex(0x16a34a);
      conduitMaterial.emissiveIntensity = 0.75;

      pulseSphereMaterial.color.setHex(0x86efac);
      pulseSphereMaterial.emissive.setHex(0x4ade80);
      pulseSphereMaterial.emissiveIntensity = 1.5;
    }
  }

  // Advance energy pulse spheres along orthogonal conduit paths
  for (const track of pulseTracks) {
    const dist = ((elapsedSeconds * track.speed + track.offset * track.totalLength) % track.totalLength);
    for (const seg of track.segments) {
      if (dist <= seg.startDist + seg.len) {
        const t = (dist - seg.startDist) / seg.len;
        track.sphere.position.lerpVectors(seg.p1, seg.p2, t);
        break;
      }
    }
  }

  updateGridTelemetry(elapsedSeconds);
}
