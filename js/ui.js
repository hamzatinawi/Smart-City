const DEFAULT_MESSAGE = 'Click a building to inspect its details.';
let selectedBuildingInfo = null;

/**
 * Fills the "Building Info" card in the HUD with the selected building data.
 *
 * @param {{ name: string, type: string, function: string, energy: string, status: string }} info
 */
export function showBuildingInfo(info) {
  selectedBuildingInfo = info;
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
  selectedBuildingInfo = null;
  const container = document.getElementById('building-info-text');
  if (!container) return;

  container.innerHTML = `<p class="placeholder-note">${DEFAULT_MESSAGE}</p>`;
}

/**
 * Wires the Phase 2 HUD controls (Traffic, Emergency Demo, Drone View, Smart Fog)
 * and live Smart Grid Telemetry display.
 *
 * @param {{
 *   trafficController?: object,
 *   vehicleSystem?: object,
 *   droneController?: object,
 *   fogController?: object,
 *   getGridStats?: () => { generationKw: number, consumptionKw: number, status: string }
 * }} [deps={}]
 * @returns {{ update: (elapsedTime: number) => void }}
 */
export function setupHUD(deps = {}) {
  const { trafficController, droneController, fogController, getGridStats } = deps;

  const btnSwitch = document.getElementById('btn-switch-lights');
  const btnAuto = document.getElementById('btn-toggle-auto');
  const btnEmergency = document.getElementById('btn-emergency-demo');
  const btnDrone = document.getElementById('btn-drone-view');
  const btnFog = document.getElementById('btn-smart-fog');

  const trafficStatusEl = document.getElementById('traffic-mode-status');
  const genEl = document.getElementById('grid-generation');
  const consEl = document.getElementById('grid-consumption');
  const gridStatusEl = document.getElementById('grid-status');

  let lastTelemetryUpdate = -1;
  let lastGridNightState = null;

  function renderTrafficStatus() {
    const isAuto = trafficController?.autoMode ?? true;
    const isPreempt = trafficController?.isEmergencyPreemptionActive?.() ?? false;
    const nsState = trafficController?.states?.center?.NS || 'GREEN';
    const ewState = trafficController?.states?.center?.EW || 'RED';

    if (btnAuto) {
      btnAuto.classList.toggle('is-active', Boolean(isAuto));
    }
    if (btnDrone) {
      const droneOn = droneController?.isEnabled?.() ?? false;
      btnDrone.classList.toggle('is-active', Boolean(droneOn));
    }
    if (btnFog) {
      const fogOn = fogController?.isEnabled?.() ?? false;
      btnFog.classList.toggle('is-active', Boolean(fogOn));
    }

    if (trafficStatusEl) {
      if (isPreempt) {
        trafficStatusEl.textContent = 'Traffic: Emergency Preemption Active';
      } else {
        const modeText = isAuto ? 'Auto / Adaptive' : 'Manual Override';
        trafficStatusEl.textContent = `Traffic: ${modeText} (NS:${nsState} · EW:${ewState})`;
      }
    }
  }

  function renderGridTelemetry() {
    if (typeof getGridStats !== 'function') return;
    const stats = getGridStats();
    if (!stats) return;

    if (genEl) genEl.textContent = `${stats.generationKw} kW`;
    if (consEl) consEl.textContent = `${stats.consumptionKw} kW`;
    if (gridStatusEl) {
      gridStatusEl.textContent = stats.status;
      gridStatusEl.classList.toggle('grid-status-optimal', stats.status === 'Optimal');
      gridStatusEl.classList.toggle('grid-status-high', stats.status !== 'Optimal');
    }

    if (lastGridNightState !== stats.isNight) {
      lastGridNightState = stats.isNight;
      if (selectedBuildingInfo) {
        showBuildingInfo(selectedBuildingInfo);
      }
    }
  }

  btnSwitch?.addEventListener('click', () => {
    window.switchTrafficLight?.();
    renderTrafficStatus();
  });

  btnAuto?.addEventListener('click', () => {
    window.toggleTrafficMode?.();
    renderTrafficStatus();
  });

  btnEmergency?.addEventListener('click', () => {
    window.triggerEmergencyDemo?.();
    renderTrafficStatus();
  });

  btnDrone?.addEventListener('click', () => {
    const active = window.toggleDroneView?.();
    if (typeof active === 'boolean') {
      btnDrone.classList.toggle('is-active', active);
    } else {
      btnDrone.classList.toggle('is-active');
    }
  });

  btnFog?.addEventListener('click', () => {
    const enabled = window.toggleSmartFog?.();
    if (typeof enabled === 'boolean') {
      btnFog.classList.toggle('is-active', enabled);
    } else {
      btnFog.classList.toggle('is-active');
    }
  });

  droneController?.onChange?.(() => renderTrafficStatus());
  fogController?.onChange?.(() => renderTrafficStatus());

  const hudEl = document.getElementById('hud');
  const btnToggleHud = document.getElementById('btn-toggle-hud');
  btnToggleHud?.addEventListener('click', () => {
    const collapsed = hudEl?.classList.toggle('is-collapsed');
    if (btnToggleHud) {
      btnToggleHud.textContent = collapsed ? '+' : '−';
      btnToggleHud.title = collapsed ? 'Expand HUD' : 'Collapse HUD';
    }
  });

  const parkingEl = document.getElementById('hud-parking');
  if (parkingEl && window.parkingLot) {
    parkingEl.textContent = `${window.parkingLot.freeCount}/${window.parkingLot.totalSlots} Free`;
  }

  renderTrafficStatus();
  renderGridTelemetry();

  return {
    update(elapsedTime = 0) {
      if (elapsedTime - lastTelemetryUpdate >= 0.25) {
        lastTelemetryUpdate = elapsedTime;
        renderGridTelemetry();
        renderTrafficStatus();
      }
    },
  };
}
