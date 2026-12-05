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
 * Enables mouse selection of the smart buildings using a Raycaster.
 * Clicking a building highlights it and fills the HUD info card;
 * clicking empty space clears the selection.
 *
 * @param {THREE.Camera} camera - The scene camera
 * @param {THREE.WebGLRenderer} renderer - Its canvas receives the mouse events
 * @param {THREE.Group[]} buildings - Buildings returned by createBuildings()
 */
export function setupBuildingSelection(camera, renderer, buildings) {
  const canvas = renderer.domElement;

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
    } else {
      hideBuildingInfo();
    }
  });
}
