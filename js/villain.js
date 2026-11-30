/* ============================================================
   MIDWAY OF THE HOLLOW  -  THE CALLIOPE, made worse
   ============================================================ */

var VIL = { arms: [], jaw: null, eyes: [], twitch: 0, stepT: 0, droneT: 0 };

(function () {
  const m = enemy.mesh;
  if (!m) return;

  const dark = new THREE.MeshStandardMaterial({ color: 0x241c14, metalness: 0.7, roughness: 0.65 });
  const brass = new THREE.MeshStandardMaterial({ color: 0x8a6a2e, metalness: 0.92, roughness: 0.3 });

  /* --- long arms with claws --- */
  [-1, 1].forEach(function (side) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.52, 3.1, 0.08);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 1.55, 6), dark);
    upper.position.set(0, -0.78, 0);
    arm.add(upper);
    const fore = new THREE.Group();
    fore.position.set(0, -1.55, 0);
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 1.35, 6), brass);
    f.position.set(0, -0.68, 0);
    fore.add(f);
    for (let i = 0; i < 3; i++) {
      const claw = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.01, 0.45, 4), brass);
      claw.position.set((i - 1) * 0.1, -1.4, 0.06);
      claw.rotation.z = (i - 1) * 0.3;
      fore.add(claw);
    }
    arm.add(fore);
    arm.rotation.x = 0.5;
    arm.rotation.z = side * 0.16;
    m.add(arm);
    VIL.arms.push({ arm: arm, fore: fore, side: side });
  });

  /* --- jaw that drops open when it is hunting --- */
  const jaw = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.1, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x2a0606, emissive: 0x330000, emissiveIntensity: 1.4 })
  );
  jaw.position.set(0, 3.56, 0.38);
  m.add(jaw);
  VIL.jaw = jaw;

  /* --- eyes that flare --- */
  [-0.13, 0.13].forEach(function (x) {
    VIL.eyes.push(glowSprite(x, 3.83, 0.44, 0xff2a10, 0.85, m, 0.85));
  });

  /* --- a hanging hook on the back, silhouette detail --- */
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 6, 12, Math.PI * 1.4), brass);
  hook.position.set(0, 2.6, -0.55);
  hook.rotation.x = Math.PI / 2;
  m.add(hook);
})();

/* ---------------- it hears better ---------------- */
enemy.hear = function (at, amount) {
  if (!this.active) return;
  const d = Math.sqrt(d2(at.x, at.z, this.pos.x, this.pos.z));
  const radius = (8 + amount * 30) * (S.diffHear || 1);
  if (d < radius) {
    this.alert = Math.min(1, this.alert + 0.5);
    this.target.set(at.x, 0, at.z);
    if (this.state !== 'chase') { this.state = 'investigate'; this.path = []; this.pathT = 0; }
  }
};

/* ---------------- hiding is riskier: it checks the locker you used ---------------- */
var hideRush = 1;
function updateHiddenThreat(dt, dist) {
  const h = player.hidden;
  if (!h) return;
  if (dist < 3.8) {
    const base = h.hold ? 0.1 : 0.55;
    h.susp = Math.min(1, h.susp + dt * base * (S.diffSusp || 1) * hideRush);
    if (Math.random() < dt * 4) SFX.burst(0.2, 1400, 0.05, 2);
  } else {
    h.susp = Math.max(0, h.susp - dt * 0.3);
    hideRush = Math.max(1, hideRush - dt * 0.4);
  }
  if (h.susp >= 1 && S.state === 'play') {
    exitLocker(true);
    catchPlayer();
  }
}
const _enterLocker = enterLocker;
enterLocker = function (g) {
  hideRush = (enemy.state === 'chase') ? 2.2 : 1.4;
  _enterLocker(g);
};

/* ---------------- faster, meaner ---------------- */
const _setup = setupEnemyForZone;
setupEnemyForZone = function (id, zn) {
  _setup(id, zn);
  try {
    enemy.speed *= 1.2;
    enemy.chaseSpeed *= 1.3;
  } catch (e) { }
};

/* ---------------- a harder catch ---------------- */
const _catch = catchPlayer;
catchPlayer = function () {
  try {
    player.shake = 2.0;
    SFX.stinger();
    SFX.burst(1.6, 220, 0.34, 0.6);
    flashScreen('#ff1a08', 0.55);
    const j = document.getElementById('jump');
    if (j) { j.classList.add('on'); setTimeout(function () { j.classList.remove('on'); }, 1100); }
  } catch (e) { }
  _catch();
};

/* ---------------- per-frame body language ---------------- */
let _vLast = 0;
const _loop = loop;
loop = function (t) {
  _loop(t);
  const dt = _vLast ? Math.min(0.05, (t - _vLast) / 1000) : 0.016;
  _vLast = t;
  try {
    if (!enemy || !enemy.mesh || !enemy.mesh.visible) return;
    const chasing = enemy.state === 'chase';
    const t2 = S.t;

    // arms sway, and reach forward when hunting
    VIL.arms.forEach(function (a, i) {
      const ph = t2 * (chasing ? 7 : 2.2) + i * 1.7;
      a.arm.rotation.x = (chasing ? 1.15 : 0.5) + Math.sin(ph) * (chasing ? 0.35 : 0.12);
      a.fore.rotation.x = -0.35 + Math.sin(ph + 1) * 0.2;
      a.arm.rotation.z = a.side * (0.16 + Math.sin(t2 * 1.7 + i) * 0.05);
    });

    // jaw drops open when chasing
    if (VIL.jaw) {
      const target = chasing ? 0.55 : 0.06;
      VIL.jaw.rotation.x = VIL.jaw.rotation.x + (target - VIL.jaw.rotation.x) * Math.min(1, dt * 6);
    }
    // eyes flare
    const flare = chasing ? 1.9 : 1.0;
    VIL.eyes.forEach(function (e) {
      const s = 0.85 * flare * (1 + Math.sin(t2 * 16) * 0.14);
      e.scale.set(s, s, 1);
      e.material.opacity = chasing ? 0.95 : 0.6;
    });

    // occasional body twitch
    VIL.twitch -= dt;
    if (VIL.twitch <= 0) {
      VIL.twitch = rnd(1.4, 4.2);
      enemy.mesh.rotation.y += rnd(-0.3, 0.3);
    }

    // heavy footfalls, louder as it closes
    const d = S.enemyDist === undefined ? 99 : S.enemyDist;
    if (d < 26) {
      VIL.stepT -= dt * (chasing ? 1.6 : 0.9);
      if (VIL.stepT <= 0) {
        VIL.stepT = 1;
        const vol = clamp(1 - d / 26, 0, 1);
        SFX.tone(52 + Math.random() * 8, 0.22, 'sine', 0.05 + vol * 0.16, 34);
        SFX.burst(0.16, 180, 0.04 + vol * 0.12, 0.7);
      }
    }

    // low chase drone
    if (chasing && d < 24) {
      VIL.droneT -= dt;
      if (VIL.droneT <= 0) {
        VIL.droneT = 1.1;
        SFX.tone(41, 1.6, 'sawtooth', 0.035 + clamp(1 - d / 24, 0, 1) * 0.05, 38);
      }
    }

    // it does not give up while it can still see or hear you
    if (chasing && d < 22) enemy.cool = Math.max(enemy.cool, -1.2);
  } catch (e) { }
};

window.__vil = VIL;
