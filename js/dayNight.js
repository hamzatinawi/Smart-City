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
let skyDomeMat = null;
let sunGroup = null;
let moonGroup = null;
let starsPoints = null;
let twinklePhase = 0;
let onModeChangeCallback = null;
const lampLights = [];
const lampGroundPools = [];
const lampCones = [];
let lampMeshes = [];

/**
 * Extracts world position from a vehicle or pedestrian entry.
 */
function getActorPosition(actor) {
  if (!actor) return null;
  if (actor.mesh && actor.mesh.position) return actor.mesh.position;
  if (actor.position) return actor.position;
  return null;
}

/**
 * Creates a soft radial-gradient texture for celestial halos and streetlamp ground light pools.
 */
function createRadialGlowTexture(innerRgba, outerRgba) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.5, innerRgba.replace(/[\d.]+\)$/, '0.35)'));
  grad.addColorStop(1, outerRgba);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a vertical gradient atmospheric sky dome, luminous Sun/Moon sprites,
 * and a procedural starfield dome.
 */
function createSkyAndCelestials(scene) {
  // Gradient sky dome matching fog color cleanly at the horizon
  skyDomeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(0x2b7de9) },
      uHorizonColor: { value: new THREE.Color(DAY_SKY_COLOR) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.65));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(480, 24, 16), skyDomeMat);
  scene.add(skyDome);

  // Sun with soft corona glow
  sunGroup = new THREE.Group();
  sunGroup.position.set(110, 140, 88);
  const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(3.0, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xfffbeb, fog: false })
  );
  const sunGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createRadialGlowTexture('rgba(254, 240, 138, 0.9)', 'rgba(254, 240, 138, 0)'),
      transparent: true,
      fog: false,
      depthWrite: false,
    })
  );
  sunGlow.scale.set(22, 22, 1);
  sunGroup.add(sunCore, sunGlow);
  scene.add(sunGroup);

  // Moon with soft silver-blue aura
  moonGroup = new THREE.Group();
  moonGroup.position.set(-98, 122, -78);
  moonGroup.visible = false;
  const moonCore = new THREE.Mesh(
    new THREE.SphereGeometry(2.3, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xf1f5f9, fog: false })
  );
  const moonGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createRadialGlowTexture('rgba(191, 219, 254, 0.7)', 'rgba(191, 219, 254, 0)'),
      transparent: true,
      fog: false,
      depthWrite: false,
    })
  );
  moonGlow.scale.set(15, 15, 1);
  moonGroup.add(moonCore, moonGlow);
  scene.add(moonGroup);

  // Starfield dome
  const starCount = 380;
  const positions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = ((i * 137.508) % 360) * (Math.PI / 180);
    const phi = Math.acos(0.16 + ((i * 29) % 84) / 100);
    const radius = 340 + (i % 24);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi);
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xf8fafc,
    size: 0.95,
    transparent: true,
    opacity: 0,
    fog: false,
    depthWrite: false,
  });
  starsPoints = new THREE.Points(starGeo, starMat);
  scene.add(starsPoints);
}

/**
 * Applies Day or Night lighting state to lights, sky dome, fog, celestials, and streetlamps.
 */
function applyLightingMode() {
  if (!sceneRef) return;

  const statusLabel = document.getElementById('time-status');
  const skyHex = isDay ? DAY_SKY_COLOR : NIGHT_SKY_COLOR;

  sceneRef.background = new THREE.Color(skyHex);
  if (sceneRef.fog) {
    sceneRef.fog.color.setHex(skyHex);
  }
  if (skyDomeMat) {
    skyDomeMat.uniforms.uTopColor.value.setHex(isDay ? 0x2563eb : 0x020617);
    skyDomeMat.uniforms.uHorizonColor.value.setHex(skyHex);
  }

  if (sunGroup) sunGroup.visible = isDay;
  if (moonGroup) moonGroup.visible = !isDay;
  if (starsPoints) starsPoints.material.opacity = isDay ? 0 : 0.85;

  if (isDay) {
    ambientLight.color.setHex(0xffffff);
    ambientLight.intensity = 0.72;

    directionalLight.color.setHex(0xfff5e4);
    directionalLight.intensity = 1.65;
    directionalLight.position.set(28, 42, 22);

    lampLights.forEach((light) => {
      if (light) light.intensity = 0;
    });
    lampGroundPools.forEach((pool) => {
      pool.material.opacity = 0;
    });
    lampCones.forEach((cone) => {
      cone.material.opacity = 0;
    });
    lampMeshes.forEach(({ bulb }) => {
      bulb.material.color.setHex(0xd1d5db);
      bulb.material.emissive.setHex(0x000000);
      bulb.material.emissiveIntensity = 0;
    });

    if (statusLabel) statusLabel.textContent = 'Mode: Day';
  } else {
    ambientLight.color.setHex(0x3b4d7a);
    ambientLight.intensity = 0.28;

    directionalLight.color.setHex(0x9bb8ff);
    directionalLight.intensity = 0.38;
    directionalLight.position.set(-24, 34, -18);

    lampLights.forEach((light) => {
      if (light) light.intensity = NIGHT_DIM_INTENSITY;
    });
    lampGroundPools.forEach((pool) => {
      pool.material.opacity = 0.14;
    });
    lampCones.forEach((cone) => {
      cone.material.opacity = 0.03;
    });
    lampMeshes.forEach(({ bulb }) => {
      bulb.material.color.setHex(0xffdd88);
      bulb.material.emissive.setHex(0xffdd88);
      bulb.material.emissiveIntensity = 0.85;
    });

    if (statusLabel) statusLabel.textContent = 'Mode: Night';
  }

  setBuildingsNightMode(!isDay);
  if (typeof onModeChangeCallback === 'function') {
    onModeChangeCallback(!isDay);
  }
}

