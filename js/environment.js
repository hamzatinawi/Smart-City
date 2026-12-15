import * as THREE from 'three';

const TREE_GREENS = [0x2d6a4f, 0x386641, 0x40916c, 0x4f772d];
const PARKED_CAR_COLORS = [0x3b82f6, 0xeab308, 0x10b981, 0x8b5cf6];

/**
 * Builds a low-poly tree (either layered pine cones or rounded leafy spheres).
 *
 * @param {number} scale
 * @param {boolean} isPine
 * @param {number} foliageColor
 * @param {object} shared
 * @returns {THREE.Group}
 */
function createLowPolyTree(scale, isPine, foliageColor, shared) {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(shared.trunkGeo, shared.trunkMat);
  trunk.position.y = 0.7;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({
    color: foliageColor,
    roughness: 0.88,
  });

  if (isPine) {
    const lowerCone = new THREE.Mesh(shared.pineLowerGeo, foliageMat);
    lowerCone.position.y = 2.2;
    lowerCone.castShadow = true;
    lowerCone.receiveShadow = true;

    const upperCone = new THREE.Mesh(shared.pineUpperGeo, foliageMat);
    upperCone.position.y = 3.3;
    upperCone.castShadow = true;
    upperCone.receiveShadow = true;

    tree.add(lowerCone, upperCone);
  } else {
    const mainCrown = new THREE.Mesh(shared.leafMainGeo, foliageMat);
    mainCrown.position.y = 2.25;
    mainCrown.castShadow = true;
    mainCrown.receiveShadow = true;

    const topCrown = new THREE.Mesh(shared.leafTopGeo, foliageMat);
    topCrown.position.set(0.25, 2.95, 0.15);
    topCrown.castShadow = true;
    topCrown.receiveShadow = true;

    tree.add(mainCrown, topCrown);
  }

  tree.scale.setScalar(scale);
  return tree;
}

/**
 * Places perimeter trees along the outer city borders (x = +/-38.5, z = +/-38.5)
 * while leaving clear gaps at the 4 road exits.
 *
 * @param {THREE.Scene} scene
 */
function createPerimeterTrees(scene) {
  const treesGroup = new THREE.Group();
  treesGroup.name = 'perimeter-trees';

  const shared = {
    trunkGeo: new THREE.CylinderGeometry(0.16, 0.24, 1.4, 7),
    trunkMat: new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 }),
    pineLowerGeo: new THREE.ConeGeometry(1.15, 2.4, 7),
    pineUpperGeo: new THREE.ConeGeometry(0.85, 1.9, 7),
    leafMainGeo: new THREE.SphereGeometry(1.1, 8, 7),
    leafTopGeo: new THREE.SphereGeometry(0.75, 7, 6),
  };

  const border = 38.5;
  const roadGapHalf = 7.5;
  const placements = [];

  for (let coord = -38.5; coord <= 38.5; coord += 5.5) {
    if (Math.abs(coord) >= roadGapHalf) {
      placements.push([-border, coord], [border, coord]);
    }
  }
  for (let coord = -33; coord <= 33; coord += 5.5) {
    if (Math.abs(coord) >= roadGapHalf) {
      placements.push([coord, -border], [coord, border]);
    }
  }

  placements.forEach(([x, z], index) => {
    const scale = 0.85 + ((index * 37) % 10) * 0.04;
    const isPine = index % 2 === 0;
    const color = TREE_GREENS[index % TREE_GREENS.length];
    const tree = createLowPolyTree(scale, isPine, color, shared);
    tree.position.set(x, 0, z);
    tree.rotation.y = (index * 1.1) % (Math.PI * 2);
    treesGroup.add(tree);
  });

  scene.add(treesGroup);
}

/**
 * Builds a parked low-poly car mesh group facing local +Z.
 *
 * @param {number} colorHex
 * @param {object} sharedMaterials
 * @returns {THREE.Group}
 */
