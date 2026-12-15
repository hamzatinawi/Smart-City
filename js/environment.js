import * as THREE from 'three';

const TREE_GREENS = [0x2d6a4f, 0x386641, 0x40916c, 0x4f772d];

/**
 * Builds one low-poly tree (pine or rounded leafy crown).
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
 * Builds distant rolling hills around the outer countryside so the world
 * blends naturally into the sky horizon instead of ending as a flat square.
 */
function createHorizonHills(scene) {
  const hillsGroup = new THREE.Group();
  hillsGroup.name = 'horizon-hills';

  const hillColors = [0x3b6633, 0x45733b, 0x355c2e, 0x4c7c42];
  const hillGeo = new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);

  const hillCount = 28;
  for (let i = 0; i < hillCount; i++) {
    const angle = (i / hillCount) * Math.PI * 2 + (i % 2) * 0.08;
    const radius = 128 + (i % 3) * 34;
    const width = 34 + (i % 4) * 12;
    const height = 10 + (i % 5) * 4.5;
    const depth = 28 + (i % 3) * 10;

    const hillMat = new THREE.MeshLambertMaterial({
      color: hillColors[i % hillColors.length],
    });
    const hill = new THREE.Mesh(hillGeo, hillMat);
    hill.position.set(Math.cos(angle) * radius, -0.2, Math.sin(angle) * radius);
    hill.scale.set(width, height, depth);
    hill.rotation.y = angle;
    hill.receiveShadow = true;
    hillsGroup.add(hill);
  }

  scene.add(hillsGroup);
}

/**
 * Builds 4 covered Highway Entry/Exit Tunnels at the 4 road ends (|coord| = 49..65)
 * embedded inside grassy hillside berms so vehicles enter and exit seamlessly
 * without ever popping in or out of thin air.
 */
function createHighwayTunnels(scene) {
  const tunnelsGroup = new THREE.Group();
  tunnelsGroup.name = 'highway-tunnels';

  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82 });
  const darkConcreteMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
  const voidMat = new THREE.MeshBasicMaterial({ color: 0x050811 });
  const bermMat = new THREE.MeshStandardMaterial({ color: 0x3f6d34, roughness: 0.92 });
  const signMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5 });
  const tunnelLightMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });

  const bermGeo = new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);

  const configs = [
    { x: 0, z: 57, rotY: 0 },           // South exit/entry (mouth at z = 49)
    { x: 0, z: -57, rotY: Math.PI },    // North exit/entry (mouth at z = -49)
    { x: 57, z: 0, rotY: Math.PI / 2 }, // East exit/entry (mouth at x = 49)
    { x: -57, z: 0, rotY: -Math.PI / 2 }, // West exit/entry (mouth at x = -49)
  ];

  for (const { x, z, rotY } of configs) {
    const portal = new THREE.Group();
    portal.position.set(x, 0, z);
    portal.rotation.y = rotY;

    // Concrete retaining walls (local Z from -8 to +8 -> 16 units long)
    const wallGeo = new THREE.BoxGeometry(1.1, 3.8, 16);
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(wallGeo, concreteMat);
      wall.position.set(side * 4.55, 1.9, 0);
      wall.castShadow = true;
      wall.receiveShadow = true;
      portal.add(wall);
    }

    // Tunnel roof deck
    const roof = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.75, 16), darkConcreteMat);
    roof.position.set(0, 4.15, 0);
    roof.castShadow = true;
    roof.receiveShadow = true;
    portal.add(roof);

    // Front portal header & green highway sign
    const header = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.9, 0.9), concreteMat);
    header.position.set(0, 4.35, -7.8);
    header.castShadow = true;
    portal.add(header);

    const hwySign = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.75, 0.14), signMat);
    hwySign.position.set(0, 4.42, -8.3);
    portal.add(hwySign);

    // Dark tunnel back-wall & interior ceiling strips so tunnel interior looks deep and dark
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 3.9), voidMat);
    backWall.position.set(0, 1.95, 7.85);
    backWall.rotation.y = Math.PI;
    portal.add(backWall);

    for (const lz of [-5.5, -1.5, 2.5]) {
      const lightStrip = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 0.45), tunnelLightMat);
      lightStrip.position.set(0, 3.74, lz);
      portal.add(lightStrip);
    }

    // Landscaped hillside berm covering the tunnel top and sides
    const berm = new THREE.Mesh(bermGeo, bermMat);
    berm.position.set(0, 0, 1.4);
    berm.scale.set(11.5, 6.4, 9.2);
    berm.receiveShadow = true;
    berm.castShadow = true;
    portal.add(berm);

    tunnelsGroup.add(portal);
  }

  scene.add(tunnelsGroup);
}

