/* ============================================================
   MIDWAY OF THE HOLLOW  -  game logic / AI / loop
   ============================================================ */

/* ---------------- player ---------------- */
function updatePlayer(dt) {
  const p = player;
  if (p.hidden) { updateHidden(dt); return; }
  p.crouch = !!(keys['control'] || keys['c']);
  const wantSprint = !!(keys['shift']) && p.stam > 0.02;
  let f = 0, r = 0;
  if (keys['w'] || keys['arrowup']) f += 1;
  if (keys['s'] || keys['arrowdown']) f -= 1;
  if (keys['d'] || keys['arrowright']) r += 1;
  if (keys['a'] || keys['arrowleft']) r -= 1;
  if (touchCtl) { f -= touchCtl.y; r += touchCtl.x; }
  const mag = Math.hypot(f, r);
  if (mag > 1) { f /= mag; r /= mag; }

  p.sprint = wantSprint && !p.crouch && mag > 0.1;
  const runSpd = p.stam < 0.3 ? 4.4 : 6.0;
  const speed = (p.crouch ? 1.85 : (p.sprint ? runSpd : 3.6)) * (S.surfSpeed || 1);

  const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
  const wishX = (-sy * f + cy * r) * speed;
  const wishZ = (-cy * f - sy * r) * speed;

  if (!p.grapple) {
    p.vel.x = lerp(p.vel.x, wishX, p.onGround ? 14 * dt : 4 * dt);
    p.vel.z = lerp(p.vel.z, wishZ, p.onGround ? 14 * dt : 4 * dt);
    p.vel.y -= 18 * dt;
    if (keys[' '] && p.onGround) { p.vel.y = 5.4; p.onGround = false; SFX.burst(0.1, 300, 0.1, 1); }
  }

  const nx = p.pos.x + p.vel.x * dt;
  if (!solidAt(nx, p.pos.z)) p.pos.x = nx; else p.vel.x = 0;
  const nz = p.pos.z + p.vel.z * dt;
  if (!solidAt(p.pos.x, nz)) p.pos.z = nz; else p.vel.z = 0;

  const prevY = p.pos.y;
  p.pos.y += p.vel.y * dt;
  const gy = groundHeightAt(p.pos.x, p.pos.z);
  const floorY = prevY >= gy - 0.4 ? gy : 0;
  if (p.pos.y <= floorY + 1.7) { p.pos.y = floorY + 1.7; p.vel.y = 0; p.onGround = true; }
  else p.onGround = false;
  if (p.pos.y < -4) { respawn(); return; }

  const hs = Math.hypot(p.vel.x, p.vel.z);
  if (p.onGround && hs > 0.4) {
    p.bob += dt * (p.sprint ? 12 : 8.2);
    p.stepT -= dt * (p.sprint ? 2.4 : 1.7);
    if (p.stepT <= 0) {
      p.stepT = 1;
      SFX.step(p.sprint ? 1 : 0.5);
      const stepNoise = (p.crouch ? 0.06 : (p.sprint ? 0.95 : 0.34)) * (S.surfNoise || 1);
      addNoise(stepNoise, p.pos);
    }
  } else p.bob = lerp(p.bob, 0, dt * 4);

  const base = p.crouch ? 0.05 : (hs > 0.5 ? (p.sprint ? 0.8 : 0.3) : 0.08);
  p.noise = lerp(p.noise, base, dt * 2.5);
  if (p.charge > 0) p.charge = Math.max(0, p.charge - dt / 26);

  const eye = p.crouch ? 1.15 : 1.68;
  const bobY = Math.sin(p.bob * 2) * 0.035 * (hs / 4);
  const bobX = Math.cos(p.bob) * 0.025 * (hs / 4);
  camera.position.set(p.pos.x + bobX * Math.cos(p.yaw), p.pos.y + (eye - 1.7) + bobY, p.pos.z + bobX * Math.sin(p.yaw));
  if (p.shake > 0) {
    p.shake = Math.max(0, p.shake - dt * 1.6);
    camera.position.x += rnd(-1, 1) * p.shake * 0.12;
    camera.position.y += rnd(-1, 1) * p.shake * 0.12;
  }
  camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
  if (p.grapple) updateGrapple(dt);

  if (S.reachArm) {
    const rest = viewmodel.userData.rest;
    reachAnim = Math.max(0, reachAnim - dt * 4.5);
    S.reachArm.position.set(
      rest.x + Math.cos(p.bob) * 0.012 * (hs / 4) + rnd(-0.002, 0.002),
      rest.y + Math.sin(p.bob * 2) * 0.012 * (hs / 4) - reachAnim * 0.05,
      rest.z + reachAnim * 0.16
    );
    S.reachArm.rotation.x = -reachAnim * 0.5;
    S.reachLight.intensity = 2 + (player.charge > 0 ? 6 : 0) + Math.sin(S.t * 6) * 0.6;
    if (player.tip === 'spark' && player.charge > 0.1) reachGlow.emissiveIntensity = 1.5 + Math.sin(S.t * 14) * 0.8;
    else reachGlow.emissiveIntensity = 1.2;
  }
  const ex = S.zone.exit;
  if (ex && ex.need() && d2(p.pos.x, p.pos.z, ex.x, ex.z) < ex.r * ex.r) {
    if (ex.to === 0) finishGame(); else enterZone(ex.to);
  }
}
function groundHeightAt(x, z) {
  let h = 0;
  const zn = S.zone;
  if (!zn || !zn.platforms) return 0;
  for (let i = 0; i < zn.platforms.length; i++) {
    const p = zn.platforms[i];
    if (Math.abs(x - p.x) < p.w / 2 && Math.abs(z - p.z) < p.d / 2) h = Math.max(h, p.y);
  }
  return h;
}
function respawn() {
  if (player.dead) return;
  player.dead = true;
  fadeTo(1, 0.35, () => {
    player.pos.copy(S.zone.spawn); player.pos.y = 1.7;
    player.vel.set(0, 0, 0); player.dead = false;
    player.grapple = null;
    fadeTo(0, 0.6);
    toast('You were dragged back to the entrance.');
  });
}