function createParkedCar(colorHex, sharedMaterials) {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.35,
    metalness: 0.2,
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.44, 2.35), bodyMat);
  chassis.position.y = 0.42;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  car.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.38, 1.28), bodyMat);
  cabin.position.set(0, 0.82, -0.1);
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  car.add(cabin);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.26, 1.14), sharedMaterials.glass);
  glass.position.set(0, 0.81, -0.1);
  car.add(glass);

  const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.16, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelCoords = [
    [-0.63, 0.22, 0.72],
    [0.63, 0.22, 0.72],
    [-0.63, 0.22, -0.72],
    [0.63, 0.22, -0.72],
  ];
  for (const [wx, wy, wz] of wheelCoords) {
    const wheel = new THREE.Mesh(wheelGeo, sharedMaterials.tire);
    wheel.position.set(wx, wy, wz);
    wheel.castShadow = true;
    car.add(wheel);
  }

  return car;
}

/**
 * Builds a 6-slot Smart Parking Lot at (10.5, 0, -12.5) clear of roads,
 * sidewalks, and nearby buildings, with 4 parked cars, 2 empty slots,
 * and overhead occupancy sensor spheres (green = free, red = occupied).
 *
 * @param {THREE.Scene} scene
 * @returns {{ group: THREE.Group, totalSlots: number, occupiedCount: number, freeCount: number, slots: Array }}
 */
function createSmartParkingLot(scene) {
  const parkingGroup = new THREE.Group();
  parkingGroup.name = 'smart-parking-lot';
  parkingGroup.position.set(10.5, 0, -12.5);

  const padWidth = 7.6;
  const padDepth = 9.0;
  const padHeight = 0.06;

  // Paved asphalt lot pad
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(padWidth, padHeight, padDepth),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 })
  );
  pad.position.y = padHeight / 2;
  pad.receiveShadow = true;
  parkingGroup.add(pad);

  // Painted stall divider lines
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const dividerGeo = new THREE.BoxGeometry(2.7, 0.01, 0.08);
  const dividerZs = [-4.1, -1.4, 1.4, 4.1];
  for (const xSide of [-2.1, 2.1]) {
    for (const zLine of dividerZs) {
      const line = new THREE.Mesh(dividerGeo, lineMat);
      line.position.set(xSide, padHeight + 0.005, zLine);
      line.receiveShadow = true;
      parkingGroup.add(line);
    }
  }

  const sharedMaterials = {
    pole: new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.4 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.3 }),
  };

  const poleGeo = new THREE.CylinderGeometry(0.05, 0.06, 2.5, 8);
  const armGeo = new THREE.BoxGeometry(1.55, 0.06, 0.06);
  const sensorGeo = new THREE.SphereGeometry(0.18, 12, 12);

  // 6 slots (2 columns x 3 rows): 4 occupied, 2 free
  const slotConfigs = [
    { id: 'P1', x: -2.1, z: -2.75, facing: Math.PI / 2, occupied: true },
    { id: 'P2', x: -2.1, z: 0.0, facing: Math.PI / 2, occupied: false },
    { id: 'P3', x: -2.1, z: 2.75, facing: Math.PI / 2, occupied: true },
    { id: 'P4', x: 2.1, z: -2.75, facing: -Math.PI / 2, occupied: true },
    { id: 'P5', x: 2.1, z: 0.0, facing: -Math.PI / 2, occupied: true },
    { id: 'P6', x: 2.1, z: 2.75, facing: -Math.PI / 2, occupied: false },
  ];

  const slots = [];
  let carIndex = 0;

  for (const cfg of slotConfigs) {
    // Overhead sensor post mounted at outer edge of the slot
    const postX = cfg.x < 0 ? -3.45 : 3.45;
    const armOffsetX = cfg.x < 0 ? 0.72 : -0.72;

    const post = new THREE.Mesh(poleGeo, sharedMaterials.pole);
    post.position.set(postX, padHeight + 1.25, cfg.z);
    post.castShadow = true;
    parkingGroup.add(post);

    const arm = new THREE.Mesh(armGeo, sharedMaterials.pole);
    arm.position.set(postX + armOffsetX, padHeight + 2.48, cfg.z);
    arm.castShadow = true;
    parkingGroup.add(arm);

    const sensorMat = new THREE.MeshBasicMaterial({
      color: cfg.occupied ? 0xef4444 : 0x22c55e,
    });
    const indicator = new THREE.Mesh(sensorGeo, sensorMat);
    indicator.position.set(cfg.x, padHeight + 2.38, cfg.z);
    indicator.name = `parking-sensor-${cfg.id}`;
    parkingGroup.add(indicator);

    if (cfg.occupied) {
      const car = createParkedCar(
        PARKED_CAR_COLORS[carIndex % PARKED_CAR_COLORS.length],
        sharedMaterials
      );
      car.position.set(cfg.x, padHeight, cfg.z);
      car.rotation.y = cfg.facing;
      car.name = `parked-car-${cfg.id}`;
      parkingGroup.add(car);
      carIndex += 1;
    }

    slots.push({
      id: cfg.id,
      occupied: cfg.occupied,
      indicator,
    });
  }

  scene.add(parkingGroup);

  const occupiedCount = slots.filter((s) => s.occupied).length;
  return {
    group: parkingGroup,
    totalSlots: slots.length,
    occupiedCount,
    freeCount: slots.length - occupiedCount,
    slots,
  };
}

