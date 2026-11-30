/* ============================================================
   MIDWAY OF THE HOLLOW  -  sites (maps), themes, difficulty
   ============================================================ */

var THEMES = {
  pier: {
    id: 'pier', label: "GRIMSBY'S PIER", tag: 'seaside carnival · 1987',
    wall: null, floor: null, ceiling: null,
    fog: null, fogColor: null,
    names: ['I — The Turnstile', 'II — The Midway', 'III — The Funhouse', 'IV — The Hall of Mirrors', 'V — The Big Top', 'VI — The Boiler Room', 'VII — The Pier'],
    pre: "GRIMSBY'S PLEASURE PIER · EST. 1911 · CLOSED AFTER THE FIRE",
    enter: 'ENTER THE PIER',
    blurb: "The pier has been shut for thirty-eight years. Last week a letter arrived in your old toolbox, in your old handwriting, telling you to come back and switch the lights off.<br><br>Something down there is still playing the organ. It stops when you stop moving.",
    props: ['crate', 'barrel', 'bench', 'sign']
  },
  metro: {
    id: 'metro', label: 'METRO · VASHTI CENTRAL', tag: 'underground · line 9',
    wall: 'tile', floor: 'tile', ceiling: 'dark',
    fog: 0.058, fogColor: 0x05080c,
    names: ['I — Ticket Hall', 'II — Northbound Platform', 'III — Service Tunnels', 'IV — Signal Room', 'V — The Interchange', 'VI — Pump Room', 'VII — The Last Train'],
    pre: 'METRO LINE 9 · VASHTI CENTRAL · CLOSED 2009',
    enter: 'DESCEND TO LINE 9',
    blurb: "Line 9 was sealed after the Vashti Central collapse. The trains still run at night — empty, on time, doors opening for nobody.<br><br>Your old staff card still works. It should not.",
    props: ['bench', 'tvm', 'pillar', 'bin']
  },
  house: {
    id: 'house', label: 'THE MARROW HOUSE', tag: 'suburb of Halloway · 41 Ash Row',
    wall: 'canvas', floor: 'wood', ceiling: 'dark',
    fog: 0.06, fogColor: 0x08060a,
    names: ['I — The Porch', 'II — Front Room', 'III — The Nursery', 'IV — The Corridor', 'V — The Attic', 'VI — The Cellar', 'VII — The Garden Gate'],
    pre: '41 ASH ROW · HALLOWAY · EMPTY SINCE 1994',
    enter: 'ENTER THE HOUSE',
    blurb: "41 Ash Row has stood empty since the family left. The agent says the keys are still in the porch, under the pot.<br><br>The agent has not been seen since Tuesday. The lights are on.",
    props: ['bed', 'table', 'frame', 'lamp']
  },
  city: {
    id: 'city', label: 'NEW KESTREL', tag: 'downtown · after the evacuation',
    wall: 'brick', floor: 'tile', ceiling: 'dark',
    fog: 0.042, fogColor: 0x06080c,
    names: ['I — The Checkpoint', 'II — Kestrel Street', 'III — The Arcade', 'IV — Glass Alley', 'V — The Plaza', 'VI — The Underpass', 'VII — The Bridge'],
    pre: 'NEW KESTREL · EVACUATED IN ONE NIGHT · BARRICADES STANDING',
    enter: 'ENTER THE CITY',
    blurb: "New Kestrel was emptied in a single night. The barricades are still up, the street lights still on a timer.<br><br>Something walks these blocks on a schedule, and it keeps very good time.",
    props: ['lamp', 'car', 'bin', 'sign']
  }
};

var DIFFS = {
  easy: { label: 'EASY', speed: 0.82, hear: 0.68, stam: 0.65, susp: 0.65, desc: 'It is slow, and it forgets quickly.' },
  normal: { label: 'NORMAL', speed: 1.0, hear: 1.0, stam: 1.0, susp: 1.0, desc: 'The way it was meant to be played.' },
  hard: { label: 'NIGHTMARE', speed: 1.22, hear: 1.4, stam: 1.35, susp: 1.4, desc: 'It hears your breathing through walls.' }
};

if (!S.theme) S.theme = 'pier';
if (!S.diff) S.diff = 'normal';

function themeNow() { return THEMES[S.theme] || THEMES.pier; }
function diffNow() { return DIFFS[S.diff] || DIFFS.normal; }