/* ---------------- Calliope (the enemy) ---------------- */
function buildCalliope() {
  const g = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: 0x6d5426, metalness: 0.85, roughness: 0.45 });
  const darkM = new THREE.MeshStandardMaterial({ color: 0x17181a, metalness: 0.4, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.78, 2.3, 12), brass);
  body.position.y = 2.1; g.add(body);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), darkM);
  chest.position.y = 3.0; chest.scale.set(1, 0.85, 0.9); g.add(chest);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), brass);
  head.position.y = 3.75; head.scale.set(1, 1.12, 0.95); g.add(head);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), darkM);
  face.position.set(0, 3.76, 0.36); g.add(face);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a1a });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), eyeMat);
  eyeL.position.set(-0.13, 3.83, 0.4); g.add(eyeL);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.13; g.add(eyeR);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.02), new THREE.MeshBasicMaterial({ color: 0x2a0606 }));
  mouth.position.set(0, 3.62, 0.4); g.add(mouth);
  const pipes = [];
  for (let i = 0; i < 7; i++) {
    const hgt = 0.4 + Math.abs(3 - i) * 0.12 + rnd(0, 0.15);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, hgt, 6), brass);
    p.position.set((i - 3) * 0.11, 4.05 + hgt / 2, -0.05);
    g.add(p); pipes.push(p);
  }
  const legs = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leg = new THREE.Group();
    leg.position.set(0, 1.05, 0);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 1.5, 6), darkM);
    up.position.set(0, -0.75, 0); leg.add(up);
    const knee = new THREE.Group(); knee.position.set(0, -1.5, 0);
    const low = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.03, 1.1, 6), brass);
    low.position.set(0, -0.55, 0); knee.add(low);
    leg.add(knee);
    leg.rotation.y = a;
    leg.rotation.x = 0.34;
    g.add(leg);
    legs.push(leg);
  }
  const glow = new THREE.PointLight(0xff3a1a, 12, 9, 2);
  glow.position.set(0, 3.8, 0.5); g.add(glow);
  g.userData = { legs, eyeMat, glow, pipes };
  g.scale.set(1.05, 1.05, 1.05);
  g.visible = false;
  return g;
}

