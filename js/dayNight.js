import * as THREE from 'three';
import { setBuildingsNightMode } from './buildings.js';

const DAY_TOP_COLOR = new THREE.Color(0x2f7dd4);
const DAY_HORIZON_COLOR = new THREE.Color(0xbfe4ff);
const NIGHT_TOP_COLOR = new THREE.Color(0x040714);
const NIGHT_HORIZON_COLOR = new THREE.Color(0x111a3a);

const SUN_DIRECTION = new THREE.Vector3(28, 42, 22).normalize();
const MOON_DIRECTION = new THREE.Vector3(-24, 34, -18).normalize();

let isDay = true;
let sceneRef = null;
let ambientLight = null;
let directionalLight = null;
const lampLights = [];
let lampMeshes = [];

// Sky & celestial references
let skyUniforms = null;
let sunGroup = null;
let moonGroup = null;
let starField = null;
const clouds = [];

/** Creates a soft radial glow texture for the Sun and Moon halos. */
function createGlowTexture(innerRgba, midRgba) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.35, midRgba);
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Builds the gradient sky dome, Sun, Moon, drifting clouds, and twinkling starfield. */
function createSkySystem(scene) {
  // 1. Gradient Sky Dome
  skyUniforms = {
    topColor: { value: DAY_TOP_COLOR.clone() },
    horizonColor: { value: DAY_HORIZON_COLOR.clone() },
  };
  const skyGeo = new THREE.SphereGeometry(480, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        float t = pow(clamp(h, 0.0, 1.0), 0.55);
        gl_FragColor = vec4(mix(horizonColor, topColor, t), 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.name = 'sky-dome';
  scene.add(skyDome);

  // 2. 3D Sun + Glow Halo
  sunGroup = new THREE.Group();
  sunGroup.position.copy(SUN_DIRECTION).multiplyScalar(290);
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(12, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff6c4, fog: false })
  );
  const sunHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowTexture('rgba(255, 245, 180, 0.95)', 'rgba(255, 210, 110, 0.42)'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  sunHalo.scale.set(78, 78, 1);
  sunGroup.add(sunDisc, sunHalo);
  scene.add(sunGroup);

  // 3. 3D Moon + Silver Halo
  moonGroup = new THREE.Group();
  moonGroup.position.copy(MOON_DIRECTION).multiplyScalar(280);
  const moonDisc = new THREE.Mesh(
    new THREE.SphereGeometry(9, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xe2ecff, fog: false })
  );
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowTexture('rgba(200, 222, 255, 0.6)', 'rgba(130, 165, 235, 0.22)'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  moonHalo.scale.set(46, 46, 1);
  moonGroup.add(moonDisc, moonHalo);
  moonGroup.visible = false;
  scene.add(moonGroup);

  // 4. Night Starfield on upper hemisphere
  const starCount = 850;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.08 + Math.random() * 0.92);
    const r = 410 + Math.random() * 35;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xf8fafc,
    size: 1.8,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.85,
    fog: false,
  });
  starField = new THREE.Points(starGeo, starMat);
  starField.visible = false;
  scene.add(starField);

  // 5. Drifting Daytime Clouds
  const cloudMat = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.9,
    fog: false,
  });
  const puffGeo = new THREE.SphereGeometry(1, 10, 8);
  const cloudSpecs = [
    [-95, 72, -85, 1.3],
    [45, 78, -110, 1.5],
    [115, 68, -25, 1.2],
    [-120, 76, 40, 1.4],
    [-25, 82, 105, 1.6],
    [85, 74, 95, 1.35],
    [15, 70, -45, 1.0],
    [-60, 84, 10, 1.25],
  ];

  for (const [cx, cy, cz, scale] of cloudSpecs) {
    const cluster = new THREE.Group();
    const puffs = [
      [0, 0, 0, 6.2, 3.0, 4.4],
      [-5.2, -0.5, 0.8, 4.6, 2.4, 3.6],
      [5.4, -0.4, -0.6, 4.8, 2.5, 3.8],
      [1.4, 1.5, 0.4, 4.2, 2.5, 3.4],
    ];
    for (const [px, py, pz, sx, sy, sz] of puffs) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.position.set(px, py, pz);
      puff.scale.set(sx, sy, sz);
      cluster.add(puff);
    }
    cluster.position.set(cx, cy, cz);
    cluster.scale.setScalar(scale);
    scene.add(cluster);
    clouds.push({ group: cluster, speed: 1.4 + Math.random() * 1.1 });
  }
}

