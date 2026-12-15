import * as THREE from 'three';
import { setBuildingsNightMode } from './buildings.js';

const DAY_SKY_COLOR = 0x87ceeb;
const NIGHT_SKY_COLOR = 0x0b1026;
const NIGHT_DIM_INTENSITY = 0.4;
const NIGHT_BOOST_INTENSITY = 2.5;
const MOTION_SENSOR_RADIUS = 9;

let isDay = true;
let sceneRef = null;
let ambientLight = null;
let directionalLight = null;
let onModeChangeCallback = null;
const lampLights = [];
let lampMeshes = [];

/**
 * Extracts world position from a vehicle or pedestrian entry.
 *
 * @param {object} actor
 * @returns {THREE.Vector3 | null}
 */
function getActorPosition(actor) {
  if (!actor) return null;
  if (actor.mesh && actor.mesh.position) return actor.mesh.position;
  if (actor.position) return actor.position;
  return null;
}

/**
 * Applies the current Day or Night lighting state to the scene,
 * directional/ambient lights, sky/fog colors, streetlamps, and HUD label.
 */
function applyLightingMode() {
  if (!sceneRef) return;

  const statusLabel = document.getElementById('time-status');
  const skyHex = isDay ? DAY_SKY_COLOR : NIGHT_SKY_COLOR;

  sceneRef.background = new THREE.Color(skyHex);
  if (sceneRef.fog) {
    sceneRef.fog.color.setHex(skyHex);
  }

  if (isDay) {
    // Day Mode
    ambientLight.color.setHex(0xffffff);
    ambientLight.intensity = 0.7;

    directionalLight.color.setHex(0xfff5e4);
    directionalLight.intensity = 1.6;
    directionalLight.position.set(28, 42, 22);

    // Turn off streetlamp PointLights and dim bulb materials
    lampLights.forEach((light) => {
      light.intensity = 0;
    });
    lampMeshes.forEach(({ bulb }) => {
      bulb.material.color.setHex(0xd1d5db);
      bulb.material.emissive.setHex(0x000000);
      bulb.material.emissiveIntensity = 0;
    });

    if (statusLabel) statusLabel.textContent = 'Mode: Day';
  } else {
    // Night Mode (streetlamps start dimmed at 0.4 until motion is detected)
    ambientLight.color.setHex(0x3b4d7a);
    ambientLight.intensity = 0.25;

    directionalLight.color.setHex(0x9bb8ff);
    directionalLight.intensity = 0.35;
    directionalLight.position.set(-24, 34, -18);

    lampLights.forEach((light) => {
      light.intensity = NIGHT_DIM_INTENSITY;
    });
    lampMeshes.forEach(({ bulb }) => {
      bulb.material.color.setHex(0xffdd88);
      bulb.material.emissive.setHex(0xffdd88);
      bulb.material.emissiveIntensity = 0.85;
    });

    if (statusLabel) statusLabel.textContent = 'Mode: Night';
  }

  // Light up (or switch off) the building windows to match the mode
  setBuildingsNightMode(!isDay);
  if (typeof onModeChangeCallback === 'function') {
    onModeChangeCallback(!isDay);
  }
}

/**
 * Returns true when Night Mode is currently active.
 *
 * @returns {boolean}
 */
export function isNightMode() {
  return !isDay;
}

/**
 * Toggles between Day Mode and Night Mode.
 * Exported so the UI button or keyboard/other modules can trigger it.
 */
export function toggleDayNight() {
  isDay = !isDay;
  applyLightingMode();
}

/**
 * Updates motion-sensing streetlamps every frame.
 * In Night Mode, lamps stay dimmed at 0.4 for energy saving and smoothly boost
 * to 2.5 whenever a vehicle or pedestrian is within 9 units.
 *
 * Supports both `updateDayNight(vehicles, pedestrians, deltaTime)` and
 * `updateDayNight(deltaTime, actors)` signatures.
 *
 * @param {Array | number} vehiclesOrDelta
 * @param {Array} [pedestriansOrActors=[]]
 * @param {number} [deltaTime=1/60]
 */
