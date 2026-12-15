import * as THREE from 'three';

/**
 * Starts the frame-rate independent Three.js animation loop.
 *
 * @param {THREE.WebGLRenderer} renderer
 * @param {THREE.Scene} scene
 * @param {THREE.Camera} camera
 * @param {object} [controls] - OrbitControls instance (or any object with .update())
 * @param {Array<Function> | Function} [updateCallbacks=[]] - Callbacks invoked with (deltaTime, elapsedTime)
 * @returns {{ stop: () => void }} Handle to stop the animation loop
 */
export function startAnimationLoop(renderer, scene, camera, controls, updateCallbacks = []) {
  const clock = new THREE.Clock();
  const callbacks = Array.isArray(updateCallbacks)
    ? updateCallbacks.filter((fn) => typeof fn === 'function')
    : typeof updateCallbacks === 'function'
      ? [updateCallbacks]
      : [];

  let animationFrameId = null;
  let isRunning = true;

  function animate() {
    if (!isRunning) return;
    animationFrameId = requestAnimationFrame(animate);

    // Cap deltaTime at 0.1s to avoid large simulation jumps when switching browser tabs
    const deltaTime = Math.min(clock.getDelta(), 0.1);
    const elapsedTime = clock.elapsedTime;

    for (const callback of callbacks) {
      callback(deltaTime, elapsedTime);
    }

    if (controls && controls.enabled !== false && typeof controls.update === 'function') {
      controls.update();
    }

    renderer.render(scene, camera);
  }

  animate();

  return {
    stop() {
      isRunning = false;
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    },
  };
}
