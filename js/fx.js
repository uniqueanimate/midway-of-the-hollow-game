/* ============================================================
   MIDWAY OF THE HOLLOW  -  atmosphere FX, mobile flow, quality
   ============================================================ */

/* ---------------- soft radial glow texture ---------------- */
let GLOW_TEX = null;
function glowTexture() {
  if (GLOW_TEX) return GLOW_TEX;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(255,255,255,.55)');
  gr.addColorStop(0.6, 'rgba(255,255,255,.12)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  GLOW_TEX = new THREE.CanvasTexture(c);
  GLOW_TEX.colorSpace = THREE.SRGBColorSpace;
  return GLOW_TEX;
}
function glowSprite(x, y, z, color, size, parent, opacity) {
  const m = new THREE.SpriteMaterial({
    map: glowTexture(), color: color, transparent: true, opacity: opacity === undefined ? 0.55 : opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  });
  const s = new THREE.Sprite(m);
  s.position.set(x, y, z);
  s.scale.set(size, size, 1);
  (parent || S.zone.group).add(s);
  return s;
}

/* ---------------- sky dome ---------------- */
let sky = null;
function makeSky() {
  const geo = new THREE.SphereGeometry(220, 24, 16);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color(0x05070c) },
      botColor: { value: new THREE.Color(0x101a26) },
      offset: { value: 0.0 }
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 topColor; uniform vec3 botColor; varying vec3 vP;' +
      'void main(){ float h = clamp(normalize(vP).y * 0.5 + 0.5, 0.0, 1.0);' +
      'vec3 c = mix(botColor, topColor, pow(h, 0.85));' +
      'gl_FragColor = vec4(c, 1.0); }',
    side: THREE.BackSide,
    depthWrite: false,
    fog: false
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  scene.add(m);
  return m;
}

/* ---------------- lightning ---------------- */
const storm = { t: 12, flash: 0, next: 0 };
function strikeLightning() {
  storm.flash = 1;
  storm.next = rnd(0.08, 0.22);
  SFX.burst(1.8, 90, 0.3, 0.4);
  SFX.tone(48, 2.2, 'sine', 0.1, 30);
}

/* ---------------- dust motes ---------------- */
function makeDust(zn) {
  const N = 380;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = rnd(-26, 26);
    pos[i * 3 + 1] = rnd(0.2, 4.2);
    pos[i * 3 + 2] = rnd(-20, 20);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    map: glowTexture(), color: 0xc8bda6, size: 0.07, transparent: true, opacity: 0.5,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
  });
  const p = new THREE.Points(geo, mat);
  p.frustumCulled = false;
  zn.group.add(p);
  zn.dust = p;
}

/* ---------------- per-zone FX ---------------- */
function applyZoneFX(zn, id) {
  if (!zn) return;
  const outdoor = (id === 2 || id === 7);
  // sky
  if (sky) {
    sky.visible = outdoor;
    if (outdoor) {
      sky.material.uniforms.topColor.value.setHex(id === 7 ? 0x04070d : 0x070a12);
      sky.material.uniforms.botColor.value.setHex(id === 7 ? 0x0d1a22 : 0x131c22);
    }
  }
  // lamp glows
  let glows = 0;
  zn.group.traverse((o) => {
    if (o.userData && o.userData.head && glows < 14) {
      const wp = new THREE.Vector3();
      o.userData.head.getWorldPosition(wp);
      glowSprite(wp.x, wp.y, wp.z, 0xffcf8a, 2.6, zn.group, 0.5);
      glowSprite(wp.x, wp.y, wp.z, 0xffa25a, 5.2, zn.group, 0.16);
      glows++;
    }
    if (o.userData && o.userData.stringLight && glows < 14) {
      const wp = new THREE.Vector3();
      o.getWorldPosition(wp);
      glowSprite(wp.x, wp.y, wp.z, 0xffd9a0, 1.1, zn.group, 0.4);
      glows++;
    }
  });
  // interior dust
  if (!outdoor) makeDust(zn);
  // storm reset
  storm.t = rnd(8, 18);
  storm.flash = 0;
}

/* ---------------- flashlight cone glow ---------------- */
let coneGlow = null;
function makeConeGlow() {
  const m = new THREE.SpriteMaterial({
    map: glowTexture(), color: 0xffe0b0, transparent: true, opacity: 0.09,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  });
  const s = new THREE.Sprite(m);
  s.position.set(0.2, -0.25, -3.2);
  s.scale.set(7, 7, 1);
  camera.add(s);
  return s;
}