export function isNightMode() {
  return !isDay;
}

export function toggleDayNight() {
  isDay = !isDay;
  applyLightingMode();
}

/**
 * Updates motion-sensing streetlamps & subtle star twinkle every frame.
 * In Night Mode, lamps stay dimmed at 0.4 and smoothly boost to 2.5
 * whenever a vehicle or pedestrian is within 9 units.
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

  const clampedDt = Math.max(dt, 1 / 120);
  const blend = Math.min(1, clampedDt * 8);

  if (!isDay && starsPoints) {
    twinklePhase += clampedDt * 1.6;
    starsPoints.material.opacity = 0.78 + Math.sin(twinklePhase) * 0.12;
  }

  for (let i = 0; i < lampMeshes.length; i++) {
    const light = lampLights[i];
    const lamp = lampMeshes[i];
    const pool = lampGroundPools[i];
    const cone = lampCones[i];

    if (isDay) {
      if (light) light.intensity = 0;
      if (pool) pool.material.opacity = 0;
      if (cone) cone.material.opacity = 0;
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

    if (light) {
      const targetIntensity = motionDetected ? NIGHT_BOOST_INTENSITY : NIGHT_DIM_INTENSITY;
      light.intensity += (targetIntensity - light.intensity) * blend;
    }

    if (lamp && lamp.bulb && lamp.bulb.material) {
      const targetEmissive = motionDetected ? 1.65 : 0.85;
      lamp.bulb.material.emissiveIntensity +=
        (targetEmissive - lamp.bulb.material.emissiveIntensity) * blend;
    }

    if (pool) {
      const targetPool = motionDetected ? 0.52 : 0.14;
      pool.material.opacity += (targetPool - pool.material.opacity) * blend;
    }

    if (cone) {
      const targetCone = motionDetected ? 0.11 : 0.03;
      cone.material.opacity += (targetCone - cone.material.opacity) * blend;
    }
  }
}

/**
 * Sets up AmbientLight, shadow-casting DirectionalLight, atmospheric sky dome,
 * Sun/Moon/stars, and motion-sensing streetlamp PointLights + volumetric light cones.
 */
export function setupDayNight(scene, streetLamps, options = {}) {
  sceneRef = scene;
  lampMeshes = Array.isArray(streetLamps) ? streetLamps : [];
  onModeChangeCallback = typeof options.onModeChange === 'function' ? options.onModeChange : null;

  ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
  scene.add(ambientLight);

  directionalLight = new THREE.DirectionalLight(0xfff5e4, 1.65);
  directionalLight.position.set(28, 42, 22);
  directionalLight.castShadow = true;

  directionalLight.shadow.mapSize.width = 2048;
  directionalLight.shadow.mapSize.height = 2048;
  directionalLight.shadow.camera.near = 0.5;
  directionalLight.shadow.camera.far = 260;

  const shadowExtent = 95;
  directionalLight.shadow.camera.left = -shadowExtent;
  directionalLight.shadow.camera.right = shadowExtent;
  directionalLight.shadow.camera.top = shadowExtent;
  directionalLight.shadow.camera.bottom = -shadowExtent;
  directionalLight.shadow.bias = -0.0005;
  scene.add(directionalLight);

  createSkyAndCelestials(scene);

  lampLights.length = 0;
  lampGroundPools.length = 0;
  lampCones.length = 0;

  const poolGeo = new THREE.PlaneGeometry(9.5, 9.5);
  const poolTex = createRadialGlowTexture('rgba(255, 224, 130, 0.85)', 'rgba(255, 224, 130, 0)');

  lampMeshes.forEach(({ position, hasPointLight }) => {
    if (hasPointLight !== false) {
      const pointLight = new THREE.PointLight(0xffdd88, 0, 24, 0.85);
      pointLight.position.copy(position);
      scene.add(pointLight);
      lampLights.push(pointLight);
    } else {
      lampLights.push(null);
    }

    const pool = new THREE.Mesh(
      poolGeo,
      new THREE.MeshBasicMaterial({
        map: poolTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(position.x, 0.04, position.z);
    scene.add(pool);
    lampGroundPools.push(pool);

    const coneHeight = Math.max(1, position.y - 0.16);
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 2.8, coneHeight, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffdd88,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    cone.position.set(position.x, 0.16 + coneHeight / 2, position.z);
    scene.add(cone);
    lampCones.push(cone);
  });

  const toggleBtn = document.getElementById('toggle-day-night');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', toggleDayNight);
  }

  applyLightingMode();
}
