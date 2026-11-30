/* ============================================================
   MIDWAY OF THE HOLLOW  -  core engine
   ============================================================ */
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(rnd(a, b + 1));
const d2 = (x1, z1, x2, z2) => { const a = x1 - x2, b = z1 - z2; return a * a + b * b; };
const d3 = (x1, y1, z1, x2, y2, z2) => Math.sqrt((x1 - x2) ** 2 + (y1 - y2) ** 2 + (z1 - z2) ** 2);
const angLerp = (a, b, t) => { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };

/* ---------------- audio (fully procedural, no assets) ---------------- */
const SFX = {
  ready: false, muted: false, ctx: null, master: null, windGain: null, musicGain: null, beatT: 0, beat: 0,
  init() {
    if (this.ready || this.failed) return;
    if (location.search.indexOf('noaudio') >= 0) { this.failed = true; return; }
    try { this._init(); } catch (e) { this.failed = true; this.ready = false; }
  },
  _init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { this.failed = true; return; }
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.85;
    this.master.connect(ctx.destination);
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    this.noise = buf;
    // continuous sea wind
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = 0.6;
    const g = ctx.createGain(); g.gain.value = 0.0;
    src.connect(lp); lp.connect(g); g.connect(this.master); src.start();
    this.windGain = g; this.windLP = lp;
    this.musicGain = ctx.createGain(); this.musicGain.gain.value = 0.0; this.musicGain.connect(this.master);
    this.ready = true;
  },
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  setWind(v, cut) { if (!this.ready) return; this.windGain.gain.setTargetAtTime(this.muted ? 0 : v, this.ctx.currentTime, 0.6); if (cut) this.windLP.frequency.setTargetAtTime(cut, this.ctx.currentTime, 1.2); },
  setMusic(v) { if (!this.ready) return; this.musicGain.gain.setTargetAtTime(this.muted ? 0 : v, this.ctx.currentTime, 0.8); },
  tone(f, dur, type, vol, slide) {
    if (!this.ready || this.muted) return;
    try { this._tone(f, dur, type, vol, slide); } catch (e) { this.failed = true; }
  },
  _tone(f, dur, type, vol, slide) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.value = f;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), c.currentTime + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.15), c.currentTime + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g); g.connect(this.master); o.start(); o.stop(c.currentTime + dur + 0.05);
  },
  burst(dur, cut, vol, q) {
    if (!this.ready || this.muted) return;
    try { this._burst(dur, cut, vol, q); } catch (e) { this.failed = true; }
  },
  _burst(dur, cut, vol, q) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise;
    f.type = 'bandpass'; f.frequency.value = cut || 900; f.Q.value = q || 1.2;
    g.gain.setValueAtTime(vol || 0.2, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(); s.stop(c.currentTime + dur + 0.02);
  },
  step(v) { this.burst(0.11, rnd(240, 420), 0.05 + v * 0.16, 0.9); },
  hook() { this.burst(0.16, 1800, 0.18, 1.4); this.tone(680, 0.12, 'square', 0.05, 320); },
  clunk() { this.burst(0.2, 220, 0.34, 0.7); this.tone(90, 0.22, 'square', 0.1, 50); },
  pickup() { this.tone(520, 0.12, 'triangle', 0.13); setTimeout(() => this.tone(780, 0.16, 'triangle', 0.11), 90); },
  zap() { this.burst(0.28, 2600, 0.22, 2.2); this.tone(1400, 0.2, 'sawtooth', 0.06, 200); },
  door() { this.burst(0.5, 180, 0.26, 0.6); this.tone(60, 0.6, 'sine', 0.12, 40); },
  stinger() {
    if (!this.ready || this.muted) return;
    [110, 116.5, 155, 233, 466].forEach((f, i) => setTimeout(() => this.tone(f, 1.6, 'sawtooth', 0.11, f * 0.94), i * 22));
    this.burst(1.2, 500, 0.3, 0.5);
  },
  heart(v) { this.tone(52, 0.16, 'sine', 0.05 + v * 0.12, 38); },
  note(f, dur, vol, detune) {
    if (!this.ready || this.muted) return;
    try { this._note(f, dur, vol, detune); } catch (e) { this.failed = true; }
  },
  _note(f, dur, vol, detune) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.value = f * (1 + (detune || 0));
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(vol, c.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g); g.connect(this.musicGain); o.start(); o.stop(c.currentTime + dur + 0.05);
  },
  /* a slow, sour music-box waltz */
  tickMusic(dt, tension) {
    if (!this.ready || this.muted) return;
    this.beatT -= dt;
    if (this.beatT <= 0) {
      const mel = [0, 3, 7, 10, 7, 3, 5, 2, 0, -2, 3, 7];
      const base = 293.66;
      const n = mel[this.beat % mel.length];
      const f = base * Math.pow(2, (n + (tension > 0.5 ? 1 : 0)) / 12);
      this.note(f, 1.1, 0.045 + tension * 0.05, rnd(-0.008, 0.008));
      if (this.beat % 4 === 0) this.note(f / 2, 2.0, 0.05, 0);
      this.beatT = tension > 0.5 ? 0.42 : 0.62;
      this.beat++;
    }
  }
};

