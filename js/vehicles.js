import * as THREE from 'three';

const ROAD_Y = 0.02;
const LANE_MIN_S = -40;
const LANE_MAX_S = 40;
const LANE_LENGTH = LANE_MAX_S - LANE_MIN_S; // 80 units matching environment.js ground
const STOP_LINE_S = -4.6; // Just outside the [-4, 4] intersection square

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
  { type: 'bus', direction: 'SOUTH', s: -28, color: 0xf59e0b, maxSpeed: 6.0 },
  { type: 'car', direction: 'SOUTH', s: -14, color: 0xef4444, maxSpeed: 8.6 },
  { type: 'car', direction: 'SOUTH', s: 12, color: 0x3b82f6, maxSpeed: 8.2 },

  // Northbound lane (x = +2, moving -Z)
  { type: 'car', direction: 'NORTH', s: -32, color: 0x10b981, maxSpeed: 8.4 },
  { type: 'bus', direction: 'NORTH', s: -16, color: 0x0ea5e9, maxSpeed: 5.8 },
  { type: 'car', direction: 'NORTH', s: 18, color: 0xeab308, maxSpeed: 8.8 },

  // Eastbound lane (z = +2, moving +X)
  { type: 'car', direction: 'EAST', s: -24, color: 0x8b5cf6, maxSpeed: 8.5 },
  { type: 'car', direction: 'EAST', s: -10, color: 0xf97316, maxSpeed: 8.0 },
  { type: 'bus', direction: 'EAST', s: 20, color: 0xdc2626, maxSpeed: 6.1 },

  // Westbound lane (z = -2, moving -X)
  { type: 'bus', direction: 'WEST', s: -30, color: 0x14b8a6, maxSpeed: 5.9 },
  { type: 'car', direction: 'WEST', s: -12, color: 0xe2e8f0, maxSpeed: 8.7 },
  { type: 'car', direction: 'WEST', s: 14, color: 0xec4899, maxSpeed: 8.3 },
];

/**
 * Creates a glossy metallic MeshPhongMaterial for vehicle bodywork.
 *
 * @param {number} colorHex
 * @returns {THREE.MeshPhongMaterial}
 */
function createBodyMaterial(colorHex) {
  return new THREE.MeshPhongMaterial({
    color: colorHex,
    specular: 0x666666,
    shininess: 95,
  });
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

  const tireGeo = new THREE.TorusGeometry(radius, tube, 10, 20);
  const rimGeo = new THREE.CylinderGeometry(radius * 0.68, radius * 0.68, tube * 1.4, 12);
  const spokeGeo = new THREE.BoxGeometry(tube * 1.55, radius * 1.15, 0.06);

  const positions = [
    [-xOffset, wheelY, zFront],
    [xOffset, wheelY, zFront],
    [-xOffset, wheelY, zRear],
    [xOffset, wheelY, zRear],
  ];

  return positions.map(([x, y, z]) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);

    // TorusGeometry lies in XY plane; rotate Y by 90 deg so axle aligns with local X
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.y = Math.PI / 2;
    pivot.add(tire);

    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.z = Math.PI / 2;
    pivot.add(rim);

    const spoke = new THREE.Mesh(spokeGeo, rimMat);
    pivot.add(spoke);

    return pivot;
  });
}

/**
 * Builds a 3D car mesh group facing local +Z.
 *
 * @param {number} colorHex
 * @param {object} sharedMaterials
 * @returns {{ mesh: THREE.Group, wheels: THREE.Group[], halfLength: number, wheelRadius: number }}
 */
function buildCarMesh(colorHex, sharedMaterials) {
  const group = new THREE.Group();
  const bodyMat = createBodyMaterial(colorHex);

  const width = 1.65;
  const length = 3.4;
  const bodyHeight = 0.56;
  const wheelOuterRadius = 0.36; // radius 0.26 + tube 0.10

  // Lower body
  const bodyGeo = new THREE.BoxGeometry(width, bodyHeight, length);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.set(0, 0.28 + bodyHeight / 2, 0);
  group.add(body);

  // Upper cabin
  const cabinGeo = new THREE.BoxGeometry(width * 0.84, 0.48, length * 0.52);
  const cabin = new THREE.Mesh(cabinGeo, bodyMat);
  cabin.position.set(0, 0.28 + bodyHeight + 0.22, -0.15);
  group.add(cabin);

  // Cabin glass band
  const glassGeo = new THREE.BoxGeometry(width * 0.86, 0.34, length * 0.46);
  const glass = new THREE.Mesh(glassGeo, sharedMaterials.glass);
  glass.position.set(0, 0.28 + bodyHeight + 0.21, -0.15);
  group.add(glass);

  // Headlights (+Z front) & taillights (-Z rear)
  const lightGeo = new THREE.BoxGeometry(0.28, 0.14, 0.08);
  for (const xSide of [-0.52, 0.52]) {
    const headlight = new THREE.Mesh(lightGeo, sharedMaterials.headlight);
    headlight.position.set(xSide, 0.56, length / 2);
    group.add(headlight);

    const taillight = new THREE.Mesh(lightGeo, sharedMaterials.taillight);
    taillight.position.set(xSide, 0.56, -length / 2);
    group.add(taillight);
  }

  const wheels = createWheels(
    { xOffset: width / 2 + 0.02, zFront: 1.0, zRear: -1.0, radius: 0.26, tube: 0.10 },
    sharedMaterials.tire,
    sharedMaterials.rim
  );
  wheels.forEach((w) => group.add(w));

  enableShadows(group);

  return {
    mesh: group,
    wheels,
    halfLength: length / 2,
    wheelRadius: wheelOuterRadius,
  };
}