function applyDiff() {
  const d = diffNow();
  S.diffSpeed = d.speed;
  S.diffHear = d.hear;
  S.diffStam = d.stam;
  S.diffSusp = d.susp;
  const el = document.getElementById('diffDesc');
  if (el) el.textContent = d.desc;
}
function zoneLabelFor(zone, map) {
  const t = THEMES[map] || themeNow();
  const n = t.names[zone - 1] || '';
  return n.replace(/^[IVX]+ — /, '');
}

/* ---------------- theme props ---------------- */
function propAt(kind, x, z, zn) {
  const M = MAT;
  if (kind === 'crate') { crate(x, z); }
  else if (kind === 'barrel') { barrel(x, z); }
  else if (kind === 'bench') { bench(x, z, rnd(0, 6.28)); }
  else if (kind === 'bin') {
    cyl(0.26, 0.3, 0.85, x, 0.43, z, M.metal, null, 10);
  } else if (kind === 'pillar') {
    cyl(0.28, 0.3, 4.2, x, 2.1, z, M.tile, null, 10);
  } else if (kind === 'tvm') {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    box(0.7, 1.6, 0.5, 0, 0.8, 0, M.metal, g);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), new THREE.MeshBasicMaterial({ color: 0x2a5a6a }));
    scr.position.set(0, 1.25, 0.26); g.add(scr);
    zn.group.add(g);
  } else if (kind === 'bed') {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rnd(0, 6.28);
    box(1.5, 0.35, 2.2, 0, 0.3, 0, M.wood, g);
    box(1.4, 0.2, 2.0, 0, 0.55, 0, M.canvasM, g);
    box(1.5, 0.7, 0.12, 0, 0.75, -1.05, M.wood, g);
    zn.group.add(g);
  } else if (kind === 'table') {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    box(1.5, 0.1, 0.9, 0, 0.78, 0, M.wood, g);
    [[-0.62, -0.36], [0.62, -0.36], [-0.62, 0.36], [0.62, 0.36]].forEach(function (o) {
      box(0.1, 0.78, 0.1, o[0], 0.39, o[1], M.wood, g);
    });
    zn.group.add(g);
  } else if (kind === 'frame') {
    signBoard(x, 2.2, z, rnd(0, 6.28), 1.0, 0.75, function (g2, w, h) {
      g2.fillStyle = '#3a2a1e'; g2.fillRect(0, 0, w, h);
      g2.fillStyle = '#1b1410'; g2.fillRect(30, 22, w - 60, h - 44);
      g2.strokeStyle = '#8a6a3a'; g2.lineWidth = 8; g2.strokeRect(16, 10, w - 32, h - 20);
    });
  } else if (kind === 'lamp') {
    lampPost(x, z, 0xffcf8a, 9, 12);
  } else if (kind === 'car') {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.round(rnd(0, 1)) * Math.PI / 2;
    box(1.8, 0.7, 4.0, 0, 0.55, 0, M.metal, g);
    box(1.6, 0.6, 1.8, 0, 1.15, -0.2, M.dark, g);
    zn.group.add(g);
  } else if (kind === 'sign') {
    signBoard(x, 2.4, z, rnd(0, 6.28), 1.8, 0.9, function (g2, w, h) {
      g2.fillStyle = '#0b0d12'; g2.fillRect(0, 0, w, h);
      g2.fillStyle = '#e04a2a'; g2.font = 'bold 60px Georgia'; g2.textAlign = 'center';
      g2.fillText('NO ENTRY', w / 2, h * 0.62, w - 40);
    });
  }
}

