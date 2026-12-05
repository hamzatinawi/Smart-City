import * as THREE from 'three';
import { setBuildingsNightMode } from './buildings.js';

let isDay = true;
let sceneRef = null;
let ambientLight = null;
let directionalLight = null;
const lampLights = [];
let lampMeshes = [];

/**
 * Applies the current Day or Night lighting state to the scene,
 * directional/ambient lights, streetlamps, and HUD label.
 */
function applyLightingMode() {
  if (!sceneRef) return;

  const statusLabel = document.getElementById('time-status');

  if (isDay) {
    // Day Mode
    sceneRef.background = new THREE.Color(0x87ceeb);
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
    // Night Mode
    sceneRef.background = new THREE.Color(0x0b1026);
    ambientLight.color.setHex(0x3b4d7a);
    ambientLight.intensity = 0.25;

    directionalLight.color.setHex(0x9bb8ff);
    directionalLight.intensity = 0.35;
    directionalLight.position.set(-24, 34, -18);

    // Turn on streetlamp PointLights and warm glowing yellow bulb material
    lampLights.forEach((light) => {
      light.intensity = 2;
    });
    lampMeshes.forEach(({ bulb }) => {
      bulb.material.color.setHex(0xffdd88);
      bulb.material.emissive.setHex(0xffdd88);
      bulb.material.emissiveIntensity = 1.5;
    });

    if (statusLabel) statusLabel.textContent = 'Mode: Night';
  }

  // Light up (or switch off) the building windows to match the mode
  setBuildingsNightMode(!isDay);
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
 * Sets up AmbientLight, shadow-casting DirectionalLight (Sun/Moon),
 * and PointLights for all streetlamps, then connects the UI toggle button.
 *
 * @param {THREE.Scene} scene
 * @param {Array<{ bulb: THREE.Mesh, position: THREE.Vector3 }>} streetLamps
 */
export function setupDayNight(scene, streetLamps) {
  sceneRef = scene;
  lampMeshes = streetLamps;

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
  streetLamps.forEach(({ position }) => {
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