/**
 * Places perimeter & avenue trees across the expanded 128x128 city without overlapping
 * roads, tunnels, or inner/outer building plots.
 */
function createCityTrees(scene) {
  const treesGroup = new THREE.Group();
  treesGroup.name = 'city-trees';

  const shared = {
    trunkGeo: new THREE.CylinderGeometry(0.16, 0.24, 1.4, 7),
    trunkMat: new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 }),
    pineLowerGeo: new THREE.ConeGeometry(1.15, 2.4, 7),
    pineUpperGeo: new THREE.ConeGeometry(0.85, 1.9, 7),
    leafMainGeo: new THREE.SphereGeometry(1.1, 8, 7),
    leafTopGeo: new THREE.SphereGeometry(0.75, 7, 6),
  };

  const placements = [];
  const outerBorder = 60.5;
  const tunnelGapHalf = 13.5;

  // Outer perimeter ring around the 128x128 city
  for (let coord = -58; coord <= 58; coord += 7) {
    if (Math.abs(coord) >= tunnelGapHalf) {
      placements.push([-outerBorder, coord], [outerBorder, coord], [coord, -outerBorder], [coord, outerBorder]);
    }
  }

  // Parkland tree clusters in open green buffers between inner and outer districts
  const parkSpots = [
    [-38.5, -10.5], [-38.5, -36], [-38.5, 10.5], [-38.5, 38],
    [38.5, -10.5], [38.5, -36], [38.5, 10.5], [38.5, 39],
    [-12, -55], [-24, -55], [12, -55], [24, -55],
    [-12, 55], [-24, 55], [12, 55], [24, 55],
    [10, 11], [10, 38], [-21, 21],
  ];
  placements.push(...parkSpots);

  placements.forEach(([x, z], index) => {
    const scale = 0.85 + ((index * 37) % 10) * 0.045;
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
 * Builds the expanded city environment: vast horizon terrain & rolling hills,
 * 128x128 city ground, extended cross-intersection roads, 4 highway tunnels,
 * sidewalks, road markings, park trees, and boulevard streetlamps.
 *
 * @param {THREE.Scene} scene
 * @returns {Array<{ bulb: THREE.Mesh, position: THREE.Vector3, addLight?: boolean }>}
 */
export function createEnvironment(scene) {
  const textureLoader = new THREE.TextureLoader();

  // 1. Load local textures
  const grassTexture = textureLoader.load('textures/grass.jpg');
  grassTexture.wrapS = THREE.RepeatWrapping;
  grassTexture.wrapT = THREE.RepeatWrapping;
  grassTexture.repeat.set(26, 26);
  grassTexture.colorSpace = THREE.SRGBColorSpace;

  const asphaltTexture = textureLoader.load('textures/asphalt.jpg');
  asphaltTexture.wrapS = THREE.RepeatWrapping;
  asphaltTexture.wrapT = THREE.RepeatWrapping;
  asphaltTexture.repeat.set(2, 15);
  asphaltTexture.colorSpace = THREE.SRGBColorSpace;

  const intersectionAsphalt = asphaltTexture.clone();
  intersectionAsphalt.repeat.set(2, 2);
  intersectionAsphalt.needsUpdate = true;

  // 2. Vast Outer Countryside Ground (eliminates floating-square look) + Rolling Hills
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(920, 920),
    new THREE.MeshStandardMaterial({ color: 0x467339, roughness: 0.96 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.06;
  outerGround.receiveShadow = true;
  scene.add(outerGround);

  createHorizonHills(scene);

  // 3. Expanded City Grass Ground (128x128)
  const groundGeometry = new THREE.PlaneGeometry(128, 128);
  const groundMaterial = new THREE.MeshStandardMaterial({
    map: grassTexture,
    roughness: 0.9,
  });
  const ground = new THREE.Mesh(groundGeometry, groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 4. Extended Cross-Intersection Roads (non-overlapping segments to +/-64)
  const roadWidth = 8;
  const armLength = 60; // Extends from +/-4 to +/-64 (inside highway tunnels)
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

  // Dashed lane divider markings along the 4 extended road arms
  const dashMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.6,
  });
  const dashGeoNS = new THREE.PlaneGeometry(0.22, 2.2);
  const dashGeoEW = new THREE.PlaneGeometry(2.2, 0.22);

  for (let offset = 7; offset <= 48; offset += 5) {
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

  // 5. Extended Sidewalks bordering the cross intersection up to tunnel entrances (+/-50)
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0xb0b7c0,
    roughness: 0.85,
  });
  const sidewalkWidth = 2;
  const sidewalkHeight = 0.16;

  // Sidewalks along N/S arms (z = +/-4..50 -> length 46, center +/-27)
  const swGeoNS = new THREE.BoxGeometry(sidewalkWidth, sidewalkHeight, 46);
  // Sidewalks along E/W arms (x = +/-6..50 -> length 44, center +/-28)
  const swGeoEW = new THREE.BoxGeometry(44, sidewalkHeight, sidewalkWidth);

  for (const xDir of [-1, 1]) {
    for (const zDir of [-1, 1]) {
      const swNS = new THREE.Mesh(swGeoNS, sidewalkMat);
      swNS.position.set(xDir * 5, sidewalkHeight / 2, zDir * 27);
      swNS.receiveShadow = true;
      swNS.castShadow = true;
      scene.add(swNS);

      const swEW = new THREE.Mesh(swGeoEW, sidewalkMat);
      swEW.position.set(xDir * 28, sidewalkHeight / 2, zDir * 5);
      swEW.receiveShadow = true;
      swEW.castShadow = true;
      scene.add(swEW);
    }
  }

  // 6. Highway Entry/Exit Tunnels & City Trees
  createHighwayTunnels(scene);
  createCityTrees(scene);

  // 7. Corner + Avenue Streetlamps (cap PointLights at 8 to stay GPU-safe while all bulbs glow)
  const streetLamps = [];
  const poleHeight = 4.5;
  const poleGeo = new THREE.CylinderGeometry(0.12, 0.16, poleHeight, 12);
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x2f3640,
    metalness: 0.5,
    roughness: 0.5,
  });
  const bulbGeo = new THREE.SphereGeometry(0.35, 16, 16);

  const lampConfigs = [
    { x: 5.2, z: 5.2, addLight: true },
    { x: -5.2, z: 5.2, addLight: true },
    { x: 5.2, z: -5.2, addLight: true },
    { x: -5.2, z: -5.2, addLight: true },
    { x: 5.2, z: 24, addLight: true },
    { x: -5.2, z: -24, addLight: true },
    { x: 24, z: -5.2, addLight: true },
    { x: -24, z: 5.2, addLight: true },
    { x: -5.2, z: 24, addLight: false },
    { x: 5.2, z: -24, addLight: false },
    { x: -24, z: -5.2, addLight: false },
    { x: 24, z: 5.2, addLight: false },
    { x: 5.2, z: 40, addLight: false },
    { x: -5.2, z: -40, addLight: false },
    { x: 40, z: -5.2, addLight: false },
    { x: -40, z: 5.2, addLight: false },
  ];

  for (const { x, z, addLight } of lampConfigs) {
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
      addLight,
    });
  }

  return streetLamps;
}
