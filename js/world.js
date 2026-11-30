/* ============================================================
   MIDWAY OF THE HOLLOW  -  world / zones / props
   ============================================================ */

const MAT = {};
function materials() {
  MAT.wood = new THREE.MeshStandardMaterial({ map: makeTex('wood', DRAW.wood, 1, 1), bumpMap: makeTex('wood', DRAW.wood, 1, 1), bumpScale: 0.035, roughness: 0.92, metalness: 0.02, color: 0x8a7a68 });
  MAT.plank = new THREE.MeshStandardMaterial({ map: makeTex('planks', DRAW.planks, 1, 1), bumpMap: makeTex('planks', DRAW.planks, 1, 1), bumpScale: 0.04, roughness: 0.95, metalness: 0.02, color: 0x8c8272 });
  MAT.brick = new THREE.MeshStandardMaterial({ map: makeTex('brick', DRAW.brick, 2, 2), bumpMap: makeTex('brick', DRAW.brick, 2, 2), bumpScale: 0.05, roughness: 0.95, metalness: 0.02, color: 0x7d7468 });
  MAT.metal = new THREE.MeshStandardMaterial({ map: makeTex('metal', DRAW.metal, 1, 1), bumpMap: makeTex('metal', DRAW.metal, 1, 1), bumpScale: 0.02, roughness: 0.5, metalness: 0.8, color: 0x9aa1a7 });
  MAT.tile = new THREE.MeshStandardMaterial({ map: makeTex('tile', DRAW.tile, 2, 2), bumpMap: makeTex('tile', DRAW.tile, 2, 2), bumpScale: 0.02, roughness: 0.35, metalness: 0.2, color: 0x8a999e });
  MAT.dirt = new THREE.MeshStandardMaterial({ map: makeTex('dirt', DRAW.dirt, 3, 3), roughness: 1, metalness: 0, color: 0x6e6558 });
  MAT.canvasM = new THREE.MeshStandardMaterial({ map: makeTex('canvas', DRAW.canvas, 2, 1), roughness: 0.9, metalness: 0, color: 0x9a8266 });
  MAT.brass = new THREE.MeshStandardMaterial({ color: 0x9c7a36, metalness: 0.9, roughness: 0.35 });
  MAT.rust = new THREE.MeshStandardMaterial({ color: 0x6b3a22, metalness: 0.5, roughness: 0.85 });
  MAT.dark = new THREE.MeshStandardMaterial({ color: 0x1a1c1f, metalness: 0.3, roughness: 0.9 });
  MAT.water = new THREE.MeshStandardMaterial({ color: 0x02070c, roughness: 0.82, metalness: 0.12, transparent: true, opacity: 0.98 });
  MAT.bulb = new THREE.MeshBasicMaterial({ color: 0xffd79a });
  MAT.bulbRed = new THREE.MeshBasicMaterial({ color: 0xff4d3a });
  MAT.bulbGreen = new THREE.MeshBasicMaterial({ color: 0x66ffb0 });
  MAT.glowCyan = new THREE.MeshBasicMaterial({ color: 0x2ee6ff });
  MAT.glass = new THREE.MeshStandardMaterial({ color: 0x93b8c4, metalness: 0.1, roughness: 0.06, transparent: true, opacity: 0.35 });
  MAT.mirror = new THREE.MeshStandardMaterial({ color: 0xcfe2ec, metalness: 0.25, roughness: 0.07 });
}

/* ---------------- generic builders ---------------- */
function box(w, h, d, x, y, z, m, parent) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = S.quality === 'high';
  mesh.receiveShadow = true;
  (parent || S.zone.group).add(mesh);
  return mesh;
}
function cyl(rt, rb, h, x, y, z, m, parent, seg) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = S.quality === 'high';
  mesh.receiveShadow = true;
  (parent || S.zone.group).add(mesh);
  return mesh;
}
function pointLight(x, y, z, color, intensity, dist, parent) {
  const l = new THREE.PointLight(color, (intensity || 14) * 7, dist || 14, 2);
  l.position.set(x, y, z);
  (parent || S.zone.group).add(l);
  return l;
}

function buildWalls(zn) {
  if (zn.hiddenWalls) return null;
  const geo = new THREE.BoxGeometry(zn.cell, 4.6, zn.cell);
  const list = [];
  for (let z = 0; z < zn.h; z++) for (let x = 0; x < zn.w; x++) if (zn.grid[z][x] === '#') list.push([x, z]);
  const im = new THREE.InstancedMesh(geo, zn.wallMat || MAT.brick, list.length);
  im.castShadow = S.quality === 'high'; im.receiveShadow = true;
  const m4 = new THREE.Matrix4();
  list.forEach((c, i) => {
    const w = worldOf(c[0], c[1]);
    m4.makeTranslation(w.x, 2.3, w.z);
    im.setMatrixAt(i, m4);
  });
  im.instanceMatrix.needsUpdate = true;
  zn.group.add(im);
  return im;
}
function buildFloor(zn) {
  const geo = new THREE.PlaneGeometry(zn.cell, zn.cell);
  geo.rotateX(-Math.PI / 2);
  const list = [];
  for (let z = 0; z < zn.h; z++) for (let x = 0; x < zn.w; x++) if (zn.grid[z][x] !== '#') list.push([x, z]);
  const im = new THREE.InstancedMesh(geo, zn.floorMat || MAT.plank, list.length);
  im.receiveShadow = true;
  const m4 = new THREE.Matrix4();
  list.forEach((c, i) => {
    const w = worldOf(c[0], c[1]);
    m4.makeTranslation(w.x, 0, w.z);
    im.setMatrixAt(i, m4);
  });
  im.instanceMatrix.needsUpdate = true;
  zn.group.add(im);
  return im;
}
function buildCeiling(zn, y, mat) {
  const g = new THREE.PlaneGeometry(zn.w * zn.cell, zn.h * zn.cell);
  g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, mat || MAT.dark);
  m.position.y = y || 4.55;
  zn.group.add(m);
  return m;
}

