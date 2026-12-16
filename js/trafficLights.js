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
  const poleHeight = 3.35;
  const housingHeight = 1.36;
  const housingDepth = 0.38;

  const group = new THREE.Group();
  group.name = `traffic-light-${config.approach}`;
  group.position.set(config.x, sidewalkTopY, config.z);
  group.rotation.y = config.rotationY;

  // Heavy octagonal base pedestal + pole + top cap
  const base = new THREE.Mesh(sharedGeometries.base, sharedMaterials.metal);
  base.position.y = 0.18;
  base.castShadow = true;
  group.add(base);

  const pole = new THREE.Mesh(sharedGeometries.pole, sharedMaterials.metal);
  pole.position.y = poleHeight / 2;
  pole.castShadow = true;
  pole.receiveShadow = true;
  group.add(pole);

  // Signal housing + high-visibility yellow reflective backplate border
  const housingCenterY = poleHeight + housingHeight / 2 - 0.12;
  const backplateBorder = new THREE.Mesh(sharedGeometries.backplateBorder, sharedMaterials.yellowTrim);
  backplateBorder.position.set(0, housingCenterY, -0.04);
  const backplateInner = new THREE.Mesh(sharedGeometries.backplateInner, sharedMaterials.housing);
  backplateInner.position.set(0, housingCenterY, -0.03);

  const housing = new THREE.Mesh(sharedGeometries.housing, sharedMaterials.housing);
  housing.position.set(0, housingCenterY, 0);
  housing.castShadow = true;
  housing.receiveShadow = true;
  group.add(backplateBorder, backplateInner, housing);

  // Three signal lenses + realistic curved sun visors protruding on +Z face
  const bulbZ = housingDepth / 2 + 0.02;
  const bulbOffsetsY = {
    RED: 0.41,
    YELLOW: 0.0,
    GREEN: -0.41,
  };

  const bulbs = {};
  for (const state of ['RED', 'YELLOW', 'GREEN']) {
    const yPos = housingCenterY + bulbOffsetsY[state];
    const mat = new THREE.MeshBasicMaterial({
      color: SIGNAL_COLORS[state].dim,
    });
    const bulb = new THREE.Mesh(sharedGeometries.bulb, mat);
    bulb.scale.set(1, 1, 0.55);
    bulb.position.set(0, yPos, bulbZ);
    bulb.name = `bulb-${config.approach}-${state.toLowerCase()}`;
    group.add(bulb);
    bulbs[state] = bulb;

    const visor = new THREE.Mesh(sharedGeometries.visor, sharedMaterials.visor);
    visor.position.set(0, yPos + 0.01, bulbZ + 0.06);
    visor.castShadow = true;
    group.add(visor);
  }

  // Pedestrian crosswalk signal module mounted mid-pole
  const pedBox = new THREE.Mesh(sharedGeometries.pedBox, sharedMaterials.housing);
  pedBox.position.set(0, 2.1, 0.14);
  pedBox.castShadow = true;
  const pedLensMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const pedLens = new THREE.Mesh(sharedGeometries.pedLens, pedLensMat);
  pedLens.position.set(0, 2.1, 0.235);
  group.add(pedBox, pedLens);

  return {
    group,
    axis: config.axis,
    approach: config.approach,
    bulbs,
    pedLensMat,
  };
}

/**
 * Adds white stop lines on the 4 approaching lanes right before the crosswalks
 * and white zebra crosswalk stripes around +/-4.15 at all 4 approaches.
 *
 * @param {THREE.Scene} scene
 */
