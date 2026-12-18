import * as THREE from 'three';

const TREE_GREENS = [0x2d6a4f, 0x386641, 0x40916c, 0x4f772d, 0x3a5a40];
const PARKED_CAR_COLORS = [0x2563eb, 0xd97706, 0x059669, 0x7c3aed];

/**
 * Generates crisp procedural CanvasTextures for sidewalks, solar panels,
 * digital kiosks, plazas, bus shelters, and countryside meadows.
 */
function createProceduralTextures() {
  // 1. Sidewalk Stone Paver Texture
  const swCanvas = document.createElement('canvas');
  swCanvas.width = 256;
  swCanvas.height = 256;
  const swCtx = swCanvas.getContext('2d');
  swCtx.fillStyle = '#adb5bd';
  swCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    swCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.09)';
    swCtx.fillRect(x, y, 2, 2);
  }
  swCtx.strokeStyle = 'rgba(71,85,105,0.48)';
  swCtx.lineWidth = 3;
  for (let p = 0; p <= 256; p += 64) {
    swCtx.beginPath();
    swCtx.moveTo(p, 0);
    swCtx.lineTo(p, 256);
    swCtx.stroke();
    swCtx.beginPath();
    swCtx.moveTo(0, p);
    swCtx.lineTo(256, p);
    swCtx.stroke();
  }
  const sidewalkTex = new THREE.CanvasTexture(swCanvas);
  sidewalkTex.wrapS = THREE.RepeatWrapping;
  sidewalkTex.wrapT = THREE.RepeatWrapping;
  sidewalkTex.colorSpace = THREE.SRGBColorSpace;
  sidewalkTex.anisotropy = 8;

  // 2. Solar Canopy Cell Grid Texture
  const solCanvas = document.createElement('canvas');
  solCanvas.width = 256;
  solCanvas.height = 256;
  const solCtx = solCanvas.getContext('2d');
  solCtx.fillStyle = '#0f2547';
  solCtx.fillRect(0, 0, 256, 256);
  solCtx.strokeStyle = '#60a5fa';
  solCtx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 32) {
    solCtx.beginPath();
    solCtx.moveTo(x, 0);
    solCtx.lineTo(x, 256);
    solCtx.stroke();
  }
  for (let y = 0; y <= 256; y += 64) {
    solCtx.beginPath();
    solCtx.moveTo(0, y);
    solCtx.lineTo(256, y);
    solCtx.stroke();
  }
  const solarTex = new THREE.CanvasTexture(solCanvas);
  solarTex.wrapS = THREE.RepeatWrapping;
  solarTex.wrapT = THREE.RepeatWrapping;
  solarTex.repeat.set(2, 3);
  solarTex.colorSpace = THREE.SRGBColorSpace;

  // 3. Smart Parking Digital Totem Screen Texture
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 256;
  signCanvas.height = 384;
  const sgCtx = signCanvas.getContext('2d');
  sgCtx.fillStyle = '#0f172a';
  sgCtx.fillRect(0, 0, 256, 384);
  sgCtx.fillStyle = '#1d4ed8';
  sgCtx.fillRect(16, 16, 224, 150);
  sgCtx.fillStyle = '#ffffff';
  sgCtx.font = 'bold 110px sans-serif';
  sgCtx.textAlign = 'center';
  sgCtx.fillText('P', 128, 128);
  sgCtx.fillStyle = '#38bdf8';
  sgCtx.font = 'bold 26px sans-serif';
  sgCtx.fillText('SMART LOT', 128, 215);
  sgCtx.fillStyle = '#22c55e';
  sgCtx.fillRect(28, 250, 200, 64);
  sgCtx.fillStyle = '#052e16';
  sgCtx.font = 'bold 30px sans-serif';
  sgCtx.fillText('2 FREE / 6', 128, 293);
  sgCtx.fillStyle = '#06b6d4';
  sgCtx.font = 'bold 20px sans-serif';
  sgCtx.fillText('EV CHARGING', 128, 355);
  const parkingSignTex = new THREE.CanvasTexture(signCanvas);
  parkingSignTex.colorSpace = THREE.SRGBColorSpace;

  // 4. Smart City Info Kiosk Screen Texture
  const kioskCanvas = document.createElement('canvas');
  kioskCanvas.width = 256;
  kioskCanvas.height = 384;
  const kCtx = kioskCanvas.getContext('2d');
  kCtx.fillStyle = '#091526';
  kCtx.fillRect(0, 0, 256, 384);
  kCtx.fillStyle = '#0ea5e9';
  kCtx.fillRect(14, 14, 228, 52);
  kCtx.fillStyle = '#f8fafc';
  kCtx.font = 'bold 24px sans-serif';
  kCtx.textAlign = 'center';
  kCtx.fillText('SMART CITY HUB', 128, 48);
  kCtx.fillStyle = '#22c55e';
  kCtx.font = 'bold 34px sans-serif';
  kCtx.fillText('AQI 24  GOOD', 128, 125);
  kCtx.fillStyle = '#fde047';
  kCtx.font = 'bold 30px sans-serif';
  kCtx.fillText('23°C  SOLAR 94%', 128, 178);
  const bars = [95, 130, 75, 145, 115, 160];
  bars.forEach((h, idx) => {
    kCtx.fillStyle = idx % 2 === 0 ? '#38bdf8' : '#34d399';
    kCtx.fillRect(28 + idx * 34, 345 - h, 22, h);
  });
  const kioskTex = new THREE.CanvasTexture(kioskCanvas);
  kioskTex.colorSpace = THREE.SRGBColorSpace;

  // 5. Smart Bus Shelter Route Schedule Texture
  const busCanvas = document.createElement('canvas');
  busCanvas.width = 256;
  busCanvas.height = 384;
  const bCtx = busCanvas.getContext('2d');
  bCtx.fillStyle = '#0b1324';
  bCtx.fillRect(0, 0, 256, 384);
  bCtx.fillStyle = '#2563eb';
  bCtx.fillRect(14, 14, 228, 58);
  bCtx.fillStyle = '#ffffff';
  bCtx.font = 'bold 26px sans-serif';
  bCtx.textAlign = 'center';
  bCtx.fillText('SMART TRANSIT', 128, 52);
  bCtx.fillStyle = '#34d399';
  bCtx.font = 'bold 32px sans-serif';
  bCtx.fillText('LINE A  •  2 MIN', 128, 135);
  bCtx.fillStyle = '#fbbf24';
  bCtx.fillText('LINE B  •  6 MIN', 128, 195);
  bCtx.fillStyle = '#38bdf8';
  bCtx.font = 'bold 22px sans-serif';
  bCtx.fillText('EV SHUTTLE LIVE', 128, 265);
  bCtx.fillStyle = '#1e293b';
  bCtx.fillRect(28, 295, 200, 60);
  bCtx.fillStyle = '#94a3b8';
  bCtx.font = 'bold 20px sans-serif';
  bCtx.fillText('FREE WI-FI  •  USB', 128, 332);
  const busScreenTex = new THREE.CanvasTexture(busCanvas);
  busScreenTex.colorSpace = THREE.SRGBColorSpace;

  // 6. Park Radial Stone Plaza Texture
  const plazaCanvas = document.createElement('canvas');
  plazaCanvas.width = 256;
  plazaCanvas.height = 256;
  const pCtx = plazaCanvas.getContext('2d');
  pCtx.fillStyle = '#cbd5e1';
  pCtx.fillRect(0, 0, 256, 256);
  pCtx.strokeStyle = '#94a3b8';
  pCtx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 32) {
    pCtx.beginPath();
    pCtx.moveTo(i, 0);
    pCtx.lineTo(i, 256);
    pCtx.stroke();
    pCtx.beginPath();
    pCtx.moveTo(0, i);
    pCtx.lineTo(256, i);
    pCtx.stroke();
  }
  pCtx.strokeStyle = '#64748b';
  pCtx.lineWidth = 4;
  pCtx.beginPath();
  pCtx.arc(128, 128, 86, 0, Math.PI * 2);
  pCtx.stroke();
  const plazaTex = new THREE.CanvasTexture(plazaCanvas);
  plazaTex.colorSpace = THREE.SRGBColorSpace;

  // 7. Outer Countryside Meadow Texture
  const meadowCanvas = document.createElement('canvas');
  meadowCanvas.width = 256;
  meadowCanvas.height = 256;
  const mCtx = meadowCanvas.getContext('2d');
  mCtx.fillStyle = '#3f6a34';
  mCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 450; i++) {
    const x = (i * 97) % 256;
    const y = (i * 53) % 256;
    const r = 6 + (i % 14);
    mCtx.fillStyle = i % 2 === 0 ? 'rgba(74, 124, 58, 0.28)' : 'rgba(42, 78, 34, 0.25)';
    mCtx.beginPath();
    mCtx.arc(x, y, r, 0, Math.PI * 2);
    mCtx.fill();
  }
  const meadowTex = new THREE.CanvasTexture(meadowCanvas);
  meadowTex.wrapS = THREE.RepeatWrapping;
  meadowTex.wrapT = THREE.RepeatWrapping;
  meadowTex.repeat.set(18, 18);
  meadowTex.colorSpace = THREE.SRGBColorSpace;

  return { sidewalkTex, solarTex, parkingSignTex, kioskTex, busScreenTex, plazaTex, meadowTex };
}