const enemy = {
  mesh: null, active: false, pos: new THREE.Vector3(), state: 'idle', target: new THREE.Vector3(),
  path: [], pathT: 0, cool: 0, speed: 2.1, chaseSpeed: 4.6, alert: 0
};
function initEnemy() {
  enemy.mesh = buildCalliope();
  scene.add(enemy.mesh);
  S.enemy = enemy;
}
function enemyPlace(cx, cz) {
  const w = worldOf(cx, cz);
  enemy.pos.set(w.x, 0, w.z);
  enemy.mesh.position.copy(enemy.pos);
  enemy.path = []; enemy.state = 'patrol'; enemy.alert = 0;
}
function bfsPath(sx, sz, gx, gz) {
  const zn = S.zone;
  if (!zn) return [];
  const key = (a, b) => a + ',' + b;
  const start = key(sx, sz), goal = key(gx, gz);
  if (sx === gx && sz === gz) return [];
  const q = [[sx, sz]];
  const prev = new Map(); prev.set(start, null);
  let found = false, guard = 0;
  while (q.length && guard++ < 4000) {
    const [x, z] = q.shift();
    if (x === gx && z === gz) { found = true; break; }
    const nb = [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]];
    for (const [nx, nz] of nb) {
      const k = key(nx, nz);
      if (prev.has(k)) continue;
      if (isSolid(nx, nz)) continue;
      prev.set(k, key(x, z));
      q.push([nx, nz]);
    }
  }
  if (!found) return [];
  const out = [];
  let cur = goal, guard2 = 0;
  while (cur && cur !== start && guard2++ < 400) {
    const [a, b] = cur.split(',').map(Number);
    out.unshift([a, b]);
    cur = prev.get(cur);
  }
  return out;
}
enemy.hear = function (at, amount) {
  if (!this.active) return;
  const d = Math.sqrt(d2(at.x, at.z, this.pos.x, this.pos.z));
  const radius = (6 + amount * 26) * (S.diffHear || 1);
  if (d < radius) {
    this.alert = Math.min(1, this.alert + 0.45);
    this.target.set(at.x, 0, at.z);
    if (this.state !== 'chase') { this.state = 'investigate'; this.path = []; this.pathT = 0; }
  }
};
function lineOfSight(ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const len = Math.hypot(dx, dz);
  const steps = Math.ceil(len / 0.6);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const c = cellAt(ax + dx * t, az + dz * t);
    if (isSolid(c.cx, c.cz)) return false;
  }
  return true;
}
function updateEnemy(dt) {
  if (!enemy.active || !enemy.mesh) { if (enemy.mesh && !S.passActive) enemy.mesh.visible = false; return; }
  const e = enemy;
  e.mesh.visible = true;
  const hidden = !!player.hidden;
  const p = hidden ? new THREE.Vector3(player.hidden.x, 0, player.hidden.z) : player.pos;
  const dist = Math.sqrt(d2(p.x, p.z, e.pos.x, e.pos.z));

  if (hidden) {
    if (dist < 13) { e.state = 'investigate'; e.target.set(p.x, 0, p.z); e.cool = 0; }
    updateHiddenThreat(dt, dist);
  } else {
    const los = dist < 20 && lineOfSight(e.pos.x, e.pos.z, p.x, p.z);
    if (los && (dist < 9 || player.noise > 0.55 || e.state === 'chase')) {
      e.state = 'chase'; e.alert = 1;
      e.target.set(p.x, 0, p.z);
    } else if (e.state === 'chase') {
      e.cool -= dt;
      if (e.cool < -2.5) { e.state = 'investigate'; e.cool = 0; }
    }
    if (e.state !== 'chase') e.cool = 0;
  }

  e.pathT -= dt;
  if (e.pathT <= 0) {
    e.pathT = 0.45;
    const sc = cellAt(e.pos.x, e.pos.z), gc = cellAt(e.target.x, e.target.z);
    e.path = bfsPath(sc.cx, sc.cz, gc.cx, gc.cz);
    if (e.path.length > 22) e.path = e.path.slice(0, 22);
  }
  let tx = e.target.x, tz = e.target.z;
  if (e.path.length) {
    const nxt = e.path[0];
    const w = worldOf(nxt[0], nxt[1]);
    tx = w.x; tz = w.z;
    if (d2(e.pos.x, e.pos.z, tx, tz) < 1.1) e.path.shift();
  }
  const spd = e.state === 'chase' ? e.chaseSpeed : (e.state === 'investigate' ? 3.1 : e.speed);
  const dx = tx - e.pos.x, dz = tz - e.pos.z;
  const dl = Math.hypot(dx, dz) || 1;
  const mvx = (dx / dl) * spd * dt, mvz = (dz / dl) * spd * dt;
  if (!solidAt(e.pos.x + mvx, e.pos.z + mvz, 0.5)) { e.pos.x += mvx; e.pos.z += mvz; }
  else { e.path = []; e.pathT = 0; }
  e.mesh.position.set(e.pos.x, 0, e.pos.z);
  e.mesh.rotation.y = angLerp(e.mesh.rotation.y, Math.atan2(dx, dz), dt * 4);

  const t = S.t;
  e.mesh.position.y = Math.sin(t * (e.state === 'chase' ? 12 : 5)) * 0.07;
  e.mesh.userData.legs.forEach((l, i) => {
    l.rotation.x = 0.34 + Math.sin(t * (e.state === 'chase' ? 11 : 4) + i * 1.1) * 0.22;
    l.rotation.z = Math.cos(t * 3 + i) * 0.05;
  });
  const pulse = 1.2 + Math.sin(t * 6) * 0.6 + (e.state === 'chase' ? 1.4 : 0);
  e.mesh.userData.eyeMat.color.setRGB(1, 0.15 + Math.sin(t * 3) * 0.05, 0.1);
  e.mesh.userData.glow.intensity = 9 + pulse * 5;

  S.enemyDist = dist;
  if (e.state === 'chase' && Math.random() < dt * 1.2) SFX.burst(0.5, 320, 0.12, 0.7);
  if (!hidden && dist < 1.9 && S.state === 'play') catchPlayer();
}