/* ---------------- per-frame ---------------- */
let _fxLast = 0;
function updateFX(dt) {
  if (!S.zone) return;
  const outdoor = (S.zoneId === 2 || S.zoneId === 7);

  // lightning
  if (outdoor && S.state === 'play') {
    storm.t -= dt;
    if (storm.t <= 0) { strikeLightning(); storm.t = rnd(11, 26); }
  }
  if (storm.flash > 0) {
    storm.flash = Math.max(0, storm.flash - dt * 2.6);
    const f = storm.flash * storm.flash;
    S.hemi.intensity = 0.85 + f * 5.5;
    S.moon.intensity = 0.3 + f * 3.2;
    scene.fog.color.setHex(0x05070a).lerp(new THREE.Color(0x9fb6cc), f * 0.55);
    if (S.fill) S.fill.intensity = 14 + f * 40;
  } else if (S.hemi) {
    S.hemi.intensity = 0.85;
    S.moon.intensity = 0.3;
    if (S.fill) S.fill.intensity = 14;
  }

  // dust drift
  const d = S.zone.dust;
  if (d) {
    const p = d.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 1) {
      let y = p.getY(i) + Math.sin(S.t * 0.6 + i) * 0.0035 + dt * 0.02;
      if (y > 4.4) y = 0.2;
      p.setY(i, y);
    }
    p.needsUpdate = true;
    d.position.set(camera.position.x * 0.15, 0, camera.position.z * 0.15);
  }

  // flashlight cone breathing
  if (coneGlow) {
    coneGlow.material.opacity = (S.lampOn ? 0.085 : 0) + Math.sin(S.t * 9) * 0.006;
  }
  // reach tip glow
  if (S.reachLight) S.reachLight.intensity = (S.reachReady ? 2 : 0) + (player.charge > 0 ? 7 : 0) + Math.sin(S.t * 7) * 0.8;
}

/* ---------------- mobile: quality + orientation + flow ---------------- */
const isTouch = (window.matchMedia && window.matchMedia('(pointer:coarse)').matches) || ('ontouchstart' in window);
function isPortrait() { return window.innerHeight > window.innerWidth; }

function applyMobileQuality() {
  if (!isTouch) return;
  try {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = false;
    flashlight.castShadow = false;
    scene.fog.density = Math.min(scene.fog.density, 0.05);
  } catch (e) { /* ignore */ }
}

const flow = {
  show(id) {
    ['terms', 'menu', 'resume'].forEach(k => {
      const el = document.getElementById(k);
      if (!el) return;
      const on = (k === id);
      el.classList.toggle('show', on);
      el.style.transition = 'none';
      el.style.opacity = on ? '1' : '0';
      el.style.pointerEvents = on ? 'auto' : 'none';
      el.style.zIndex = on ? '25' : '20';
    });
  },
  rotate(show) {
    const el = document.getElementById('rotate');
    if (!el) return;
    el.classList.toggle('on', !!show);
    el.style.transition = 'none';
    el.style.opacity = show ? '1' : '0';
    el.style.pointerEvents = show ? 'auto' : 'none';
  }
};
function afterTerms() {
  document.getElementById('terms').classList.remove('show');
  let next = 'menu';
  try {
    if (typeof Save !== 'undefined' && Save.read()) { next = 'resume'; if (typeof fillResume === 'function') fillResume(); }
  } catch (e) { }
  pendingNext = next;
  if (isTouch && isPortrait()) flow.rotate(true);
  else { flow.rotate(false); flow.show(next); }
}
let pendingNext = 'menu';
function checkOrientation() {
  const rot = document.getElementById('rotate');
  if (!rot) return;
  if (rot.classList.contains('on') && !isPortrait()) {
    flow.rotate(false);
    flow.show(pendingNext || 'menu');
  }
}
function wireFlow() {
  const acc = document.getElementById('acceptBtn');
  if (acc) acc.addEventListener('click', () => { SFX.init(); SFX.resume(); afterTerms(); });
  const dec = document.getElementById('declineBtn');
  if (dec) dec.addEventListener('click', () => {
    const box = document.getElementById('termsBox');
    if (box) {
      box.innerHTML = '<div class="preTitle">CLOSED</div><h2>THAT IS FINE</h2>' +
        '<p class="blurb">You can close this tab. The pier is not going anywhere.</p>';
    }
  });
  window.addEventListener('resize', checkOrientation);
  window.addEventListener('orientationchange', () => setTimeout(checkOrientation, 250));
  const lampBtn = document.getElementById('tbLamp');
  if (lampBtn) lampBtn.addEventListener('click', () => toggleLamp());
  // desktop: terms first, menu after
  flow.show('terms');
}

/* ---------------- boot FX ---------------- */
function initFX() {
  applyMobileQuality();
  sky = makeSky();
  coneGlow = makeConeGlow();
  wireFlow();
  if (S.zone) applyZoneFX(S.zone, S.zone.id);
  // wrap zone building so every new zone gets its atmosphere
  const origBuild = buildZone;
  buildZone = function (id) {
    const zn = origBuild(id);
    applyZoneFX(zn, id);
    return zn;
  };
  // wrap the frame loop
  const origLoop = loop;
  loop = function (t) {
    origLoop(t);
    const dt = _fxLast ? Math.min(0.05, (t - _fxLast) / 1000) : 0.016;
    _fxLast = t;
    try { updateFX(dt); } catch (e) { /* keep the frame alive */ }
  };
  // enemy presence glow
  if (enemy && enemy.mesh) {
    glowSprite(0, 3.8, 0.5, 0xff3a1a, 3.4, enemy.mesh, 0.35);
    glowSprite(0, 3.8, 0.5, 0xff6a2a, 7.0, enemy.mesh, 0.1);
  }
}
initFX();