/**
 * Builds a realistic multi-branched tree with layered organic foliage clusters.
 */
function createRealisticTree(scale, isPine, foliageColor, shared) {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(shared.trunkGeo, shared.trunkMat);
  trunk.position.y = 0.85;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({
    color: foliageColor,
    roughness: 0.88,
    flatShading: true,
  });

  if (isPine) {
    const tiers = [
      { geo: shared.pine1Geo, y: 1.7 },
      { geo: shared.pine2Geo, y: 2.55 },
      { geo: shared.pine3Geo, y: 3.3 },
      { geo: shared.pine4Geo, y: 3.9 },
    ];
    for (const t of tiers) {
      const cone = new THREE.Mesh(t.geo, foliageMat);
      cone.position.y = t.y;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tree.add(cone);
    }
  } else {
    for (const [bx, bz, rotZ, rotX] of [
      [0.24, 0.08, -0.45, 0.15],
      [-0.22, -0.1, 0.42, -0.18],
    ]) {
      const branch = new THREE.Mesh(shared.branchGeo, shared.trunkMat);
      branch.position.set(bx, 1.55, bz);
      branch.rotation.set(rotX, 0, rotZ);
      branch.castShadow = true;
      tree.add(branch);
    }

    const clusters = [
      [0, 2.45, 0, 1.0],
      [-0.62, 2.2, 0.28, 0.72],
      [0.64, 2.25, -0.22, 0.74],
      [0.12, 2.3, 0.62, 0.66],
      [-0.1, 2.95, -0.15, 0.72],
    ];
    for (const [cx, cy, cz, cs] of clusters) {
      const crown = new THREE.Mesh(shared.leafGeo, foliageMat);
      crown.position.set(cx, cy, cz);
      crown.scale.setScalar(cs);
      crown.castShadow = true;
      crown.receiveShadow = true;
      tree.add(crown);
    }
  }

  tree.scale.setScalar(scale);
  return tree;
}

/**
 * Places perimeter trees, inner-block lawn trees, distant rolling hills,
 * and countryside forest clusters on the extended 400x400 terrain.
 */
function createNatureAndTrees(scene) {
  const natureGroup = new THREE.Group();
  natureGroup.name = 'city-nature';

  const shared = {
    trunkGeo: new THREE.CylinderGeometry(0.13, 0.24, 1.7, 8),
    branchGeo: new THREE.CylinderGeometry(0.06, 0.1, 0.9, 6),
    trunkMat: new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 }),
    pine1Geo: new THREE.ConeGeometry(1.25, 1.4, 8),
    pine2Geo: new THREE.ConeGeometry(1.02, 1.3, 8),
    pine3Geo: new THREE.ConeGeometry(0.78, 1.15, 8),
    pine4Geo: new THREE.ConeGeometry(0.5, 0.95, 8),
    leafGeo: new THREE.IcosahedronGeometry(0.88, 1),
  };

  // Airy, uncluttered tree border around the expanded 180x180 city (open gaps at roads)
  const border = 86;
  const roadGapHalf = 10;
  const placements = [];

  for (let coord = -84; coord <= 84; coord += 12) {
    if (Math.abs(coord) >= roadGapHalf) {
      placements.push([-border, coord], [border, coord], [coord, -border], [coord, border]);
    }
  }

  // A few calm open-lawn accent trees (plenty of breathing room around buildings)
  placements.push([-20.5, 22], [9.5, 33.5], [-16, -66], [16, -66], [16, 66], [-16, 66]);

  placements.forEach(([x, z], index) => {
    const scale = 0.95 + (index % 4) * 0.08;
    const isPine = index % 2 === 0;
    const color = TREE_GREENS[index % TREE_GREENS.length];
    const tree = createRealisticTree(scale, isPine, color, shared);
    tree.position.set(x, 0, z);
    tree.rotation.y = (index * 1.1) % (Math.PI * 2);
    natureGroup.add(tree);
  });

  scene.add(natureGroup);
}

/**
 * Extends the 4 city roads smoothly across the 400x400 outer horizon plane.
 */