function catchPlayer() {
  if (S.state !== 'play') return;
  S.state = 'caught';
  S.catches++;
  player.shake = 1.2;
  SFX.stinger();
  const el = document.getElementById('jump');
  el.classList.add('on');
  el.style.background = 'radial-gradient(circle at 50% 45%, rgba(255,60,40,.55), rgba(10,0,0,.98) 65%)';
  setTimeout(() => el.classList.remove('on'), 900);
  const e = enemy;
  e.mesh.position.set(player.pos.x - Math.sin(player.yaw) * 1.1, 0, player.pos.z - Math.cos(player.yaw) * 1.1);
  fadeTo(1, 1.0, () => {
    player.pos.copy(S.zone.spawn); player.pos.y = 1.7;
    player.vel.set(0, 0, 0); player.grapple = null;
    if (S.zone.id >= 3) enemyPlace(S.zone.enemySpawn[0], S.zone.enemySpawn[1]);
    else enemy.active = false;
    S.state = 'play';
    fadeTo(0, 0.8);
    toast('It heard you. ' + (S.catches > 1 ? '(' + S.catches + ' times)' : ''));
  });
}

/* ---------------- puzzles ---------------- */
function scriptedPass() {
  if (!enemy.mesh) return;
  enemy.mesh.visible = true;
  enemy.passT = 0;
  S.passActive = true;
  setTimeout(() => {
    SFX.stinger();
    say('TILLY: Do not move. Do not breathe. That is the Calliope.', 6);
  }, 400);
}
function updateScriptedPass(dt) {
  if (!S.passActive) return;
  enemy.passT += dt;
  const from = worldOf(18, 2), to = worldOf(18, 12);
  const t = Math.min(1, enemy.passT / 7);
  enemy.mesh.position.set(lerp(from.x, to.x, t), Math.abs(Math.sin(enemy.passT * 8)) * 0.08, lerp(from.z, to.z, t));
  enemy.mesh.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
  enemy.mesh.userData.legs.forEach((l, i) => { l.rotation.x = 0.34 + Math.sin(enemy.passT * 9 + i * 1.1) * 0.24; });
  if (t >= 1) { S.passActive = false; enemy.mesh.visible = false; }
}