/* ---------------- procedural textures ---------------- */
const TEX = {};
function makeTex(key, draw, rx, ry) {
  if (TEX[key]) return TEX[key];
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  draw(g, 256);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx || 1, ry || 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  TEX[key] = t;
  return t;
}
function noiseOverlay(g, s, amt, alpha) {
  for (let i = 0; i < amt; i++) {
    const v = Math.random();
    g.fillStyle = 'rgba(' + (v > 0.5 ? 255 : 0) + ',' + (v > 0.5 ? 255 : 0) + ',' + (v > 0.5 ? 255 : 0) + ',' + (alpha || 0.04) + ')';
    g.fillRect(Math.random() * s, Math.random() * s, rnd(1, 3), rnd(1, 3));
  }
}
const DRAW = {
  wood(g, s) {
    g.fillStyle = '#3a2a1e'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 6; i++) {
      const y = i * (s / 6);
      g.fillStyle = 'hsl(' + rnd(22, 34) + ',28%,' + rnd(16, 30) + '%)';
      g.fillRect(0, y + 1, s, s / 6 - 2);
      g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 2; g.strokeRect(0, y + 1, s, s / 6 - 2);
      for (let k = 0; k < 14; k++) {
        g.strokeStyle = 'rgba(0,0,0,' + rnd(0.05, 0.2) + ')'; g.lineWidth = 1;
        g.beginPath();
        const yy = y + rnd(3, s / 6 - 3);
        g.moveTo(0, yy); g.bezierCurveTo(s * 0.3, yy + rnd(-3, 3), s * 0.6, yy + rnd(-3, 3), s, yy);
        g.stroke();
      }
    }
    noiseOverlay(g, s, 900, 0.05);
  },
  brick(g, s) {
    g.fillStyle = '#1b1a19'; g.fillRect(0, 0, s, s);
    const bh = s / 8, bw = s / 4;
    for (let r = 0; r < 8; r++) {
      for (let c = -1; c < 5; c++) {
        const x = c * bw + (r % 2 ? bw / 2 : 0);
        g.fillStyle = 'hsl(' + rnd(8, 22) + ',' + rnd(8, 20) + '%,' + rnd(20, 32) + '%)';
        g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
      }
    }
    noiseOverlay(g, s, 1600, 0.06);
  },
  metal(g, s) {
    g.fillStyle = '#2c3033'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) {
      g.strokeStyle = 'rgba(' + rndi(120, 200) + ',' + rndi(120, 190) + ',' + rndi(110, 180) + ',.08)';
      g.beginPath();
      const x = Math.random() * s, y = Math.random() * s;
      g.moveTo(x, y); g.lineTo(x + rnd(-30, 30), y + rnd(-4, 4)); g.stroke();
    }
    for (let i = 0; i < 22; i++) {
      const x = Math.random() * s, y = Math.random() * s, r = rnd(4, 26);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(120,62,28,.55)'); gr.addColorStop(1, 'rgba(120,62,28,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    noiseOverlay(g, s, 900, 0.05);
  },
  planks(g, s) {
    g.fillStyle = '#241a13'; g.fillRect(0, 0, s, s);
    const n = 5, w = s / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = 'hsl(' + rnd(24, 34) + ',' + rnd(14, 26) + '%,' + rnd(19, 28) + '%)';
      g.fillRect(i * w + 1, 0, w - 2, s);
      for (let k = 0; k < 20; k++) {
        g.strokeStyle = 'rgba(0,0,0,' + rnd(0.05, 0.22) + ')'; g.lineWidth = 1;
        const x = i * w + rnd(2, w - 2);
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + rnd(-4, 4), s); g.stroke();
      }
    }
    noiseOverlay(g, s, 1000, 0.05);
  },
  tile(g, s) {
    g.fillStyle = '#15181b'; g.fillRect(0, 0, s, s);
    const n = 4, w = s / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = 'hsl(' + rnd(180, 200) + ',8%,' + rnd(18, 30) + '%)';
      g.fillRect(i * w + 2, j * w + 2, w - 4, w - 4);
    }
    noiseOverlay(g, s, 1400, 0.05);
  },
  dirt(g, s) {
    g.fillStyle = '#181410'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2400; i++) {
      g.fillStyle = 'rgba(' + rndi(20, 70) + ',' + rndi(18, 60) + ',' + rndi(14, 50) + ',.5)';
      g.fillRect(Math.random() * s, Math.random() * s, rnd(1, 4), rnd(1, 4));
    }
  },
  canvas(g, s) {
    g.fillStyle = '#4a3524'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 180; i++) {
      g.strokeStyle = 'rgba(' + rndi(90, 150) + ',' + rndi(60, 100) + ',' + rndi(30, 60) + ',.15)';
      g.lineWidth = rnd(1, 3);
      g.beginPath(); g.moveTo(Math.random() * s, 0); g.lineTo(Math.random() * s, s); g.stroke();
    }
    noiseOverlay(g, s, 800, 0.06);
  }
};