function createOuterHighwayExtensions(scene, textureLoader) {
  const extTexture = textureLoader.load('textures/asphalt.jpg');
  extTexture.wrapS = THREE.RepeatWrapping;
  extTexture.wrapT = THREE.RepeatWrapping;
  extTexture.repeat.set(2, 40);
  extTexture.colorSpace = THREE.SRGBColorSpace;

  const roadMat = new THREE.MeshStandardMaterial({
    map: extTexture,
    roughness: 0.88,
  });
  const dashMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });

  const extLength = 410;
  const roadWidth = 8;
  const extY = 0.012;

  const nsArmGeo = new THREE.PlaneGeometry(roadWidth, extLength);
  nsArmGeo.rotateX(-Math.PI / 2);
  const ewArmGeo = nsArmGeo.clone();
  ewArmGeo.rotateY(Math.PI / 2);

  const dashNSGeo = new THREE.PlaneGeometry(0.22, 2.2);
  const dashEWGeo = new THREE.PlaneGeometry(2.2, 0.22);

  for (const dir of [-1, 1]) {
    const nsRoad = new THREE.Mesh(nsArmGeo, roadMat);
    nsRoad.position.set(0, extY, dir * (90 + extLength / 2));
    nsRoad.receiveShadow = true;
    scene.add(nsRoad);

    const ewRoad = new THREE.Mesh(ewArmGeo, roadMat);
    ewRoad.position.set(dir * (90 + extLength / 2), extY, 0);
    ewRoad.receiveShadow = true;
    scene.add(ewRoad);

    for (let offset = 94; offset <= 480; offset += 8) {
      const dNS = new THREE.Mesh(dashNSGeo, dashMat);
      dNS.rotation.x = -Math.PI / 2;
      dNS.position.set(0, extY + 0.008, dir * offset);
      scene.add(dNS);

      const dEW = new THREE.Mesh(dashEWGeo, dashMat);
      dEW.rotation.x = -Math.PI / 2;
      dEW.position.set(dir * offset, extY + 0.008, 0);
      scene.add(dEW);
    }
  }
}

/**
 * Builds an elevated Autonomous Smart Monorail loop at |coord| = 58, y = 6.2
 * giving wide, uncluttered breathing room around all city blocks.
 */
function createSmartMonorail(scene) {
  const railGroup = new THREE.Group();
  railGroup.name = 'smart-monorail-system';

  const R = 58;
  const Y = 6.2;

  const trackMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.35 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6, metalness: 0.4 });
  const powerRailMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  // Closed rectangular-rounded CatmullRom path around the city
  const pts = [
    new THREE.Vector3(-R + 4, Y, -R),
    new THREE.Vector3(R - 4, Y, -R),
    new THREE.Vector3(R, Y, -R + 4),
    new THREE.Vector3(R, Y, R - 4),
    new THREE.Vector3(R - 4, Y, R),
    new THREE.Vector3(-R + 4, Y, R),
    new THREE.Vector3(-R, Y, R - 4),
    new THREE.Vector3(-R, Y, -R + 4),
  ];
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.25);

  // Main guideway beam + glowing cyan power stripe
  const guideway = new THREE.Mesh(new THREE.TubeGeometry(curve, 180, 0.38, 8, true), trackMat);
  guideway.castShadow = true;
  guideway.receiveShadow = true;
  railGroup.add(guideway);

  const glowCurve = new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(p.x, p.y - 0.34, p.z)),
    true,
    'catmullrom',
    0.25
  );
  const glowStrip = new THREE.Mesh(new THREE.TubeGeometry(glowCurve, 180, 0.08, 6, true), powerRailMat);
  railGroup.add(glowStrip);

  // Support pillars placed clear of the 4 main road corridors (|coord| > 9)
  const pillarGeo = new THREE.CylinderGeometry(0.28, 0.42, Y, 10);
  const capGeo = new THREE.BoxGeometry(1.4, 0.35, 1.4);
  for (let i = 0; i < 24; i++) {
    const p = curve.getPointAt(i / 24);
    if (Math.abs(p.x) < 9.5 || Math.abs(p.z) < 9.5) continue;
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(p.x, Y / 2, p.z);
    pillar.castShadow = true;
    const cap = new THREE.Mesh(capGeo, pillarMat);
    cap.position.set(p.x, Y - 0.2, p.z);
    railGroup.add(pillar, cap);
  }

  // Helper to build a sleek 3-car autonomous monorail train
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.5 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.65 });
  const ledCyanMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  const ledHeadMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

  function makeTrain(accentHex) {
    const cars = [];
    const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.3, metalness: 0.4 });
    for (let c = 0; c < 3; c++) {
      const car = new THREE.Group();
      const shell = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.45, 4.4), bodyMat);
      shell.position.y = 1.05;
      shell.castShadow = true;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.55, 3.85), glassMat);
      win.position.y = 1.18;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.43, 0.14, 4.42), accentMat);
      stripe.position.y = 0.68;
      const glow = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.06, 4.3), ledCyanMat);
      glow.position.y = 0.48;
      car.add(shell, win, stripe, glow);
      if (c === 0) {
        const nose = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 0.12), ledHeadMat);
        nose.position.set(0, 0.78, 2.22);
        car.add(nose);
      }
      railGroup.add(car);
      cars.push(car);
    }
    return cars;
  }

  const trains = [
    { cars: makeTrain(0x0284c7), offset: 0.0, dir: 1, speed: 0.022 },
    { cars: makeTrain(0x10b981), offset: 0.5, dir: -1, speed: 0.019 },
  ];

  scene.add(railGroup);

  const carSpacingU = 0.0155;
  const tmpPos = new THREE.Vector3();
  const tmpTan = new THREE.Vector3();

  return (elapsedTime = 0) => {
    for (const train of trains) {
      for (let c = 0; c < train.cars.length; c++) {
        let u = (train.offset + elapsedTime * train.speed * train.dir - c * carSpacingU * train.dir) % 1;
        if (u < 0) u += 1;
        curve.getPointAt(u, tmpPos);
        curve.getTangentAt(u, tmpTan);
        train.cars[c].position.copy(tmpPos);
        train.cars[c].lookAt(
          tmpPos.x + tmpTan.x * train.dir,
          tmpPos.y + tmpTan.y * train.dir,
          tmpPos.z + tmpTan.z * train.dir
        );
      }
    }
  };
}

/**
 * Adds 4 autonomous flying quadcopter drones patrolling smoothly above the city.
 */
function createFlyingDrones(scene) {
  const dronesGroup = new THREE.Group();
  dronesGroup.name = 'autonomous-drones';

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.6 });
  const armMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4 });
  const rotorMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.65 });

  const configs = [
    { radiusX: 28, radiusZ: 22, alt: 16, speed: 0.42, phase: 0, led: 0x22d3ee },
    { radiusX: 38, radiusZ: 34, alt: 21, speed: -0.32, phase: 1.7, led: 0x22c55e },
    { radiusX: 19, radiusZ: 30, alt: 18, speed: 0.5, phase: 3.1, led: 0xf59e0b },
    { radiusX: 44, radiusZ: 26, alt: 25, speed: -0.28, phase: 4.6, led: 0x38bdf8 },
  ];

  const drones = configs.map((cfg) => {
    const group = new THREE.Group();
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.24, 0.75), bodyMat);
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshBasicMaterial({ color: cfg.led })
    );
    led.position.y = -0.15;
    group.add(core, led);

    const rotors = [];
    for (const [ax, az] of [
      [-0.55, -0.55],
      [0.55, -0.55],
      [-0.55, 0.55],
      [0.55, 0.55],
    ]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.08), armMat);
      arm.position.set(ax * 0.55, 0.04, az * 0.55);
      arm.rotation.y = Math.atan2(ax, az);
      const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 10), rotorMat);
      rotor.position.set(ax, 0.14, az);
      group.add(arm, rotor);
      rotors.push(rotor);
    }

    dronesGroup.add(group);
    return { group, rotors, cfg };
  });

  scene.add(dronesGroup);

  return (elapsedTime = 0) => {
    for (const d of drones) {
      const t = elapsedTime * d.cfg.speed + d.cfg.phase;
      const x = Math.cos(t) * d.cfg.radiusX;
      const z = Math.sin(t * 1.0) * d.cfg.radiusZ;
      const y = d.cfg.alt + Math.sin(t * 2.2) * 1.6;
      d.group.position.set(x, y, z);
      d.group.rotation.y = -t;
      for (const r of d.rotors) {
        r.rotation.y = elapsedTime * 28;
      }
    }
  };
}

