import * as THREE from 'three';

const SIDEWALK_Y = 0.16;
const ROAD_Y = 0.03;

const SHIRT_COLORS = [
  0x3b82f6,
  0xef4444,
  0x10b981,
  0xf59e0b,
  0x8b5cf6,
  0xec4899,
  0x06b6d4,
  0xeab308,
  0x6366f1,
  0xf97316,
];

const PANTS_COLORS = [0x1e293b, 0x334155, 0x1f2937, 0x27272a, 0x0f172a];
const SKIN_COLORS = [0xf5d0b5, 0xe8b896, 0xd49b72, 0xa86e49, 0x7c4d32];
const HAIR_COLORS = [0x18181b, 0x3f2a1d, 0x713f12, 0x92400e, 0x475569];

/**
 * Builds one realistic articulated 3D pedestrian with shoes, hands, collar,
 * hair/cap, facial eyes, optional backpack, and pivoted arms & legs.
 */
function buildPedestrianMesh(shirtColor, pantsColor, variantIndex = 0) {
  const group = new THREE.Group();

  const skinColor = SKIN_COLORS[variantIndex % SKIN_COLORS.length];
  const hairColor = HAIR_COLORS[variantIndex % HAIR_COLORS.length];

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.68 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.62 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.75 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

  // Legs + Shoes (pivoted at hip y = 0.52)
  const legGeo = new THREE.BoxGeometry(0.125, 0.44, 0.13);
  const shoeGeo = new THREE.BoxGeometry(0.135, 0.07, 0.21);
  const soleGeo = new THREE.BoxGeometry(0.14, 0.025, 0.22);

  function makeLeg(xOffset) {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.52, 0);
    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.y = -0.22;
    leg.castShadow = true;
    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(0, -0.465, 0.035);
    shoe.castShadow = true;
    const sole = new THREE.Mesh(soleGeo, soleMat);
    sole.position.set(0, -0.505, 0.035);
    pivot.add(leg, shoe, sole);
    group.add(pivot);
    return pivot;
  }

  const leftLegPivot = makeLeg(-0.095);
  const rightLegPivot = makeLeg(0.095);

  // Torso + Jacket Collar + Optional Backpack
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.5, 0.2), shirtMat);
  torso.position.y = 0.77;
  torso.castShadow = true;
  torso.receiveShadow = true;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.07, 10), soleMat);
  collar.position.y = 1.03;
  group.add(torso, collar);

  if (variantIndex % 3 === 0) {
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.34, 0.13),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 })
    );
    pack.position.set(0, 0.8, -0.15);
    pack.castShadow = true;
    group.add(pack);
  }

  // Arms + Hands (pivoted at shoulder y = 0.98)
  const armGeo = new THREE.BoxGeometry(0.105, 0.38, 0.105);
  const handGeo = new THREE.SphereGeometry(0.052, 8, 8);

  function makeArm(xOffset) {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.98, 0);
    const arm = new THREE.Mesh(armGeo, shirtMat);
    arm.position.y = -0.18;
    arm.castShadow = true;
    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.y = -0.39;
    hand.castShadow = true;
    pivot.add(arm, hand);
    group.add(pivot);
    return pivot;
  }

  const leftArmPivot = makeArm(-0.235);
  const rightArmPivot = makeArm(0.235);

  // Neck, Head, Eyes & Layered Hair
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.09, 8), skinMat);
  neck.position.y = 1.07;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), skinMat);
  head.position.y = 1.21;
  head.castShadow = true;

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.153, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.y = 1.22;
  hairCap.rotation.x = -0.22;
  hairCap.castShadow = true;

  const eyeGeo = new THREE.SphereGeometry(0.018, 6, 6);
  for (const ex of [-0.048, 0.048]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(ex, 1.22, 0.135);
    group.add(eye);
  }

  group.add(neck, head, hairCap);
  group.scale.setScalar(0.95 + (variantIndex % 4) * 0.035);

  return {
    mesh: group,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
  };
}

/**
 * Defines pedestrian walking routes along sidewalks (x = +/-5, z = +/-5)
 * that cross the 4 zebra crosswalks around +/-4.15.
 * Each segment crossing a road specifies `crossAxis: 'NS' | 'EW'`.
 */
