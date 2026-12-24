// F-16 編隊:隊形、繞城巡航路徑與僚機擺動
(() => {
  const { scene, randVec, buildF16, flickerFlame, spawnParticle } = Game;

  const squadron = new THREE.Group();
  scene.add(squadron);
  const jets = [];
  const formation = [
    { x: 0,    y: 1.2,  z: 2.5,  phase: 0.0, name: 'JET-1' },
    { x: -4.6, y: 0.2,  z: -2.0, phase: 1.9, name: 'JET-2' },
    { x: 4.6,  y: -0.4, z: -2.0, phase: 4.1, name: 'JET-3' }
  ];
  formation.forEach(f => {
    const jet = buildF16();
    jet.position.set(f.x, f.y, f.z);
    jet.userData.base = f;
    squadron.add(jet);
    jets.push(jet);
  });

  // 編隊繞城巡航路徑(以市中心為圓心)
  const circuit = { cx: 0, cz: -6, cy: 5, radius: 42, angle: 0, speed: 0.09 };
  function updateCircuit(dt, t) {
    circuit.angle += circuit.speed * dt;
    const a = circuit.angle;
    squadron.position.set(
      circuit.cx + circuit.radius * Math.sin(a),
      circuit.cy + Math.sin(t * 0.4) * 1.6,   // 緩慢的高度起伏
      circuit.cz + circuit.radius * Math.cos(a)
    );
    // 機頭朝切線方向 + 輕微擺動
    squadron.rotation.y = Math.atan2(Math.cos(a), -Math.sin(a)) + Math.sin(t * 0.5) * 0.05;
    // 編隊沿圓周左轉繞行 → 向圓心(左側)壓坡度,左翼下沉
    squadron.rotation.z = -0.22 + Math.sin(t * 0.7) * 0.04;
  }
  updateCircuit(0, 0); // 先就定位

  const dockPos = new THREE.Vector3();
  const dockQuat = new THREE.Quaternion();
  const dockEuler = new THREE.Euler(0, 0, 0, 'YXZ');

  // 編隊中的戰機沿擺動軌跡飛行;駕駛中(或歸隊途中)的 activeJet 不受影響
  function updateFormation(dt, t, activeJet) {
    jets.forEach(jet => {
      if (jet === activeJet) return;
      const f = jet.userData.base;
      dockPos.set(
        f.x + Math.sin(t * 0.6 + f.phase) * 0.5,
        f.y + Math.sin(t * 1.3 + f.phase) * 0.55,
        f.z
      );
      dockEuler.set(
        Math.sin(t * 1.1 + f.phase * 2) * 0.05,
        Math.sin(t * 0.5 + f.phase) * 0.06,
        Math.sin(t * 0.9 + f.phase) * 0.16
      );
      if (jet.userData.docking) {
        // 剛歸隊:位置與姿態指數收斂到編隊擺動軌跡
        const k = 1 - Math.exp(-3 * dt);
        jet.position.lerp(dockPos, k);
        dockQuat.setFromEuler(dockEuler);
        jet.quaternion.slerp(dockQuat, k);
        if (jet.position.distanceToSquared(dockPos) < 0.01 && jet.quaternion.angleTo(dockQuat) < 0.02)
          jet.userData.docking = false;
      } else {
        jet.position.copy(dockPos);
        jet.rotation.copy(dockEuler);
      }
      flickerFlame(jet, 1);
      if (Math.random() < 0.3) {
        const p = new THREE.Vector3(0, 0, -3); jet.localToWorld(p);
        spawnParticle(p, randVec(0.6).setZ(-6 - Math.random()*3), 0xcfd8de, 0.16, 0.5, 0, false);
      }
    });
  }

  Object.assign(Game, { squadron, jets, updateCircuit, updateFormation });
})();