/* props -------------------------------------------------- */
function crate(x, z, s, parent) {
  s = s || 1;
  const m = box(0.9 * s, 0.9 * s, 0.9 * s, x, 0.45 * s, z, MAT.wood, parent);
  m.rotation.y = rnd(-0.4, 0.4);
  return m;
}
function barrel(x, z, parent) {
  return cyl(0.32, 0.34, 0.95, x, 0.48, z, MAT.rust, parent, 12);
}
function bench(x, z, ry, parent) {
  const g = new THREE.Group();
  g.position.set(x, 0, z); g.rotation.y = ry || 0;
  box(1.6, 0.1, 0.5, 0, 0.45, 0, MAT.wood, g);
  box(1.6, 0.5, 0.1, 0, 0.75, -0.22, MAT.wood, g);
  box(0.1, 0.45, 0.45, -0.7, 0.22, 0, MAT.metal, g);
  box(0.1, 0.45, 0.45, 0.7, 0.22, 0, MAT.metal, g);
  (parent || S.zone.group).add(g);
  return g;
}
function lampPost(x, z, color, intensity, dist, parent) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  cyl(0.07, 0.09, 3.6, 0, 1.8, 0, MAT.metal, g, 8);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 10), new THREE.MeshBasicMaterial({ color: color }));
  head.position.set(0, 3.62, 0); g.add(head);
  const l = pointLight(0, 3.55, 0, color, intensity || 14, dist || 13, g);
  (parent || S.zone.group).add(g);
  g.userData.head = head; g.userData.light = l;
  return g;
}
function signBoard(x, y, z, ry, w, h, draw, parent) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
  const g2 = c.getContext('2d');
  draw(g2, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, metalness: 0.05, emissive: 0x2a2a2a, emissiveMap: t, emissiveIntensity: 1.1 }));
  m.position.set(x, y, z); m.rotation.y = ry || 0;
  (parent || S.zone.group).add(m);
  return m;
}
function stringLights(x1, z1, x2, z2, y, count, sag, parent) {
  const g = new THREE.Group();
  const bulbGeo = new THREE.SphereGeometry(0.075, 6, 6);
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const x = lerp(x1, x2, t), z = lerp(z1, z2, t);
    const yy = y - Math.sin(t * Math.PI) * (sag || 1.1);
    const lit = Math.random() > 0.28;
    const b = new THREE.Mesh(bulbGeo, lit ? MAT.bulb : MAT.dark);
    if (lit) b.userData.stringLight = true;
    b.position.set(x, yy, z); g.add(b);
  }
  (parent || S.zone.group).add(g);
  return g;
}
function rainSystem(zn) {
  const N = 2200;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = rnd(-40, 40); pos[i * 3 + 1] = rnd(0, 22); pos[i * 3 + 2] = rnd(-40, 40);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: 0x9fb6c8, size: 0.06, transparent: true, opacity: 0.5, depthWrite: false });
  const p = new THREE.Points(geo, mat);
  zn.group.add(p);
  zn.rain = p;
}
function waterPlane(zn, y) {
  const g = new THREE.PlaneGeometry(260, 260);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, MAT.water);
  m.position.y = y || -1.4;
  zn.group.add(m);
  return m;
}

/* ---------------- zone factory ---------------- */
function makeZone(id, name, rows, opts) {
  const h = rows.length, w = rows[0].length;
  const grid = rows.map(r => (r + '#'.repeat(w)).slice(0, w).split(''));
  const zn = {
    id, name, w, h, cell: opts.cell || 3, grid, group: new THREE.Group(),
    dynBlock: new Set(), platforms: [], update: null, outdoor: !!opts.outdoor, fog: opts.fog,
    wallMat: opts.wallMat, floorMat: opts.floorMat, acts: [], exits: []
  };
  return zn;
}
function znAdd(mesh) { S.zone.group.add(mesh); return mesh; }
function register(mesh, data) {
  mesh.userData.act = data;
  RAY.push(mesh);
  S.zone.acts.push(mesh);
  return mesh;
}
function unregister(mesh) {
  const i = RAY.indexOf(mesh); if (i >= 0) RAY.splice(i, 1);
  mesh.userData.act = null;
}

/* ---------------- interactable constructors ---------------- */
function makeLever(x, z, ry, onUse, label) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry || 0;
  box(0.5, 1.05, 0.36, 0, 0.52, 0, MAT.metal, g);
  const arm = new THREE.Group(); arm.position.set(0, 1.0, 0);
  const rod = cyl(0.045, 0.045, 0.62, 0, 0.31, 0, MAT.brass, arm, 8);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), MAT.bulbRed);
  knob.position.set(0, 0.64, 0); arm.add(knob);
  arm.rotation.x = -0.5;
  g.add(arm);
  znAdd(g);
  const hit = box(1.1, 1.9, 1.0, 0, 1.0, 0, new THREE.MeshBasicMaterial({ visible: false }), g);
  hit.userData.hitbox = true;
  register(hit, {
    kind: 'lever', prompt: '[E] ' + (label || 'Pull the lever'), range: 3.6,
    use: () => {
      if (g.userData.done) return;
      g.userData.done = true;
      arm.rotation.x = 0.9;
      SFX.clunk(); addNoise(0.45, new THREE.Vector3(x, 1, z));
      if (onUse) onUse(g);
    }
  });
  return g;
}
function makeHookPoint(x, y, z, opts) {
  opts = opts || {};
  const g = new THREE.Group(); g.position.set(x, y, z);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 8, 20), MAT.brass);
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  const glow = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.1, 6, 20), new THREE.MeshBasicMaterial({ color: 0x22e0ff, transparent: true, opacity: 0.35 }));
  glow.rotation.x = Math.PI / 2; g.add(glow);
  if (opts.chain !== false) cyl(0.03, 0.03, 1.4, 0, 0.7, 0, MAT.metal, g, 6);
  znAdd(g);
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
  g.add(hit);
  hit.userData.hook = true;
  register(hit, { kind: 'hook', prompt: '[LMB] Grapple', range: 24, need: 'hook', hook: true });
  return g;
}
function makeSocket(x, y, z, ry, onPower, label) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0;
  box(0.62, 0.62, 0.16, 0, 0, 0, MAT.metal, g);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshStandardMaterial({ color: 0x14343a, emissive: 0x1a6b78, emissiveIntensity: 0.8 }));
  core.position.z = 0.1; g.add(core);
  znAdd(g);
  const hit = box(0.95, 0.95, 0.7, 0, 0, 0.2, new THREE.MeshBasicMaterial({ visible: false }), g);
  const data = {
    kind: 'socket', prompt: '[LMB] Discharge charge', range: 4.2, need: 'spark',
    use: () => {
      if (g.userData.on) return;
      if (player.charge < 0.15) { toast('No charge. Find a coil.'); return; }
      player.charge = 0;
      g.userData.on = true;
      core.material.emissive.setHex(0x2ee6ff); core.material.emissiveIntensity = 2.2;
      SFX.zap(); addNoise(0.6, new THREE.Vector3(x, 1, z));
      flashScreen('#7ef9ff', 0.35);
      if (onPower) onPower(g);
    }
  };
  register(hit, data);
  g.userData.core = core;
  return g;
}
function makeCoil(x, z, onCharge) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  cyl(0.42, 0.5, 1.15, 0, 0.58, 0, MAT.metal, g, 12);
  for (let i = 0; i < 5; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.46 - i * 0.02, 0.035, 6, 16), MAT.brass);
    t.rotation.x = Math.PI / 2; t.position.y = 0.35 + i * 0.17; g.add(t);
  }
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), new THREE.MeshBasicMaterial({ color: 0x39d8ff }));
  orb.position.y = 1.35; g.add(orb);
  const l = pointLight(0, 1.35, 0, 0x39d8ff, 8, 8, g);
  znAdd(g);
  const hit = box(1.3, 2.2, 1.3, 0, 1.0, 0, new THREE.MeshBasicMaterial({ visible: false }), g);
  register(hit, {
    kind: 'coil', prompt: '[LMB] Draw a charge', range: 3.8, need: 'spark',
    use: () => {
      player.charge = 1;
      SFX.zap(); SFX.tone(880, 0.3, 'triangle', 0.09, 1500);
      flashScreen('#7ef9ff', 0.3);
      addNoise(0.5, new THREE.Vector3(x, 1, z));
      if (onCharge) onCharge();
      else toast('Charge taken. Get it to a socket.');
    }
  });
  return g;
}
function makePickup(x, y, z, label, onTake, item) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.28), MAT.brass);
  g.add(m);
  const l = pointLight(0, 0.2, 0, 0xffc46b, 6, 5, g);
  znAdd(g);
  register(m, {
    kind: 'pickup', prompt: '[E] ' + label, range: 3.2,
    use: () => {
      SFX.pickup(); if (onTake) onTake(g); S.zone.group.remove(g);
      const i = S.zone.acts.indexOf(m); if (i >= 0) S.zone.acts.splice(i, 1);
      unregister(m);
    }
  });
  g.userData.bob = true;
  return g;
}
function makePoster(x, y, z, ry, roman, digit, title, body) {
  const m = signBoard(x, y, z, ry, 1.5, 2.0, (g2, w, h) => {
    g2.fillStyle = '#c9b48a'; g2.fillRect(0, 0, w, h);
    g2.fillStyle = '#2a1d12';
    for (let i = 0; i < 90; i++) g2.fillRect(rnd(0, w), rnd(0, h), rnd(1, 6), rnd(1, 6));
    g2.strokeStyle = '#5b2b1c'; g2.lineWidth = 10; g2.strokeRect(8, 8, w - 16, h - 16);
    g2.fillStyle = '#3a1f14'; g2.font = 'bold 44px Georgia'; g2.textAlign = 'center';
    g2.fillText('GRIMSBY\'S', w / 2, 74);
    g2.font = 'italic 30px Georgia'; g2.fillText(title, w / 2, 120);
    g2.fillStyle = '#6b2a18'; g2.font = 'bold 150px Georgia';
    g2.fillText(digit, w / 2, h * 0.66);
    g2.fillStyle = '#3a1f14'; g2.font = '22px Georgia';
    g2.fillText('— ' + roman + ' —', w / 2, h * 0.82);
    g2.font = '18px Georgia'; g2.fillText(body, w / 2, h * 0.9);
  });
  register(m, {
    kind: 'poster', prompt: '[E] Read the poster', range: 3.2,
    use: () => { SFX.burst(0.12, 700, 0.1, 1); showPoster(title, roman, digit, body); }
  });
  return m;
}
function makeGate(cx, cz, w, d, ry, label) {
  // blocks cells and shows a shutter; returns object with open()
  const g = new THREE.Group();
  const wpos = worldOf(cx, cz);
  g.position.set(wpos.x, 0, wpos.z);
  g.rotation.y = ry || 0;
  const mesh = box(w, 4.2, 0.35, 0, 2.1, 0, MAT.metal, g);
  znAdd(g);
  const cells = [];
  for (let i = 0; i < (ry ? d : w) / 1; i++) { /* filled by caller */ }
  const gate = {
    group: g, mesh, cells: [],
    addCell: (c) => { cells.push(c); S.zone.dynBlock.add(c); gate.cells.push(c); },
    open: () => {
      cells.forEach(c => S.zone.dynBlock.delete(c));
      g.visible = false; SFX.door();
    }
  };
  return gate;
}