/**
 * Builds a sleek sculpted low-poly parked sedan using ExtrudeGeometry.
 */
function createRealisticParkedCar(colorHex, shared) {
  const car = new THREE.Group();
  const paintMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.22,
    metalness: 0.45,
  });

  const body = new THREE.Mesh(shared.carBodyGeo, paintMat);
  body.castShadow = true;
  body.receiveShadow = true;
  car.add(body);

  const cabinGlass = new THREE.Mesh(shared.carGlassGeo, shared.glass);
  cabinGlass.position.set(0, 0.72, -0.08);
  car.add(cabinGlass);

  const grille = new THREE.Mesh(shared.grilleGeo, shared.darkTrim);
  grille.position.set(0, 0.36, 1.24);
  car.add(grille);

  const headlightBar = new THREE.Mesh(shared.lightBarGeo, shared.headlight);
  headlightBar.position.set(0, 0.46, 1.245);
  const taillightBar = new THREE.Mesh(shared.lightBarGeo, shared.taillight);
  taillightBar.position.set(0, 0.49, -1.225);
  car.add(headlightBar, taillightBar);

  for (const sx of [-0.67, 0.67]) {
    const mirror = new THREE.Mesh(shared.mirrorGeo, paintMat);
    mirror.position.set(sx, 0.66, 0.34);
    car.add(mirror);
  }

  const wheelPositions = [
    [-0.61, 0.22, 0.72],
    [0.61, 0.22, 0.72],
    [-0.61, 0.22, -0.72],
    [0.61, 0.22, -0.72],
  ];
  for (const [wx, wy, wz] of wheelPositions) {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(shared.tireGeo, shared.tire);
    const rim = new THREE.Mesh(shared.rimGeo, shared.rim);
    tire.castShadow = true;
    wheelGroup.add(tire, rim);
    car.add(wheelGroup);
  }

  return car;
}

/**
 * Creates shared sculpted car geometries once for all parked cars.
 */
function createCarSharedGeometries() {
  const profile = new THREE.Shape();
  profile.moveTo(-1.22, 0.22);
  profile.lineTo(1.24, 0.22);
  profile.lineTo(1.24, 0.46);
  profile.lineTo(0.88, 0.56);
  profile.lineTo(0.45, 0.62);
  profile.lineTo(0.16, 0.96);
  profile.lineTo(-0.56, 0.96);
  profile.lineTo(-0.98, 0.62);
  profile.lineTo(-1.22, 0.56);
  profile.closePath();

  const carBodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 1.24,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.04,
    bevelThickness: 0.04,
  });
  carBodyGeo.center();
  carBodyGeo.rotateY(-Math.PI / 2);
  carBodyGeo.computeBoundingBox();
  carBodyGeo.translate(0, 0.2 - carBodyGeo.boundingBox.min.y, 0);

  const tireGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.16, 16);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.175, 12);
  rimGeo.rotateZ(Math.PI / 2);

  return {
    carBodyGeo,
    carGlassGeo: new THREE.BoxGeometry(1.16, 0.3, 1.15),
    grilleGeo: new THREE.BoxGeometry(0.68, 0.16, 0.04),
    lightBarGeo: new THREE.BoxGeometry(1.02, 0.07, 0.04),
    mirrorGeo: new THREE.BoxGeometry(0.12, 0.07, 0.1),
    tireGeo,
    rimGeo,
  };
}

/**
 * Builds the 6-slot Solar-Canopy Smart Parking Hub at (10.5, 0, -12.5).
 */