function updateBeam(zn) {
  if (!zn || !zn.beamSegs) return;
  const em = worldOf(3, 3);
  let origin = new THREE.Vector3(em.x, 2.2, em.z);
  let dir = new THREE.Vector3(1, 0, 0);
  const pts = [origin.clone()];
  let solved = false;
  let lastMirror = null;
  for (let bounce = 0; bounce < 5; bounce++) {
    let hit = null;
    for (let d = 0; d < 60; d += 0.12) {
      const x = origin.x + dir.x * d, z = origin.z + dir.z * d;
      const c = cellAt(x, z);
      if (isSolid(c.cx, c.cz)) { hit = { point: new THREE.Vector3(x, 2.2, z), wall: true }; break; }
      const rc = worldOf(18, 9);
      if (d2(x, z, rc.x, rc.z) < 0.7) { hit = { point: new THREE.Vector3(x, 2.2, z), recv: true }; break; }
      for (const m of zn.mirrors) {
        if (m === lastMirror) continue;
        if (d2(x, z, m.userData.wx, m.userData.wz) < 0.62) {
          hit = { point: new THREE.Vector3(m.userData.wx, 2.2, m.userData.wz), mirror: m };
          break;
        }
      }
      if (hit) break;
    }
    if (!hit) { pts.push(origin.clone().add(dir.clone().multiplyScalar(30))); break; }
    pts.push(hit.point.clone());
    if (hit.wall) break;
    if (hit.recv) { solved = true; break; }
    if (hit.mirror) {
      const a = hit.mirror.userData.act.angle;
      const n = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
      dir = dir.clone().sub(n.clone().multiplyScalar(2 * dir.dot(n))).normalize();
      origin = hit.point.clone().add(dir.clone().multiplyScalar(0.06));
      lastMirror = hit.mirror;
    }
  }
  zn.beamPts = pts;
  for (let i = 0; i < zn.beamSegs.length; i++) {
    const seg = zn.beamSegs[i];
    if (i < pts.length - 1) {
      const a = pts[i], b = pts[i + 1];
      const len = a.distanceTo(b);
      if (len < 0.01) { seg.visible = false; continue; }
      seg.visible = true;
      seg.position.copy(a).add(b).multiplyScalar(0.5);
      seg.scale.set(1, len, 1);
      seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    } else seg.visible = false;
  }
  if (solved && !S.flags.z3done) {
    S.flags.z3done = true;
    zn.receiverCore.material.emissive.setHex(0xff3322);
    zn.receiverCore.material.emissiveIntensity = 3;
    SFX.zap(); SFX.clunk();
    if (zn.gate) zn.gate.open();
    setObjective('The mirror gate is open.');
    say('TILLY: Light remembers the way out. So do I.', 5);
    flashScreen('#ff5544', 0.5);
  }
}

