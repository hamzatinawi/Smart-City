import * as THREE from 'three';

/** Selectable buildings (each one is a THREE.Group). Used by interaction.js for raycasting. */
const buildings = [];

/** Facade materials whose window lights are switched on at night. */
const nightMaterials = [];

/** Wind turbine rotors that spin every frame. */
const rotors = [];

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

/** Creates an empty building group carrying the data shown in the info card. */
function createBuildingGroup(scene, info, x, z, rotationY = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;
  group.userData = { isBuilding: true, ...info };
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
    energy: Math.round(height * 40) + ' kWh',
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
    energy: '850 kWh',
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
    energy: '420 kWh',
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
    energy: '+5200 kWh (produces)',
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
    energy: floors * 60 + ' kWh',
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
    energy: '1450 kWh',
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
    energy: '620 kWh',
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
    energy: '780 kWh',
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
    energy: '510 kWh',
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
 * Builds every smart building and places it in its own city block,
 * keeping clear of the roads and sidewalks created in environment.js.
 *
 * @param {THREE.Scene} scene
 * @returns {THREE.Group[]} The list of selectable buildings
 */
export function createBuildings(scene) {
  // North-west block: business district
  createSkyscraper(scene, -14, -14, 26, 'Central Tower');
  createSkyscraper(scene, -28, -12, 20, 'Business Tower');
  createSkyscraper(scene, -20, -30, 23, 'Tech Tower');

  // North-east block: public services
  createHospital(scene, 22, -16);
  createPoliceStation(scene, 20, -33);

  // South-east block: energy
  createPowerPlant(scene, 20, 17);

  // South-west block: housing
  createResidentialBlock(scene, -14, 15, 'Residential Block A', 6);
  createResidentialBlock(scene, -27, 15, 'Residential Block B', 5);
  createResidentialBlock(scene, -14, 29, 'Residential Block C', 7);
  createResidentialBlock(scene, -28, 30, 'Residential Block D', 4);

  // Outer Smart Districts (expanding the city skyline)
  createInnovationHub(scene, -47, -18);
  createMobilityHub(scene, 47, -18);
  createVerticalFarm(scene, 47, 18);
  createScienceDome(scene, -47, 18);

  return buildings;
}

/**
 * Switches the lit windows on or off. Called by dayNight.js when the mode changes.
 *
 * @param {boolean} isNight
 */
export function setBuildingsNightMode(isNight) {
  nightMaterials.forEach((material) => {
    material.emissiveIntensity = isNight ? 1.0 : 0;
  });
}

/**
 * Spins the wind turbine rotors. Call it every frame from the animation loop.
 *
 * @param {number} elapsedSeconds - Time since the page loaded, in seconds
 */
export function updateBuildings(elapsedSeconds) {
  rotors.forEach((rotor) => {
    rotor.rotation.z = elapsedSeconds * 1.4;
  });
}