/** Returns whether Night Mode is currently active. */
export function isNightMode() {
  return !isDay;
}

/**
 * Applies the current Day or Night lighting state to the scene, sky dome,
 * Sun/Moon/Stars, directional/ambient lights, streetlamps, and HUD label.
 */
function applyLightingMode() {
  if (!sceneRef) return;

  const statusLabel = document.getElementById('time-status');

  if (isDay) {
    // Day Mode
    sceneRef.background = DAY_HORIZON_COLOR.clone();
    if (sceneRef.fog) {
      sceneRef.fog.color.copy(DAY_HORIZON_COLOR);
    }
    if (skyUniforms) {
      skyUniforms.topColor.value.copy(DAY_TOP_COLOR);
      skyUniforms.horizonColor.value.copy(DAY_HORIZON_COLOR);
    }
    if (sunGroup) sunGroup.visible = true;
    if (moonGroup) moonGroup.visible = false;
    if (starField) starField.visible = false;
    clouds.forEach(({ group }) => {
      group.visible = true;
    });

    ambientLight.color.setHex(0xffffff);
    ambientLight.intensity = 0.72;

    directionalLight.color.setHex(0xfff5e4);
    directionalLight.intensity = 1.6;
    directionalLight.position.copy(SUN_DIRECTION).multiplyScalar(65);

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
    sceneRef.background = NIGHT_HORIZON_COLOR.clone();
    if (sceneRef.fog) {
      sceneRef.fog.color.copy(NIGHT_HORIZON_COLOR);
    }
    if (skyUniforms) {
      skyUniforms.topColor.value.copy(NIGHT_TOP_COLOR);
      skyUniforms.horizonColor.value.copy(NIGHT_HORIZON_COLOR);
    }
    if (sunGroup) sunGroup.visible = false;
    if (moonGroup) moonGroup.visible = true;
    if (starField) starField.visible = true;
    clouds.forEach(({ group }) => {
      group.visible = false;
    });

    ambientLight.color.setHex(0x3b4d7a);
    ambientLight.intensity = 0.28;

    directionalLight.color.setHex(0x9bb8ff);
    directionalLight.intensity = 0.38;
    directionalLight.position.copy(MOON_DIRECTION).multiplyScalar(60);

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
 * Sets up the Sky Dome, Sun/Moon/Stars, AmbientLight, shadow-casting DirectionalLight,
 * and PointLights for all streetlamps, then connects the UI toggle button.
 *
 * @param {THREE.Scene} scene
 * @param {Array<{ bulb: THREE.Mesh, position: THREE.Vector3 }>} streetLamps
 */
export function setupDayNight(scene, streetLamps) {
  sceneRef = scene;
  lampMeshes = streetLamps;

  createSkySystem(scene);

  // 1. Ambient Light
  ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
  scene.add(ambientLight);

  // 2. Directional Light (Sun / Moon) with Shadow Camera configured for the expanded city
  directionalLight = new THREE.DirectionalLight(0xfff5e4, 1.6);
  directionalLight.position.copy(SUN_DIRECTION).multiplyScalar(65);
  directionalLight.castShadow = true;

  directionalLight.shadow.mapSize.width = 2048;
  directionalLight.shadow.mapSize.height = 2048;
  directionalLight.shadow.camera.near = 0.5;
  directionalLight.shadow.camera.far = 190;

  const shadowExtent = 66;
  directionalLight.shadow.camera.left = -shadowExtent;
  directionalLight.shadow.camera.right = shadowExtent;
  directionalLight.shadow.camera.top = shadowExtent;
  directionalLight.shadow.camera.bottom = -shadowExtent;
  directionalLight.shadow.bias = -0.0005;

  scene.add(directionalLight);

  // 3. Streetlamp PointLights (addLight defaults to true, outer lamps can skip extra PointLights)
  streetLamps.forEach(({ position, addLight = true }) => {
    if (!addLight) return;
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

/**
 * Animates drifting clouds in Day Mode and subtle star rotation in Night Mode.
 *
 * @param {number} deltaTime
 */
export function updateDayNight(deltaTime = 0.016) {
  const dt = Math.min(Math.max(deltaTime || 0.016, 0), 0.1);
  if (isDay) {
    for (const cloud of clouds) {
      cloud.group.position.x += cloud.speed * dt;
      if (cloud.group.position.x > 210) {
        cloud.group.position.x = -210;
      }
    }
  } else if (starField) {
    starField.rotation.y += dt * 0.004;
  }
}