const PEDESTRIAN_ROUTES = [
  // Route 0: East sidewalk (x = 5), crosses EW road via East crosswalk (x = 4.15)
  [
    { x: 5.0, z: -22 },
    { x: 4.85, z: -6.0 },
    { x: 4.15, z: -4.75 },
    { x: 4.15, z: 4.75, crossAxis: 'EW' },
    { x: 4.85, z: 6.0 },
    { x: 5.0, z: 22 },
    { x: 4.85, z: 6.0 },
    { x: 4.15, z: 4.75 },
    { x: 4.15, z: -4.75, crossAxis: 'EW' },
    { x: 4.85, z: -6.0 },
  ],
  // Route 1: West sidewalk (x = -5), crosses EW road via West crosswalk (x = -4.15)
  [
    { x: -5.0, z: 22 },
    { x: -4.85, z: 6.0 },
    { x: -4.15, z: 4.75 },
    { x: -4.15, z: -4.75, crossAxis: 'EW' },
    { x: -4.85, z: -6.0 },
    { x: -5.0, z: -22 },
    { x: -4.85, z: -6.0 },
    { x: -4.15, z: -4.75 },
    { x: -4.15, z: 4.75, crossAxis: 'EW' },
    { x: -4.85, z: 6.0 },
  ],
  // Route 2: North sidewalk (z = -5), crosses NS road via North crosswalk (z = -4.15)
  [
    { x: -22, z: -5.0 },
    { x: -6.0, z: -4.85 },
    { x: -4.75, z: -4.15 },
    { x: 4.75, z: -4.15, crossAxis: 'NS' },
    { x: 6.0, z: -4.85 },
    { x: 22, z: -5.0 },
    { x: 6.0, z: -4.85 },
    { x: 4.75, z: -4.15 },
    { x: -4.75, z: -4.15, crossAxis: 'NS' },
    { x: -6.0, z: -4.85 },
  ],
  // Route 3: South sidewalk (z = 5), crosses NS road via South crosswalk (z = 4.15)
  [
    { x: 22, z: 5.0 },
    { x: 6.0, z: 4.85 },
    { x: 4.75, z: 4.15 },
    { x: -4.75, z: 4.15, crossAxis: 'NS' },
    { x: -6.0, z: 4.85 },
    { x: -22, z: 5.0 },
    { x: -6.0, z: 4.85 },
    { x: -4.75, z: 4.15 },
    { x: 4.75, z: 4.15, crossAxis: 'NS' },
    { x: 6.0, z: 4.85 },
  ],
  // Route 4: Central intersection perimeter loop (crosses all 4 crosswalks)
  [
    { x: 4.75, z: -4.15 },
    { x: -4.75, z: -4.15, crossAxis: 'NS' },
    { x: -4.9, z: -4.9 },
    { x: -4.15, z: -4.75 },
    { x: -4.15, z: 4.75, crossAxis: 'EW' },
    { x: -4.9, z: 4.9 },
    { x: -4.75, z: 4.15 },
    { x: 4.75, z: 4.15, crossAxis: 'NS' },
    { x: 4.9, z: 4.9 },
    { x: 4.15, z: 4.75 },
    { x: 4.15, z: -4.75, crossAxis: 'EW' },
    { x: 4.9, z: -4.9 },
  ],
];

/**
 * Checks whether a pedestrian is on the roadway rather than on a sidewalk.
 */
function isOnRoadway(x, z) {
  return Math.abs(x) < 3.95 || Math.abs(z) < 3.95;
}

/**
 * Spawns 10 articulated 3D pedestrians that walk along the sidewalks,
 * wait on the curb when perpendicular vehicle traffic is GREEN/YELLOW,
 * and cross safely on RED.
 *
 * @param {THREE.Scene} scene
 * @param {object} trafficController
 */
