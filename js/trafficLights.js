import * as THREE from 'three';

/**
 * Valid signal states for traffic lights.
 * @typedef {'RED' | 'YELLOW' | 'GREEN'} LightState
 */

const SIGNAL_COLORS = {
  RED: { active: 0xff0000, dim: 0x330505 },
  YELLOW: { active: 0xffff00, dim: 0x333300 },
  GREEN: { active: 0x00ff00, dim: 0x053305 },
};

// Cycle durations (seconds) for automatic mode
const DEFAULT_TIMINGS = {
  green: 6.0,
  yellow: 2.0,
  allRed: 1.0,
};

// Ordered phase sequence: NS green -> NS yellow -> all-red -> EW green -> EW yellow -> all-red
const PHASE_SEQUENCE = [
  { ns: 'GREEN', ew: 'RED', durationKey: 'green' },
  { ns: 'YELLOW', ew: 'RED', durationKey: 'yellow' },
  { ns: 'RED', ew: 'RED', durationKey: 'allRed' },
  { ns: 'RED', ew: 'GREEN', durationKey: 'green' },
  { ns: 'RED', ew: 'YELLOW', durationKey: 'yellow' },
  { ns: 'RED', ew: 'RED', durationKey: 'allRed' },
];

/**
 * Normalizes a direction or axis string into 'NS' or 'EW'.
 *
 * @param {string} direction
 * @returns {'NS' | 'EW' | null}
 */
function normalizeAxis(direction) {
  if (!direction || typeof direction !== 'string') return null;
  const key = direction.trim().toUpperCase();

  if (key === 'NS' || key === 'N' || key === 'S' || key === 'NORTH' || key === 'SOUTH' || key === 'NORTHBOUND' || key === 'SOUTHBOUND') {
    return 'NS';
  }
  if (key === 'EW' || key === 'E' || key === 'W' || key === 'EAST' || key === 'WEST' || key === 'EASTBOUND' || key === 'WESTBOUND') {
    return 'EW';
  }
  return null;
}

/**
 * Normalizes a state string into 'RED', 'YELLOW', or 'GREEN'.
 *
 * @param {string} state
 * @returns {LightState | null}
 */
function normalizeState(state) {
  if (!state || typeof state !== 'string') return null;
  const key = state.trim().toUpperCase();
  if (key === 'RED' || key === 'YELLOW' || key === 'GREEN') {
    return key;
  }
  return null;
}

/**
 * Builds one traffic light pole, housing, and three signal bulbs.
 * Local forward direction (where bulbs face) is +Z.
 *
 * @param {{ x: number, z: number, rotationY: number, axis: 'NS' | 'EW', approach: string }} config
 * @param {object} sharedGeometries
 * @param {object} sharedMaterials
 */
function createTrafficLightAssembly(config, sharedGeometries, sharedMaterials) {
  const sidewalkTopY = 0.16;
  const poleHeight = 3.2;
  const housingHeight = 1.35;
  const housingWidth = 0.48;
  const housingDepth = 0.42;

  const group = new THREE.Group();
  group.name = `traffic-light-${config.approach}`;
  group.position.set(config.x, sidewalkTopY, config.z);
  group.rotation.y = config.rotationY;

  // Pole
  const pole = new THREE.Mesh(sharedGeometries.pole, sharedMaterials.metal);
  pole.position.y = poleHeight / 2;
  pole.castShadow = true;
  pole.receiveShadow = true;
  group.add(pole);

  // Signal housing on top of the pole
  const housingCenterY = poleHeight + housingHeight / 2 - 0.1;
  const housing = new THREE.Mesh(sharedGeometries.housing, sharedMaterials.housing);
  housing.position.set(0, housingCenterY, 0);
  housing.castShadow = true;
  housing.receiveShadow = true;
  group.add(housing);

  // Three bulbs protruding slightly on the +Z face of the housing
  const bulbZ = housingDepth / 2 + 0.03;
  const bulbOffsetsY = {
    RED: 0.4,
    YELLOW: 0.0,
    GREEN: -0.4,
  };

  const bulbs = {};
  for (const state of ['RED', 'YELLOW', 'GREEN']) {
    const mat = new THREE.MeshBasicMaterial({
      color: SIGNAL_COLORS[state].dim,
    });
    const bulb = new THREE.Mesh(sharedGeometries.bulb, mat);
    bulb.position.set(0, housingCenterY + bulbOffsetsY[state], bulbZ);
    bulb.name = `bulb-${config.approach}-${state.toLowerCase()}`;
    group.add(bulb);
    bulbs[state] = bulb;
  }

  return {
    group,
    axis: config.axis,
    approach: config.approach,
    bulbs,
  };
}

/**
 * Adds subtle white stop lines on the 4 approaching lanes right before the [-4, 4] intersection.
 *
 * @param {THREE.Scene} scene
 */
