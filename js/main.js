import { initScene } from './sceneSetup.js';
import { createEnvironment } from './environment.js';
import { setupDayNight } from './dayNight.js';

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
// Example integration steps for Teammate 3:
// 1. Import your module at the top, e.g.:
//    import { createTrafficSystem, updateTraffic } from './traffic.js';
// 2. Initialize vehicles and traffic lights here:
//    const trafficState = createTrafficSystem(scene);
// 3. Add traffic light buttons inside `#traffic-buttons` in index.html.
// 4. Call `updateTraffic(trafficState)` inside the animate() loop below.

// 4. Main Animation Loop
function animate() {
  requestAnimationFrame(animate);

  // Update OrbitControls damping
  controls.update();

  // Teammate 3: Update vehicle movement & traffic signals here

  // Render the scene from the camera's perspective
  renderer.render(scene, camera);
}

animate();
