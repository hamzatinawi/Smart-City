import * as THREE from 'three';
import { showBuildingInfo, hideBuildingInfo } from './ui.js';

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

const outlineMaterial = new THREE.LineBasicMaterial({ color: 0xffd23f });
const ringMaterial = new THREE.MeshBasicMaterial({
  color: 0xffd23f,
  transparent: true,
  opacity: 0.85,
  side: THREE.DoubleSide,
});

let highlightObjects = [];
let tintedMaterials = [];
let pointerDownX = 0;
let pointerDownY = 0;

/**
 * Casts a ray from the camera through the mouse position.
 *
 * @returns {THREE.Group | null} The building under the mouse, or null
 */
function pickBuilding(event, canvas, camera, buildings) {
  const rect = canvas.getBoundingClientRect();
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(buildings, true);
  if (hits.length === 0) return null;

  let object = hits[0].object;
  while (object.parent && !object.userData.isBuilding) {
    object = object.parent;
  }
  return object.userData.isBuilding ? object : null;
}

/**
 * Highlights a building: warms its textured walls, draws yellow edges
 * on every part and a ring on the ground around it.
 */
function highlight(group) {
  const parts = [];
  group.traverse((child) => {
    if (child.isMesh) parts.push(child);
  });

  parts.forEach((mesh) => {
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    materials.forEach((material) => {
      const alreadyTinted = tintedMaterials.some((entry) => entry.material === material);
      if (material.map && !alreadyTinted) {
        tintedMaterials.push({ material, color: material.color.clone() });
        material.color.setRGB(1.6, 1.45, 0.95);
      }
    });

    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 30), outlineMaterial);
    edges.raycast = () => {};
    mesh.add(edges);
    highlightObjects.push(edges);
  });

  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  const size = box.getSize(new THREE.Vector3());
  const center = group.worldToLocal(box.getCenter(new THREE.Vector3()));
  const radius = Math.max(size.x, size.z) * 0.6;

  const ring = new THREE.Mesh(new THREE.RingGeometry(radius, radius + 0.4, 64), ringMaterial);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(center.x, 0.25, center.z);
  ring.raycast = () => {};
  group.add(ring);
  highlightObjects.push(ring);
}

/** Removes the highlight and restores the original wall colors. */
function clearHighlight() {
  highlightObjects.forEach((object) => {
    if (object.parent) object.parent.remove(object);
    object.geometry.dispose();
  });
  highlightObjects = [];

  tintedMaterials.forEach((entry) => entry.material.color.copy(entry.color));
  tintedMaterials = [];
}

/**
 * Enables mouse selection and smooth camera focus on smart buildings using a Raycaster.
 * Clicking a building highlights it, fills the HUD info card, and smoothly lerps the
 * camera and OrbitControls target toward it; clicking empty space clears the selection.
 *
 * @param {THREE.Camera} camera - The scene camera
 * @param {THREE.WebGLRenderer} renderer - Its canvas receives the mouse events
 * @param {THREE.Group[]} buildings - Buildings returned by createBuildings()
 * @param {object} [controls=null] - OrbitControls instance
 * @param {{ onFocusStart?: () => void }} [options={}]
 * @returns {{ update: (deltaTime: number) => void, clearSelection: () => void }}
 */
export function setupBuildingSelection(camera, renderer, buildings, controls = null, options = {}) {
  const canvas = renderer.domElement;
  const focusTarget = new THREE.Vector3();
  const focusCameraPos = new THREE.Vector3();
  const box = new THREE.Box3();
  const boxCenter = new THREE.Vector3();
  const boxSize = new THREE.Vector3();
  const offsetDir = new THREE.Vector3();
  let isFocusing = false;

  // Stop camera focus lerp immediately if the user manually orbits/pans/zooms
  if (controls && typeof controls.addEventListener === 'function') {
    controls.addEventListener('start', () => {
      isFocusing = false;
    });
  }

  function startFocus(building) {
    building.updateMatrixWorld(true);
    box.setFromObject(building);
    box.getCenter(boxCenter);
    box.getSize(boxSize);

    focusTarget.set(boxCenter.x, Math.max(1.2, boxCenter.y * 0.55), boxCenter.z);

    offsetDir.set(camera.position.x - boxCenter.x, 0, camera.position.z - boxCenter.z);
    if (offsetDir.lengthSq() < 0.001) {
      offsetDir.set(1, 0, 1);
    }
    offsetDir.normalize();

    const span = Math.max(boxSize.x, boxSize.y, boxSize.z);
    const distance = Math.min(34, Math.max(10, span * 1.15 + 6));
    const elevation = Math.min(24, Math.max(6.5, boxSize.y * 0.7 + 4.5));

    focusCameraPos.set(
      focusTarget.x + offsetDir.x * distance,
      elevation,
      focusTarget.z + offsetDir.z * distance
    );
    isFocusing = true;
    options?.onFocusStart?.();
  }

  function clearSelection() {
    clearHighlight();
    hideBuildingInfo();
    isFocusing = false;
  }

  canvas.addEventListener('pointerdown', (event) => {
    pointerDownX = event.clientX;
    pointerDownY = event.clientY;
  });

  canvas.addEventListener('pointermove', (event) => {
    const overBuilding = pickBuilding(event, canvas, camera, buildings);
    canvas.style.cursor = overBuilding ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', (event) => {
    // Ignore clicks that were really OrbitControls drags
    const moved = Math.abs(event.clientX - pointerDownX) + Math.abs(event.clientY - pointerDownY);
    if (moved > 5) return;

    clearHighlight();
    const building = pickBuilding(event, canvas, camera, buildings);

    if (building) {
      highlight(building);
      showBuildingInfo(building.userData);
      startFocus(building);
    } else {
      hideBuildingInfo();
      isFocusing = false;
    }
  });

  return {
    update(deltaTime = 0.016) {
      if (!isFocusing) return;

      const dt = Math.min(Math.max(deltaTime || 0.016, 0.001), 0.1);
      const alpha = 1 - Math.exp(-5.0 * dt);

      camera.position.lerp(focusCameraPos, alpha);
      if (controls && controls.target) {
        controls.target.lerp(focusTarget, alpha);
        controls.update?.();
      } else {
        camera.lookAt(focusTarget);
      }

      const camDist = camera.position.distanceTo(focusCameraPos);
      const targetDist = controls?.target ? controls.target.distanceTo(focusTarget) : 0;
      if (camDist < 0.08 && targetDist < 0.08) {
        isFocusing = false;
      }
    },
    clearSelection,
  };
}