function createSmartParkingLot(scene, textures) {
  const parkingGroup = new THREE.Group();
  parkingGroup.name = 'smart-parking-lot';
  parkingGroup.position.set(10.5, 0, -12.5);

  const padWidth = 7.6;
  const padDepth = 9.0;
  const padHeight = 0.06;

  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(padWidth, padHeight, padDepth),
    new THREE.MeshStandardMaterial({ color: 0x2b3445, roughness: 0.88 })
  );
  pad.position.y = padHeight / 2;
  pad.receiveShadow = true;
  parkingGroup.add(pad);

  const curbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.78 });
  const rightCurb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, padDepth), curbMat);
  rightCurb.position.set(padWidth / 2 - 0.08, 0.06, 0);
  rightCurb.receiveShadow = true;
  parkingGroup.add(rightCurb);

  const lineMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const dividerGeo = new THREE.BoxGeometry(2.7, 0.01, 0.08);
  for (const xSide of [-2.1, 2.1]) {
    for (const zLine of [-4.1, -1.4, 1.4, 4.1]) {
      const line = new THREE.Mesh(dividerGeo, lineMat);
      line.position.set(xSide, padHeight + 0.005, zLine);
      line.receiveShadow = true;
      parkingGroup.add(line);
    }
  }

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 });
  const solarMat = new THREE.MeshStandardMaterial({
    map: textures.solarTex,
    roughness: 0.25,
    metalness: 0.45,
  });
  const canopyColGeo = new THREE.CylinderGeometry(0.08, 0.1, 2.75, 10);
  const canopyRoofGeo = new THREE.BoxGeometry(2.9, 0.08, 8.6);

  for (const side of [-1, 1]) {
    const colX = side * 3.4;
    for (const cz of [-3.4, 0, 3.4]) {
      const col = new THREE.Mesh(canopyColGeo, steelMat);
      col.position.set(colX, padHeight + 1.375, cz);
      col.castShadow = true;
      parkingGroup.add(col);
    }
    const roof = new THREE.Mesh(canopyRoofGeo, solarMat);
    roof.position.set(side * 2.25, padHeight + 2.82, 0);
    roof.rotation.z = side * -0.11;
    roof.castShadow = true;
    roof.receiveShadow = true;
    parkingGroup.add(roof);
  }

  const totemGroup = new THREE.Group();
  totemGroup.position.set(-3.65, 0, 3.85);
  const totemBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.35, 0.85), steelMat);
  totemBody.position.y = 1.175;
  totemBody.castShadow = true;
  const totemScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 1.15),
    new THREE.MeshBasicMaterial({ map: textures.parkingSignTex })
  );
  totemScreen.position.set(-0.145, 1.62, 0);
  totemScreen.rotation.y = -Math.PI / 2;
  totemGroup.add(totemBody, totemScreen);
  parkingGroup.add(totemGroup);

  const gateBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.85, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
  );
  gateBox.position.set(-3.55, padHeight + 0.425, 2.45);
  gateBox.castShadow = true;
  const gateArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.08, 2.0),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
  );
  gateArm.position.set(-3.55, padHeight + 0.72, 1.45);
  gateArm.rotation.x = -0.18;
  gateArm.castShadow = true;
  parkingGroup.add(gateBox, gateArm);

  const carShared = {
    ...createCarSharedGeometries(),
    tire: new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 }),
    rim: new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.8, roughness: 0.2 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.45 }),
    darkTrim: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }),
    headlight: new THREE.MeshBasicMaterial({ color: 0xfef9c3 }),
    taillight: new THREE.MeshBasicMaterial({ color: 0xef4444 }),
  };

  const bumperMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 });
  const bumperGeo = new THREE.BoxGeometry(0.16, 0.1, 1.3);
  const sensorGeo = new THREE.SphereGeometry(0.18, 14, 14);
  const chargerMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.5 });
  const chargerGlowMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

  const slotConfigs = [
    { id: 'P1', x: -2.1, z: -2.75, facing: Math.PI / 2, occupied: true, ev: false },
    { id: 'P2', x: -2.1, z: 0.0, facing: Math.PI / 2, occupied: false, ev: true },
    { id: 'P3', x: -2.1, z: 2.75, facing: Math.PI / 2, occupied: true, ev: false },
    { id: 'P4', x: 2.1, z: -2.75, facing: -Math.PI / 2, occupied: true, ev: false },
    { id: 'P5', x: 2.1, z: 0.0, facing: -Math.PI / 2, occupied: true, ev: true },
    { id: 'P6', x: 2.1, z: 2.75, facing: -Math.PI / 2, occupied: false, ev: false },
  ];

  const slots = [];
  const freeIndicators = [];
  let carIndex = 0;

  for (const cfg of slotConfigs) {
    const bumper = new THREE.Mesh(bumperGeo, bumperMat);
    bumper.position.set(cfg.x < 0 ? -3.05 : 3.05, padHeight + 0.05, cfg.z);
    parkingGroup.add(bumper);

    if (cfg.ev) {
      const evX = cfg.x < 0 ? -3.35 : 3.35;
      const evPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.05, 0.32), chargerMat);
      evPedestal.position.set(evX, padHeight + 0.525, cfg.z + 0.72);
      evPedestal.castShadow = true;
      const evScreen = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.2), chargerGlowMat);
      evScreen.position.set(evX, padHeight + 0.85, cfg.z + 0.72);

      const cableCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(evX, padHeight + 0.65, cfg.z + 0.58),
        new THREE.Vector3(evX + (cfg.x < 0 ? 0.25 : -0.25), padHeight + 0.3, cfg.z + 0.42),
        new THREE.Vector3(evX + (cfg.x < 0 ? 0.15 : -0.15), padHeight + 0.55, cfg.z + 0.25),
      ]);
      const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 10, 0.028, 6, false), chargerMat);
      parkingGroup.add(evPedestal, evScreen, cable);
    }

    const sensorMat = new THREE.MeshBasicMaterial({
      color: cfg.occupied ? 0xef4444 : 0x22c55e,
    });
    const indicator = new THREE.Mesh(sensorGeo, sensorMat);
    indicator.position.set(cfg.x, padHeight + 2.52, cfg.z);
    indicator.name = `parking-sensor-${cfg.id}`;
    parkingGroup.add(indicator);

    if (!cfg.occupied) {
      freeIndicators.push(indicator);
    }

    if (cfg.occupied) {
      const car = createRealisticParkedCar(
        PARKED_CAR_COLORS[carIndex % PARKED_CAR_COLORS.length],
        carShared
      );
      car.position.set(cfg.x, padHeight, cfg.z);
      car.rotation.y = cfg.facing;
      car.name = `parked-car-${cfg.id}`;
      parkingGroup.add(car);
      carIndex += 1;
    }

    slots.push({
      id: cfg.id,
      occupied: cfg.occupied,
      ev: cfg.ev,
      indicator,
    });
  }

  scene.add(parkingGroup);

  const occupiedCount = slots.filter((s) => s.occupied).length;
  return {
    group: parkingGroup,
    totalSlots: slots.length,
    occupiedCount,
    freeCount: slots.length - occupiedCount,
    slots,
    update(elapsedTime = 0) {
      const pulse = 1 + Math.sin(elapsedTime * 3.5) * 0.15;
      for (const ind of freeIndicators) {
        ind.scale.setScalar(pulse);
      }
    },
  };
}

/**
 * Builds the NE Smart Park Plaza at (10.5, 0, -26.5) with stone mosaic pavers,
 * tiered octagonal fountain, rotating kinetic ring sculpture, and benches.
 */
function createSmartParkPlaza(scene, textures) {
  const parkGroup = new THREE.Group();
  parkGroup.name = 'smart-park-plaza';
  parkGroup.position.set(10.5, 0, -26.5);

  const plaza = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 0.06, 6.6),
    new THREE.MeshStandardMaterial({ map: textures.plazaTex, roughness: 0.84 })
  );
  plaza.position.y = 0.03;
  plaza.receiveShadow = true;
  parkGroup.add(plaza);

  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.9 });
  for (const [hx, hz] of [
    [-2.4, -2.8],
    [2.4, -2.8],
    [-2.4, 2.8],
    [2.4, 2.8],
  ]) {
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.9), hedgeMat);
    hedge.position.set(hx, 0.28, hz);
    hedge.castShadow = true;
    hedge.receiveShadow = true;
    parkGroup.add(hedge);
  }

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.2 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.4,
    roughness: 0.15,
    metalness: 0.2,
  });

  const basinRim = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.54, 0.36, 8), stoneMat);
  basinRim.position.y = 0.24;
  basinRim.castShadow = true;
  basinRim.receiveShadow = true;

  const waterDisk = new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.24, 0.1, 16), waterMat);
  waterDisk.position.y = 0.38;

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.95, 12), stoneMat);
  spire.position.y = 0.72;
  spire.castShadow = true;

  const upperBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.25, 0.2, 16), stoneMat);
  upperBowl.position.y = 1.05;
  upperBowl.castShadow = true;

  const kineticRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.045, 10, 28), steelMat);
  kineticRing.position.y = 1.65;
  kineticRing.castShadow = true;

  parkGroup.add(basinRim, waterDisk, spire, upperBowl, kineticRing);

  const droplets = [];
  const dropGeo = new THREE.SphereGeometry(0.06, 8, 8);
  for (let i = 0; i < 10; i++) {
    const drop = new THREE.Mesh(dropGeo, waterMat);
    parkGroup.add(drop);
    droplets.push({ mesh: drop, angle: (i / 10) * Math.PI * 2, phase: i / 10 });
  }

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6 });
  for (const zOff of [-2.35, 2.35]) {
    const bench = new THREE.Group();
    bench.position.set(0, 0.06, zOff);
    for (const sz of [-0.14, 0, 0.14]) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.05, 0.1), woodMat);
      slat.position.set(0, 0.34, sz);
      slat.castShadow = true;
      bench.add(slat);
    }
    const backSlat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.28, 0.06), woodMat);
    backSlat.position.set(0, 0.52, zOff < 0 ? -0.22 : 0.22);
    backSlat.castShadow = true;
    bench.add(backSlat);
    for (const lx of [-0.72, 0.72]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.44), frameMat);
      leg.position.set(lx, 0.17, 0);
      bench.add(leg);
    }
    parkGroup.add(bench);
  }

  scene.add(parkGroup);

  return (elapsedTime = 0) => {
    kineticRing.rotation.y = elapsedTime * 0.9;
    kineticRing.rotation.x = Math.sin(elapsedTime * 1.2) * 0.25;
    waterDisk.material.emissiveIntensity = 0.32 + Math.sin(elapsedTime * 3) * 0.12;
    for (const d of droplets) {
      const cycle = (elapsedTime * 0.95 + d.phase) % 1;
      const r = 0.12 + cycle * 0.75;
      const y = 1.18 + Math.sin(cycle * Math.PI) * 0.72 - cycle * 0.38;
      d.mesh.position.set(Math.cos(d.angle) * r, y, Math.sin(d.angle) * r);
    }
  };
}

