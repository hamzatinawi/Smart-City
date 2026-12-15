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
 * Builds a 3D bus mesh group facing local +Z.
 *
 * @param {number} colorHex
 * @param {object} sharedMaterials
 * @returns {{ mesh: THREE.Group, wheels: THREE.Group[], beams: THREE.Mesh[], halfLength: number, wheelRadius: number }}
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
 * Builds an Emergency Ambulance mesh group facing local +Z,
 * complete with medical markings and alternating red/blue rooftop beacon + PointLight.
 */
function buildAmbulanceMesh(colorHex, sharedMaterials) {
  const group = new THREE.Group();
  const bodyMat = createBodyMaterial(colorHex);
  const stripeMat = new THREE.MeshPhongMaterial({ color: 0xdc2626, shininess: 60 });

  const width = 1.76;
  const length = 3.9;
  const wheelOuterRadius = 0.36;

  // Rear medical box + front hood
  const box = new THREE.Mesh(new THREE.BoxGeometry(width, 1.18, 2.65), bodyMat);
  box.position.set(0, 0.28 + 0.59, -0.45);
  group.add(box);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(width * 0.94, 0.88, 1.05), bodyMat);
  cab.position.set(0, 0.28 + 0.44, 1.35);
  group.add(cab);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, 0.42, 0.72), sharedMaterials.glass);
  windshield.position.set(0, 0.92, 1.48);
  group.add(windshield);

  // Red side stripes
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(width + 0.03, 0.18, 2.66), stripeMat);
  stripe.position.set(0, 0.66, -0.45);
  group.add(stripe);

  // Roof red cross
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.22), stripeMat);
  crossH.position.set(0, 1.48, -0.45);
  group.add(crossH);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.7), stripeMat);
  crossV.position.set(0, 1.48, -0.45);
  group.add(crossV);

  // Headlights & taillights
  const lightGeo = new THREE.BoxGeometry(0.28, 0.14, 0.08);
  for (const xSide of [-0.55, 0.55]) {
    const headlight = new THREE.Mesh(lightGeo, sharedMaterials.headlight);
    headlight.position.set(xSide, 0.56, length / 2);
    group.add(headlight);

    const taillight = new THREE.Mesh(lightGeo, sharedMaterials.taillight);
    taillight.position.set(xSide, 0.56, -length / 2);
    group.add(taillight);
  }

  // Rooftop lightbar base + alternating red/blue beacons + PointLight
  const barMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
  const lightBar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.28), barMat);
  lightBar.position.set(0, 1.5, 0.6);
  group.add(lightBar);

  const redBeaconMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
  const blueBeaconMat = new THREE.MeshBasicMaterial({ color: 0x1d4ed8 });
  const beaconGeo = new THREE.BoxGeometry(0.36, 0.14, 0.24);

  const redBeacon = new THREE.Mesh(beaconGeo, redBeaconMat);
  redBeacon.position.set(-0.32, 1.58, 0.6);
  group.add(redBeacon);

  const blueBeacon = new THREE.Mesh(beaconGeo, blueBeaconMat);
  blueBeacon.position.set(0.32, 1.58, 0.6);
  group.add(blueBeacon);

  const sirenLight = new THREE.PointLight(0xff1111, 2.2, 14, 1.5);
  sirenLight.position.set(0, 1.9, 0.6);
  group.add(sirenLight);

  const wheels = createWheels(
    { xOffset: width / 2 + 0.02, zFront: 1.25, zRear: -1.15, radius: 0.26, tube: 0.10 },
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
    tire: new THREE.MeshPhongMaterial({ color: 0x1e293b, specular: 0x222222, shininess: 30 }),
    rim: new THREE.MeshPhongMaterial({ color: 0xcbd5e1, specular: 0x999999, shininess: 100 }),
    glass: new THREE.MeshPhongMaterial({ color: 0x0f172a, specular: 0x99ccff, shininess: 120 }),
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