const CODE = '7319';
let codeEntry = '';
function openKeypad() {
  S.paused = true;
  document.getElementById('keypad').classList.add('on');
  if (document.exitPointerLock) document.exitPointerLock();
  codeEntry = '';
  renderCode();
}
function renderCode() {
  const el = document.getElementById('codeDisplay');
  el.textContent = codeEntry.padEnd(4, '_').split('').join(' ');
}
function pressDigit(d) {
  if (codeEntry.length >= 4) return;
  codeEntry += d;
  SFX.tone(500 + Number(d) * 60, 0.06, 'square', 0.06);
  renderCode();
  if (codeEntry.length === 4) setTimeout(checkCode, 300);
}
function checkCode() {
  if (codeEntry === CODE) {
    closeKeypad();
    S.flags.z4done = true;
    S.flags.z4run = true;
    SFX.pickup(); SFX.door();
    setObjective('The carousel is running. Get to the pier.');
    say('TILLY: Right. Now run, and whatever you hear behind you, do not turn around.', 6);
    if (S.zone.gate) S.zone.gate.open();
    flashScreen('#7ef9ff', 0.4);
  } else {
    codeEntry = '';
    renderCode();
    SFX.burst(0.5, 180, 0.3, 0.8);
    addNoise(1.0, player.pos);
    toast('Wrong code. That was loud.');
    const kp = document.getElementById('keypad');
    kp.classList.add('shake');
    setTimeout(() => kp.classList.remove('shake'), 500);
  }
}
function closeKeypad() {
  document.getElementById('keypad').classList.remove('on');
  S.paused = false;
  requestLock();
}

function showPoster(title, roman, digit, body) {
  S.paused = true;
  if (document.exitPointerLock) document.exitPointerLock();
  const el = document.getElementById('poster');
  document.getElementById('posterTitle').textContent = title;
  document.getElementById('posterRoman').textContent = roman;
  document.getElementById('posterDigit').textContent = digit;
  document.getElementById('posterBody').textContent = body;
  el.classList.add('on');
  if (!S.flags['poster' + roman]) {
    S.flags['poster' + roman] = true;
    S.postersFound = (S.postersFound || 0) + 1;
    if (S.postersFound === 4) say('TILLY: Four numbers. The keypad by the gate wants them in order.', 5);
  }
}
function closePoster() {
  document.getElementById('poster').classList.remove('on');
  S.paused = false;
  requestLock();
}

/* ---------------- zones / flow ---------------- */
function clearZone() {
  if (!S.zone) return;
  RAY.length = 0;
  scene.remove(S.zone.group);
  S.zone.group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  S.zone = null;
}
function enterZone(id) {
  fadeTo(1, 0.55, () => {
    clearZone();
    const zn = buildZone(id);
    S.zoneId = id;
    player.pos.copy(zn.spawn);
    player.pos.y = 1.7;
    player.vel.set(0, 0, 0);
    player.grapple = null;
    player.charge = 0;
    S.zone.spawn = zn.spawn.clone();
    setupEnemyForZone(id, zn);
    document.getElementById('zoneName').textContent = zn.name;
    const z = document.getElementById('zoneCard');
    z.classList.add('on');
    setTimeout(() => z.classList.remove('on'), 2600);
    onZoneStart(id);
    fadeTo(0, 0.9);
  });
}
function setupEnemyForZone(id, zn) {
  if (id >= 3) {
    enemy.active = true;
    const spawns = { 3: [19, 13], 4: [17, 2], 5: [3, 2], 6: [18, 2], 7: [10, 1] };
    zn.enemySpawn = spawns[id] || [10, 1];
    enemyPlace(zn.enemySpawn[0], zn.enemySpawn[1]);
    enemy.speed = id === 7 ? 3.0 : 2.1;
    enemy.chaseSpeed = id === 7 ? 5.2 : 4.5;
    enemy.mesh.visible = true;
  } else { enemy.active = false; enemy.mesh.visible = false; }
  enemy.mesh.scale.setScalar(id === 7 ? 1.12 : 1.05);
}
function onZoneStart(id) {
  if (S.reachReady) document.getElementById('reachHud').classList.add('on');
  if (id === 1) {
    setObjective(S.reachReady ? 'Open the turnstile gate.' : 'Find something to open the gate with.');
    if (!S.reachReady) say('TILLY: You came back. They always come back. Look for my arm — it still works.', 6);
  }
  if (id === 2) {
    setObjective('Power both sockets to open the pier gate.');
    say('TILLY: The midway has no power. Draw a charge from the coil with the spark tip, then give it to a socket.', 8);
    if (S.flags.z2a) setObjective('Socket A live. Charge up again and hit socket B — up on the kiosk roof.');
  }
  if (id === 3) {
    setObjective('Find the fuses (0/3).');
    say('TILLY: The funhouse ate three fuses. Find them, fit them in the box by the door. And keep quiet — it walks these halls.', 8);
    if ((S.flags.z3fuse || 0) >= 3) setObjective('Fit the fuses in the box by the gate.');
    if (S.flags.z3fit) setObjective('The funhouse gate is open.');
  }
  if (id === 4) {
    setObjective('Bend the light into the receiver.');
    say('TILLY: Three mirrors. Forty-five degrees each. Bend the red light into the eye on the far wall.', 7);
    if (S.flags.z3done) { if (S.zone.gate) S.zone.gate.open(); setObjective('The mirror gate is open.'); }
  }
  if (id === 5) {
    setObjective('Find the four digits and open the keypad.');
    say('TILLY: Four posters, four numbers, oldest to newest. Do not guess — guessing is loud.', 7);
    if (S.flags.z4done) { S.flags.z4run = true; if (S.zone.gate) S.zone.gate.open(); }
  }
  if (id === 6) {
    setObjective('Open the pressure valves (0/3).');
    say('TILLY: Those wheels are up on the far wall. Too high to reach with your hands — use the hook, from back here.', 8);
    if ((S.flags.z6valves || 0) >= 3) setObjective('Pressure released. The gate is open.');
  }
  if (id === 7) {
    setObjective('Reach the boat at the end of the pier.');
    say('TILLY: It is loose. It hunts by sound. Walk. Crouch. Do not run unless you must.', 8);
    SFX.stinger();
  }
}