/**
 * Builds a sleek Smart Glass Transit Bus Shelter at (-7.1, 0, 21.5) facing +X.
 */
function createSmartBusShelter(scene, textures) {
  const shelter = new THREE.Group();
  shelter.name = 'smart-bus-shelter';
  shelter.position.set(-7.1, 0, 21.5);

  const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.38,
    roughness: 0.12,
    metalness: 0.2,
  });
  const solarMat = new THREE.MeshStandardMaterial({ map: textures.solarTex, roughness: 0.3 });

  const basePad = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.1, 4.2),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 })
  );
  basePad.position.y = 0.05;
  basePad.receiveShadow = true;
  shelter.add(basePad);

  // Support posts
  const postGeo = new THREE.CylinderGeometry(0.055, 0.065, 2.45, 8);
  for (const pz of [-1.85, 0.65, 1.85]) {
    const post = new THREE.Mesh(postGeo, metalMat);
    post.position.set(-0.65, 1.32, pz);
    post.castShadow = true;
    shelter.add(post);
  }

  // Tempered glass back wall & roof canopy with solar strip
  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.1, 2.45), glassMat);
  backGlass.position.set(-0.65, 1.2, -0.6);
  const roofFrame = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 4.1), metalMat);
  roofFrame.position.set(-0.05, 2.55, 0);
  roofFrame.castShadow = true;
  const roofSolar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.04, 3.8), solarMat);
  roofSolar.position.set(-0.05, 2.6, 0);
  shelter.add(backGlass, roofFrame, roofSolar);

  // Digital Transit Schedule Display Panel on the north end
  const displayBox = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.15, 0.2), metalMat);
  displayBox.position.set(-0.15, 1.18, 1.85);
  displayBox.castShadow = true;
  const displayScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 1.45),
    new THREE.MeshBasicMaterial({ map: textures.busScreenTex })
  );
  displayScreen.position.set(-0.15, 1.32, 1.74);
  displayScreen.rotation.y = Math.PI;
  const displayScreenFront = displayScreen.clone();
  displayScreenFront.position.set(-0.15, 1.32, 1.96);
  displayScreenFront.rotation.y = 0;
  shelter.add(displayBox, displayScreen, displayScreenFront);

  // Waiting bench
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.08, 2.1),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75 })
  );
  bench.position.set(-0.32, 0.48, -0.6);
  bench.castShadow = true;
  shelter.add(bench);

  scene.add(shelter);
}

/**
 * Adds Smart City IoT Wayfinding Totems & Solar Smart Recycling Bins.
 */
function createSmartStreetFurniture(scene, textures) {
  const furnitureGroup = new THREE.Group();
  furnitureGroup.name = 'smart-street-furniture';

  const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.35 });
  const accentMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const screenMat = new THREE.MeshBasicMaterial({ map: textures.kioskTex });

  const kioskSpots = [
    { x: -7.2, z: -7.2, rotY: Math.PI / 4 },
    { x: -7.2, z: 7.2, rotY: (Math.PI * 3) / 4 },
    { x: 7.2, z: 7.2, rotY: (-Math.PI * 3) / 4 },
  ];

  for (const spot of kioskSpots) {
    const kiosk = new THREE.Group();
    kiosk.position.set(spot.x, 0, spot.z);
    kiosk.rotation.y = spot.rotY;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.45), metalMat);
    plinth.position.y = 0.06;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.72, 2.05, 0.22), metalMat);
    body.position.y = 1.12;
    body.castShadow = true;

    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.95), screenMat);
    screen.position.set(0, 1.32, 0.115);

    const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.38), metalMat);
    topCap.position.y = 2.18;
    const statusBar = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.05, 0.24), accentMat);
    statusBar.position.y = 2.04;

    kiosk.add(plinth, body, screen, topCap, statusBar);
    furnitureGroup.add(kiosk);
  }

  const binColors = [0x22c55e, 0x3b82f6, 0xf59e0b];
  const binSpots = [
    { x: 7.2, z: -20.5, rotY: -Math.PI / 2 },
    { x: -7.2, z: 14.5, rotY: Math.PI / 2 },
    { x: 7.2, z: -18.2, rotY: -Math.PI / 2 },
  ];

  for (const spot of binSpots) {
    const station = new THREE.Group();
    station.position.set(spot.x, 0, spot.z);
    station.rotation.y = spot.rotY;
    binColors.forEach((col, idx) => {
      const bin = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.72, 0.34),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 })
      );
      bin.position.set((idx - 1) * 0.36, 0.36, 0);
      bin.castShadow = true;
      station.add(bin);
    });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.06, 0.4), metalMat);
    canopy.position.y = 0.78;
    station.add(canopy);
    furnitureGroup.add(station);
  }

  scene.add(furnitureGroup);
}

/**
 * Adds gently drifting sculpted low-poly cumulus clouds high in the sky.
 */
function createSkyClouds(scene) {
  const cloudsGroup = new THREE.Group();
  cloudsGroup.name = 'sky-clouds';

  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    flatShading: true,
    transparent: true,
    opacity: 0.9,
  });

  const cloudConfigs = [
    { x: -45, y: 40, z: -32, scale: 1.35, speed: 0.85 },
    { x: 18, y: 43, z: -48, scale: 1.55, speed: 0.65 },
    { x: 52, y: 39, z: 12, scale: 1.15, speed: 1.05 },
    { x: -24, y: 42, z: 38, scale: 1.45, speed: 0.78 },
    { x: -65, y: 44, z: 8, scale: 1.25, speed: 0.95 },
  ];

  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  const clouds = cloudConfigs.map((cfg) => {
    const cloud = new THREE.Group();
    const puffs = [
      [0, 0.2, 0, 2.3, 1.5],
      [-1.9, -0.1, 0.3, 1.7, 1.2],
      [2.0, -0.05, -0.2, 1.8, 1.25],
      [0.5, 0.65, 0.4, 1.55, 1.3],
      [-0.8, 0.5, -0.4, 1.4, 1.15],
    ];
    for (const [px, py, pz, rxz, ry] of puffs) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.position.set(px, py, pz);
      puff.scale.set(rxz, ry, rxz);
      cloud.add(puff);
    }
    cloud.scale.set(cfg.scale * 1.35, cfg.scale * 0.65, cfg.scale);
    cloud.position.set(cfg.x, cfg.y, cfg.z);
    cloudsGroup.add(cloud);
    return { group: cloud, baseX: cfg.x, speed: cfg.speed };
  });

  scene.add(cloudsGroup);

  return {
    update(elapsedTime = 0) {
      for (const c of clouds) {
        const span = 180;
        c.group.position.x = ((c.baseX + 90 + elapsedTime * c.speed) % span) - 90;
      }
    },
    setNightMode(isNight) {
      cloudMat.color.setHex(isNight ? 0x1e293b : 0xffffff);
      cloudMat.opacity = isNight ? 0.4 : 0.9;
    },
  };
}