/* ---------------- zone definitions ---------------- */
const ZONE_ROWS = {
  1: [
    '#####################',
    '#...................#',
    '#..####.......####..#',
    '#..#.............#..#',
    '#..#....####.....#..#',
    '#..#....#..#.....#..#',
    '#.......#..#........#',
    '#.......####........#',
    '#...................#',
    '#...................#',
    '#....####...........#',
    '#....#..#...........#',
    '#....####...........#',
    '#...................#',
    '##########D##########'
  ],
  2: [
    '#####################',
    '#...................#',
    '#..##...........##..#',
    '#..##...........##..#',
    '#...................#',
    '#...................#',
    '#.....#######.......#',
    '#.....#.....#.......#',
    '#.....#.....#.......#',
    '#...................#',
    '#..##...........##..#',
    '#..##...........##..#',
    '#...................#',
    '#...................#',
    '##########D##########'
  ],
  3: [
    '#####################',
    '#...................#',
    '#..##.##.....##.##..#',
    '#...................#',
    '#...................#',
    '#..##.##.....##.##..#',
    '#...................#',
    '#...................#',
    '#..##.##.....##.##..#',
    '#...................#',
    '#...................#',
    '#..##.##.....##.##..#',
    '#...................#',
    '#...................#',
    '##########D##########'
  ],
  4: [
    '#####################',
    '#...................#',
    '#...................#',
    '#..##...........##..#',
    '#..##...........##..#',
    '#...................#',
    '#...................#',
    '#...................#',
    '#...................#',
    '#...................#',
    '#..##...........##..#',
    '#..##...........##..#',
    '#...................#',
    '#...................#',
    '##########D##########'
  ],
  5: [
    '#####################',
    '#...................#',
    '#....##.....##......#',
    '#...................#',
    '#...................#',
    '#...................#',
    '#...................#',
    '#...................#',
    '#...................#',
    '#...................#',
    '#...................#',
    '#...................#',
    '#....##.....##......#',
    '#...................#',
    '##########D##########'
  ]
};
const ZONE_INFO = {
  1: { name: 'I — The Turnstile', spawn: [10, 12.4], fog: 0.05 },
  2: { name: 'II — The Midway', spawn: [10, 12.6], fog: 0.036 },
  3: { name: 'III — The Funhouse', spawn: [10, 12.6], fog: 0.055 },
  4: { name: 'IV — The Hall of Mirrors', spawn: [10, 12.6], fog: 0.06 },
  5: { name: 'V — The Big Top', spawn: [10, 12.6], fog: 0.045 },
  6: { name: 'VI — The Boiler Room', spawn: [10, 12.6], fog: 0.05 },
  7: { name: 'VII — The Pier', spawn: [10, 12.6], fog: 0.032 }
};

function buildZone(id) {
  const info = ZONE_INFO[id];
  // grids were authored for the original 5-zone order: 1 turnstile, 2 midway,
  // 3 mirrors, 4 big top, 5 pier. 3 and 6 are generated / dedicated.
  const ROW_MAP = { 1: 1, 2: 2, 4: 3, 5: 4, 7: 5 };
  const rows = (id === 3) ? genMaze(21, 15) : (id === 6 ? BOILER_ROWS : ZONE_ROWS[ROW_MAP[id]]);
  const TH = (typeof THEMES !== 'undefined' && THEMES[S.theme]) ? THEMES[S.theme] : null;
  const tMat = function (slot, fallback) {
    if (TH && TH[slot] && MAT[TH[slot]]) return MAT[TH[slot]];
    return fallback;
  };
  const zn = makeZone(id, info.name, rows, {
    outdoor: id === 2 || id === 7,
    fog: info.fog,
    wallMat: tMat('wall', id === 4 ? MAT.brick : (id === 5 ? MAT.canvasM : (id === 6 ? MAT.metal : MAT.wood))),
    floorMat: tMat('floor', id === 4 ? MAT.tile : MAT.plank),
    cell: 3
  });
  if (id === 7) zn.hiddenWalls = true;
  S.zone = zn;
  scene.add(zn.group);
  scene.fog.density = info.fog;
  scene.fog.color.setHex(id === 7 ? 0x04080c : 0x05070a);
  scene.background = scene.fog.color;

  buildFloor(zn);
  buildWalls(zn);
  if (id !== 2 && id !== 7) buildCeiling(zn, 4.55, MAT.dark);

  const P = (cx, cz) => worldOf(cx, cz);
  if (id === 1) buildZ1(zn, P);
  if (id === 2) buildZ2(zn, P);
  if (id === 3) buildFunhouse(zn, P);
  if (id === 4) buildZ3(zn, P);
  if (id === 5) buildZ4(zn, P);
  if (id === 6) buildBoiler(zn, P);
  if (id === 7) buildZ5(zn, P);
  return zn;
}

