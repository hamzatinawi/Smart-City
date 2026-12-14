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

/**
 * Builds one articulated 3D pedestrian with head, torso, and pivoted arms & legs.
 */
function buildPedestrianMesh(shirtColor, pantsColor, skinColor = 0xf1c27d) {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.7 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.8 });

  // Legs (pivoted at hip y = 0.48)
  const legGeo = new THREE.BoxGeometry(0.13, 0.48, 0.13);
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.09, 0.48, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.y = -0.24;
  leftLeg.castShadow = true;
  leftLegPivot.add(leftLeg);
  group.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.09, 0.48, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.y = -0.24;
  rightLeg.castShadow = true;
  rightLegPivot.add(rightLeg);
  group.add(rightLegPivot);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.2), shirtMat);
  torso.position.y = 0.74;
  torso.castShadow = true;
  torso.receiveShadow = true;
  group.add(torso);

  // Arms (pivoted at shoulder y = 0.96)
  const armGeo = new THREE.BoxGeometry(0.11, 0.42, 0.11);
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.245, 0.96, 0);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.y = -0.2;
  leftArm.castShadow = true;
  leftArmPivot.add(leftArm);
  group.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.245, 0.96, 0);
  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.y = -0.2;
  rightArm.castShadow = true;
  rightArmPivot.add(rightArm);
  group.add(rightArmPivot);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), skinMat);
  head.position.y = 1.17;
  head.castShadow = true;
  group.add(head);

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
      PANTS_COLORS[i % PANTS_COLORS.length]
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