/**
 * Builds 20 architectural gooseneck solar streetlamps:
 * - 4 corner intersection lamps at (+/-5.2, +/-5.2) with PointLights
 * - 8 mid-avenue lamps at (+/-5.7, +/-19) and (+/-19, +/-5.7) with PointLights
 * - 8 outer-avenue lamps at (+/-5.7, +/-33) and (+/-33, +/-5.7) (visual glow + sensor halo)
 */
function createStreetLamps(scene, textures) {
  const streetLamps = [];
  const poleHeight = 4.5;
  const sidewalkHeight = 0.16;

  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.7,
    roughness: 0.35,
  });
  const baseGeo = new THREE.CylinderGeometry(0.2, 0.28, 0.42, 8);
  const collarGeo = new THREE.CylinderGeometry(0.15, 0.2, 0.18, 8);
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.13, poleHeight, 12);
  const solarCapGeo = new THREE.BoxGeometry(0.45, 0.05, 0.32);
  const solarCapMat = new THREE.MeshStandardMaterial({ map: textures.solarTex, roughness: 0.3, metalness: 0.4 });
  const housingGeo = new THREE.BoxGeometry(0.32, 0.1, 0.56);
  const bulbGeo = new THREE.SphereGeometry(0.24, 16, 12);

  const lampPlacements = [
    // 4 main intersection corners
    { x: 5.2, z: 5.2, dx: -1, dz: -1, hasLight: true },
    { x: -5.2, z: 5.2, dx: 1, dz: -1, hasLight: true },
    { x: 5.2, z: -5.2, dx: -1, dz: 1, hasLight: true },
    { x: -5.2, z: -5.2, dx: 1, dz: 1, hasLight: true },
    // 8 inner-avenue lamps at +/-22
    { x: 5.7, z: 22, dx: -1, dz: 0, hasLight: true },
    { x: -5.7, z: 22, dx: 1, dz: 0, hasLight: true },
    { x: 5.7, z: -22, dx: -1, dz: 0, hasLight: true },
    { x: -5.7, z: -22, dx: 1, dz: 0, hasLight: true },
    { x: 22, z: 5.7, dx: 0, dz: -1, hasLight: true },
    { x: 22, z: -5.7, dx: 0, dz: 1, hasLight: true },
    { x: -22, z: 5.7, dx: 0, dz: -1, hasLight: true },
    { x: -22, z: -5.7, dx: 0, dz: 1, hasLight: true },
    // 8 mid-avenue lamps at +/-46
    { x: 5.7, z: 46, dx: -1, dz: 0, hasLight: false },
    { x: -5.7, z: 46, dx: 1, dz: 0, hasLight: false },
    { x: 5.7, z: -46, dx: -1, dz: 0, hasLight: false },
    { x: -5.7, z: -46, dx: 1, dz: 0, hasLight: false },
    { x: 46, z: 5.7, dx: 0, dz: -1, hasLight: false },
    { x: 46, z: -5.7, dx: 0, dz: 1, hasLight: false },
    { x: -46, z: 5.7, dx: 0, dz: -1, hasLight: false },
    { x: -46, z: -5.7, dx: 0, dz: 1, hasLight: false },
    // 8 outer-avenue lamps at +/-70
    { x: 5.7, z: 70, dx: -1, dz: 0, hasLight: false },
    { x: -5.7, z: 70, dx: 1, dz: 0, hasLight: false },
    { x: 5.7, z: -70, dx: -1, dz: 0, hasLight: false },
    { x: -5.7, z: -70, dx: 1, dz: 0, hasLight: false },
    { x: 70, z: 5.7, dx: 0, dz: -1, hasLight: false },
    { x: 70, z: -5.7, dx: 0, dz: 1, hasLight: false },
    { x: -70, z: 5.7, dx: 0, dz: -1, hasLight: false },
    { x: -70, z: -5.7, dx: 0, dz: 1, hasLight: false },
  ];

  for (const cfg of lampPlacements) {
    const lampGroup = new THREE.Group();
    lampGroup.position.set(cfg.x, sidewalkHeight, cfg.z);

    const base = new THREE.Mesh(baseGeo, poleMat);
    base.position.y = 0.21;
    base.castShadow = true;
    const collar = new THREE.Mesh(collarGeo, poleMat);
    collar.position.y = 0.51;
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = poleHeight / 2;
    pole.castShadow = true;
    pole.receiveShadow = true;
    lampGroup.add(base, collar, pole);

    const dir = new THREE.Vector2(cfg.dx, cfg.dz).normalize();
    const angleY = Math.atan2(dir.x, dir.y);
    const armReach = 0.95;

    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, poleHeight - 0.35, 0),
      new THREE.Vector3(dir.x * 0.35, poleHeight + 0.15, dir.y * 0.35),
      new THREE.Vector3(dir.x * armReach, poleHeight + 0.02, dir.y * armReach),
    ]);
    const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 10, 0.055, 8, false), poleMat);
    neck.castShadow = true;
    lampGroup.add(neck);

    const headX = dir.x * armReach;
    const headZ = dir.y * armReach;

    const housing = new THREE.Mesh(housingGeo, poleMat);
    housing.position.set(headX, poleHeight + 0.02, headZ);
    housing.rotation.y = angleY;
    housing.castShadow = true;

    const solarCap = new THREE.Mesh(solarCapGeo, solarCapMat);
    solarCap.position.set(0, poleHeight + 0.1, 0);
    solarCap.rotation.y = angleY;
    solarCap.rotation.x = 0.22;

    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.25,
    });
    const bulbLocalY = poleHeight - 0.07;
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.scale.set(1.1, 0.55, 1.3);
    bulb.position.set(headX, bulbLocalY, headZ);
    bulb.rotation.y = angleY;

    lampGroup.add(housing, solarCap, bulb);
    scene.add(lampGroup);

    streetLamps.push({
      bulb,
      hasPointLight: cfg.hasLight,
      position: new THREE.Vector3(cfg.x + headX, sidewalkHeight + bulbLocalY, cfg.z + headZ),
    });
  }

  return streetLamps;
}

/**
 * Builds the complete Smart City environment.
 */