/* ---------- ZONE 1 : entrance hall / turnstile ---------- */
function buildZ1(zn, P) {
  zn.outdoor = false;
  const spawn = P(10, 12);
  const SIGNS = {
    pier: ["GRIMSBY'S PLEASURE PIER", 'EST. 1911  ·  CLOSED AFTER THE FIRE'],
    metro: ['VASHTI CENTRAL', 'LINE 9  ·  PLATFORMS 1—4'],
    house: ['41 ASH ROW', 'HALLOWAY  ·  NO CALLERS'],
    city: ['NEW KESTREL', 'CHECKPOINT 3  ·  CURFEW IN FORCE']
  };
  const sg = SIGNS[S.theme] || SIGNS.pier;
  signBoard(spawn.x, 2.6, spawn.z - 8.6, 0, 7, 1.6, (g, w, h) => {
    g.fillStyle = '#120d0a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8c98a'; g.font = 'bold 46px Georgia'; g.textAlign = 'center';
    g.fillText(sg[0], w / 2, h * 0.55, w - 44);
    g.fillStyle = '#a8452c'; g.font = 'italic 26px Georgia';
    g.fillText(sg[1], w / 2, h * 0.82, w - 44);
  });
  // entry gate behind you
  box(9, 3.6, 0.3, 0, 1.8, spawn.z + 7.6, MAT.metal);
  // ticket booth
  const b = P(5, 4);
  box(3.4, 1.1, 2.6, b.x, 0.55, b.z, MAT.wood);
  box(3.6, 0.18, 2.8, b.x, 1.15, b.z, MAT.wood);
  box(3.4, 1.4, 0.2, b.x, 2.1, b.z - 1.3, MAT.wood);
  box(0.2, 1.4, 2.6, b.x - 1.7, 2.1, b.z, MAT.wood);
  box(0.2, 1.4, 2.6, b.x + 1.7, 2.1, b.z, MAT.wood);
  box(3.6, 0.2, 2.8, b.x, 2.85, b.z, MAT.wood);
  pointLight(b.x, 2.4, b.z, 0xffd9a0, 10, 8);
  // clutter
  crate(P(3, 10).x, P(3, 10).z); crate(P(4.4, 10.4).x, P(4.4, 10.4).z, 0.8);
  crate(P(16, 9).x, P(16, 9).z); barrel(P(17.4, 9.6).x, P(17.4, 9.6).z);
  bench(P(6, 8).x, P(6, 8).z, 0.2); bench(P(14, 8).x, P(14, 8).z, -0.2);
  // the reach, on a crate
  const rp = P(5.2, 10.2);
  crate(rp.x, rp.z, 1);
  const reach = new THREE.Group(); reach.position.set(rp.x, 1.15, rp.z);
  const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.7, 10), MAT.dark);
  armMesh.rotation.z = 1.2; reach.add(armMesh);
  const claw = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 14, Math.PI * 1.3), MAT.brass);
  claw.position.set(0.32, 0.06, 0); claw.rotation.set(0, 0, 0.6); reach.add(claw);
  znAdd(reach);
  pointLight(rp.x, 1.5, rp.z, 0x22e0ff, 8, 6);
  if (S.reachReady) {
    S.zone.group.remove(reach);
    spawnLeverZ1();
  } else {
  const rpMesh = box(0.7, 0.5, 0.4, 0, 0, 0, new THREE.MeshBasicMaterial({ visible: false }), reach);
  register(rpMesh, {
    kind: 'pickup', prompt: '[E] Take the Reach', range: 3.4,
    use: () => {
      S.reachReady = true; SFX.pickup();
      S.tipHintT = 14;
      S.zone.group.remove(reach); unregister(rpMesh);
      document.getElementById('reachHud').classList.add('on');
      say('TILLY: That arm was mine once. Hook on the left, spark on the right. [Q] switches tips.', 6);
      setObjective('Open the turnstile gate.');
      spawnLeverZ1();
    }
  });
  }
  // gate at exit
  const gd = P(10, 14);
  const gate = makeGate(10, 14, 3, 1, 0);
  gate.addCell('10,14');
  zn.gateZ1 = gate;
  if (S.flags.z1gate) gate.open();
  // lamp posts
  lampPost(P(2.2, 8).x, P(2.2, 8).z, 0xffcf8a, 9, 11);
  lampPost(P(18, 8).x, P(18, 8).z, 0xffcf8a, 9, 11);
  stringLights(P(2, 2).x, P(2, 2).z, P(18, 2).x, P(18, 2).z, 3.9, 18, 0.9);
  zn.update = (dt) => { if (reach) reach.rotation.y += dt * 0.6; };
  zn.spawn = new THREE.Vector3(spawn.x, 1.7, spawn.z + 1);
  zn.exit = { x: gd.x, z: gd.z - 1.2, r: 1.6, to: 2, need: () => S.flags.z1gate };
}
function spawnLeverZ1() {
  const P = (cx, cz) => worldOf(cx, cz);
  const lp = P(5.2, 3.2);
  makeLever(lp.x, lp.z, Math.PI, () => {
    S.flags.z1gate = true;
    S.zone.gateZ1.open();
    setObjective('Step through the turnstile.');
    say('TILLY: There. Now go and see what the tide dragged in.', 5);
    SFX.door();
  }, 'Pull the turnstile lever');
}