/* ---------------- renderer / scene ---------------- */
let renderer, scene, camera, clockLast = 0;
const S = {
  state: 'menu', paused: false, zone: null, zoneId: 0, flags: {}, catches: 0, t: 0, runTime: 0,
  quality: (location.search.indexOf('q=low') >= 0 ? 'low' : 'high'), fade: 1, fadeDir: 0, deaths: 0, reachReady: false
};
const player = {
  pos: new THREE.Vector3(0, 1.7, 0), vel: new THREE.Vector3(), yaw: 0, pitch: 0,
  onGround: true, crouch: false, sprint: false, bob: 0, stepT: 0, charge: 0, tip: 'hook',
  grapple: null, noise: 0, dead: false, shake: 0
};
const keys = {};
const RAY = [];           // meshes the reticle can hit
let raycaster, rayTimer = 0, focus = null, focusDist = 0;
const viewmodel = new THREE.Group();
let reachHook, reachGlow, flashlight;

function initRenderer() {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, S.quality === 'high' ? 1.75 : 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = S.quality === 'high';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.getElementById('app').appendChild(renderer.domElement);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070a);
  scene.fog = new THREE.FogExp2(0x05070a, 0.045);

  camera = new THREE.PerspectiveCamera(76, window.innerWidth / window.innerHeight, 0.05, 260);
  camera.position.copy(player.pos);
  scene.add(camera);

  const hemi = new THREE.HemisphereLight(0x33455e, 0x0a0a0c, 0.85);
  scene.add(hemi);
  scene.add(new THREE.AmbientLight(0x2b3340, 0.5));
  const moon = new THREE.DirectionalLight(0x8ea8c8, 0.3);
  moon.position.set(-30, 40, 18);
  scene.add(moon);
  S.hemi = hemi; S.moon = moon;

  flashlight = new THREE.SpotLight(0xffe6b8, 460, 62, 0.74, 0.55, 1.0);
  flashlight.position.set(0.18, -0.1, 0);
  flashlight.target.position.set(0, 0, -1);
  flashlight.castShadow = S.quality === 'high';
  if (flashlight.castShadow) {
    flashlight.shadow.mapSize.set(1024, 1024);
    flashlight.shadow.camera.near = 0.4;
    flashlight.shadow.camera.far = 42;
    flashlight.shadow.bias = -0.0015;
  }
  const fill = new THREE.PointLight(0xbcd0e0, 14, 9, 2);
  fill.position.set(0, 0.1, 0.2);
  camera.add(fill);
  S.fill = fill;
  camera.add(flashlight);
  camera.add(flashlight.target);
  S.lampOn = true;

  buildViewmodel();
  window.addEventListener('resize', onResize);
}
function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

