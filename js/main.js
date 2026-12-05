import { initScene } from './sceneSetup.js';
import { createEnvironment } from './environment.js';
import { setupDayNight } from './dayNight.js';
import { createBuildings, updateBuildings } from './buildings.js';
import { setupBuildingSelection } from './interaction.js';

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
// Example integration steps for Teammate 3:
// 1. Import your module at the top, e.g.:
//    import { createTrafficSystem, updateTraffic } from './traffic.js';
// 2. Initialize vehicles and traffic lights here:
//    const trafficState = createTrafficSystem(scene);
// 3. Add traffic light buttons inside `#traffic-buttons` in index.html.
// 4. Call `updateTraffic(trafficState)` inside the animate() loop below.

// 5. Main Animation Loop
function animate() {
  requestAnimationFrame(animate);

  // Update OrbitControls damping
  controls.update();

  // Spin the wind turbine of the smart power plant
  updateBuildings(performance.now() / 1000);

  // Teammate 3: Update vehicle movement & traffic signals here

  // Render the scene from the camera's perspective
  renderer.render(scene, camera);
}

animate();