export function updateDayNight(vehiclesOrDelta, pedestriansOrActors = [], deltaTime = 1 / 60) {
  let actors = [];
  let dt = deltaTime;

  if (typeof vehiclesOrDelta === 'number') {
    dt = vehiclesOrDelta;
    actors = Array.isArray(pedestriansOrActors) ? pedestriansOrActors : [];
  } else {
    const vehicles = Array.isArray(vehiclesOrDelta) ? vehiclesOrDelta : [];
    const pedestrians = Array.isArray(pedestriansOrActors) ? pedestriansOrActors : [];
    actors = [...vehicles, ...pedestrians];
  }

  const blend = Math.min(1, Math.max(dt, 1 / 120) * 8);

  for (let i = 0; i < lampLights.length; i++) {
    const light = lampLights[i];
    const lamp = lampMeshes[i];

    if (isDay) {
      light.intensity = 0;
      continue;
    }

    let motionDetected = false;
    if (lamp && lamp.position) {
      for (const actor of actors) {
        const pos = getActorPosition(actor);
        if (!pos) continue;
        const distXZ = Math.hypot(pos.x - lamp.position.x, pos.z - lamp.position.z);
        if (distXZ <= MOTION_SENSOR_RADIUS) {
          motionDetected = true;
          break;
        }
      }
    }

    const targetIntensity = motionDetected ? NIGHT_BOOST_INTENSITY : NIGHT_DIM_INTENSITY;
    light.intensity += (targetIntensity - light.intensity) * blend;

    if (lamp && lamp.bulb && lamp.bulb.material) {
      const targetEmissive = motionDetected ? 1.6 : 0.85;
      lamp.bulb.material.emissiveIntensity +=
        (targetEmissive - lamp.bulb.material.emissiveIntensity) * blend;
    }
  }
}

/**
 * Sets up AmbientLight, shadow-casting DirectionalLight (Sun/Moon),
 * and PointLights for all streetlamps, then connects the UI toggle button.
 *
 * @param {THREE.Scene} scene
 * @param {Array<{ bulb: THREE.Mesh, position: THREE.Vector3 }>} streetLamps
 * @param {{ onModeChange?: (isNight: boolean) => void }} [options={}]
 */
export function setupDayNight(scene, streetLamps, options = {}) {
  sceneRef = scene;
  lampMeshes = Array.isArray(streetLamps) ? streetLamps : [];
  onModeChangeCallback = typeof options.onModeChange === 'function' ? options.onModeChange : null;

  // 1. Ambient Light
  ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
  scene.add(ambientLight);

  // 2. Directional Light (Sun / Moon) with Shadow Camera configured for the city
  directionalLight = new THREE.DirectionalLight(0xfff5e4, 1.6);
  directionalLight.position.set(28, 42, 22);
  directionalLight.castShadow = true;

  directionalLight.shadow.mapSize.width = 2048;
  directionalLight.shadow.mapSize.height = 2048;
  directionalLight.shadow.camera.near = 0.5;
  directionalLight.shadow.camera.far = 140;

  const shadowExtent = 42;
  directionalLight.shadow.camera.left = -shadowExtent;
  directionalLight.shadow.camera.right = shadowExtent;
  directionalLight.shadow.camera.top = shadowExtent;
  directionalLight.shadow.camera.bottom = -shadowExtent;
  directionalLight.shadow.bias = -0.0005;

  scene.add(directionalLight);

  // 3. Streetlamp PointLights
  lampLights.length = 0;
  lampMeshes.forEach(({ position }) => {
    const pointLight = new THREE.PointLight(0xffdd88, 0, 26, 0.8);
    pointLight.position.copy(position);
    scene.add(pointLight);
    lampLights.push(pointLight);
  });

  // 4. Connect to the UI "Toggle Day / Night" button
  const toggleBtn = document.getElementById('toggle-day-night');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', toggleDayNight);
  }

  // Apply initial Day state
  applyLightingMode();
}
