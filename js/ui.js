const DEFAULT_MESSAGE = 'Click a building to inspect its details.';

/**
 * Fills the "Building Info" card in the HUD with the selected building data.
 *
 * @param {{ name: string, type: string, function: string, energy: string, status: string }} info
 */
export function showBuildingInfo(info) {
  const container = document.getElementById('building-info-text');
  if (!container) return;

  container.innerHTML = `
    <h3 class="building-name">${info.name}</h3>
    <dl class="building-info-list">
      <dt>Type</dt><dd>${info.type}</dd>
      <dt>Function</dt><dd>${info.function}</dd>
      <dt>Energy</dt><dd>${info.energy}</dd>
      <dt>Status</dt><dd class="building-status">${info.status}</dd>
    </dl>
  `;
}

/** Restores the default message when no building is selected. */
export function hideBuildingInfo() {
  const container = document.getElementById('building-info-text');
  if (!container) return;

  container.innerHTML = `<p class="placeholder-note">${DEFAULT_MESSAGE}</p>`;
}
