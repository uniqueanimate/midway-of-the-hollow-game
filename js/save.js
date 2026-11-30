/* ============================================================
   MIDWAY OF THE HOLLOW  -  local save / continue
   ============================================================ */

const SAVE_KEY = 'midway_hollow_save_v1';
const ZONE_LABEL = { 1: 'The Turnstile', 2: 'The Midway', 3: 'The Funhouse', 4: 'The Hall of Mirrors', 5: 'The Big Top', 6: 'The Boiler Room', 7: 'The Pier' };

const Save = {
  lastSig: '', acc: 0, timer: 0, restore: null, ready: false,

  read() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || d.v !== 1) return null;
      if (!(d.zone >= 1 && d.zone <= 7)) return null;
      if (typeof d.x !== 'number' || typeof d.z !== 'number') return null;
      return d;
    } catch (e) { return null; }
  },
  write() {
    if (S.state !== 'play' || !S.zone) return;
    if (!(S.zoneId >= 1 && S.zoneId <= 7)) return;
    try {
      const d = {
        v: 1, zone: S.zoneId, flags: S.flags || {}, reach: !!S.reachReady,
        posters: S.postersFound || 0, catches: S.catches || 0, time: Math.round(S.runTime || 0),
        x: +player.pos.x.toFixed(2), z: +player.pos.z.toFixed(2),
        yaw: +player.yaw.toFixed(3), pitch: +player.pitch.toFixed(3),
        tip: player.tip, ts: Date.now()
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(d));
      this.lastSig = this.sig();
      this.pulse();
    } catch (e) { /* private mode / quota: play on without saving */ }
  },
  clear() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } },
  sig() { return JSON.stringify(S.flags) + '|' + S.reachReady + '|' + S.zoneId + '|' + (S.postersFound || 0); },

  pulse() {
    const el = document.getElementById('saveDot');
    if (!el) return;
    el.classList.add('on');
    clearTimeout(this._t);
    this._t = setTimeout(() => el.classList.remove('on'), 1400);
  },

  tick(dt) {
    // restore the saved position once the zone has finished building
    if (this.restore) {
      if (S.state === 'play' && S.zone && S.zoneId === this.restore.zone) {
        const rx = this.restore.x, rz = this.restore.z;
        if (typeof solidAt === 'function' && solidAt(rx, rz)) {
          player.pos.copy(S.zone.spawn);
        } else {
          player.pos.set(rx, 1.7, rz);
        }
        player.vel.set(0, 0, 0);
        player.yaw = this.restore.yaw || 0;
        player.pitch = this.restore.pitch || 0;
        this.restore = null;
        Save.write();
      }
    }
    if (S.state !== 'play') return;
    // instant save when progress actually changes
    this.acc += dt;
    if (this.acc > 0.5) {
      this.acc = 0;
      if (this.sig() !== this.lastSig) this.write();
    }
    // heartbeat save (position / time)
    this.timer += dt;
    if (this.timer > 5) { this.timer = 0; this.write(); }
  }
};

/* ---------------- resume screen ---------------- */
function fmtSaved(d) {
  const m = Math.floor((d.time || 0) / 60), s = (d.time || 0) % 60;
  const when = new Date(d.ts || Date.now());
  const day = when.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const clock = when.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  const found = Object.keys(d.flags || {}).filter(k => k.indexOf('z') === 0).length;
  let site = '';
  try { if (d.map && typeof THEMES !== 'undefined' && THEMES[d.map]) site = THEMES[d.map].label + ' · '; } catch (e) { }
  let zl = ZONE_LABEL[d.zone] || 'The Pier';
  try { if (typeof zoneLabelFor === 'function') zl = zoneLabelFor(d.zone, d.map); } catch (e) { }
  return 'CHAPTER I · ' + site + '<b>' + zl + '</b><br>' +
    'Played ' + m + ':' + String(s).padStart(2, '0') + ' · saved ' + day + ' at ' + clock +
    (d.catches ? ' · caught ' + d.catches + '×' : '');
}

function fillResume() {
  const d = Save.read();
  const el = document.getElementById('resumeInfo');
  if (el && d) el.innerHTML = fmtSaved(d);
}

function hideScreens() {
  ['terms', 'menu', 'resume'].forEach(k => {
    const el = document.getElementById(k);
    if (!el) return;
    el.style.transition = 'none';
    el.style.opacity = '0';
    el.style.pointerEvents = 'none';
  });
}

function continueGame() {
  const d = Save.read();
  if (!d) { flow.show('menu'); return; }
  hideScreens();
  SFX.init(); SFX.resume();
  S.state = 'play';
  S.paused = false;
  S.flags = d.flags || {};
  S.reachReady = !!d.reach;
  S.postersFound = d.posters || 0;
  S.catches = d.catches || 0;
  S.runTime = d.time || 0;
  player.tip = d.tip === 'spark' ? 'spark' : 'hook';
  if (typeof hudTip === 'function') hudTip();
  if (S.reachReady) {
    const rh = document.getElementById('reachHud');
    if (rh) rh.classList.add('on');
  }
  document.getElementById('hud').classList.add('on');
  document.getElementById('menu').classList.add('gone');
  Save.restore = { zone: d.zone, x: d.x, z: d.z, yaw: d.yaw, pitch: d.pitch };
  enterZone(d.zone);
  requestLock();
  SFX.setWind(0.09, 380);
  SFX.setMusic(1);
  setTimeout(() => say('TILLY: Back again. The pier kept your place.', 5), 2600);
}

function newGame() {
  Save.clear();
  hideScreens();
  startGame();
}

function wireSave() {
  const c = document.getElementById('contBtn');
  if (c) c.addEventListener('click', () => continueGame());
  const n = document.getElementById('newBtn');
  if (n) n.addEventListener('click', () => newGame());

  ['visibilitychange', 'pagehide', 'beforeunload'].forEach(ev => {
    window.addEventListener(ev, () => { if (S.state === 'play') Save.write(); });
  });
  // finishing the chapter clears the run
  const endBtn = document.getElementById('againBtn');
  if (endBtn) endBtn.addEventListener('click', () => Save.clear());
  const rst = document.getElementById('restartBtn');
  if (rst) rst.addEventListener('click', () => Save.clear());
}

/* ---------------- hook into the frame loop ---------------- */
let _saveLast = 0;
(function () {
  const orig = loop;
  loop = function (t) {
    orig(t);
    const raw = _saveLast ? Math.min(0.5, (t - _saveLast) / 1000) : 0.016;
    _saveLast = t;
    try { Save.tick(raw); } catch (e) { }
  };
})();

window.__save = Save;
window.__continue = continueGame;
window.__newGame = newGame;
wireSave();