/* ---------------- the Reach (view model) ---------------- */
function buildViewmodel() {
  const brass = new THREE.MeshStandardMaterial({ color: 0xa8823c, metalness: 0.85, roughness: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2a2c, metalness: 0.6, roughness: 0.7 });
  const arm = new THREE.Group();
  const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.62, 10), dark);
  fore.rotation.x = Math.PI / 2.1; fore.position.set(0, 0, 0.16);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.028, 8, 16), brass);
  cuff.position.set(0, -0.02, -0.08); cuff.rotation.x = Math.PI / 2;
  const tip = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.2, 8), brass);
  shaft.rotation.x = Math.PI / 2; shaft.position.set(0, 0.05, -0.2);
  const hookA = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 14, Math.PI * 1.25), brass);
  hookA.position.set(0, 0.05, -0.31); hookA.rotation.set(0, Math.PI / 2, 0.4);
  tip.add(shaft, hookA);
  const glowMat = new THREE.MeshStandardMaterial({ color: 0x0a2a33, emissive: 0x22e0ff, emissiveIntensity: 1.2, metalness: 0.3, roughness: 0.4 });
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), glowMat);
  glow.position.set(0, 0.05, -0.2);
  tip.add(glow);
  const light = new THREE.PointLight(0x22e0ff, 0, 3, 2);
  light.position.set(0, 0.05, -0.25);
  tip.add(light);
  arm.add(fore, cuff, tip);
  arm.position.set(0.34, -0.30, -0.55);
  arm.rotation.set(0, -0.12, 0);
  camera.add(arm);
  viewmodel.add(arm);
  reachHook = tip; reachGlow = glowMat; S.reachLight = light; S.reachArm = arm;
  viewmodel.userData.rest = arm.position.clone();
}
function setTip(t) {
  player.tip = t;
  S.tipHintT = 6;
  if (t === 'hook') { reachGlow.emissive.setHex(0x22e0ff); S.reachLight.color.setHex(0x22e0ff); }
  else { reachGlow.emissive.setHex(0xffc23a); S.reachLight.color.setHex(0xffc23a); }
  SFX.tone(t === 'hook' ? 420 : 300, 0.08, 'square', 0.05);
  hudTip();
}
function hudTip() {
  const el = document.getElementById('tipName');
  if (el) { el.textContent = player.tip === 'hook' ? 'HOOK' : 'SPARK'; el.style.color = player.tip === 'hook' ? '#6fe9ff' : '#ffcf5c'; }
}

/* ---------------- collision (grid based) ---------------- */
function cellAt(x, z) {
  const zn = S.zone; if (!zn) return '#';
  const cx = Math.round(x / zn.cell + (zn.w - 1) / 2);
  const cz = Math.round(z / zn.cell + (zn.h - 1) / 2);
  return { cx, cz };
}
function isSolid(cx, cz) {
  const zn = S.zone; if (!zn) return true;
  if (cx < 0 || cz < 0 || cx >= zn.w || cz >= zn.h) return true;
  if (zn.grid[cz][cx] === '#') return true;
  if (zn.dynBlock && zn.dynBlock.has(cx + ',' + cz)) return true;
  return false;
}
function solidAt(x, z, r) {
  r = r || 0.34;
  const pts = [[x - r, z - r], [x + r, z - r], [x - r, z + r], [x + r, z + r], [x, z]];
  for (let i = 0; i < pts.length; i++) {
    const c = cellAt(pts[i][0], pts[i][1]);
    if (isSolid(c.cx, c.cz)) return true;
  }
  return false;
}
function worldOf(cx, cz) {
  const zn = S.zone;
  return { x: (cx - (zn.w - 1) / 2) * zn.cell, z: (cz - (zn.h - 1) / 2) * zn.cell };
}