/**
 * Builds the city environment: extended outer terrain, grass ground,
 * cross-intersection roads, sidewalks, 4 corner streetlamps,
 * perimeter trees, and the 6-slot Smart Parking Lot.
 *
 * @param {THREE.Scene} scene
 * @returns {{ streetLamps: Array<{ bulb: THREE.Mesh, position: THREE.Vector3 }>, parkingLot: object }}
 */
export function createEnvironment(scene) {
  const textureLoader = new THREE.TextureLoader();

  // 1. Load local textures
  const grassTexture = textureLoader.load('textures/grass.jpg');
  grassTexture.wrapS = THREE.RepeatWrapping;
  grassTexture.wrapT = THREE.RepeatWrapping;
  grassTexture.repeat.set(16, 16);
  grassTexture.colorSpace = THREE.SRGBColorSpace;

  const asphaltTexture = textureLoader.load('textures/asphalt.jpg');
  asphaltTexture.wrapS = THREE.RepeatWrapping;
  asphaltTexture.wrapT = THREE.RepeatWrapping;
  asphaltTexture.repeat.set(2, 9);
  asphaltTexture.colorSpace = THREE.SRGBColorSpace;

  const intersectionAsphalt = asphaltTexture.clone();
  intersectionAsphalt.repeat.set(2, 2);
  intersectionAsphalt.needsUpdate = true;

  // 2. Extended Outer Horizon Terrain (surrounds the 80x80 city tile)
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400),
    new THREE.MeshStandardMaterial({ color: 0x3f6a34, roughness: 0.95 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.05;
  outerGround.receiveShadow = true;
  scene.add(outerGround);

  // 3. Base Grass Ground
  const groundGeometry = new THREE.PlaneGeometry(80, 80);
  const groundMaterial = new THREE.MeshStandardMaterial({
    map: grassTexture,
    roughness: 0.9,
  });
  const ground = new THREE.Mesh(groundGeometry, groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 4. Cross-Intersection Roads (non-overlapping segments to avoid z-fighting)
  const roadWidth = 8;
  const armLength = 36; // Extends from +/-4 to +/-40
  const roadY = 0.02;

  const roadArmMatNS = new THREE.MeshStandardMaterial({
    map: asphaltTexture,
    roughness: 0.85,
  });

  const roadArmMatEW = new THREE.MeshStandardMaterial({
    map: asphaltTexture,
    roughness: 0.85,
  });

  // Center intersection square
  const centerGeo = new THREE.PlaneGeometry(roadWidth, roadWidth);
  const centerMat = new THREE.MeshStandardMaterial({
    map: intersectionAsphalt,
    roughness: 0.85,
  });
  const centerRoad = new THREE.Mesh(centerGeo, centerMat);
  centerRoad.rotation.x = -Math.PI / 2;
  centerRoad.position.y = roadY;
  centerRoad.receiveShadow = true;
  scene.add(centerRoad);

  // North & South road arms (along Z axis)
  const nsGeo = new THREE.PlaneGeometry(roadWidth, armLength);
  for (const dir of [-1, 1]) {
    const roadNS = new THREE.Mesh(nsGeo, roadArmMatNS);
    roadNS.rotation.x = -Math.PI / 2;
    roadNS.position.set(0, roadY, dir * (roadWidth / 2 + armLength / 2));
    roadNS.receiveShadow = true;
    scene.add(roadNS);
  }

  // East & West road arms (along X axis)
  const ewGeo = new THREE.PlaneGeometry(armLength, roadWidth);
  for (const dir of [-1, 1]) {
    const roadEW = new THREE.Mesh(ewGeo, roadArmMatEW);
    roadEW.rotation.x = -Math.PI / 2;
    roadEW.position.set(dir * (roadWidth / 2 + armLength / 2), roadY, 0);
    roadEW.receiveShadow = true;
    scene.add(roadEW);
  }

  // Dashed lane divider markings along the 4 road arms
  const dashMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.6,
  });
  const dashGeoNS = new THREE.PlaneGeometry(0.22, 2.2);
  const dashGeoEW = new THREE.PlaneGeometry(2.2, 0.22);

  for (let offset = 7; offset <= 37; offset += 5) {
    for (const dir of [-1, 1]) {
      const dashNS = new THREE.Mesh(dashGeoNS, dashMat);
      dashNS.rotation.x = -Math.PI / 2;
      dashNS.position.set(0, roadY + 0.01, dir * offset);
      dashNS.receiveShadow = true;
      scene.add(dashNS);

      const dashEW = new THREE.Mesh(dashGeoEW, dashMat);
      dashEW.rotation.x = -Math.PI / 2;
      dashEW.position.set(dir * offset, roadY + 0.01, 0);
      dashEW.receiveShadow = true;
      scene.add(dashEW);
    }
  }

  // 5. Sidewalks bordering the cross intersection
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0xb0b7c0,
    roughness: 0.85,
  });
  const sidewalkWidth = 2;
  const sidewalkHeight = 0.16;

  // Sidewalks along N/S arms (length 36: includes corners at z = +/-4..6)
  const swGeoNS = new THREE.BoxGeometry(sidewalkWidth, sidewalkHeight, 36);
  // Sidewalks along E/W arms (length 34: meets corners cleanly at x = +/-6)
  const swGeoEW = new THREE.BoxGeometry(34, sidewalkHeight, sidewalkWidth);

  for (const xDir of [-1, 1]) {
    for (const zDir of [-1, 1]) {
      const swNS = new THREE.Mesh(swGeoNS, sidewalkMat);
      swNS.position.set(xDir * 5, sidewalkHeight / 2, zDir * 22);
      swNS.receiveShadow = true;
      swNS.castShadow = true;
      scene.add(swNS);

      const swEW = new THREE.Mesh(swGeoEW, sidewalkMat);
      swEW.position.set(xDir * 23, sidewalkHeight / 2, zDir * 5);
      swEW.receiveShadow = true;
      swEW.castShadow = true;
      scene.add(swEW);
    }
  }

  // 6. Four Corner Streetlamps
  const streetLamps = [];
  const poleHeight = 4.5;
  const poleGeo = new THREE.CylinderGeometry(0.12, 0.16, poleHeight, 12);
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x2f3640,
    metalness: 0.5,
    roughness: 0.5,
  });
  const bulbGeo = new THREE.SphereGeometry(0.35, 16, 16);

  const cornerPositions = [
    [5.2, 5.2],
    [-5.2, 5.2],
    [5.2, -5.2],
    [-5.2, -5.2],
  ];

  for (const [x, z] of cornerPositions) {
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(x, sidewalkHeight + poleHeight / 2, z);
    pole.castShadow = true;
    pole.receiveShadow = true;
    scene.add(pole);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.3,
    });
    const bulbY = sidewalkHeight + poleHeight + 0.15;
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(x, bulbY, z);
    scene.add(bulb);

    streetLamps.push({
      bulb,
      position: new THREE.Vector3(x, bulbY, z),
    });
  }

  // 7. Perimeter Trees & Smart Parking Lot
  createPerimeterTrees(scene);
  const parkingLot = createSmartParkingLot(scene);

  return { streetLamps, parkingLot };
}