export function createEnvironment(scene) {
  const textureLoader = new THREE.TextureLoader();
  const textures = createProceduralTextures();

  // 1. Load local textures
  const grassTexture = textureLoader.load('textures/grass.jpg');
  grassTexture.wrapS = THREE.RepeatWrapping;
  grassTexture.wrapT = THREE.RepeatWrapping;
  grassTexture.repeat.set(34, 34);
  grassTexture.colorSpace = THREE.SRGBColorSpace;

  const asphaltTexture = textureLoader.load('textures/asphalt.jpg');
  asphaltTexture.wrapS = THREE.RepeatWrapping;
  asphaltTexture.wrapT = THREE.RepeatWrapping;
  asphaltTexture.repeat.set(2, 22);
  asphaltTexture.colorSpace = THREE.SRGBColorSpace;

  const intersectionAsphalt = textureLoader.load('textures/asphalt.jpg');
  intersectionAsphalt.wrapS = THREE.RepeatWrapping;
  intersectionAsphalt.wrapT = THREE.RepeatWrapping;
  intersectionAsphalt.repeat.set(2, 2);
  intersectionAsphalt.colorSpace = THREE.SRGBColorSpace;

  // 2. Vast Extended Outer Horizon Terrain (1000x1000)
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(1000, 1000),
    new THREE.MeshStandardMaterial({ map: textures.meadowTex, roughness: 0.95 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.05;
  outerGround.receiveShadow = true;
  scene.add(outerGround);

  // 3. Expanded Base Grass Ground (180x180)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ map: grassTexture, roughness: 0.9 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 4. Open Cross-Intersection Roads & Horizon Extensions (no tunnels)
  const roadWidth = 8;
  const armLength = 86; // Extends cleanly from +/-4 to +/-90
  const roadY = 0.02;

  const roadArmMatNS = new THREE.MeshStandardMaterial({ map: asphaltTexture, roughness: 0.85 });
  const roadArmMatEW = new THREE.MeshStandardMaterial({ map: asphaltTexture, roughness: 0.85 });

  const centerRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(roadWidth, roadWidth),
    new THREE.MeshStandardMaterial({ map: intersectionAsphalt, roughness: 0.85 })
  );
  centerRoad.rotation.x = -Math.PI / 2;
  centerRoad.position.y = roadY;
  centerRoad.receiveShadow = true;
  scene.add(centerRoad);

  const nsGeo = new THREE.PlaneGeometry(roadWidth, armLength);
  for (const dir of [-1, 1]) {
    const roadNS = new THREE.Mesh(nsGeo, roadArmMatNS);
    roadNS.rotation.x = -Math.PI / 2;
    roadNS.position.set(0, roadY, dir * (roadWidth / 2 + armLength / 2));
    roadNS.receiveShadow = true;
    scene.add(roadNS);
  }

  const ewGeo = new THREE.PlaneGeometry(armLength, roadWidth);
  for (const dir of [-1, 1]) {
    const roadEW = new THREE.Mesh(ewGeo, roadArmMatEW);
    roadEW.rotation.x = -Math.PI / 2;
    roadEW.position.set(dir * (roadWidth / 2 + armLength / 2), roadY, 0);
    roadEW.receiveShadow = true;
    scene.add(roadEW);
  }

  createOuterHighwayExtensions(scene, textureLoader);

  // Dashed lane divider markings + subtle amber road studs (cat's eyes)
  const dashMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const studMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });
  const dashGeoNS = new THREE.PlaneGeometry(0.22, 2.2);
  const dashGeoEW = new THREE.PlaneGeometry(2.2, 0.22);
  const studGeo = new THREE.BoxGeometry(0.14, 0.025, 0.14);

  for (let offset = 7; offset <= 82; offset += 5) {
    for (const dir of [-1, 1]) {
      const dashNS = new THREE.Mesh(dashGeoNS, dashMat);
      dashNS.rotation.x = -Math.PI / 2;
      dashNS.position.set(0, roadY + 0.01, dir * offset);
      dashNS.receiveShadow = true;
      scene.add(dashNS);

      const dashEW = new THREE.Mesh(dashGeoEW, dashMat);
      dashEW.rotation.x = -Math.PI / 2;
      dashEW.position.set(dir * offset, roadY + 0.01, 0);
      dashEW.receiveShadow = true;
      scene.add(dashEW);

      if (offset < 82) {
        const studNS = new THREE.Mesh(studGeo, studMat);
        studNS.position.set(0, roadY + 0.012, dir * (offset + 2.5));
        const studEW = new THREE.Mesh(studGeo, studMat);
        studEW.position.set(dir * (offset + 2.5), roadY + 0.012, 0);
        scene.add(studNS, studEW);
      }
    }
  }

  // 5. Stone-Paved Sidewalks bordering the open avenues (+/-4..+/-86)
  const sidewalkTexNS = textures.sidewalkTex.clone();
  sidewalkTexNS.repeat.set(1, 41);
  sidewalkTexNS.needsUpdate = true;

  const sidewalkTexEW = textures.sidewalkTex.clone();
  sidewalkTexEW.repeat.set(40, 1);
  sidewalkTexEW.needsUpdate = true;

  const swMatNS = new THREE.MeshStandardMaterial({ map: sidewalkTexNS, roughness: 0.82 });
  const swMatEW = new THREE.MeshStandardMaterial({ map: sidewalkTexEW, roughness: 0.82 });

  const sidewalkWidth = 2;
  const sidewalkHeight = 0.16;
  const swGeoNS = new THREE.BoxGeometry(sidewalkWidth, sidewalkHeight, 82);
  const swGeoEW = new THREE.BoxGeometry(80, sidewalkHeight, sidewalkWidth);

  for (const xDir of [-1, 1]) {
    for (const zDir of [-1, 1]) {
      const swNS = new THREE.Mesh(swGeoNS, swMatNS);
      swNS.position.set(xDir * 5, sidewalkHeight / 2, zDir * 45);
      swNS.receiveShadow = true;
      swNS.castShadow = true;
      scene.add(swNS);

      const swEW = new THREE.Mesh(swGeoEW, swMatEW);
      swEW.position.set(xDir * 46, sidewalkHeight / 2, zDir * 5);
      swEW.receiveShadow = true;
      swEW.castShadow = true;
      scene.add(swEW);
    }
  }

  // 6. 28 Gooseneck Smart Streetlamps spaced cleanly along all 4 avenues
  const streetLamps = createStreetLamps(scene, textures);

  // 7. Monorail, Flying Drones, Nature, Park Plaza, Bus Shelter, Kiosks, Clouds & Parking Hub
  const updateMonorail = createSmartMonorail(scene);
  const updateDrones = createFlyingDrones(scene);
  createNatureAndTrees(scene);
  const updatePark = createSmartParkPlaza(scene, textures);
  createSmartBusShelter(scene, textures);
  createSmartStreetFurniture(scene, textures);
  const skyClouds = createSkyClouds(scene);
  const parkingLot = createSmartParkingLot(scene, textures);

  return {
    streetLamps,
    parkingLot,
    update(elapsedTime = 0) {
      updatePark(elapsedTime);
      skyClouds.update(elapsedTime);
      parkingLot.update(elapsedTime);
      updateMonorail(elapsedTime);
      updateDrones(elapsedTime);
    },
    setNightMode(isNight) {
      skyClouds.setNightMode(isNight);
      studMat.emissiveIntensity = isNight ? 1.1 : 0.25;
    },
  };
}
