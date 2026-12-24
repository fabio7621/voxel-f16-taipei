// 飛彈:建模、發射、飛行與爆炸
(() => {
  const { GROUND, scene, countEl, flashEl, boxGeo, mat, glowMat, randVec, pickRandom, spawnParticle } = Game;

  const missiles = [];
  let fired = 0, fireCooldown = 0;

  const exhaustMat = glowMat(0xffa23a, 2.8);
  function buildMissile() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(boxGeo, mat(0xf2f5f7)); body.scale.set(.24,.24,1.5); g.add(body);
    const tip = new THREE.Mesh(boxGeo, mat(0xd1342f)); tip.scale.set(.18,.18,.35); tip.position.z = .9; g.add(tip);
    for (const a of [[0.2,0],[-0.2,0],[0,0.2],[0,-0.2]]) {
      const fin = new THREE.Mesh(boxGeo, mat(0x6c8094));
      fin.scale.set(.3,.3,.3).multiply(new THREE.Vector3(a[0]?1.4:.25, a[1]?1.4:.25, 1));
      fin.position.set(a[0], a[1], -0.65); g.add(fin);
    }
    const exhaust = new THREE.Mesh(boxGeo, exhaustMat); exhaust.scale.set(.2,.2,.7); exhaust.position.z = -1.05; g.add(exhaust);
    return g;
  }

  function fireMissile(jet) {
    if (fireCooldown > 0) return;
    fireCooldown = 0.18;
    const hpLocal = jet.userData.hardpoints[jet.userData.nextHp];
    jet.userData.nextHp = (jet.userData.nextHp + 1) % 2;
    const start = hpLocal.clone(); jet.localToWorld(start);
    const q = jet.getWorldQuaternion(new THREE.Quaternion());
    const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(q);

    const m = buildMissile();
    m.position.copy(start);
    m.quaternion.copy(q);
    scene.add(m);
    missiles.push({ m, dir, speed: 30, life: 1.6 });

    for (let i = 0; i < 8; i++) {
      spawnParticle(start.clone(),
        dir.clone().multiplyScalar(-3 - Math.random()*3).add(randVec(2)),
        i % 2 ? 0xffc14d : 0xff7a1f, 0.28 + Math.random()*.2, .35, 0, true);
    }
    fired++; countEl.textContent = fired;
  }

  const FIRE_COLORS = [0xffe28a, 0xffa03a, 0xff5c22, 0xff3d14];
  const SOOT_COLORS = [0x3d4560, 0x59637f, 0x848da3];
  function explode(pos, big) {
    const force = big ? 1.25 : 1;
    const spawnAt = (...looks) => spawnParticle(pos, ...looks);
    spawnAt(new THREE.Vector3(), 0xfff3c4, 3.6 * force, .2, 0, true);          // 核心閃光
    for (let i = 0; i < 28; i++) {                                              // 火球
      spawnAt(randVec(17 * force), FIRE_COLORS[i % 4], 0.6 + Math.random() * .8, .4 + Math.random() * .5, 9, true);
    }
    for (let i = 0; i < 12; i++) {                                              // 往上翻騰的濃煙
      spawnAt(randVec(7 * force).setY(2 + Math.random() * 6), pickRandom(SOOT_COLORS), 0.9 + Math.random() * 1.1, .8 + Math.random() * .7, -2, false);
    }
    for (let i = 0; i < 18; i++) {                                              // 貼地擴散的震波環
      const angle = i / 18 * Math.PI * 2;
      spawnAt(new THREE.Vector3(Math.cos(angle) * 17 * force, 0, Math.sin(angle) * 17 * force), 0xfff7e0, 0.5, .32, 0, false);
    }
    flashEl.style.opacity = 0.25;
    setTimeout(() => flashEl.style.opacity = 0, 60);
  }

  function updateMissiles(dt) {
    for (let i = missiles.length - 1; i >= 0; i--) {
      const ms = missiles[i];
      ms.life -= dt;
      ms.speed += 20 * dt;
      ms.m.position.addScaledVector(ms.dir, ms.speed * dt);
      if (Math.random() < 0.85) {
        spawnParticle(ms.m.position.clone().addScaledVector(ms.dir, -0.8),
          randVec(0.8), Math.random() < .5 ? 0xdfe6ea : 0xb8c2c9, 0.22 + Math.random()*.15, .6, 0.5, false);
      }
      const hitGround = ms.m.position.y <= GROUND + 0.5;
      if (ms.life <= 0 || hitGround) {
        if (hitGround) ms.m.position.y = GROUND + 0.5;
        explode(ms.m.position, hitGround);
        scene.remove(ms.m);
        missiles.splice(i, 1);
      }
    }
  }

  function updateFireCooldown(dt) {
    fireCooldown -= dt;
  }

  Object.assign(Game, { fireMissile, updateMissiles, updateFireCooldown });
})();