function createStopLines(scene) {
  const stopLineY = 0.03;
  const stopLineMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.6,
  });

  const nsStopGeo = new THREE.PlaneGeometry(3.4, 0.28);
  const ewStopGeo = new THREE.PlaneGeometry(0.28, 3.4);

  const placements = [
    { geo: nsStopGeo, x: -2, z: -4.5 }, // Southbound (+Z) stop line
    { geo: nsStopGeo, x: 2, z: 4.5 },   // Northbound (-Z) stop line
    { geo: ewStopGeo, x: -4.5, z: 2 },  // Eastbound (+X) stop line
    { geo: ewStopGeo, x: 4.5, z: -2 },  // Westbound (-X) stop line
  ];

  for (const { geo, x, z } of placements) {
    const line = new THREE.Mesh(geo, stopLineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(x, stopLineY, z);
    line.receiveShadow = true;
    scene.add(line);
  }
}

/**
 * Manages traffic signal phases, automatic timer cycling, manual overrides, and bulb visuals.
 */
export class TrafficLightController {
  /**
   * @param {Array} assemblies
   * @param {THREE.Group} rootGroup
   * @param {object} [timings]
   */
  constructor(assemblies, rootGroup, timings = DEFAULT_TIMINGS) {
    this.assemblies = assemblies;
    this.rootGroup = rootGroup;
    this.timings = { ...DEFAULT_TIMINGS, ...timings };

    this.autoMode = true;
    this.phaseIndex = 0;
    this.phaseElapsed = 0;

    /** @type {{ center: { NS: LightState, EW: LightState } }} */
    this.states = {
      center: {
        NS: 'GREEN',
        EW: 'RED',
      },
    };

    this._applyBulbMaterials();
  }

  /**
   * Updates bulb materials for all traffic light assemblies to match current state.
   */
  _applyBulbMaterials() {
    for (const assembly of this.assemblies) {
      const activeState = this.states.center[assembly.axis];
      for (const state of ['RED', 'YELLOW', 'GREEN']) {
        const bulb = assembly.bulbs[state];
        const targetHex = state === activeState ? SIGNAL_COLORS[state].active : SIGNAL_COLORS[state].dim;
        bulb.material.color.setHex(targetHex);
      }
    }
  }

  /**
   * Advances automatic timer cycle if autoMode is enabled.
   *
   * @param {number} deltaTime - Seconds since last frame
   */
  update(deltaTime) {
    if (!this.autoMode || typeof deltaTime !== 'number' || deltaTime <= 0) {
      return;
    }

    this.phaseElapsed += deltaTime;
    const currentPhase = PHASE_SEQUENCE[this.phaseIndex];
    const phaseDuration = this.timings[currentPhase.durationKey];

    if (this.phaseElapsed >= phaseDuration) {
      this.phaseElapsed -= phaseDuration;
      this.phaseIndex = (this.phaseIndex + 1) % PHASE_SEQUENCE.length;
      const nextPhase = PHASE_SEQUENCE[this.phaseIndex];
      this.states.center.NS = nextPhase.ns;
      this.states.center.EW = nextPhase.ew;
      this._applyBulbMaterials();
    }
  }

  /**
   * Enables or disables automatic phase cycling.
   *
   * @param {boolean} enabled
   * @returns {boolean} Current autoMode value
   */
  setAutoMode(enabled) {
    this.autoMode = Boolean(enabled);
    if (this.autoMode) {
      // Sync phaseIndex to current state so resuming auto mode feels natural
      if (this.states.center.NS === 'GREEN') this.phaseIndex = 0;
      else if (this.states.center.NS === 'YELLOW') this.phaseIndex = 1;
      else if (this.states.center.EW === 'GREEN') this.phaseIndex = 3;
      else if (this.states.center.EW === 'YELLOW') this.phaseIndex = 4;
      else this.phaseIndex = 2;
      this.phaseElapsed = 0;
    }
    return this.autoMode;
  }

  /**
   * Toggles between automatic timer mode and manual override mode.
   *
   * @returns {boolean} New autoMode state
   */
  toggleAutoMode() {
    return this.setAutoMode(!this.autoMode);
  }

  /**
   * Manually sets the light state for an axis ('NS' / 'EW') or direction ('NORTH', 'SOUTH', 'EAST', 'WEST').
   * Optionally keeps safety by setting the perpendicular axis to RED when setting GREEN/YELLOW.
   *
   * @param {string} directionOrAxis
   * @param {LightState} state
   * @param {{ intersection?: string, enforceSafety?: boolean, disableAuto?: boolean }} [options]
   */
  setLightState(directionOrAxis, state, options = {}) {
    const axis = normalizeAxis(directionOrAxis);
    const normalizedState = normalizeState(state);
    if (!axis || !normalizedState) return;

    const { intersection = 'center', enforceSafety = true, disableAuto = true } = options;
    if (!this.states[intersection]) return;

    if (disableAuto) {
      this.autoMode = false;
    }

    this.states[intersection][axis] = normalizedState;
    if (enforceSafety && (normalizedState === 'GREEN' || normalizedState === 'YELLOW')) {
      const otherAxis = axis === 'NS' ? 'EW' : 'NS';
      this.states[intersection][otherAxis] = 'RED';
    }

    this._applyBulbMaterials();
  }

