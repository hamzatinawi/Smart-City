import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const NORMAL_FOG_DENSITY = 0.0038;
const HEAVY_FOG_DENSITY = 0.024;
const DAY_FOG_COLOR = 0x87ceeb;
const NIGHT_FOG_COLOR = 0x0b1026;

const DRONE_ORBIT_RADIUS = 74;
const DRONE_BASE_ALTITUDE = 36;
const DRONE_ANGULAR_SPEED = 0.22;
const DRONE_TARGET = new THREE.Vector3(0, 1.5, 0);

let activeFogController = null;
let activeDroneController = null;
let keyShortcutsBound = false;

/**
 * Module-level fogController export (delegates to the initialized scene controller).
 */
export const fogController = {
  toggle(vehicleSystem) {
    return activeFogController ? activeFogController.toggle(vehicleSystem) : false;
  },
  setEnabled(enabled, vehicleSystem) {
    return activeFogController ? activeFogController.setEnabled(enabled, vehicleSystem) : false;
  },
  isEnabled() {
    return activeFogController ? activeFogController.isEnabled() : false;
  },
  setNightMode(isNight) {
    activeFogController?.setNightMode(isNight);
  },
  setVehicleSystem(vehicleSystem) {
    activeFogController?.setVehicleSystem(vehicleSystem);
  },
  onChange(callback) {
    activeFogController?.onChange(callback);
  },
  update(deltaTime) {
    activeFogController?.update(deltaTime);
  },
};

/**
 * Module-level droneController export (delegates to the initialized scene controller).
 */
export const droneController = {
  toggle() {
    return activeDroneController ? activeDroneController.toggle() : false;
  },
  setEnabled(enabled) {
    return activeDroneController ? activeDroneController.setEnabled(enabled) : false;
  },
  isActive() {
    return activeDroneController ? activeDroneController.isActive() : false;
  },
  isEnabled() {
    return this.isActive();
  },
  onChange(callback) {
    activeDroneController?.onChange(callback);
  },
  update(elapsedTime) {
    activeDroneController?.update(elapsedTime);
  },
};

/**
 * Creates the Smart Fog controller bound to a Three.js scene.
 * Smoothly transitions density between 0.012 (normal horizon blend) and 0.032 (heavy Smart Fog).
 *
 * @param {THREE.Scene} scene
 */
function createFogController(scene) {
  let isFoggy = false;
  let targetDensity = NORMAL_FOG_DENSITY;
  let vehicleSystemRef = null;
  const listeners = new Set();

  function applyState(overrideVehicleSystem) {
    targetDensity = isFoggy ? HEAVY_FOG_DENSITY : NORMAL_FOG_DENSITY;
    const targetVehicles = overrideVehicleSystem || vehicleSystemRef;
    targetVehicles?.setHeadlightsEnabled?.(isFoggy);
    for (const cb of listeners) {
      cb(isFoggy);
    }
    return isFoggy;
  }

  return {
    toggle(vehicleSystem) {
      isFoggy = !isFoggy;
      return applyState(vehicleSystem);
    },
    setEnabled(enabled, vehicleSystem) {
      const next = Boolean(enabled);
      if (next === isFoggy) return isFoggy;
      isFoggy = next;
      return applyState(vehicleSystem);
    },
    isEnabled() {
      return isFoggy;
    },
    setNightMode(isNight) {
      if (scene.fog) {
        scene.fog.color.setHex(isNight ? NIGHT_FOG_COLOR : DAY_FOG_COLOR);
      }
    },
    setVehicleSystem(vehicleSystem) {
      vehicleSystemRef = vehicleSystem || null;
    },
    onChange(callback) {
      if (typeof callback === 'function') {
        listeners.add(callback);
      }
    },
    update(deltaTime = 1 / 60) {
      if (!scene.fog) return;
      const blend = Math.min(1, Math.max(deltaTime, 1 / 120) * 5);
      scene.fog.density += (targetDensity - scene.fog.density) * blend;
    },
  };
}

/**
 * Creates the Drone Patrol camera controller bound to camera and OrbitControls.
 *
 * @param {THREE.PerspectiveCamera} camera
 * @param {OrbitControls} controls
 */
function createDroneController(camera, controls) {
  let active = false;
  let startAngle = 0;
  let baseElapsed = null;
  const desiredPos = new THREE.Vector3();
  const listeners = new Set();

  function notify() {
    for (const cb of listeners) {
      cb(active);
    }
  }

  function setEnabled(enabled) {
    const next = Boolean(enabled);
    if (next === active) return active;

    active = next;
    if (active) {
      startAngle = Math.atan2(camera.position.z, camera.position.x);
      baseElapsed = null;
    }
    notify();
    return active;
  }

  // Disable Drone Patrol automatically when user takes manual control via OrbitControls
  controls.addEventListener('start', () => {
    if (active) {
      setEnabled(false);
    }
  });

  return {
    toggle() {
      return setEnabled(!active);
    },
    setEnabled,
    isActive() {
      return active;
    },
    isEnabled() {
      return active;
    },
    onChange(callback) {
      if (typeof callback === 'function') {
        listeners.add(callback);
      }
    },
    update(elapsedTime = 0) {
      if (!active) return;

      if (baseElapsed === null) {
        baseElapsed = elapsedTime;
      }
      const t = Math.max(0, elapsedTime - baseElapsed);
      const angle = startAngle + t * DRONE_ANGULAR_SPEED;
      const radius = DRONE_ORBIT_RADIUS + Math.sin(t * 0.3) * 2.5;

      desiredPos.set(
        Math.cos(angle) * radius,
        DRONE_BASE_ALTITUDE + Math.sin(t * 0.45) * 3.2,
        Math.sin(angle) * radius
      );

      camera.position.lerp(desiredPos, 0.055);
      controls.target.lerp(DRONE_TARGET, 0.08);
      camera.lookAt(controls.target);
    },
  };
}

/**
 * Initializes the core Three.js scene, perspective camera,
 * WebGL renderer with shadows, OrbitControls, exponential fog,
 * and Drone Patrol / Smart Fog controllers.
 *
 * @returns {{ scene: THREE.Scene, camera: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer, controls: OrbitControls, fogController: object, droneController: object }}
 */
export function initScene() {
  // 1. Create the Scene & Exponential Horizon Fog
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(DAY_FOG_COLOR);
  scene.fog = new THREE.FogExp2(DAY_FOG_COLOR, NORMAL_FOG_DENSITY);

  // 2. Create the Perspective Camera
  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    1400
  );
  camera.position.set(48, 36, 52);

  // 3. Create the WebGL Renderer
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  document.body.appendChild(renderer.domElement);

  // 4. Set up OrbitControls (tightened zoom/angle bounds for the extended terrain)
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.target.set(0, 0, 0);
  controls.minDistance = 8;
  controls.maxDistance = 175;
  controls.maxPolarAngle = Math.PI / 2 - 0.07;
  controls.update();

  // 5. Handle Browser Window Resize
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // 6. Initialize Fog & Drone Patrol Controllers
  activeFogController = createFogController(scene);
  activeDroneController = createDroneController(camera, controls);

  // Keyboard shortcuts: [F] Smart Fog, [P] Drone Patrol
  if (!keyShortcutsBound) {
    keyShortcutsBound = true;
    window.addEventListener('keydown', (event) => {
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      const key = event.key.toLowerCase();
      if (key === 'f') {
        activeFogController?.toggle();
      } else if (key === 'p') {
        activeDroneController?.toggle();
      }
    });
  }

  return {
    scene,
    camera,
    renderer,
    controls,
    fogController,
    droneController,
  };
}