export function createPedestrians(scene, trafficController) {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'pedestrians-group';

  const pedestrians = [];
  const pedestrianCount = 10;

  for (let i = 0; i < pedestrianCount; i++) {
    const route = PEDESTRIAN_ROUTES[i % PEDESTRIAN_ROUTES.length];
    const startIdx = (i * 2) % route.length;
    const startPt = route[startIdx];
    const nextIdx = (startIdx + 1) % route.length;

    const built = buildPedestrianMesh(
      SHIRT_COLORS[i % SHIRT_COLORS.length],
      PANTS_COLORS[i % PANTS_COLORS.length],
      i
    );
    built.mesh.name = `pedestrian-${i + 1}`;
    built.mesh.position.set(startPt.x, SIDEWALK_Y, startPt.z);

    rootGroup.add(built.mesh);

    pedestrians.push({
      id: built.mesh.name,
      route,
      waypointIdx: nextIdx,
      speed: 2.1 + (i % 3) * 0.25,
      walkPhase: i * 1.1,
      waiting: false,
      waitingAxis: null,
      mesh: built.mesh,
      position: built.mesh.position,
      limbs: built,
    });
  }

  scene.add(rootGroup);

  function update(deltaTime) {
    if (typeof deltaTime !== 'number' || deltaTime <= 0) return;
    const dt = Math.min(deltaTime, 0.1);

    for (const ped of pedestrians) {
      const target = ped.route[ped.waypointIdx];
      const pos = ped.mesh.position;

      const dx = target.x - pos.x;
      const dz = target.z - pos.z;
      const dist = Math.hypot(dx, dz);

      // Check crosswalk signal before stepping onto the road
      let mustWait = false;
      ped.waiting = false;
      ped.waitingAxis = null;

      if (target.crossAxis && trafficController) {
        const vehicleState = trafficController.getState(target.crossAxis);
        const alreadyInCrosswalk =
          target.crossAxis === 'NS' ? Math.abs(pos.x) < 3.9 : Math.abs(pos.z) < 3.9;

        // Wait on sidewalk edge if vehicle traffic on the road to cross is GREEN or YELLOW
        if (!alreadyInCrosswalk && (vehicleState === 'GREEN' || vehicleState === 'YELLOW')) {
          mustWait = true;
          ped.waiting = true;
          ped.waitingAxis = target.crossAxis;
        }
      }

      if (mustWait) {
        // Face the crosswalk while waiting and relax limbs smoothly
        ped.mesh.rotation.y = Math.atan2(dx, dz);
        const settle = Math.max(0, 1 - dt * 10);
        ped.limbs.leftLegPivot.rotation.x *= settle;
        ped.limbs.rightLegPivot.rotation.x *= settle;
        ped.limbs.leftArmPivot.rotation.x *= settle;
        ped.limbs.rightArmPivot.rotation.x *= settle;
        continue;
      }

      if (dist < 0.08) {
        ped.waypointIdx = (ped.waypointIdx + 1) % ped.route.length;
        continue;
      }

      // Cross slightly brisker if signal turned against pedestrian mid-crossing
      const inRoad = isOnRoadway(pos.x, pos.z);
      const speed = inRoad ? ped.speed * 1.35 : ped.speed;
      const step = Math.min(dist, speed * dt);

      pos.x += (dx / dist) * step;
      pos.z += (dz / dist) * step;

      // Smoothly step between sidewalk (y = 0.16) and asphalt crosswalk (y = 0.03)
      const targetY = isOnRoadway(pos.x, pos.z) ? ROAD_Y : SIDEWALK_Y;
      pos.y += (targetY - pos.y) * Math.min(1, dt * 12);

      // Face walking direction
      ped.mesh.rotation.y = Math.atan2(dx, dz);

      // Smooth sinusoidal limb swing
      ped.walkPhase += step * 4.2;
      const swing = Math.sin(ped.walkPhase) * 0.65;
      ped.limbs.leftLegPivot.rotation.x = swing;
      ped.limbs.rightLegPivot.rotation.x = -swing;
      ped.limbs.leftArmPivot.rotation.x = -swing * 0.85;
      ped.limbs.rightArmPivot.rotation.x = swing * 0.85;
    }
  }

  return {
    group: rootGroup,
    pedestrians,
    update,
  };
}