/* ---------------- input ---------------- */
let touchCtl = null;
function initInput() {
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (k === 'escape') { togglePause(); }
    if (k === 'f' && S.state === 'play') toggleLamp();
    if (k === 'q' && S.state === 'play') setTip(player.tip === 'hook' ? 'spark' : 'hook');
    if (k === 'e' && S.state === 'play') doInteract();
    if (k === 'm') { SFX.muted = !SFX.muted; toast(SFX.muted ? 'Sound off' : 'Sound on'); }
    if (k === 'r' && S.state === 'play' && focus && focus.userData.act && focus.userData.act.kind === 'mirror') rotateMirror(focus);
    if (k === ' ') e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement !== renderer.domElement || S.state !== 'play' || S.paused) return;
    const s = 0.0022;
    player.yaw -= e.movementX * s;
    player.pitch = clamp(player.pitch - e.movementY * s, -1.45, 1.45);
  });
  document.addEventListener('mousedown', (e) => {
    if (S.state !== 'play' || S.paused) return;
    if (document.pointerLockElement !== renderer.domElement) requestLock();
    if (e.button === 0) fireReach();
    if (e.button === 2) setTip(player.tip === 'hook' ? 'spark' : 'hook');
  });
  document.addEventListener('contextmenu', (e) => { if (S.state === 'play') e.preventDefault(); });
  document.addEventListener('pointerlockchange', () => {
    if (S.state === 'play' && document.pointerLockElement !== renderer.domElement && !S.paused) togglePause(true);
  });
  if ('ontouchstart' in window) touchCtl = makeTouch();
}
function requestLock() {
  const el = renderer.domElement;
  if (el.requestPointerLock) el.requestPointerLock();
}
function toggleLamp() {
  S.lampOn = !S.lampOn;
  flashlight.intensity = S.lampOn ? 460 : 0;
  SFX.tone(S.lampOn ? 900 : 600, 0.05, 'square', 0.05);
}

/* ---------------- interaction / reticle ---------------- */
function updateFocus() {
  if (!S.zone) return;
  raycaster.setFromCamera({ x: 0, y: 0 }, camera);
  raycaster.far = 26;
  const hits = raycaster.intersectObjects(RAY, false);
  let best = null, bd = 1e9;
  for (let i = 0; i < hits.length; i++) {
    const o = hits[i].object;
    if (!o.userData.act) continue;
    if (hits[i].distance < bd) { bd = hits[i].distance; best = o; }
  }
  focus = best; focusDist = bd;
  const ch = document.getElementById('crosshair');
  const pr = document.getElementById('prompt');
  if (best) {
    const a = best.userData.act;
    const ok = reachable(a, bd);
    ch.classList.toggle('hot', ok);
    pr.textContent = ok ? a.prompt : (a.hintFar || '');
    pr.style.opacity = ok ? 1 : 0.35;
  } else { ch.classList.remove('hot'); pr.textContent = ''; pr.style.opacity = 0; }
}
function reachable(a, dist) {
  if (a.disabled) return false;
  if (a.need && a.need !== player.tip) return false;
  return dist <= (a.range || 3.4);
}
function doInteract() {
  if (!focus) return;
  const a = focus.userData.act;
  if (!a || a.disabled) return;
  if (a.need && a.need !== player.tip) { toast('Wrong tip for this. [Q] to switch'); return; }
  if (focusDist > (a.range || 3.4)) return;
  if (a.use) a.use(focus);
}
function fireReach() {
  if (!S.reachReady) return;
  animateReach();
  const a = focus ? focus.userData.act : null;
  if (a && !a.disabled && a.need === player.tip && focusDist <= (a.range || 3.4)) {
    if (a.use) a.use(focus);
    return;
  }
  // grapple to a hook point straight from the reticle ray
  raycaster.setFromCamera({ x: 0, y: 0 }, camera);
  raycaster.far = 24;
  const hits = raycaster.intersectObjects(RAY, false);
  for (let i = 0; i < hits.length; i++) {
    const o = hits[i].object;
    if (o.userData.hook) { startGrapple(o, hits[i].point); return; }
  }
  SFX.hook();
  toast('Nothing to catch');
}
let reachAnim = 0;
function animateReach() { reachAnim = 1; SFX.hook(); }
function startGrapple(o, point) {
  if (player.tip !== 'hook') { toast('Hook tip required [Q]'); return; }
  const a = o.userData.act;
  if (a && a.pullTarget) { if (a.use) a.use(o); return; }
  player.grapple = { point: point.clone(), t: 0 };
  player.vel.set(0, 0, 0);
  addNoise(0.75, point);
  SFX.burst(0.3, 1200, 0.16, 1.6);
}
function updateGrapple(dt) {
  const g = player.grapple;
  if (!g) return;
  g.t += dt;
  const p = player.pos;
  const dir = new THREE.Vector3(g.point.x - p.x, g.point.y - (p.y + 0.2), g.point.z - p.z);
  const d = dir.length();
  if (d < 1.9 || g.t > 1.6) { player.grapple = null; player.vel.multiplyScalar(0.35); return; }
  dir.normalize().multiplyScalar(17);
  player.vel.copy(dir);
  if (!keys['w'] && !keys['s']) { /* keep pulling */ }
}