function decorateTheme(zn, id) {
  const t = themeNow();
  if (t.id === 'pier') return;
  const cells = [];
  for (let z = 2; z < zn.h - 2; z++) {
    for (let x = 2; x < zn.w - 2; x++) if (zn.grid[z][x] === '.') cells.push([x, z]);
  }
  cells.sort(function () { return Math.random() - 0.5; });
  const n = Math.min(7, cells.length);
  for (let i = 0; i < n; i++) {
    const p = worldOf(cells[i][0], cells[i][1]);
    if (d2(p.x, p.z, player.pos.x, player.pos.z) < 9) continue;
    const kind = t.props[i % t.props.length];
    try { propAt(kind, p.x, p.z, zn); } catch (e) { }
  }
  // a couple of theme lights so the room reads
  try {
    if (t.id === 'metro') {
      for (let i = 0; i < 3; i++) {
        const p = worldOf(4 + i * 6, 4);
        box(1.6, 0.1, 0.3, p.x, 4.3, p.z, MAT.bulb);
        pointLight(p.x, 4.1, p.z, 0xbfd8e8, 8, 11);
      }
    }
    if (t.id === 'city') {
      for (let i = 0; i < 3; i++) {
        const p = worldOf(4 + i * 6, 9);
        lampPost(p.x, p.z, 0xffb066, 10, 14);
      }
    }
    if (t.id === 'house') {
      for (let i = 0; i < 3; i++) {
        const p = worldOf(4 + i * 6, 6);
        pointLight(p.x, 3.2, p.z, 0xffb070, 9, 10);
      }
    }
  } catch (e) { }
}

/* ---------------- hook into the world ---------------- */
(function () {
  const _bz = buildZone;
  buildZone = function (id) {
    const zn = _bz(id);
    try {
      const t = themeNow();
      zn.name = t.names[id - 1] || zn.name;
      decorateTheme(zn, id);
      if (t.fogColor) {
        scene.fog.color.setHex(t.fogColor);
        scene.background = scene.fog.color;
      }
      if (t.fog) scene.fog.density = t.fog;
      if (typeof sky !== 'undefined' && sky) sky.visible = (t.id === 'pier' || t.id === 'city') && (id === 2 || id === 7);
    } catch (e) { }
    return zn;
  };
  // difficulty on enemy speeds
  const _setup = setupEnemyForZone;
  setupEnemyForZone = function (id, zn) {
    _setup(id, zn);
    try {
      const d = diffNow();
      enemy.speed *= d.speed;
      enemy.chaseSpeed *= d.speed;
    } catch (e) { }
  };
  // save which site + difficulty
  const _write = Save.write;
  Save.write = function () {
    try { S._site = S.theme; S._diff = S.diff; } catch (e) { }
    _write.call(this);
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        d.map = S.theme; d.diff = S.diff;
        localStorage.setItem(SAVE_KEY, JSON.stringify(d));
      }
    } catch (e) { }
  };
  const _cont = continueGame;
  continueGame = function () {
    try {
      const d = Save.read();
      if (d && d.map && THEMES[d.map]) S.theme = d.map;
      if (d && d.diff && DIFFS[d.diff]) S.diff = d.diff;
      applyDiff();
      syncChips();
    } catch (e) { }
    _cont();
  };
})();

/* ---------------- the select UI ---------------- */
function syncChips() {
  document.querySelectorAll('#mapChips .chip').forEach(function (b) {
    b.classList.toggle('on', b.getAttribute('data-map') === S.theme);
  });
  document.querySelectorAll('#diffChips .chip').forEach(function (b) {
    b.classList.toggle('on', b.getAttribute('data-diff') === S.diff);
  });
  const t = themeNow();
  const tag = document.getElementById('siteTag');
  if (tag) tag.textContent = t.tag;
  const pre = document.getElementById('sitePre');
  if (pre && t.pre) pre.textContent = t.pre;
  const bl = document.getElementById('siteBlurb');
  if (bl && t.blurb) bl.innerHTML = t.blurb;
  const sb = document.getElementById('startBtn');
  if (sb && t.enter) sb.textContent = t.enter;
}
function wireSiteUI() {
  document.querySelectorAll('#mapChips .chip').forEach(function (b) {
    b.addEventListener('click', function () {
      S.theme = b.getAttribute('data-map');
      SFX.init(); SFX.resume();
      SFX.tone(520, 0.07, 'square', 0.05);
      syncChips();
    });
  });
  document.querySelectorAll('#diffChips .chip').forEach(function (b) {
    b.addEventListener('click', function () {
      S.diff = b.getAttribute('data-diff');
      applyDiff();
      syncChips();
      SFX.tone(420, 0.07, 'square', 0.05);
    });
  });
  applyDiff();
  syncChips();
}
wireSiteUI();
window.__theme = themeNow;
window.__setSite = function (m, d) { if (THEMES[m]) S.theme = m; if (DIFFS[d]) S.diff = d; applyDiff(); syncChips(); };
