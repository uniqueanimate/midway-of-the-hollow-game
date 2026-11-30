/* ============================================================
   MIDWAY OF THE HOLLOW  -  storage that survives bad browsers
   localStorage -> cookie -> memory, plus a clear warning
   ============================================================ */

var Store = {
  mode: 'local',
  mem: {},
  available: true,

  get(k) {
    try {
      const v = localStorage.getItem(k);
      if (v !== null) return v;
    } catch (e) { this.available = false; }
    try {
      const m = document.cookie.match(new RegExp('(^|; )' + k + '=([^;]*)'));
      if (m) { this.mode = 'cookie'; return decodeURIComponent(m[2]); }
    } catch (e) { }
    if (this.mem[k] !== undefined) return this.mem[k];
    return null;
  },
  set(k, v) {
    let ok = false;
    try { localStorage.setItem(k, v); ok = true; } catch (e) { this.available = false; }
    if (!ok) {
      try {
        document.cookie = k + '=' + encodeURIComponent(v) + ';path=/;max-age=31536000';
        this.mode = 'cookie';
        ok = document.cookie.indexOf(k + '=') >= 0;
      } catch (e) { }
    }
    this.mem[k] = v;
    return ok;
  },
  del(k) {
    try { localStorage.removeItem(k); } catch (e) { }
    try { document.cookie = k + '=;path=/;max-age=0'; } catch (e) { }
    delete this.mem[k];
  }
};

function storageWorks() {
  try {
    const k = '__mh_test__';
    localStorage.setItem(k, '1');
    const v = localStorage.getItem(k);
    localStorage.removeItem(k);
    return v === '1';
  } catch (e) { return false; }
}
function cookieWorks() {
  try {
    document.cookie = '__mh_c=1;path=/;max-age=60';
    const ok = document.cookie.indexOf('__mh_c=') >= 0;
    document.cookie = '__mh_c=;path=/;max-age=0';
    return ok;
  } catch (e) { return false; }
}

/* ---------------- replace the save layer ---------------- */
(function () {
  Save.read = function () {
    try {
      const raw = Store.get(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || d.v !== 1) return null;
      if (!(d.zone >= 1 && d.zone <= 7)) return null;
      if (typeof d.x !== 'number' || typeof d.z !== 'number') return null;
      return d;
    } catch (e) { return null; }
  };
  Save.write = function () {
    if (S.state !== 'play' || !S.zone) return;
    if (!(S.zoneId >= 1 && S.zoneId <= 7)) return;
    try {
      const d = {
        v: 1, zone: S.zoneId, flags: S.flags || {}, reach: !!S.reachReady,
        posters: S.postersFound || 0, catches: S.catches || 0, time: Math.round(S.runTime || 0),
        x: +player.pos.x.toFixed(2), z: +player.pos.z.toFixed(2),
        yaw: +player.yaw.toFixed(3), pitch: +player.pitch.toFixed(3),
        tip: player.tip, map: S.theme, diff: S.diff, ts: Date.now()
      };
      Store.set(SAVE_KEY, JSON.stringify(d));
      this.lastSig = this.sig();
      this.pulse();
    } catch (e) { }
  };
  Save.clear = function () { Store.del(SAVE_KEY); };
})();

/* ---------------- terms are remembered ---------------- */
var TERMS_KEY = 'mh_terms_v1';
function rememberTerms() { Store.set(TERMS_KEY, '1'); }
function termsAccepted() { return Store.get(TERMS_KEY) === '1'; }

(function () {
  const acc = document.getElementById('acceptBtn');
  if (acc) acc.addEventListener('click', rememberTerms);
  // skip the terms screen when they were already accepted on this device
  try {
    if (termsAccepted()) {
      const t = document.getElementById('terms');
      if (t) { t.classList.remove('show'); t.style.transition = 'none'; t.style.opacity = '0'; t.style.pointerEvents = 'none'; }
      if (typeof afterTerms === 'function') afterTerms();
      else if (typeof flow !== 'undefined') flow.show('menu');
    }
  } catch (e) {
    try { if (typeof flow !== 'undefined') flow.show('menu'); } catch (e2) { }
  }
  // safety net: if the rotation check ran too early, re-check once the layout settles
  setTimeout(function () { try { if (typeof checkOrientation === 'function') checkOrientation(); } catch (e) { } }, 700);
  setTimeout(function () { try { if (typeof checkOrientation === 'function') checkOrientation(); } catch (e) { } }, 1600);
  // and if nothing at all is on screen, force the menu up
  setTimeout(function () {
    try {
      const shown = ['terms', 'menu', 'resume'].some(function (k) {
        const el = document.getElementById(k);
        return el && el.style.opacity === '1';
      });
      const rot = document.getElementById('rotate');
      const rotating = rot && rot.classList.contains('on');
      if (!shown && !rotating && typeof flow !== 'undefined') flow.show('menu');
      const m = document.getElementById('menu');
      if (m && m.style.opacity === '1') m.scrollTop = 0;
    } catch (e) { }
  }, 1800);
})();

/* ---------------- warning when the browser refuses to save ---------------- */
(function () {
  const okLocal = storageWorks();
  const okCookie = cookieWorks();
  Store.available = okLocal || okCookie;
  Store.mode = okLocal ? 'local' : (okCookie ? 'cookie' : 'memory');
  if (Store.available) return;
  const el = document.getElementById('saveWarn');
  if (el) el.classList.add('on');
})();

window.__store = Store;
