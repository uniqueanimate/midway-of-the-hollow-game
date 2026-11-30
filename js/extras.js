/* ============================================================
   MIDWAY OF THE HOLLOW  -  surface noise, throwables,
   challenge rules, per-site best records
   ============================================================ */

/* ---------------- 1. surface-based footstep noise ---------------- */
var SURFACE = {
  wood: { n: 1.35, s: 1.0, label: 'boards' },
  grate: { n: 1.6, s: 0.95, label: 'grate' },
  stone: { n: 1.0, s: 1.0, label: 'stone' },
  carpet: { n: 0.55, s: 0.92, label: 'carpet' }
};
function surfaceFor(theme, id) {
  if (theme === 'pier') return id === 6 ? 'grate' : 'wood';
  if (theme === 'metro') return (id === 3 || id === 6) ? 'grate' : 'stone';
  if (theme === 'house') return id === 6 ? 'stone' : 'carpet';
  return id === 6 ? 'grate' : 'stone';
}
S.surfNoise = 1;
S.surfSpeed = 1;
S.surface = 'stone';

/* ---------------- 2. throwable bolts ---------------- */
S.bolts = 2;
var bolt = { mesh: null, vel: new THREE.Vector3(), live: false, t: 0 };

function ensureBoltMesh() {
  if (bolt.mesh) return;
  bolt.mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xa9b0b6, metalness: 0.9, roughness: 0.3 })
  );
  bolt.mesh.visible = false;
  scene.add(bolt.mesh);
}
function boltHud() {
  const el = document.getElementById('boltHud');
  if (!el) return;
  const n = document.getElementById('boltCount');
  if (n) n.textContent = String(S.bolts);
  const tb = document.getElementById('tbThrow');
  if (tb) tb.textContent = S.bolts > 0 ? 'THROW ' + S.bolts : 'THROW';
  const show = S.bolts > 0 && ((typeof enemy !== 'undefined' && enemy && enemy.active) || S.showBoltsT > 0);
  el.classList.toggle('on', !!show);
}
function throwBolt() {
  if (S.state !== 'play' || player.hidden) return;
  if (S.bolts <= 0) { toast('No bolts left'); return; }
  ensureBoltMesh();
  S.bolts--;
  S.showBoltsT = 5;
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  bolt.mesh.position.copy(camera.position).addScaledVector(dir, 0.45);
  bolt.vel.copy(dir).multiplyScalar(14);
  bolt.vel.y += 2.6;
  bolt.mesh.visible = true;
  bolt.live = true;
  bolt.t = 0;
  SFX.burst(0.12, 900, 0.12, 1.2);
  boltHud();
}
function updateBolt(dt) {
  if (S.showBoltsT > 0) S.showBoltsT = Math.max(0, S.showBoltsT - dt);
  if (!bolt.live) return;
  bolt.t += dt;
  bolt.vel.y -= 16 * dt;
  bolt.mesh.position.addScaledVector(bolt.vel, dt);
  bolt.mesh.rotation.x += dt * 9;
  const p = bolt.mesh.position;
  const hitWall = S.zone && solidAt(p.x, p.z, 0.12);
  if (p.y <= 0.12 || bolt.t > 2.4 || hitWall) {
    if (p.y < 0.12) p.y = 0.12;
    bolt.live = false;
    SFX.burst(0.32, 1800, 0.22, 2.2);
    SFX.tone(880, 0.16, 'triangle', 0.06, 280);
    addNoise(1.0, p.clone());
    try { if (S.zone) glowSprite(p.x, p.y + 0.18, p.z, 0x9fe0ff, 1.8, S.zone.group, 0.65); } catch (e) { }
    setTimeout(function () { if (bolt.mesh) bolt.mesh.visible = false; }, 700);
  }
}

/* ---------------- 3. challenge rules ---------------- */
var MODS = {
  none: { label: 'NONE', lamp: true, quiet: false, hides: true, desc: 'Standard run.' },
  nolamp: { label: 'NO LAMP', lamp: false, quiet: false, hides: true, desc: 'Your wrist lamp stays dead the whole way.' },
  quiet: { label: 'QUIET FEET', lamp: true, quiet: true, hides: true, desc: 'Everything you do is 45% louder.' },
  nohide: { label: 'NO HIDING', lamp: true, quiet: false, hides: false, desc: 'Lockers are sealed. Run or be caught.' }
};
if (!S.mod) S.mod = 'none';
function modNow() { return MODS[S.mod] || MODS.none; }

/* ---------------- 4. per-site best records ---------------- */
var STATS_KEY = 'hollow_best_v1';
function loadBest() {
  try {
    const raw = (typeof Store !== 'undefined') ? Store.get(STATS_KEY) : localStorage.getItem(STATS_KEY);
    return JSON.parse(raw || '{}') || {};
  } catch (e) { return {}; }
}
function saveBest(all) {
  try {
    const v = JSON.stringify(all);
    if (typeof Store !== 'undefined') Store.set(STATS_KEY, v); else localStorage.setItem(STATS_KEY, v);
  } catch (e) { }
}
function fmtSec(s) {
  const m = Math.floor(s / 60), x = Math.round(s % 60);
  return m + ':' + String(x).padStart(2, '0');
}
function renderBest() {
  const el = document.getElementById('bestLine');
  if (!el) return;
  const b = loadBest()[S.theme];
  if (!b) { el.textContent = 'BEST ON THIS SITE · no run yet'; return; }
  el.innerHTML = 'BEST HERE · <b>' + fmtSec(b.fastest) + '</b> · quietest ' + b.quietest +
    '% · fewest hides ' + b.fewestHides + (b.runs > 1 ? ' · ' + b.runs + ' runs' : '');
}
function recordRun() {
  const all = loadBest();
  const k = S.theme;
  const prev = all[k] || {};
  const run = {
    t: Math.round(S.runTime), n: Math.round((S.peakNoise || 0) * 100),
    h: S.hidesUsed || 0, diff: S.diff, mod: S.mod, ts: Date.now()
  };
  all[k] = {
    fastest: Math.min(prev.fastest || 1e9, run.t),
    quietest: Math.min(prev.quietest === undefined ? 101 : prev.quietest, run.n),
    fewestHides: Math.min(prev.fewestHides === undefined ? 999 : prev.fewestHides, run.h),
    runs: (prev.runs || 0) + 1,
    lastDiff: run.diff, lastMod: run.mod, lastTs: run.ts
  };
  saveBest(all);
  renderBest();
  return all[k];
}