/* ---------------- fade / flash / screens ---------------- */
function fadeTo(v, dur, cb) {
  const el = document.getElementById('fade');
  el.style.transition = 'opacity ' + dur + 's ease';
  el.style.opacity = v;
  if (cb) setTimeout(cb, dur * 1000 * 0.92);
}
function flashScreen(color, amt) {
  const el = document.getElementById('flash');
  el.style.background = color;
  el.style.opacity = amt;
  setTimeout(() => { el.style.transition = 'opacity .5s'; el.style.opacity = 0; }, 60);
}

/* ---------------- menus ---------------- */
function startGame() {
  SFX.init(); SFX.resume();
  const menuEl = document.getElementById('menu');
  menuEl.classList.add('gone');
  menuEl.style.opacity = '0';
  menuEl.style.pointerEvents = 'none';
  document.getElementById('hud').classList.add('on');
  S.state = 'play';
  S.runTime = 0;
  S.flags = {}; S.catches = 0; S.reachReady = false; S.postersFound = 0;
  player.tip = 'hook'; hudTip();
  enterZone(1);
  requestLock();
  SFX.setWind(0.09, 380);
  SFX.setMusic(1);
}
function togglePause(force) {
  if (S.state === 'menu' || S.state === 'end') return;
  const want = force === true ? true : !S.paused;
  if (want === S.paused) return;
  S.paused = want;
  document.getElementById('pause').classList.toggle('on', want);
  if (want) { if (document.exitPointerLock) document.exitPointerLock(); }
  else requestLock();
}
function restartGame() {
  S.paused = false;
  document.getElementById('pause').classList.remove('on');
  document.getElementById('end').classList.remove('on');
  document.getElementById('reachHud').classList.remove('on');
  S.state = 'play';
  S.flags = {}; S.catches = 0; S.reachReady = false; S.postersFound = 0;
  player.charge = 0; player.dead = false;
  enterZone(1);
}
function finishGame() {
  S.state = 'end';
  try { if (typeof Save !== 'undefined') Save.clear(); } catch (e) { }
  if (document.exitPointerLock) document.exitPointerLock();
  document.getElementById('end').classList.add('on');
  document.getElementById('endStats').textContent =
    'Time on the pier: ' + fmtTime(S.runTime) + '   ·   Times caught: ' + S.catches + '   ·   Posters read: ' + (S.postersFound || 0) + '/4';
  SFX.setMusic(0.25); SFX.setWind(0.05);
}
function fmtTime(s) {
  const m = Math.floor(s / 60), ss = Math.floor(s % 60);
  return m + ':' + String(ss).padStart(2, '0');
}