/* ---------- ZONE 2 : the midway (power) ---------- */
function buildZ2(zn, P) {
  zn.outdoor = true;
  waterPlane(zn, -1.6);
  rainSystem(zn);
  const spawn = P(10, 12.6);
  zn.spawn = new THREE.Vector3(spawn.x, 1.7, spawn.z);
  // kiosk in the middle
  const k = P(10, 7.5);
  box(9, 3.2, 3.2, k.x, 1.6, k.z, MAT.wood);
  box(9.4, 0.3, 3.6, k.x, 3.35, k.z, MAT.metal);
  signBoard(k.x, 2.2, k.z + 1.65, 0, 5, 1.2, (g, w, h) => {
    g.fillStyle = '#1a1109'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd479'; g.font = 'bold 74px Georgia'; g.textAlign = 'center';
    g.fillText('THE MIDWAY', w / 2, h * 0.62, w - 60);
    g.strokeStyle = '#a8452c'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
  });
  pointLight(k.x, 3.2, k.z + 2.2, 0xffb066, 12, 12);
  // side shacks
  [[3, 4], [17, 4], [3, 11], [17, 11]].forEach(([cx, cz]) => {
    const p = P(cx, cz);
    box(3.2, 2.8, 3.2, p.x, 1.4, p.z, MAT.wood);
    box(3.6, 0.25, 3.6, p.x, 2.9, p.z, MAT.rust);
    pointLight(p.x, 2.4, p.z, 0xff9a5c, 7, 8);
  });
  // hanging bulbs
  stringLights(P(1, 4).x, P(1, 4).z, P(19, 4).x, P(19, 4).z, 4.4, 20, 1.4);
  stringLights(P(1, 10).x, P(1, 10).z, P(19, 10).x, P(19, 10).z, 4.4, 20, 1.4);
  // coil + sockets
  const coilP = P(17, 11);
  makeCoil(coilP.x, coilP.z - 1.6, null);
  const s1 = P(4.5, 7.5);
  zn.socketA = makeSocket(s1.x, 1.4, s1.z + 1.8, 0, () => {
    S.flags.z2a = true;
    setObjective('Socket A live. Charge up again and hit socket B — up on the kiosk roof.');
    say('TILLY: One down. The second one is up top. You will have to climb.', 6);
    SFX.door();
  });
  // kiosk roof is climbable with the hook
  zn.platforms.push({ x: k.x, z: k.z, w: 9.4, d: 3.6, y: 3.5 });
  makeHookPoint(k.x + 3.6, 5.1, k.z + 2.1);
  makeHookPoint(k.x - 3.6, 5.1, k.z + 2.1);
  // socket B up on the kiosk roof
  box(1.2, 1.0, 0.9, k.x - 2.6, 4.0, k.z + 0.9, MAT.metal);
  zn.socketB = makeSocket(k.x - 2.6, 4.55, k.z + 1.5, 0, () => {
    S.flags.z2b = true;
    S.zone.gateZ2.open();
    setObjective('The pier gate is open. Cross the midway.');
    say('TILLY: Both live. The gate remembers. Run, and try not to be loud.', 6);
    SFX.door();
  });
  if (S.flags.z2a) { zn.socketA.userData.on = true; zn.socketA.userData.core.material.emissive.setHex(0x2ee6ff); zn.socketA.userData.core.material.emissiveIntensity = 2.2; }
  if (S.flags.z2b) { zn.socketB.userData.on = true; zn.socketB.userData.core.material.emissive.setHex(0x2ee6ff); zn.socketB.userData.core.material.emissiveIntensity = 2.2; }
  zn.gateZ2 = makeGate(10, 14, 3, 1, 0);
  zn.gateZ2.addCell('10,14');
  if (S.flags.z2b) zn.gateZ2.open();
  // the Calliope crosses once, scripted (no danger)
  zn.update = (dt) => {
    if (zn.rain) {
      const pos = zn.rain.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - dt * 22;
        if (y < -1) { y = 20; }
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
      zn.rain.position.set(player.pos.x, 0, player.pos.z);
    }
    if (!S.flags.z2seen && d2(player.pos.x, player.pos.z, 0, 0) < 260) {
      S.flags.z2seen = true;
      scriptedPass();
    }
  };
  zn.exit = { x: P(10, 14).x, z: P(10, 14).z - 1.4, r: 1.8, to: 3, need: () => S.flags.z2b };
}

/* ---------- ZONE 3 : hall of mirrors (beam) ---------- */
function buildZ3(zn, P) {
  buildCeiling(zn, 4.55, MAT.dark);
  const spawn = P(10, 12.6);
  zn.spawn = new THREE.Vector3(spawn.x, 1.7, spawn.z);
  // pillars already in grid; add mirror panels on some walls
  for (let i = 0; i < 10; i++) {
    const cx = rndi(2, 18), cz = rndi(2, 12);
    if (zn.grid[cz][cx] !== '.') continue;
    const p = P(cx, cz);
    if (d2(p.x, p.z, spawn.x, spawn.z) < 30) continue;
    const m = box(2.2, 3.2, 0.12, p.x, 1.9, p.z, MAT.mirror);
    m.rotation.y = Math.round(rnd(0, 3)) * Math.PI / 2;
  }
  lampPost(P(4, 8).x, P(4, 8).z, 0xffb37a, 8, 10);
  lampPost(P(16, 8).x, P(16, 8).z, 0xffb37a, 8, 10);
  stringLights(P(2, 6).x, P(2, 6).z, P(18, 6).x, P(18, 6).z, 4.2, 16, 1.0);

  // beam emitter (top left corner) and receiver (right wall)
  const em = P(3, 3);
  const emitter = new THREE.Group(); emitter.position.set(em.x, 2.2, em.z);
  box(0.9, 0.9, 1.4, 0, 0, 0, MAT.metal, emitter);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.34, 16), new THREE.MeshBasicMaterial({ color: 0xff4d3a }));
  lens.position.set(0, 0, 0.72); emitter.add(lens);
  const el = pointLight(0, 0, 0.9, 0xff4d3a, 10, 9, emitter);
  emitter.rotation.y = Math.PI / 2;
  znAdd(emitter);

  const rec = P(18, 9);
  const receiver = new THREE.Group(); receiver.position.set(rec.x, 2.0, rec.z);
  box(1.0, 1.6, 0.5, 0, 0, 0, MAT.metal, receiver);
  const rc = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), new THREE.MeshStandardMaterial({ color: 0x331111, emissive: 0x551111, emissiveIntensity: 1 }));
  rc.position.set(0, 0.2, -0.27); rc.rotation.y = Math.PI; receiver.add(rc);
  znAdd(receiver);
  zn.receiverCore = rc;
  if (S.flags.z3done) { rc.material.emissive.setHex(0xff3322); rc.material.emissiveIntensity = 3; }

  // three rotatable mirrors
  zn.mirrors = [];
  [[9, 3, 0], [9, 9, 1], [5, 11, 2]].forEach(([cx, cz, i]) => {
    const p = P(cx, cz);
    const g = new THREE.Group(); g.position.set(p.x, 0, p.z);
    cyl(0.3, 0.42, 0.2, 0, 0.1, 0, MAT.metal, g, 12);
    cyl(0.1, 0.1, 1.9, 0, 1.0, 0, MAT.brass, g, 8);
    const frame = new THREE.Group(); frame.position.y = 2.0;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.7, 0.09), MAT.mirror);
    frame.add(panel);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.85, 0.05), MAT.brass);
    edge.position.z = -0.06; frame.add(edge);
    g.add(frame);
    znAdd(g);
    const hit = box(1.9, 2.2, 1.9, 0, 1.5, 0, new THREE.MeshBasicMaterial({ visible: false }), g);
    const data = {
      kind: 'mirror', prompt: '[E] Rotate mirror 45°', range: 3.6, angle: 0, idx: i,
      use: () => rotateMirror(hit)
    };
    hit.userData.frame = frame;
    hit.userData.wx = p.x;
    hit.userData.wz = p.z;
    register(hit, data);
    zn.mirrors.push(hit);
  });
  // beam line
  zn.beamSegs = [];
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xff5a44, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1, 6, 1, true), beamMat);
    seg.visible = false; seg.frustumCulled = false;
    znAdd(seg); zn.beamSegs.push(seg);
  }
  zn.beamPts = [];
  zn.update = (dt) => updateBeam(zn);
  zn.spawnPoint = spawn;
  zn.exit = { x: P(10, 14).x, z: P(10, 14).z - 1.4, r: 1.8, to: 5, need: () => S.flags.z3done };
  zn.gate = makeGate(10, 14, 3, 1, 0);
  zn.gate.addCell('10,14');
}
function rotateMirror(hit) {
  const a = hit.userData.act;
  a.angle = (a.angle + Math.PI / 4) % (Math.PI * 2);
  hit.userData.frame.rotation.y = a.angle;
  SFX.clunk(); addNoise(0.3, new THREE.Vector3(hit.position.x, 1, hit.position.z));
}

