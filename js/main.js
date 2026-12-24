// 進入點:動畫主迴圈
(() => {
  const {
    resize, renderFrame, updateWater, spdEl, altEl, randVec, updateBeacon, updateTraffic,
    spawnParticle, updateParticles, updateSky, squadron, updateCircuit, updateFormation,
    updateMissiles, updateFireCooldown, state, orbit, applyOrbitCamera, updateFlight,
    updateReturn
  } = Game;

  const clock = new THREE.Clock();
  const focus = new THREE.Vector3();
  const orbitTarget = new THREE.Vector3();

  // 環繞鏡頭目標平滑跟隨編隊
  function updateOrbitTarget(dt) {
    orbitTarget.copy(squadron.position).y += 0.5;
    orbit.target.lerp(orbitTarget, 1 - Math.exp(-4 * dt));
  }

  function emitActiveJetTrail(activeJet) {
    if (Math.random() >= 0.4) return;
    const p = new THREE.Vector3(0, 0, -3); activeJet.localToWorld(p);
    const back = new THREE.Vector3(0, 0, -1).applyQuaternion(activeJet.quaternion).multiplyScalar(7);
    spawnParticle(p, back.add(randVec(0.6)), 0xcfd8de, 0.16, 0.5, 0, false);
  }

  function updateOrbit() {
    applyOrbitCamera();
    spdEl.textContent = 'SPD 480KT';
    altEl.textContent = 'ALT 1200FT';
  }

  function updateMode(dt) {
    if (state.mode === 'fly') updateFlight(dt);
    else if (state.mode === 'return') updateReturn(dt);
    else updateOrbit();
  }

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    updateFireCooldown(dt);
    updateFormation(dt, t, state.activeJet);
    updateCircuit(dt, t);
    updateOrbitTarget(dt);
    if (state.activeJet) emitActiveJetTrail(state.activeJet);
    updateBeacon(t);
    updateWater(t);
    updateTraffic(dt);
    updateMode(dt);

    // updateMode 可能切換模式,之後才決定焦點
    const flying = state.mode === 'fly';
    focus.copy(flying ? state.activeJet.position : orbit.target);
    updateSky(focus, flying ? 0.4 : 1, dt);
    updateMissiles(dt);
    updateParticles(dt);
    renderFrame();
  }

  orbit.target.copy(squadron.position).y += 0.5; // 開場即對準編隊
  resize();
  applyOrbitCamera();
  animate();
})();