/* ---------------- noise ---------------- */
function addNoise(amount, at) {
  player.noise = Math.max(player.noise, amount);
  if (at && S.enemy) S.enemy.hear(at, amount);
}

/* ---------------- HUD helpers ---------------- */
function setObjective(txt) {
  const el = document.getElementById('objText');
  if (el) { el.textContent = txt; el.parentElement.classList.remove('pop'); void el.offsetWidth; el.parentElement.classList.add('pop'); }
}
let sayQ = [], sayT = 0;
function say(txt, dur) { sayQ.push({ t: txt, d: dur || 5 }); }
function updateSay(dt) {
  const el = document.getElementById('subtitle');
  if (!el) return;
  if (sayT > 0) {
    sayT -= dt;
    if (sayT <= 0) el.classList.remove('on');
    return;
  }
  if (sayQ.length) {
    const s = sayQ.shift();
    el.textContent = s.t;
    el.classList.add('on');
    sayT = s.d;
  }
}
let toastT = 0;
function toast(t) {
  const el = document.getElementById('toast');
  el.textContent = t; el.classList.add('on'); toastT = 2.2;
}
function updateToast(dt) {
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) document.getElementById('toast').classList.remove('on'); }
}
function hudCharge() {
  const p = player;
  const cb = document.getElementById('chargeBar');
  if (cb) cb.style.width = Math.round(p.charge * 100) + '%';
  const nb = document.getElementById('noiseBar');
  if (nb) nb.style.width = Math.round(p.noise * 100) + '%';
  // only show the panel rows that actually matter right now
  const act = (focus && focus.userData.act) ? focus.userData.act : null;
  const tipRow = document.getElementById('tipRow');
  if (tipRow) tipRow.style.opacity = (act && act.need) || (S.tipHintT || 0) > 0 ? '1' : '0';
  const chargeRow = document.getElementById('chargeRow');
  if (chargeRow) chargeRow.style.opacity = (p.tip === 'spark' || p.charge > 0.01) ? '1' : '0';
  const noiseRow = document.getElementById('noiseRow');
  if (noiseRow) {
    const threat = (typeof enemy !== 'undefined' && enemy && enemy.active) || p.noise > 0.45;
    noiseRow.style.opacity = threat ? '1' : '0';
  }
  const keysEl = document.getElementById('keys');
  if (keysEl) keysEl.classList.toggle('fade', S.runTime > 26);
}

/* ---------------- touch controls ---------------- */
function makeTouch() {
  const stick = document.getElementById('stick');
  const knob = document.getElementById('knob');
  const st = { x: 0, y: 0, id: null, look: null, lx: 0, ly: 0 };
  if (!stick) return st;
  const setKnob = (dx, dy) => { knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; };
  stick.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0]; st.id = t.identifier;
    const r = stick.getBoundingClientRect(); st.cx = r.left + r.width / 2; st.cy = r.top + r.height / 2;
    e.preventDefault();
  }, { passive: false });
  window.addEventListener('touchmove', (e) => {
    // menus, terms and popups must scroll normally — only take over during play
    if (S.state !== 'play' || S.paused) return;
    let used = false;
    for (const t of e.changedTouches) {
      if (t.identifier === st.id) {
        const dx = clamp(t.clientX - st.cx, -46, 46), dy = clamp(t.clientY - st.cy, -46, 46);
        st.x = dx / 46; st.y = dy / 46; setKnob(dx, dy);
        used = true;
      } else if (st.look === null && t.clientX > window.innerWidth * 0.35) {
        st.look = t.identifier; st.lx = t.clientX; st.ly = t.clientY;
        used = true;
      } else if (t.identifier === st.look) {
        player.yaw -= (t.clientX - st.lx) * 0.006;
        player.pitch = clamp(player.pitch - (t.clientY - st.ly) * 0.006, -1.4, 1.4);
        st.lx = t.clientX; st.ly = t.clientY;
        used = true;
      }
    }
    if (used) e.preventDefault();
  }, { passive: false });
  window.addEventListener('touchend', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === st.id) { st.id = null; st.x = st.y = 0; setKnob(0, 0); }
      if (t.identifier === st.look) st.look = null;
    }
  });
  return st;
}
