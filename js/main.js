import { initScene } from './sceneSetup.js';
import { createEnvironment } from './environment.js';
import { setupDayNight } from './dayNight.js';
import { createBuildings, updateBuildings } from './buildings.js';
import { setupBuildingSelection } from './interaction.js';
import { createTrafficLights, getLightState, setLightState } from './trafficLights.js';
import { createVehicles } from './vehicles.js';
import { startAnimationLoop } from './animationLoop.js';

// 1. Initialize core Three.js Scene, Camera, Renderer, and OrbitControls
const { scene, camera, renderer, controls } = initScene();

// 2. Build City Environment (grass ground, crossroad, sidewalks, streetlamps)
const streetLamps = createEnvironment(scene);

// 3. Setup Day / Night Lighting System & UI Toggle
setupDayNight(scene, streetLamps);

// 4. Smart Buildings, Raycasting Selection & Building Info HUD
const buildings = createBuildings(scene);
setupBuildingSelection(camera, renderer, buildings);

// ==========================================
// TEAMMATE 3 MODULE: Animated Vehicles & Traffic Lights
// ==========================================
const trafficController = createTrafficLights(scene);
const vehicleSystem = createVehicles(scene, trafficController);

// Global/window helpers for UI buttons and external module integration
window.toggleTrafficMode = () => trafficController.toggleAutoMode();
window.switchTrafficLight = () => trafficController.toggleTrafficLights();
window.setTrafficLightState = (direction, state, options) =>
  setLightState(trafficController, direction, state, options);
window.getTrafficLightState = (direction, intersection) =>
  getLightState(trafficController, direction, intersection);
window.trafficController = trafficController;

// 5. Main Animation Loop
startAnimationLoop(renderer, scene, camera, controls, [
  (_deltaTime, elapsedTime) => updateBuildings(elapsedTime),
  (deltaTime) => trafficController.update(deltaTime),
  (deltaTime) => vehicleSystem.update(deltaTime),
]);