/* ---------- ZONE 4 : big top / carousel / keypad ---------- */
function buildZ4(zn, P) {
  buildCeiling(zn, 4.55, MAT.dark);
  const spawn = P(10, 12.6);
  zn.spawn = new THREE.Vector3(spawn.x, 1.7, spawn.z);
  // carousel
  const c = P(10, 7);
  const car = new THREE.Group(); car.position.set(c.x, 0, c.z);
  cyl(3.4, 3.4, 0.35, 0, 0.2, 0, MAT.brass, car, 24);
  cyl(0.4, 0.5, 3.6, 0, 1.9, 0, MAT.brass, car, 10);
  const top = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.4, 16), MAT.canvasM);
  top.position.y = 4.0; car.add(top);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = 2.6;
    cyl(0.05, 0.05, 3.2, Math.cos(a) * r, 1.9, Math.sin(a) * r, MAT.brass, car, 6);
    const horse = new THREE.Group();
    horse.position.set(Math.cos(a) * r, 1.5, Math.sin(a) * r);
    horse.rotation.y = -a + Math.PI / 2;
    box(0.9, 0.5, 0.32, 0, 0, 0, MAT.wood, horse);
    box(0.3, 0.5, 0.24, 0.42, 0.32, 0, MAT.wood, horse);
    box(0.16, 0.6, 0.16, -0.3, -0.5, 0, MAT.wood, horse);
    box(0.16, 0.6, 0.16, 0.3, -0.5, 0, MAT.wood, horse);
    car.add(horse);
  }
  znAdd(car);
  zn.carousel = car;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    pointLight(c.x + Math.cos(a) * 3.4, 2.6, c.z + Math.sin(a) * 3.4, 0xffb066, 9, 10);
  }
  // block the carousel footprint
  [[9, 6], [10, 6], [11, 6], [9, 7], [10, 7], [11, 7], [9, 8], [10, 8], [11, 8]].forEach(cell => {
    zn.dynBlock.add(cell[0] + ',' + cell[1]);
  });
  // posters
  makePoster(P(2, 3).x, 2.2, P(2, 3).z, Math.PI / 2, 'I', '7', 'THE FIRE', 'started at 9');
  makePoster(P(18, 3).x, 2.2, P(18, 3).z, -Math.PI / 2, 'II', '3', 'THE TIDE', 'came at 4');
  makePoster(P(2, 11).x, 2.2, P(2, 11).z, Math.PI / 2, 'III', '1', 'THE ORGAN', 'played till 2');
  makePoster(P(18, 11).x, 2.2, P(18, 11).z, -Math.PI / 2, 'IV', '9', 'THE LAST CAR', 'left at 6');
  // keypad at exit
  const kp = P(10, 13.2);
  const pad = new THREE.Group(); pad.position.set(kp.x, 1.35, kp.z - 0.6);
  box(0.9, 1.1, 0.2, 0, 0, 0, MAT.metal, pad);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.24), new THREE.MeshBasicMaterial({ color: 0x0b2a1e }));
  screen.position.set(0, 0.32, 0.11); pad.add(screen);
  znAdd(pad);
  const kpHit = box(1.4, 1.8, 0.8, 0, 0, 0.2, new THREE.MeshBasicMaterial({ visible: false }), pad);
  register(kpHit, { kind: 'keypad', prompt: '[E] Use the brass keypad', range: 3.4, use: () => openKeypad() });
  zn.gate = makeGate(10, 14, 3, 1, 0);
  zn.gate.addCell('10,14');
  if (S.flags.z4done) zn.gate.open();
  stringLights(P(2, 4).x, P(2, 4).z, P(18, 4).x, P(18, 4).z, 4.3, 16, 1.1);
  zn.update = (dt) => { if (S.flags.z4run) zn.carousel.rotation.y += dt * 0.55; };
  zn.exit = { x: kp.x, z: kp.z - 1.0, r: 1.7, to: 6, need: () => S.flags.z4done };
}

/* ---------- ZONE 5 : the pier (chase) ---------- */
function buildZ5(zn, P) {
  zn.outdoor = true;
  waterPlane(zn, -1.5);
  rainSystem(zn);
  const spawn = P(10, 12.6);
  zn.spawn = new THREE.Vector3(spawn.x, 1.7, spawn.z);
  // open pier: railings instead of walls
  for (let cz = 0; cz < 15; cz++) {
    [-30.6, 30.6].forEach((rx) => {
      cyl(0.08, 0.09, 1.15, rx, 0.57, (cz - 7) * 3, MAT.rust, null, 6);
    });
  }
  box(0.12, 0.12, 45, -30.6, 1.1, 0, MAT.rust);
  box(0.12, 0.12, 45, 30.6, 1.1, 0, MAT.rust);
  for (let cz = 1; cz < 14; cz++) {
    const a = P(0.6, cz), b = P(19.4, cz);
    if (cz % 2 === 0) { cyl(0.06, 0.06, 1.1, a.x + 0.4, 0.55, a.z, MAT.rust, null, 6); cyl(0.06, 0.06, 1.1, b.x - 0.4, 0.55, b.z, MAT.rust, null, 6); }
  }
  const railL = box(0.1, 0.1, 40, P(0.6, 7).x + 0.4, 1.05, 0, MAT.rust);
  const railR = box(0.1, 0.1, 40, P(19.4, 7).x - 0.4, 1.05, 0, MAT.rust);
  // lamps down the pier
  for (let i = 0; i < 5; i++) {
    const p = P(2, 2 + i * 2.6);
    const lp = lampPost(p.x, p.z, 0xffcf8a, 7, 10);
    lp.userData.flicker = true;
  }
  // shacks
  [[4, 2], [16, 3], [4, 12]].forEach(([cx, cz]) => {
    const p = P(cx, cz);
    box(2.6, 2.4, 2.6, p.x, 1.2, p.z, MAT.wood);
    box(3.0, 0.2, 3.0, p.x, 2.5, p.z, MAT.rust);
  });
  // gates along the pier
  zn.gates = [];
  [10, 6, 2].forEach((cz) => {
    const p = P(10, cz);
    const g = new THREE.Group(); g.position.set(p.x, 0, p.z);
    const m = box(57, 0.28, 0.34, 0, 3.25, 0, MAT.rust, g);
    box(57, 0.28, 0.34, 0, 0.18, 0, MAT.rust, g);
    for (let bx = -9; bx <= 9; bx++) box(0.1, 3.1, 0.13, bx * 3, 1.72, 0, MAT.rust, g);
    box(0.3, 3.4, 0.3, -28, 1.7, 0, MAT.rust, g);
    box(0.3, 3.4, 0.3, 28, 1.7, 0, MAT.rust, g);
    znAdd(g);
    const cellSet = [];
    for (let cx = 1; cx <= 19; cx++) { const k = cx + ',' + cz; zn.dynBlock.add(k); cellSet.push(k); }
    zn.gates.push({ g, m, cells: cellSet, open: false });
  });
  // restore gates that were already opened before a reload
  if (S.flags.z5gates) {
    for (let i = 0; i < Math.min(S.flags.z5gates, zn.gates.length); i++) {
      const gt = zn.gates[i];
      gt.open = true;
      gt.cells.forEach(c => zn.dynBlock.delete(c));
      gt.g.visible = false;
    }
  }
  // lever for each gate, on the near side
  [[11.4, 0], [7.4, 1], [3.4, 2]].forEach(([cz, i]) => {
    const p = P(2.2, cz);
    makeLever(p.x, p.z, Math.PI / 2, () => {
      const gate = zn.gates[i];
      if (!gate || gate.open) return;
      gate.open = true;
      gate.cells.forEach(c => zn.dynBlock.delete(c));
      gate.g.visible = false;
      S.flags.z5gates = zn.gates.filter(x => x.open).length;
      SFX.door();
      addNoise(0.9, new THREE.Vector3(p.x, 1, p.z));
      const left = zn.gates.filter(x => !x.open).length;
      if (left > 0) { setObjective('Keep going. ' + left + ' gate' + (left > 1 ? 's' : '') + ' left.'); say('TILLY: It is right behind you. Do not stop to look.', 4); }
      else { setObjective('The boat. Get on the boat.'); say('TILLY: There. The launch is tied at the end. Go!', 4); }
    }, 'Pull the gate lever');
  });
  // the boat at the far end
  const bp = P(10, 1.2);
  const boat = new THREE.Group(); boat.position.set(bp.x, 0.2, bp.z);
  box(3.2, 0.5, 5.0, 0, 0.1, 0, MAT.wood, boat);
  box(3.0, 0.7, 1.4, 0, 0.6, -1.2, MAT.wood, boat);
  cyl(0.12, 0.12, 2.4, 0, 1.6, -0.4, MAT.metal, boat, 8);
  const boatLight = pointLight(0, 1.9, 0, 0xffd0a0, 12, 14, boat);
  znAdd(boat);
  zn.boatPos = new THREE.Vector3(bp.x, 1.7, bp.z);
  zn.exit = { x: bp.x, z: bp.z, r: 2.2, to: 0, need: () => S.flags.z5gates >= 3 };
  zn.update = (dt) => {
    if (zn.rain) {
      const pos = zn.rain.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) { let y = pos.getY(i) - dt * 24; if (y < -1) y = 20; pos.setY(i, y); }
      pos.needsUpdate = true;
      zn.rain.position.set(player.pos.x, 0, player.pos.z);
    }
    boat.position.y = 0.2 + Math.sin(S.t * 1.2) * 0.06;
    boat.rotation.z = Math.sin(S.t * 0.9) * 0.02;
  };
}