function createStopLinesAndCrosswalks(scene) {
  const markingY = 0.03;
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.6,
  });

  // Stop lines at +/-5.0 (right behind the crosswalks)
  const nsStopGeo = new THREE.PlaneGeometry(3.4, 0.28);
  const ewStopGeo = new THREE.PlaneGeometry(0.28, 3.4);

  const stopPlacements = [
    { geo: nsStopGeo, x: -2, z: -5.0 }, // Southbound (+Z) stop line
    { geo: nsStopGeo, x: 2, z: 5.0 },   // Northbound (-Z) stop line
    { geo: ewStopGeo, x: -5.0, z: 2 },  // Eastbound (+X) stop line
    { geo: ewStopGeo, x: 5.0, z: -2 },  // Westbound (-X) stop line
  ];

  for (const { geo, x, z } of stopPlacements) {
    const line = new THREE.Mesh(geo, whiteMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(x, markingY, z);
    line.receiveShadow = true;
    scene.add(line);
  }

  // White zebra crosswalk stripes at all 4 approaches around +/-4.15
  const nsStripeGeo = new THREE.PlaneGeometry(0.45, 0.95);
  const ewStripeGeo = new THREE.PlaneGeometry(0.95, 0.45);
  const stripeOffsets = [-3.15, -2.25, -1.35, -0.45, 0.45, 1.35, 2.25, 3.15];

  for (const offset of stripeOffsets) {
    for (const dir of [-1, 1]) {
      // North & South crosswalks (z = +/-4.15)
      const stripeNS = new THREE.Mesh(nsStripeGeo, whiteMat);
      stripeNS.rotation.x = -Math.PI / 2;
      stripeNS.position.set(offset, markingY, dir * 4.15);
      stripeNS.receiveShadow = true;
      scene.add(stripeNS);

      // East & West crosswalks (x = +/-4.15)
      const stripeEW = new THREE.Mesh(ewStripeGeo, whiteMat);
      stripeEW.rotation.x = -Math.PI / 2;
      stripeEW.position.set(dir * 4.15, markingY, offset);
      stripeEW.receiveShadow = true;
      scene.add(stripeEW);
    }
  }
}

/**
 * Draws or updates a dynamic LED road status sign onto an HTMLCanvasElement.
 */
