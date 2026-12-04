import * as THREE from 'three';

/**
 * Builds the city environment: grass ground, cross-intersection roads,
 * sidewalks, road markings, and 4 corner streetlamps.
 *
 * @param {THREE.Scene} scene
 * @returns {Array<{ bulb: THREE.Mesh, position: THREE.Vector3 }>} Array of streetlamp bulb info for dayNight.js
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

  // 2. Base Grass Ground
  const groundGeometry = new THREE.PlaneGeometry(80, 80);
  const groundMaterial = new THREE.MeshStandardMaterial({
    map: grassTexture,
    roughness: 0.9,
  });
  const ground = new THREE.Mesh(groundGeometry, groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 3. Cross-Intersection Roads (non-overlapping segments to avoid z-fighting)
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

  // 4. Sidewalks bordering the cross intersection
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

  // 5. Four Corner Streetlamps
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
    // Lamp pole
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(x, sidewalkHeight + poleHeight / 2, z);
    pole.castShadow = true;
    pole.receiveShadow = true;
    scene.add(pole);

    // Lamp bulb (separate material per bulb or shared material so dayNight.js can toggle glow)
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

  return streetLamps;
}