/* ============================================================
   ZONE 3 : THE FUNHOUSE  (generated maze + fuse hunt)
   ZONE 6 : THE BOILER ROOM  (long-range valve pulls)
   ============================================================ */
const BOILER_ROWS = [
  '#####################',
  '#...................#',
  '#....##.......##....#',
  '#....##.......##....#',
  '#...................#',
  '#...................#',
  '#..##...........##..#',
  '#..##...........##..#',
  '#...................#',
  '#...................#',
  '#....##.......##....#',
  '#....##.......##....#',
  '#...................#',
  '#...................#',
  '##########D##########'
];

function genMaze(w, h) {
  const g = [];
  for (let z = 0; z < h; z++) g.push(new Array(w).fill('#'));
  const stack = [[1, 1]];
  g[1][1] = '.';
  const dirs = [[0, -2], [0, 2], [-2, 0], [2, 0]];
  let guard = 0;
  while (stack.length && guard++ < 6000) {
    const cur = stack[stack.length - 1];
    const x = cur[0], z = cur[1];
    const opts = [];
    for (let i = 0; i < dirs.length; i++) {
      const nx = x + dirs[i][0], nz = z + dirs[i][1];
      if (nx > 0 && nz > 0 && nx < w - 1 && nz < h - 1 && g[nz][nx] === '#') {
        opts.push([nx, nz, x + dirs[i][0] / 2, z + dirs[i][1] / 2]);
      }
    }
    if (!opts.length) { stack.pop(); continue; }
    const o = opts[Math.floor(Math.random() * opts.length)];
    g[o[3]][o[2]] = '.';
    g[o[1]][o[0]] = '.';
    stack.push([o[0], o[1]]);
  }
  for (let i = 0; i < 34; i++) {
    const x = 1 + Math.floor(Math.random() * (w - 2));
    const z = 1 + Math.floor(Math.random() * (h - 2));
    if (x % 2 === 0 || z % 2 === 0) g[z][x] = '.';
  }
  const mid = Math.floor(w / 2);
  // clear a little room around the entrance so the player never spawns in a wall
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 0; dz++) {
      const x = mid + dx, z = h - 2 + dz;
      if (x > 0 && z > 0 && x < w - 1 && z < h - 1) g[z][x] = '.';
    }
  }
  g[h - 1][mid] = 'D';
  return g.map(r => r.join(''));
}

function floorCells(zn) {
  const out = [];
  for (let z = 1; z < zn.h - 1; z++) {
    for (let x = 1; x < zn.w - 1; x++) if (zn.grid[z][x] === '.') out.push([x, z]);
  }
  return out;
}
function pickSpots(zn, count, minD, sx, sz) {
  const cells = floorCells(zn).sort(function () { return Math.random() - 0.5; });
  const out = [];
  for (let i = 0; i < cells.length && out.length < count; i++) {
    const p = worldOf(cells[i][0], cells[i][1]);
    if (d2(p.x, p.z, sx, sz) < minD * minD) continue;
    let ok = true;
    for (let j = 0; j < out.length; j++) if (d2(p.x, p.z, out[j].x, out[j].z) < 120) { ok = false; break; }
    if (!ok) continue;
    out.push({ x: p.x, z: p.z });
  }
  return out;
}

function makeValve(x, y, z, onPull) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const wheel = new THREE.Group();
  const vMat = new THREE.MeshStandardMaterial({ color: 0xa8823c, metalness: 0.85, roughness: 0.35, emissive: 0x3a2208, emissiveIntensity: 1.1 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.085, 8, 20), vMat);
  wheel.add(rim);
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.05, 6), vMat);
    sp.rotation.z = i * Math.PI / 4;
    wheel.add(sp);
  }
  g.add(wheel);
  const stub = cyl(0.11, 0.11, 0.55, 0, 0, -0.28, MAT.rust, g, 8);
  stub.rotation.x = Math.PI / 2;
  znAdd(g);
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
  g.add(hit);
  register(hit, {
    kind: 'valve', prompt: '[LMB] Yank the valve — Hook tip', range: 12, need: 'hook',
    use: function () {
      if (g.userData.done) return;
      g.userData.done = true;
      wheel.rotation.z = Math.PI * 1.5;
      SFX.clunk();
      addNoise(0.7, new THREE.Vector3(x, y, z));
      if (onPull) onPull(g);
    }
  });
  g.userData.wheel = wheel;
  g.userData.hit = hit;
  return g;
}