function drawDigitalSignCanvas(ctx, axis, status) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;

  ctx.fillStyle = '#090f1d';
  ctx.fillRect(0, 0, w, h);

  const isHeavy = status === 'HEAVY';
  const accentColor = isHeavy ? '#f59e0b' : '#22c55e';
  const mainText = isHeavy ? 'HEAVY TRAFFIC' : 'ROAD CLEAR';

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${axis} CORRIDOR • LIVE STATUS`, w / 2, 34);

  ctx.fillStyle = accentColor;
  ctx.font = 'bold 46px "Segoe UI", Arial, sans-serif';
  ctx.fillText(mainText, w / 2, 92);
}

/**
 * Builds an overhead gantry spanning a main road with double-sided dynamic canvas-textured LED signs.
 */
function createOverheadGantrySign(scene, { x, z, rotationY, axis }) {
  const group = new THREE.Group();
  group.name = `digital-gantry-${axis.toLowerCase()}`;
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.65,
    roughness: 0.35,
  });
  const footingMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 });

  // Two heavy steel columns with concrete footings planted on opposite sidewalks (x = +/-4.7)
  const postGeo = new THREE.CylinderGeometry(0.11, 0.15, 5.35, 10);
  const footingGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.42, 8);
  for (const px of [-4.7, 4.7]) {
    const footing = new THREE.Mesh(footingGeo, footingMat);
    footing.position.set(px, 0.21, 0);
    const post = new THREE.Mesh(postGeo, metalMat);
    post.position.set(px, 2.68, 0);
    post.castShadow = true;
    group.add(footing, post);
  }

  // Realistic double-chord steel space-truss span with vertical struts
  const chordGeo = new THREE.BoxGeometry(9.6, 0.12, 0.18);
  const upperChord = new THREE.Mesh(chordGeo, metalMat);
  upperChord.position.set(0, 5.32, 0);
  upperChord.castShadow = true;
  const lowerChord = new THREE.Mesh(chordGeo, metalMat);
  lowerChord.position.set(0, 4.62, 0);
  lowerChord.castShadow = true;
  group.add(upperChord, lowerChord);

  const strutGeo = new THREE.BoxGeometry(0.08, 0.7, 0.12);
  for (let sx = -4.2; sx <= 4.2; sx += 1.2) {
    const strut = new THREE.Mesh(strutGeo, metalMat);
    strut.position.set(sx, 4.97, 0);
    group.add(strut);
  }

  // Sign housing
  const casing = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 1.28, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
  );
  casing.position.set(0, 4.95, 0);
  casing.castShadow = true;
  group.add(casing);

  // Dynamic CanvasTexture
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  drawDigitalSignCanvas(ctx, axis, 'CLEAR');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const screenMat = new THREE.MeshBasicMaterial({ map: texture });
  const screenGeo = new THREE.PlaneGeometry(4.56, 1.12);

  // Front and back screens so both directions of travel can read the sign
  const frontScreen = new THREE.Mesh(screenGeo, screenMat);
  frontScreen.position.set(0, 4.95, 0.15);
  group.add(frontScreen);

  const backScreen = new THREE.Mesh(screenGeo, screenMat);
  backScreen.rotation.y = Math.PI;
  backScreen.position.set(0, 4.95, -0.15);
  group.add(backScreen);

  scene.add(group);

  return {
    axis,
    ctx,
    texture,
    currentStatus: 'CLEAR',
    setStatus(nextStatus) {
      if (nextStatus === this.currentStatus) return;
      this.currentStatus = nextStatus;
      drawDigitalSignCanvas(this.ctx, this.axis, nextStatus);
      this.texture.needsUpdate = true;
    },
  };
}

/**
 * Manages traffic signal phases, adaptive timing, emergency vehicle preemption,
 * overhead digital signs, manual overrides, and bulb visuals.
 */
export class TrafficLightController {
  /**
   * @param {Array} assemblies
   * @param {THREE.Group} rootGroup
   * @param {object} [timings]
   * @param {Array} [digitalSigns]
   */
  constructor(assemblies, rootGroup, timings = DEFAULT_TIMINGS, digitalSigns = []) {
    this.assemblies = assemblies;
    this.rootGroup = rootGroup;
    this.timings = { ...DEFAULT_TIMINGS, ...timings };
    this.digitalSigns = digitalSigns;

    this.autoMode = true;
    this.phaseIndex = 0;
    this.phaseElapsed = 0;

    this.preemptionActive = false;
    this.preemptionAxis = null;
    this._savedAutoModeBeforePreemption = null;
    this._providers = {
      getVehicles: null,
      getPedestrians: null,
    };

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
   * Registers vehicle and pedestrian list providers for adaptive control,
   * emergency preemption, and digital signage updates.
   *
   * @param {{ getVehicles?: () => Array, getPedestrians?: () => Array }} providers
   */
  setTrafficProviders(providers = {}) {
    if (typeof providers.getVehicles === 'function') {
      this._providers.getVehicles = providers.getVehicles;
    }
    if (typeof providers.getPedestrians === 'function') {
      this._providers.getPedestrians = providers.getPedestrians;
    }
  }

  /**
   * Returns whether emergency vehicle signal preemption is currently active.
   *
   * @returns {boolean}
   */
  isEmergencyPreemptionActive() {
    return this.preemptionActive;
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
      if (assembly.pedLensMat) {
        // Walk signal is green when vehicles on this approach have RED
        assembly.pedLensMat.color.setHex(activeState === 'RED' ? 0x22c55e : 0xef4444);
      }
    }
  }

  /**
   * Computes queued vehicles, approaching counts, average speed, and waiting pedestrians per axis.
   */
  _collectTrafficMetrics() {
    const vehicles = this._providers.getVehicles ? this._providers.getVehicles() : [];
    const pedestrians = this._providers.getPedestrians ? this._providers.getPedestrians() : [];

    const stats = {
      NS: { queued: 0, approaching: 0, speedSum: 0, count: 0, waitingPeds: 0 },
      EW: { queued: 0, approaching: 0, speedSum: 0, count: 0, waitingPeds: 0 },
      emergencyAxis: null,
    };

    for (const v of vehicles) {
      const axis = v.lane?.axis;
      if (!axis || !stats[axis]) continue;

      stats[axis].speedSum += v.speed || 0;
      stats[axis].count += 1;

      // Approaching queue check before stop line
      if (v.s >= -36 && v.s <= -4.4) {
        if (v.speed < 1.2) {
          stats[axis].queued += 1;
        }
      }
      if (v.s >= -22 && v.s <= 4.4) {
        stats[axis].approaching += 1;
      }

      // Emergency preemption check: within 16 units approaching center until cleared (+4.8)
      if (v.isEmergency && v.s >= -16 && v.s <= 4.8) {
        stats.emergencyAxis = axis;
      }
    }

    for (const ped of pedestrians) {
      if (ped.waiting && ped.waitingAxis && stats[ped.waitingAxis]) {
        stats[ped.waitingAxis].waitingPeds += 1;
      }
    }

    return stats;
  }

  /**
   * Updates overhead smart digital traffic signs ("ROAD CLEAR" vs "HEAVY TRAFFIC").
   */
  _updateDigitalSigns(stats) {
    for (const sign of this.digitalSigns) {
      const axisStats = stats[sign.axis];
      if (!axisStats || axisStats.count === 0) {
        sign.setStatus('CLEAR');
        continue;
      }
      const avgSpeed = axisStats.speedSum / axisStats.count;
      const isHeavy = axisStats.queued >= 2 || avgSpeed < 4.2;
      sign.setStatus(isHeavy ? 'HEAVY' : 'CLEAR');
    }
  }

  /**
   * Advances emergency preemption, digital signs, adaptive green shortening,
   * and automatic timer cycle.
   *
   * @param {number} deltaTime - Seconds since last frame
   */
  update(deltaTime) {
    if (typeof deltaTime !== 'number' || deltaTime <= 0) {
      return;
    }

    const stats = this._collectTrafficMetrics();
    this._updateDigitalSigns(stats);

    // 1. Emergency Vehicle Preemption
    if (stats.emergencyAxis) {
      if (!this.preemptionActive) {
        this._savedAutoModeBeforePreemption = this.autoMode;
      }
      this.preemptionActive = true;
      this.preemptionAxis = stats.emergencyAxis;
      const otherAxis = stats.emergencyAxis === 'NS' ? 'EW' : 'NS';

      if (
        this.states.center[stats.emergencyAxis] !== 'GREEN' ||
        this.states.center[otherAxis] !== 'RED'
      ) {
        this.states.center[stats.emergencyAxis] = 'GREEN';
        this.states.center[otherAxis] = 'RED';
        this._applyBulbMaterials();
      }
      return;
    } else if (this.preemptionActive) {
      // Emergency vehicle cleared intersection -> resume normal cycle
      const clearedAxis = this.preemptionAxis;
      this.preemptionActive = false;
      this.preemptionAxis = null;
      if (this._savedAutoModeBeforePreemption !== null) {
        this.autoMode = this._savedAutoModeBeforePreemption;
        this._savedAutoModeBeforePreemption = null;
      }
      this.phaseIndex = clearedAxis === 'NS' ? 0 : 3;
      this.phaseElapsed = 0;
    }

    if (!this.autoMode) {
      return;
    }

    // 2. Adaptive Traffic Light Controller:
    // If active GREEN axis is empty and waiting axis has >= 3 queued vehicles (or waiting demand),
    // shorten remaining green phase to switch early.
    this.phaseElapsed += deltaTime;
    const currentPhase = PHASE_SEQUENCE[this.phaseIndex];
    const phaseDuration = this.timings[currentPhase.durationKey];

    if (currentPhase.durationKey === 'green' && this.phaseElapsed >= 1.5) {
      const activeAxis = currentPhase.ns === 'GREEN' ? 'NS' : 'EW';
      const waitingAxis = activeAxis === 'NS' ? 'EW' : 'NS';
      const activeEmpty = stats[activeAxis].approaching === 0;
      const waitingDemand =
        stats[waitingAxis].queued >= 3 ||
        (stats[waitingAxis].queued >= 2 && stats[waitingAxis].waitingPeds >= 2);

      if (activeEmpty && waitingDemand && this.phaseElapsed < phaseDuration) {
        this.phaseElapsed = phaseDuration;
      }
    }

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

  const visorGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.18, 12, 1, true, -Math.PI / 2, Math.PI);
  visorGeo.rotateX(-Math.PI / 2);

  const sharedGeometries = {
    base: new THREE.CylinderGeometry(0.18, 0.23, 0.36, 8),
    pole: new THREE.CylinderGeometry(0.09, 0.125, 3.35, 12),
    housing: new THREE.BoxGeometry(0.46, 1.36, 0.38),
    backplateBorder: new THREE.BoxGeometry(0.64, 1.54, 0.03),
    backplateInner: new THREE.BoxGeometry(0.58, 1.48, 0.035),
    bulb: new THREE.SphereGeometry(0.13, 14, 14),
    visor: visorGeo,
    pedBox: new THREE.BoxGeometry(0.24, 0.32, 0.18),
    pedLens: new THREE.PlaneGeometry(0.16, 0.22),
  };

  const sharedMaterials = {
    metal: new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.65,
      roughness: 0.35,
    }),
    housing: new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.3,
      roughness: 0.55,
    }),
    visor: new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.3,
      roughness: 0.55,
      side: THREE.DoubleSide,
    }),
    yellowTrim: new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.45,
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
  createStopLinesAndCrosswalks(scene);

  const digitalSigns = [
    createOverheadGantrySign(scene, { x: 0, z: -11, rotationY: 0, axis: 'NS' }),
    createOverheadGantrySign(scene, { x: 11, z: 0, rotationY: Math.PI / 2, axis: 'EW' }),
  ];

  return new TrafficLightController(assemblies, rootGroup, DEFAULT_TIMINGS, digitalSigns);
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
