/* ============================================================
   MIDWAY OF THE HOLLOW  -  tension systems
   stamina · hiding spots · breath · proximity dread · scares · rank
   ============================================================ */

/* ---------------- crackle: the "radio static" of this game ---------------- */
SFX.startCrackle = function () {
  if (!this.ready || this.crackle || this.muted) return;
  try {
    const c = this.ctx;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.9;
    const g = c.createGain(); g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(this.master); s.start();
    this.crackle = g;
  } catch (e) { }
};
SFX.setCrackle = function (v) {
  if (!this.crackle) { this.startCrackle(); if (!this.crackle) return; }
  try { this.crackle.gain.setTargetAtTime(clamp(v, 0, 1) * 0.14, this.ctx.currentTime, 0.18); } catch (e) { }
};

/* ---------------- stamina ---------------- */
if (player.stam === undefined) player.stam = 1;
function updateStamina(dt) {
  const p = player;
  const hs = Math.hypot(p.vel.x, p.vel.z);
  if (p.sprint && hs > 0.8 && !p.hidden) p.stam = Math.max(0, p.stam - dt * 0.185 * (S.diffStam || 1));
  else p.stam = Math.min(1, p.stam + dt * (hs > 0.8 ? 0.075 : 0.16));
  if (p.stam <= 0.001 && p.sprint) {
    if (!p._gasp) { p._gasp = true; SFX.burst(0.7, 500, 0.16, 0.7); toast('Out of breath — walk'); }
  } else if (p.stam > 0.25) p._gasp = false;
  const bar = document.getElementById('stamBar');
  if (bar) {
    bar.style.width = Math.round(p.stam * 100) + '%';
    bar.style.background = p.stam < 0.25 ? 'linear-gradient(90deg,#7a1f12,#e04a2a)' : 'linear-gradient(90deg,#5a4a1c,#e0c05a)';
  }
  const row = document.getElementById('stamRow');
  if (row) row.style.opacity = p.stam < 0.97 ? '1' : '0';
  if (S.tipHintT > 0) S.tipHintT = Math.max(0, S.tipHintT - dt);
}

/* ---------------- hiding spots ---------------- */
function makeLocker(x, z, ry) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry || 0;
  box(0.98, 2.15, 0.66, 0, 1.07, 0, MAT.metal, g);
  box(0.9, 2.0, 0.05, 0, 1.07, 0.35, MAT.rust, g);
  box(0.05, 0.05, 0.05, 0, 1.55, 0.4, MAT.brass, g);
  for (let i = 0; i < 5; i++) box(0.86, 0.02, 0.02, 0, 0.35 + i * 0.34, 0.38, MAT.dark, g);
  znAdd(g);
  const hit = box(1.3, 2.4, 1.2, 0, 1.1, 0.15, new THREE.MeshBasicMaterial({ visible: false }), g);
  register(hit, {
    kind: 'locker', prompt: '[E] Hide inside', range: 2.8,
    use: function () { enterLocker(g); }
  });
  return g;
}

function enterLocker(g) {
  if (player.hidden) return;
  const ry = g.rotation.y;
  player.hidden = {
    g: g, x: g.position.x, z: g.position.z, ry: ry,
    baseYaw: ry + Math.PI, breath: 1, susp: 0, hold: false, t: 0
  };
  player.vel.set(0, 0, 0);
  player.yaw = ry + Math.PI;
  player.pitch = 0;
  SFX.door();
  addNoise(0.35, new THREE.Vector3(g.position.x, 1, g.position.z));
  const h = document.getElementById('hideHud');
  if (h) h.classList.add('on');
  say('Hold [SPACE] to hold your breath. [E] to step out.', 4);
}
function exitLocker(force) {
  if (!player.hidden) return;
  const h = player.hidden;
  player.hidden = null;
  const hEl = document.getElementById('hideHud');
  if (hEl) hEl.classList.remove('on');
  const ox = Math.sin(h.ry) * 1.05, oz = Math.cos(h.ry) * 1.05;
  let nx = h.x + ox, nz = h.z + oz;
  if (solidAt(nx, nz)) { nx = h.x; nz = h.z; }
  player.pos.set(nx, 1.7, nz);
  if (!force) SFX.door();
}
function updateHidden(dt) {
  const h = player.hidden;
  h.t += dt;
  player.yaw = clamp(player.yaw, h.baseYaw - 0.75, h.baseYaw + 0.75);
  player.pitch = clamp(player.pitch, -0.55, 0.55);
  camera.position.set(h.x, 1.5, h.z);
  camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  h.hold = !!keys[' '];
  if (h.hold) h.breath = Math.max(0, h.breath - dt * 0.2);
  else h.breath = Math.min(1, h.breath + dt * 0.16);
  if (h.breath <= 0 && h.hold) {
    h.hold = false;
    addNoise(0.85, new THREE.Vector3(h.x, 1, h.z));
    SFX.burst(0.8, 700, 0.2, 0.9);
    toast('You gasp for air');
  }
  const bb = document.getElementById('breathBar');
  if (bb) bb.style.width = Math.round(h.breath * 100) + '%';
  const sb = document.getElementById('suspBar');
  if (sb) sb.style.width = Math.round(h.susp * 100) + '%';
}
function updateHiddenThreat(dt, dist) {
  const h = player.hidden;
  if (!h) return;
  if (dist < 3.4) {
    const speed = (h.hold ? 0.1 : 0.55) * (S.diffSusp || 1);
    h.susp = Math.min(1, h.susp + dt * speed);
    if (Math.random() < dt * 3) SFX.burst(0.2, 1400, 0.05, 2);
  } else {
    h.susp = Math.max(0, h.susp - dt * 0.35);
  }
  if (h.susp >= 1 && S.state === 'play') {
    exitLocker(true);
    catchPlayer();
  }
}

