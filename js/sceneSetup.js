import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/**
 * Initializes the core Three.js scene, perspective camera,
 * WebGL renderer with shadows, OrbitControls, and window resize handling.
 *
 * @returns {{ scene: THREE.Scene, camera: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer, controls: OrbitControls }}
 */
export function initScene() {
  // 1. Create the Scene & Atmospheric Horizon Fog (matches sky horizon to avoid sharp edges)
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbfe4ff);
  scene.fog = new THREE.FogExp2(0xbfe4ff, 0.0032);

  // 2. Create the Perspective Camera
  const camera = new THREE.PerspectiveCamera(
    60, // Field of view (degrees)
    window.innerWidth / window.innerHeight, // Aspect ratio
    0.1, // Near clipping plane
    1200 // Far clipping plane (covers sky dome and horizon)
  );
  camera.position.set(28, 22, 32);

  // 3. Create the WebGL Renderer
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);

  // 4. Set up OrbitControls (rotate, zoom, pan)
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.target.set(0, 0, 0);
  controls.minDistance = 8;
  controls.maxDistance = 125;
  controls.maxPolarAngle = Math.PI / 2 - 0.06; // Keep camera above the ground
  controls.update();

  // 5. Handle Browser Window Resize
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  return { scene, camera, renderer, controls };
}