/* ---------------- wire it all in ---------------- */
(function () {
  // surface + per-zone bolt refill
  const _bz = buildZone;
  buildZone = function (id) {
    const zn = _bz(id);
    try {
      const key = surfaceFor(S.theme, id);
      const s = SURFACE[key] || SURFACE.stone;
      S.surface = key;
      S.surfNoise = s.n * (modNow().quiet ? 1.45 : 1);
      S.surfSpeed = s.s;
    } catch (e) { }
    return zn;
  };
  const _enter = enterZone;
  enterZone = function (id) {
    S.bolts = Math.min(3, (S.bolts || 0) + 1);
    S.showBoltsT = 6;
    _enter(id);
    // write a checkpoint as soon as the new room is standing, whatever the frame rate
    setTimeout(function () { try { Save.write(); } catch (e) { } }, 1600);
  };
  const _start = startGame;
  startGame = function () {
    S.bolts = 2; S.peakNoise = 0; S.hidesUsed = 0; S.showBoltsT = 6;
    S.surfNoise = 1; S.surfSpeed = 1;
    _start();
    setTimeout(function () { try { Save.write(); } catch (e) { } }, 1800);
    try {
      if (!modNow().lamp) { S.lampOn = false; flashlight.intensity = 0; }
      else { S.lampOn = true; flashlight.intensity = 460; }
      renderBest();
    } catch (e) { }
  };
  // lamp lock for the NO LAMP rule
  const _lamp = toggleLamp;
  toggleLamp = function () {
    if (!modNow().lamp) { toast('No lamp on this run'); return; }
    _lamp();
  };
  // no hiding rule
  const _locker = enterLocker;
  enterLocker = function (g) {
    if (!modNow().hides) { toast('The lockers are sealed on this run'); return; }
    S.hidesUsed = (S.hidesUsed || 0) + 1;
    _locker(g);
  };
  // record the run when the chapter is finished
  const _fin = finishGame;
  finishGame = function () {
    _fin();
    try {
      const b = recordRun();
      const el = document.getElementById('endStats');
      if (el && b) el.innerHTML += '<br>BEST ON THIS SITE · <b>' + fmtSec(b.fastest) + '</b> · quietest ' + b.quietest + '%';
    } catch (e) { }
  };
  // keys + frame work
  window.addEventListener('keydown', function (e) {
    if (e.key === 'g' || e.key === 'G') { if (S.state === 'play') throwBolt(); }
  });
  let last = 0;
  const _loop = loop;
  loop = function (t) {
    _loop(t);
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
    last = t;
    try {
      if (S.state === 'play') {
        updateBolt(dt);
        S.peakNoise = Math.max(S.peakNoise || 0, player.noise || 0);
        boltHud();
      }
    } catch (e) { }
  };
})();

/* ---------------- menu wiring ---------------- */
function syncModChips() {
  document.querySelectorAll('#modChips .chip').forEach(function (b) {
    b.classList.toggle('on', b.getAttribute('data-mod') === S.mod);
  });
  const d = document.getElementById('modDesc');
  if (d) d.textContent = modNow().desc;
}
function wireExtras() {
  document.querySelectorAll('#modChips .chip').forEach(function (b) {
    b.addEventListener('click', function () {
      S.mod = b.getAttribute('data-mod');
      syncModChips();
      SFX.init(); SFX.resume(); SFX.tone(460, 0.07, 'square', 0.05);
    });
  });
  document.querySelectorAll('#mapChips .chip').forEach(function (b) {
    b.addEventListener('click', function () { setTimeout(renderBest, 30); });
  });
  const tb = document.getElementById('tbThrow');
  if (tb) tb.addEventListener('click', function (e) { e.stopPropagation(); throwBolt(); });
  syncModChips();
  renderBest();
}
wireExtras();

window.__throwBolt = throwBolt;
window.__best = loadBest;
window.__record = recordRun;

/* ---------------- how to play panel ---------------- */
var howPrevPaused = false;
function openHow() {
  howPrevPaused = !!S.paused;
  S.paused = true;
  const el = document.getElementById('howto');
  if (el) { el.classList.add('on'); el.scrollTop = 0; const box = el.querySelector('.howBox'); if (box) box.scrollTop = 0; }
}
function closeHow() {
  const el = document.getElementById('howto');
  if (el) el.classList.remove('on');
  S.paused = howPrevPaused;
}
(function () {
  ['howBtn', 'howBtn2'].forEach(function (id) {
    const b = document.getElementById(id);
    if (b) b.addEventListener('click', function (e) { e.stopPropagation(); openHow(); });
  });
  const c = document.getElementById('howClose');
  if (c) c.addEventListener('click', function () { closeHow(); });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      const el = document.getElementById('howto');
      if (el && el.classList.contains('on')) closeHow();
    }
  });
})();
window.__openHow = openHow;
window.__closeHow = closeHow;
