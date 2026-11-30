/* ============================================================
   MIDWAY OF THE HOLLOW  -  automatic fullscreen
   ============================================================ */

const FS = {
  isOn() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
  },
  can() {
    const el = document.documentElement;
    return !!(el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen);
  },
  enter() {
    const el = document.documentElement;
    if (!this.can()) {
      if (typeof toast === 'function') toast('Fullscreen not supported here — use your browser menu');
      return;
    }
    if (this.isOn()) return;
    try {
      const req = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
      const p = req.call(el, { navigationUI: 'hide' });
      if (p && p.catch) p.catch(function () { });
    } catch (e) { /* blocked by the browser: ignore */ }
    // try to lock to landscape once we are fullscreen (Android Chrome)
    setTimeout(function () {
      try {
        if (screen.orientation && screen.orientation.lock) {
          const q = screen.orientation.lock('landscape');
          if (q && q.catch) q.catch(function () { });
        }
      } catch (e) { }
    }, 120);
  },
  exit() {
    try {
      const ex = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
      if (ex && this.isOn()) ex.call(document);
    } catch (e) { }
  },
  toggle() { this.isOn() ? this.exit() : this.enter(); }
};

function afterFullscreenChange() {
  try { if (typeof onResize === 'function') onResize(); } catch (e) { }
  setTimeout(function () {
    try { if (typeof onResize === 'function') onResize(); } catch (e) { }
    try { if (typeof checkOrientation === 'function') checkOrientation(); } catch (e) { }
  }, 320);
  const btn = document.getElementById('fsBtn');
  if (btn) btn.textContent = FS.isOn() ? '⤡' : '⛶';
}

function wireFullscreen() {
  const acc = document.getElementById('acceptBtn');
  if (acc) acc.addEventListener('click', function () { FS.enter(); });
  const start = document.getElementById('startBtn');
  if (start) start.addEventListener('click', function () { if (!FS.isOn()) FS.enter(); });
  const b1 = document.getElementById('fsBtn');
  if (b1) b1.addEventListener('click', function (e) { e.stopPropagation(); FS.toggle(); });
  const b2 = document.getElementById('fsBtn2');
  if (b2) b2.addEventListener('click', function (e) { e.stopPropagation(); FS.toggle(); });

  ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'msfullscreenchange'].forEach(function (ev) {
    document.addEventListener(ev, afterFullscreenChange);
  });
  // fullscreen state changes keep the canvas and orientation in sync
  const btn = document.getElementById('fsBtn');
  if (btn) btn.textContent = FS.isOn() ? '⤡' : '⛶';
}
wireFullscreen();