  /**
   * Manually switches traffic lights between NS-Green/EW-Red and EW-Green/NS-Red.
   * Switches to manual mode so the override holds until resumed or toggled again.
   *
   * @returns {{ NS: LightState, EW: LightState }}
   */
  toggleTrafficLights() {
    this.autoMode = false;
    const nsCurrentlyActive = this.states.center.NS === 'GREEN' || this.states.center.NS === 'YELLOW';

    if (nsCurrentlyActive) {
      this.states.center.NS = 'RED';
      this.states.center.EW = 'GREEN';
      this.phaseIndex = 3;
    } else {
      this.states.center.NS = 'GREEN';
      this.states.center.EW = 'RED';
      this.phaseIndex = 0;
    }

    this.phaseElapsed = 0;
    this._applyBulbMaterials();
    return { ...this.states.center };
  }

  /**
   * Queries the current signal state ('RED', 'YELLOW', or 'GREEN') for a given direction/axis.
   *
   * @param {string} direction
   * @param {string} [intersection='center']
   * @returns {LightState}
   */
  getState(direction, intersection = 'center') {
    const axis = normalizeAxis(direction);
    if (!axis || !this.states[intersection]) {
      return 'RED';
    }
    return this.states[intersection][axis];
  }
}

/**
 * Builds the 4 corner traffic light poles at the central cross-intersection
 * and returns a TrafficLightController instance.
 *
 * Placement matches environment.js:
 * - Roads span [-4, 4] on X and Z; sidewalks begin at +/-4..6 (top at y = 0.16).
 * - Streetlamps occupy (+/-5.2, +/-5.2), so traffic lights sit cleanly at (+/-4.4, +/-4.4).
 *
 * @param {THREE.Scene} scene
 * @returns {TrafficLightController}
 */
export function createTrafficLights(scene) {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'traffic-lights-group';

  const sharedGeometries = {
    pole: new THREE.CylinderGeometry(0.1, 0.13, 3.2, 12),
    housing: new THREE.BoxGeometry(0.48, 1.35, 0.42),
    bulb: new THREE.SphereGeometry(0.13, 14, 14),
  };

  const sharedMaterials = {
    metal: new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.6,
      roughness: 0.4,
    }),
    housing: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.3,
      roughness: 0.6,
    }),
  };

  // Near-right sidewalk corners for right-hand traffic on each of the 4 approaches
  const lightConfigs = [
    { x: -4.4, z: -4.4, rotationY: Math.PI, axis: 'NS', approach: 'southbound' },     // Faces -Z (incoming Southbound traffic in x = -2)
    { x: 4.4, z: 4.4, rotationY: 0, axis: 'NS', approach: 'northbound' },            // Faces +Z (incoming Northbound traffic in x = +2)
    { x: -4.4, z: 4.4, rotationY: -Math.PI / 2, axis: 'EW', approach: 'eastbound' }, // Faces -X (incoming Eastbound traffic in z = +2)
    { x: 4.4, z: -4.4, rotationY: Math.PI / 2, axis: 'EW', approach: 'westbound' },  // Faces +X (incoming Westbound traffic in z = -2)
  ];

  const assemblies = lightConfigs.map((cfg) => {
    const assembly = createTrafficLightAssembly(cfg, sharedGeometries, sharedMaterials);
    rootGroup.add(assembly.group);
    return assembly;
  });

  scene.add(rootGroup);
  createStopLines(scene);

  return new TrafficLightController(assemblies, rootGroup);
}

/**
 * Helper to query the current traffic light state for any road direction/intersection.
 *
 * @param {TrafficLightController} controller
 * @param {string} direction
 * @param {string} [intersection='center']
 * @returns {LightState}
 */
export function getLightState(controller, direction, intersection = 'center') {
  if (!controller || typeof controller.getState !== 'function') {
    return 'RED';
  }
  return controller.getState(direction, intersection);
}

/**
 * Helper to manually toggle/switch traffic lights between NS and EW green phases.
 *
 * @param {TrafficLightController} controller
 */
export function toggleTrafficLights(controller) {
  if (!controller || typeof controller.toggleTrafficLights !== 'function') return null;
  return controller.toggleTrafficLights();
}

/**
 * Helper to manually set a specific direction/axis light state.
 *
 * @param {TrafficLightController} controller
 * @param {string} direction
 * @param {LightState} state
 * @param {object} [options]
 */
export function setLightState(controller, direction, state, options) {
  if (!controller || typeof controller.setLightState !== 'function') return;
  controller.setLightState(direction, state, options);
}