/* ---------------- main loop ---------------- */
let lastT = 0;
function loop(t) {
  requestAnimationFrame(loop);
  if (!lastT) lastT = t;
  let dt = (t - lastT) / 1000;
  lastT = t;
  dt = Math.min(dt, 0.05);
  S.t += dt;

  if (S.state === 'menu') {
    camera.position.set(Math.sin(S.t * 0.12) * 6, 2.4 + Math.sin(S.t * 0.2) * 0.2, 16);
    camera.rotation.set(-0.05, Math.sin(S.t * 0.1) * 0.4, 0, 'YXZ');
    if (S.zone && S.zone.update) S.zone.update(dt);
    renderer.render(scene, camera);
    return;
  }
  if (S.paused) { renderer.render(scene, camera); return; }

  if (S.state === 'play') {
    S.runTime += dt;
    updatePlayer(dt);
    updateEnemy(dt);
    updateScriptedPass(dt);
    if (S.zone && S.zone.update) S.zone.update(dt);
    updateFocus();
    hudCharge();
    updateSay(dt);
    updateToast(dt);
    const d = S.enemyDist || 99;
    const tension = enemy.active ? clamp(1 - d / 22, 0, 1) : 0;
    SFX.tickMusic(dt, tension);
    if (enemy.active && d < 16) {
      S.heartT = (S.heartT || 0) - dt;
      if (S.heartT <= 0) { SFX.heart(clamp(1 - d / 16, 0, 1)); S.heartT = clamp(d / 16, 0.35, 1.1); }
    }
    if (S.zoneId === 7) {
      const f = Math.random() < 0.02 ? rnd(0.2, 1) : 1;
      flashlight.intensity = S.lampOn ? 460 * f : 0;
    }
  }
  renderer.render(scene, camera);
}

/* ---------------- ui wiring ---------------- */
function wireUI() {
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
  on('startBtn', () => startGame());
  on('resumeBtn', () => togglePause(false));
  on('restartBtn', () => restartGame());
  on('againBtn', () => restartGame());
  on('padClose', () => closeKeypad());
  on('posterClose', () => closePoster());
  document.querySelectorAll('.padGrid button').forEach(b => {
    b.addEventListener('click', () => pressDigit(b.getAttribute('data-d')));
  });
  on('tbReach', () => fireReach());
  on('tbUse', () => doInteract());
  on('tbTip', () => setTip(player.tip === 'hook' ? 'spark' : 'hook'));
  window.addEventListener('keydown', (e) => {
    const kp = document.getElementById('keypad');
    const po = document.getElementById('poster');
    if (kp.classList.contains('on')) {
      if (/^[0-9]$/.test(e.key)) pressDigit(e.key);
      else if (e.key === 'Escape') closeKeypad();
    } else if (po.classList.contains('on')) {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'e') closePoster();
    }
  });
}

/* ---------------- boot ---------------- */
function initGame() {
  materials();
  initRenderer();
  initInput();
  wireUI();
  initEnemy();
  raycaster = new THREE.Raycaster();
  const zn = buildZone(1);
  zn.spawn = new THREE.Vector3(worldOf(10, 12).x, 1.7, worldOf(10, 12).z);
  S.zone = zn;
  document.getElementById('build').textContent = 'build ' + (window.__BUILD__ || 'dev');
  requestAnimationFrame(loop);
}
window.__game = {
  S, player, enemy, enterZone, startGame, pressDigit, checkCode, showPoster, closePoster, closeKeypad,
  get zone() { return S.zone; },
  get focus() { return focus ? focus.userData.act.kind : null; },
  get focusDist() { return focusDist; },
  get rayCount() { return RAY.length; },
  updateBeamNow() { updateBeam(S.zone); },
  mirrors() { return S.zone.mirrors; },
  forceFocus() { updateFocus(); return { kind: focus ? focus.userData.act.kind : null, d: focusDist, prompt: document.getElementById('prompt').textContent }; }
};
initGame();