/**
 * Builds a 3D bus mesh group facing local +Z.
 *
 * @param {number} colorHex
 * @param {object} sharedMaterials
 * @returns {{ mesh: THREE.Group, wheels: THREE.Group[], halfLength: number, wheelRadius: number }}
 */
function buildBusMesh(colorHex, sharedMaterials) {
  const group = new THREE.Group();
  const bodyMat = createBodyMaterial(colorHex);

  const width = 1.92;
  const length = 5.8;
  const lowerHeight = 0.72;
  const cabinHeight = 0.88;
  const wheelOuterRadius = 0.44; // radius 0.32 + tube 0.12

  // Lower chassis / body
  const bodyGeo = new THREE.BoxGeometry(width, lowerHeight, length);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.set(0, 0.32 + lowerHeight / 2, 0);
  group.add(body);

  // Upper passenger cabin
  const cabinGeo = new THREE.BoxGeometry(width * 0.96, cabinHeight, length * 0.96);
  const cabin = new THREE.Mesh(cabinGeo, bodyMat);
  cabin.position.set(0, 0.32 + lowerHeight + cabinHeight / 2 - 0.02, 0);
  group.add(cabin);

  // Side/front window strip
  const windowGeo = new THREE.BoxGeometry(width * 0.98, 0.48, length * 0.88);
  const windows = new THREE.Mesh(windowGeo, sharedMaterials.glass);
  windows.position.set(0, 0.32 + lowerHeight + cabinHeight * 0.52, 0.05);
  group.add(windows);

  // Headlights & taillights
  const lightGeo = new THREE.BoxGeometry(0.32, 0.16, 0.08);
  for (const xSide of [-0.64, 0.64]) {
    const headlight = new THREE.Mesh(lightGeo, sharedMaterials.headlight);
    headlight.position.set(xSide, 0.62, length / 2);
    group.add(headlight);

    const taillight = new THREE.Mesh(lightGeo, sharedMaterials.taillight);
    taillight.position.set(xSide, 0.62, -length / 2);
    group.add(taillight);
  }

  const wheels = createWheels(
    { xOffset: width / 2 + 0.02, zFront: 1.8, zRear: -1.8, radius: 0.32, tube: 0.12 },
    sharedMaterials.tire,
    sharedMaterials.rim
  );
  wheels.forEach((w) => group.add(w));

  enableShadows(group);

  return {
    mesh: group,
    wheels,
    halfLength: length / 2,
    wheelRadius: wheelOuterRadius,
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
  if (!trafficController || distToStopLine < -0.25) {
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
 * Updates all vehicles for one frame: traffic light stop/go, car-following spacing,
 * smooth acceleration/deceleration, boundary wrapping, and wheel rotation.
 *
 * @param {object} vehicleSystem
 * @param {number} deltaTime
 */
export function updateVehicles(vehicleSystem, deltaTime) {
  if (!vehicleSystem || typeof deltaTime !== 'number' || deltaTime <= 0) return;

  const dt = Math.min(deltaTime, 0.1);
  const { lanes, trafficController } = vehicleSystem;
  const minFollowGap = 2.2;

  for (const direction of Object.keys(lanes)) {
    const laneVehicles = lanes[direction];

    for (const vehicle of laneVehicles) {
      const frontS = vehicle.s + vehicle.halfLength;
      const distToStopLine = STOP_LINE_S - frontS;

      const mustStopForLight = shouldStopAtSignal(vehicle, distToStopLine, trafficController);
      const lightGap = mustStopForLight ? Math.max(0, distToStopLine) : Infinity;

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
 * Spawns multiple distinct 3D cars and buses aligned inside the 4 road lanes
 * defined in environment.js and returns the vehicle simulation system.
 *
 * @param {THREE.Scene} scene
 * @param {object} trafficController
 * @returns {{ group: THREE.Group, vehicles: Array, lanes: object, trafficController: object, update: (dt: number) => void }}
 */
export function createVehicles(scene, trafficController) {
  const vehiclesGroup = new THREE.Group();
  vehiclesGroup.name = 'vehicles-group';

  const sharedMaterials = {
    tire: new THREE.MeshPhongMaterial({ color: 0x1e293b, specular: 0x222222, shininess: 30 }),
    rim: new THREE.MeshPhongMaterial({ color: 0xcbd5e1, specular: 0x999999, shininess: 100 }),
    glass: new THREE.MeshPhongMaterial({ color: 0x0f172a, specular: 0x99ccff, shininess: 120 }),
    headlight: new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    taillight: new THREE.MeshBasicMaterial({ color: 0xdc2626 }),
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
        : buildCarMesh(preset.color, sharedMaterials);

    built.mesh.name = `${preset.type}-${preset.direction.toLowerCase()}-${i + 1}`;
    built.mesh.rotation.y = lane.rotationY;

    const vehicle = {
      id: built.mesh.name,
      type: preset.type,
      direction: preset.direction,
      lane,
      s: preset.s,
      speed: preset.maxSpeed * 0.6,
      maxSpeed: preset.maxSpeed,
      accel: preset.type === 'bus' ? 3.0 : 4.2,
      decel: preset.type === 'bus' ? 5.8 : 7.2,
      halfLength: built.halfLength,
      wheelRadius: built.wheelRadius,
      mesh: built.mesh,
      wheels: built.wheels,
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
    update(deltaTime) {
      updateVehicles(system, deltaTime);
    },
  };

  return system;
}
