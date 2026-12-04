import { initScene } from './sceneSetup.js';
import { createEnvironment } from './environment.js';
import { setupDayNight } from './dayNight.js';
import { createTrafficLights, getLightState, setLightState } from './trafficLights.js';
import { createVehicles } from './vehicles.js';
import { startAnimationLoop } from './animationLoop.js';

// 1. Initialize core Three.js Scene, Camera, Renderer, and OrbitControls
const { scene, camera, renderer, controls } = initScene();

// 2. Build City Environment (grass ground, crossroad, sidewalks, streetlamps)
const streetLamps = createEnvironment(scene);

// 3. Setup Day / Night Lighting System & UI Toggle
setupDayNight(scene, streetLamps);

// ==========================================
// TEAMMATE 2 MODULE: Smart Buildings & Raycasting
// ==========================================
// Example integration steps for Teammate 2:
// 1. Import your module at the top, e.g.:
//    import { createBuildings, setupBuildingSelection } from './buildings.js';
// 2. Call your setup functions here using `scene` and `camera`:
//    const buildings = createBuildings(scene);
//    setupBuildingSelection(camera, buildings);
// 3. Update `#building-info-text` in index.html when a building is clicked.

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

// 4. Main Animation Loop
startAnimationLoop(renderer, scene, camera, controls, [
  (deltaTime) => trafficController.update(deltaTime),
  (deltaTime) => vehicleSystem.update(deltaTime),
]);