function buildFunhouse(zn, P) {
  const spawn = P(10, 12.6);
  zn.spawn = new THREE.Vector3(spawn.x, 1.7, spawn.z);
  const cells = floorCells(zn).sort(function () { return Math.random() - 0.5; });
  // crooked beams and hanging clown boards
  for (let i = 0; i < 12 && i < cells.length; i++) {
    const p = worldOf(cells[i][0], cells[i][1]);
    const beam = box(2.4, 0.22, 0.22, p.x, 3.7 + rnd(-0.35, 0.35), p.z, MAT.wood);
    beam.rotation.z = rnd(-0.3, 0.3);
    beam.rotation.y = rnd(0, 3.14);
  }
  for (let i = 0; i < 5 && i < cells.length; i++) {
    const p = worldOf(cells[i][0], cells[i][1]);
    signBoard(p.x, 2.9, p.z, rnd(0, 6.28), 1.3, 1.3, function (g2, w, h) {
      g2.fillStyle = '#14100c'; g2.fillRect(0, 0, w, h);
      g2.strokeStyle = '#c8a24a'; g2.lineWidth = 12;
      g2.beginPath(); g2.arc(w / 2, h / 2, w * 0.34, 0, 7); g2.stroke();
      g2.fillStyle = '#e8d9a8';
      g2.beginPath(); g2.arc(w * 0.35, h * 0.4, w * 0.06, 0, 7); g2.fill();
      g2.beginPath(); g2.arc(w * 0.65, h * 0.4, w * 0.06, 0, 7); g2.fill();
      g2.strokeStyle = '#b23621'; g2.lineWidth = 9;
      g2.beginPath(); g2.arc(w / 2, h * 0.52, w * 0.2, 0.25, Math.PI - 0.25); g2.stroke();
    });
  }
  lampPost(P(1.5, 1.5).x, P(1.5, 1.5).z, 0xff9a5c, 9, 10);
  lampPost(P(19.5, 13).x, P(19.5, 13).z, 0xff9a5c, 9, 10);
  lampPost(P(10, 7).x, P(10, 7).z, 0xffcf8a, 9, 11);

  // three fuses, hidden in the maze (only the ones still missing)
  const missing = Math.max(0, 3 - (S.flags.z3fuse || 0));
  const spots = pickSpots(zn, missing, 11, spawn.x, spawn.z);
  for (let i = 0; i < spots.length; i++) {
    (function (s) {
      makePickup(s.x, 1.15, s.z, 'Take a fuse', function () {
        S.flags.z3fuse = Math.min(3, (S.flags.z3fuse || 0) + 1);
        const n = S.flags.z3fuse;
        SFX.pickup();
        if (n >= 3) {
          setObjective('Three fuses. Fit them in the box by the gate.');
          say('TILLY: That is all of them. The box is by the door.', 5);
        } else {
          setObjective('Find the fuses (' + n + '/3).');
          toast('Fuse ' + n + ' of 3');
        }
      });
    })(spots[i]);
  }

  // fuse box by the exit
  const fb = P(10, 13.2);
  const boxG = new THREE.Group();
  boxG.position.set(fb.x, 1.35, fb.z);
  box(1.2, 1.4, 0.32, 0, 0, 0, MAT.metal, boxG);
  const slotMat = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, emissive: 0x120800, emissiveIntensity: 1 });
  const slots = [];
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 8), slotMat.clone());
    s.rotation.x = Math.PI / 2;
    s.position.set(-0.34 + i * 0.34, 0, 0.2);
    boxG.add(s); slots.push(s);
  }
  znAdd(boxG);
  const fbHit = box(1.7, 2.1, 0.9, 0, 0, 0.25, new THREE.MeshBasicMaterial({ visible: false }), boxG);
  register(fbHit, {
    kind: 'fusebox', prompt: '[E] Fit the fuses', range: 3.4,
    use: function () {
      const n = S.flags.z3fuse || 0;
      if (n >= 3) {
        for (let i = 0; i < slots.length; i++) { slots[i].material.emissive.setHex(0x2ee6ff); slots[i].material.emissiveIntensity = 2.4; }
        if (zn.gate) zn.gate.open();
        S.flags.z3fit = true;
        SFX.zap(); SFX.door();
        flashScreen('#7ef9ff', 0.3);
        setObjective('The funhouse gate is open.');
        say('TILLY: Good. Now the mirrors. Try not to look at yourself too long.', 6);
      } else {
        toast('You have ' + n + ' of 3 fuses');
      }
    }
  });
  zn.gate = makeGate(10, 14, 3, 1, 0);
  zn.gate.addCell('10,14');
  if (S.flags.z3fit) zn.gate.open();
  zn.exit = { x: P(10, 14).x, z: P(10, 14).z - 1.4, r: 1.8, to: 4, need: function () { return S.flags.z3fit === true; } };
}

function buildBoiler(zn, P) {
  const spawn = P(10, 12.6);
  zn.spawn = new THREE.Vector3(spawn.x, 1.7, spawn.z);
  // the drum
  cyl(1.8, 2.0, 4.8, 0, 2.4, -6, MAT.rust, null, 16);
  cyl(0.55, 0.55, 1.4, 0, 5.4, -6, MAT.metal, null, 10);
  const fire = pointLight(0, 1.2, -4.2, 0xff5a1a, 14, 16);
  zn.fire = fire;
  // pipe runs across the ceiling
  for (let i = 0; i < 5; i++) {
    const p = P(3 + i * 3.5, 2);
    const pipe = cyl(0.17, 0.17, 42, p.x, 4.0, 0, MAT.rust, null, 8);
    pipe.rotation.x = Math.PI / 2;
  }
  // gauges
  for (let i = 0; i < 3; i++) {
    const p = P(4 + i * 6, 1);
    box(1.1, 1.1, 0.2, p.x, 2.6, p.z + 1.5, MAT.metal);
  }
  // three valves on the far wall — out of reach, must be hooked
  zn.valves = [];
  const vy = 3.0, vz = -19.15;
  const vx = [-9, 0, 9];
  for (let i = 0; i < vx.length; i++) {
    (function (i) {
      const v = makeValve(vx[i], vy, vz, function () {
        S.flags.z6valves = (S.flags.z6valves || 0) + 1;
        const n = S.flags.z6valves;
        if (n >= 3) {
          if (zn.gate) zn.gate.open();
          setObjective('Pressure released. The gate is open.');
          say('TILLY: That is the boiler done. The pier is past that door.', 6);
          flashScreen('#ff8a3a', 0.3);
        } else {
          setObjective('Open the pressure valves (' + n + '/3).');
          toast('Valve ' + n + ' of 3');
        }
      });
      if ((S.flags.z6valves || 0) > i) { v.userData.done = true; v.userData.wheel.rotation.z = Math.PI * 1.5; }
      if (typeof glowSprite === 'function') glowSprite(vx[i], vy, vz + 0.3, 0xffa25a, 2.4, zn.group, 0.3);
      zn.valves.push(v);
    })(i);
  }
  zn.gate = makeGate(10, 14, 3, 1, 0);
  zn.gate.addCell('10,14');
  if ((S.flags.z6valves || 0) >= 3) zn.gate.open();
  zn.exit = { x: P(10, 14).x, z: P(10, 14).z - 1.4, r: 1.8, to: 7, need: function () { return (S.flags.z6valves || 0) >= 3; } };
  zn.update = function (dt) {
    if (zn.fire) zn.fire.intensity = 11 + Math.sin(S.t * 7) * 3 + Math.random() * 2;
  };
}
