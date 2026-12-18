import { initScene } from './sceneSetup.js';
import { createEnvironment } from './environment.js';
import * as dayNightModule from './dayNight.js';
import * as buildingsModule from './buildings.js';
import { setupBuildingSelection } from './interaction.js';
import { createTrafficLights, getLightState, setLightState } from './trafficLights.js';
import { createVehicles } from './vehicles.js';
import { createPedestrians } from './pedestrians.js';
import * as uiModule from './ui.js';
import { startAnimationLoop } from './animationLoop.js';

// 1. Initialize core Three.js Scene, Camera, Renderer, OrbitControls, and optional Phase 2 camera/fog helpers
const sceneSetup = initScene();
const { scene, camera, renderer, controls } = sceneSetup;
const droneController = sceneSetup?.droneController || null;
const fogController = sceneSetup?.fogController || null;

// 2. Build City Environment (supports both Phase 1 array return and Phase 2 { streetLamps, parkingLot })
const envResult = createEnvironment(scene);
const streetLamps = Array.isArray(envResult) ? envResult : envResult?.streetLamps || [];
const parkingLot = Array.isArray(envResult) ? null : envResult?.parkingLot || null;
if (parkingLot) {
  window.parkingLot = parkingLot;
}

// 3. Setup Traffic Lights, Vehicles, and Articulated Pedestrians
const trafficController = createTrafficLights(scene);
const vehicleSystem = createVehicles(scene, trafficController);
const pedestrianSystem = createPedestrians(scene, trafficController);

trafficController.setTrafficProviders?.({
  getVehicles: () => vehicleSystem.vehicles,
  getPedestrians: () => pedestrianSystem.pedestrians,
});

// Helper to keep vehicle headlight beams synced with Smart Fog & Night Mode
function syncVehicleHeadlights() {
  const fogOn = fogController?.isEnabled?.() ?? false;
  const nightOn = dayNightModule.isNightMode?.() ?? false;
  vehicleSystem.setHeadlightsEnabled?.(fogOn || nightOn);
}

// 4. Setup Day / Night Lighting System & optional Motion-Sensing Streetlights
dayNightModule.setupDayNight?.(scene, streetLamps, {
  onModeChange: (night) => {
    fogController?.setNightMode?.(night);
    envResult?.setNightMode?.(night);
    syncVehicleHeadlights();
  },
});

fogController?.onChange?.(() => {
  syncVehicleHeadlights();
});

// 5. Smart Buildings & Building Selection (supports optional Phase 2 Camera Focus)
const buildings = buildingsModule.createBuildings(scene);
const selectionController = setupBuildingSelection(camera, renderer, buildings, controls, {
  onFocusStart: () => droneController?.setEnabled?.(false),
});

// 6. Wire optional Phase 2 HUD Controls & Smart Grid Telemetry
const hud =
  typeof uiModule.setupHUD === 'function'
    ? uiModule.setupHUD({
        trafficController,
        vehicleSystem,
        droneController,
        fogController,
        getGridStats:
          typeof buildingsModule.getGridStats === 'function'
            ? buildingsModule.getGridStats
            : undefined,
      })
    : null;

// Global/window helpers for UI buttons and external module integration
window.toggleTrafficMode = () => trafficController.toggleAutoMode();
window.switchTrafficLight = () => trafficController.toggleTrafficLights();
window.triggerEmergencyDemo = () => vehicleSystem.triggerEmergencyDemo?.();
window.toggleDroneView = () => droneController?.toggle?.();
window.toggleDronePatrol = () => droneController?.toggle?.();
window.toggleSmartFog = () => fogController?.toggle?.();
window.setTrafficLightState = (direction, state, options) =>
  setLightState(trafficController, direction, state, options);
window.getTrafficLightState = (direction, intersection) =>
  getLightState(trafficController, direction, intersection);
window.trafficController = trafficController;
if (parkingLot) {
  window.parkingLot = parkingLot;
}

// 7. Main Animation Loop
startAnimationLoop(renderer, scene, camera, controls, [
  (deltaTime, elapsedTime) => buildingsModule.updateBuildings?.(elapsedTime, deltaTime),
  (_deltaTime, elapsedTime) => envResult?.update?.(elapsedTime),
  (deltaTime) => trafficController.update(deltaTime),
  (deltaTime, elapsedTime) => vehicleSystem.update(deltaTime, elapsedTime),
  (deltaTime) => pedestrianSystem.update(deltaTime),
  (deltaTime) =>
    dayNightModule.updateDayNight?.(
      vehicleSystem.vehicles,
      pedestrianSystem.pedestrians,
      deltaTime
    ),
  (deltaTime) => fogController?.update?.(deltaTime),
  (deltaTime) => selectionController?.update?.(deltaTime),
  (_deltaTime, elapsedTime) => droneController?.update?.(elapsedTime),
  (_deltaTime, elapsedTime) => hud?.update?.(elapsedTime),
]);