/* ---------------- where to put the lockers ---------------- */
function addLockers(zn, id) {
  if (id < 3) return;
  const cells = [];
  for (let z = 1; z < zn.h - 1; z++) {
    for (let x = 1; x < zn.w - 1; x++) {
      if (zn.grid[z][x] !== '.') continue;
      let wall = null;
      if (zn.grid[z - 1][x] === '#') wall = [0, -1];
      else if (zn.grid[z + 1][x] === '#') wall = [0, 1];
      else if (zn.grid[z][x - 1] === '#') wall = [-1, 0];
      else if (zn.grid[z][x + 1] === '#') wall = [1, 0];
      if (wall) cells.push({ x: x, z: z, w: wall });
    }
  }
  cells.sort(function () { return Math.random() - 0.5; });
  const count = id === 7 ? 2 : 3;
  for (let i = 0; i < Math.min(count, cells.length); i++) {
    const c = cells[i];
    const p = worldOf(c.x, c.z);
    const off = 1.05;
    const lx = p.x - c.w[0] * off, lz = p.z - c.w[1] * off;
    const ry = Math.atan2(c.w[0], c.w[1]);
    makeLocker(lx, lz, ry);
  }
}

/* ---------------- scripted scares ---------------- */
const SCARES = {};
function scareOnEnter(id) {
  if (id === 3 && !S.flags.scare3) {
    S.flags.scare3 = true;
    setTimeout(function () {
      SFX.stinger();
      flashScreen('#ff2a1a', 0.22);
      player.shake = 0.9;
      say('TILLY: It knows you are in here.', 4);
    }, 5200);
  }
  if (id === 6 && !S.flags.scare6) {
    S.flags.scare6 = true;
    setTimeout(function () {
      SFX.burst(1.4, 160, 0.32, 0.5);
      SFX.tone(60, 2.4, 'sine', 0.12, 34);
      flashScreen('#ff6a2a', 0.18);
      player.shake = 1.1;
      say('TILLY: Something moved behind the drum. Do not go and look.', 5);
    }, 4600);
  }
  if (id === 7 && !S.flags.scare7) {
    S.flags.scare7 = true;
    setTimeout(function () {
      SFX.stinger();
      flashScreen('#ff2a1a', 0.3);
      player.shake = 1.3;
    }, 3200);
  }
}

/* ---------------- proximity dread ---------------- */
function updateDread(dt) {
  const el = document.getElementById('dread');
  const d = (S.enemyDist === undefined) ? 99 : S.enemyDist;
  const active = (typeof enemy !== 'undefined') && enemy.active && !player.hidden;
  let v = active ? clamp(1 - d / 16, 0, 1) : 0;
  if (player.hidden) v = clamp(player.hidden.susp, 0, 1) * 0.85;
  S.dread = (S.dread === undefined ? 0 : S.dread) + (v - (S.dread || 0)) * Math.min(1, dt * 3);
  if (el) el.style.opacity = (S.dread * 0.75).toFixed(3);
  try { SFX.setCrackle(v * 0.9); } catch (e) { }
}

/* ---------------- end rank ---------------- */
function rankOf() {
  const t = S.runTime, c = S.catches;
  if (t < 720 && c === 0) return { r: 'S', txt: 'The pier never heard you.' };
  if (t < 1080 && c <= 1) return { r: 'A', txt: 'You kept your head down.' };
  if (t < 1500 && c <= 3) return { r: 'B', txt: 'It heard you. You ran anyway.' };
  return { r: 'C', txt: 'It knows your footsteps now.' };
}

/* ---------------- hook into the game ---------------- */
(function () {
  // lockers + scares on every zone build
  const _bz = buildZone;
  buildZone = function (id) {
    const zn = _bz(id);
    try { addLockers(zn, id); } catch (e) { }
    return zn;
  };
  const _ozs = onZoneStart;
  onZoneStart = function (id) {
    _ozs(id);
    try { scareOnEnter(id); } catch (e) { }
  };
  // clearing the hide state on death / zone change
  const _catch = catchPlayer;
  catchPlayer = function () {
    if (player.hidden) exitLocker(true);
    _catch();
  };
  const _enter = enterZone;
  enterZone = function (id) {
    if (player.hidden) exitLocker(true);
    _enter(id);
  };
  // E steps out of the locker
  window.addEventListener('keydown', function (e) {
    if (player.hidden && (e.key === 'e' || e.key === 'E' || e.key === 'Escape')) {
      if (e.key !== 'Escape') exitLocker();
    }
  });
  // rank on the end screen
  const _finish = finishGame;
  finishGame = function () {
    _finish();
    try {
      const r = rankOf();
      const el = document.getElementById('endStats');
      if (el) el.innerHTML = el.textContent + '<br><span class="rank">RANK ' + r.r + '</span> — ' + r.txt;
    } catch (e) { }
  };
  // per frame
  let last = 0;
  const _loop = loop;
  loop = function (t) {
    _loop(t);
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
    last = t;
    try {
      if (S.state === 'play') { updateStamina(dt); updateDread(dt); }
    } catch (e) { }
  };
})();

if (player.stam === undefined) player.stam = 1;
window.__keys = keys;
window.__exitLocker = exitLocker;
window.__rank = rankOf;
