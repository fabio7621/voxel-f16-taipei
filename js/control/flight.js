// 飛行物理(簡化空氣動力學)、追蹤鏡頭與自動歸隊
(() => {
  const {
    GROUND, camera, tagEl, spdEl, altEl, squadron, state, flight, input, setMode,
    flickerFlame, applyOrbitCamera, readKeyInput
  } = Game;

  const G = 9.8;          // 重力加速度(遊戲單位)
  const STALL_SPEED = 9;  // 失速速度
  const MIN_ALT = GROUND + 3; // 最低飛行高度
  const forward = new THREE.Vector3(); // 重複使用,避免每幀配置

  function updateFlight(dt) {
    const { activeJet } = state;
    readKeyInput();
    // 滾轉:右壓桿 = 右滾,放開後副翼回中、緩慢回平
    if (input.roll) flight.bank = THREE.MathUtils.clamp(flight.bank + input.roll * 2.8 * dt, -1.05, 1.05);
    else flight.bank *= Math.max(0, 1 - 2.4 * dt);
    // 俯仰:放開後配平回平
    if (input.pitch) flight.pitch = THREE.MathUtils.clamp(flight.pitch + input.pitch * 1.7 * dt, -1.25, 1.25);
    else flight.pitch *= Math.max(0, 1 - 0.5 * dt);

    // 協調轉彎:轉彎率 ω = g·tanφ / V
    // → 必須先壓坡度(bank)才會轉彎,且速度越快、轉彎半徑越大
    flight.yaw -= (G * Math.tan(flight.bank) / flight.speed) * dt;

    // 能量管理:推力使速度朝目標收斂,
    // 重力沿航跡分量 g·sin(γ) → 爬升損失空速、俯衝換取空速
    const thrust = input.boost ? 30 : 18;
    flight.speed += ((thrust - flight.speed) * 1.2 - Math.sin(flight.pitch) * G * 0.55) * dt;
    flight.speed = THREE.MathUtils.clamp(flight.speed, 5, 40);

    // 失速:空速低於失速速度,升力不足 → 機鼻自動下垂換取空速
    const stalled = flight.speed < STALL_SPEED;
    if (stalled) {
      flight.pitch -= (STALL_SPEED - flight.speed) * 0.35 * dt;
      tagEl.textContent = '▲ STALL 失速 — 俯衝恢復空速';
      tagEl.style.opacity = 1;
    } else if (tagEl.textContent.includes('STALL')) {
      tagEl.style.opacity = 0;
    }

    // 姿態:rotation.z = +bank → 右滾右翼下沉、左滾左翼下沉
    activeJet.rotation.set(-flight.pitch, flight.yaw, flight.bank, 'YXZ');
    forward.set(0, 0, 1).applyQuaternion(activeJet.quaternion);
    activeJet.position.addScaledVector(forward, flight.speed * dt);
    // 升力垂直分量 L·cosφ:坡度越大,垂直升力越少 → 大坡度轉彎會掉高度
    activeJet.position.y -= (1 - Math.cos(flight.bank)) * 5.5 * dt;

    // 低空保護:不撞穿地面
    if (activeJet.position.y < MIN_ALT) {
      activeJet.position.y = MIN_ALT;
      if (flight.pitch < 0) flight.pitch = 0;
    }

    updateChaseCamera(activeJet, dt);
    flickerFlame(activeJet, input.boost ? 2.2 : 1);
    updateFlightHud(activeJet);
  }

  // 第三人稱追蹤鏡頭:指數平滑跟在機尾後上方
  function updateChaseCamera(activeJet, dt) {
    const camOffset = forward.clone().multiplyScalar(-11).add(new THREE.Vector3(0, 3.2, 0));
    const desired = activeJet.position.clone().add(camOffset);
    camera.position.lerp(desired, 1 - Math.exp(-5 * dt));
    if (camera.position.y < GROUND + 1.5) camera.position.y = GROUND + 1.5;
    const lookAt = activeJet.position.clone().addScaledVector(forward, 6);
    camera.lookAt(lookAt);
  }

  function updateFlightHud(activeJet) {
    spdEl.textContent = 'SPD ' + Math.round(flight.speed * 28) + 'KT';
    altEl.textContent = 'ALT ' + Math.max(0, Math.round((activeJet.position.y - GROUND) * 55)) + 'FT';
  }

  // 自動駕駛飛回隊形位置,夠近時交還編隊
  function updateReturn(dt) {
    const { activeJet } = state;
    const f = activeJet.userData.base;
    const target = squadron.localToWorld(new THREE.Vector3(f.x, f.y, f.z));
    const toT = target.clone().sub(activeJet.position);
    const dist = toT.length();

    if (dist < 2.2) {
      squadron.attach(activeJet);
      activeJet.userData.docking = true; // 交給主迴圈平滑融入編隊,避免瞬間跳位
      state.activeJet = null;
      setMode('orbit');
      return;
    }
    toT.normalize();
    const yawT = Math.atan2(toT.x, toT.z);
    const pitchT = Math.asin(THREE.MathUtils.clamp(toT.y, -1, 1));
    let dy = yawT - flight.yaw;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    flight.yaw += dy * Math.min(1, 2.2 * dt);
    flight.pitch += (pitchT - flight.pitch) * Math.min(1, 2.2 * dt);
    flight.bank += (THREE.MathUtils.clamp(-dy * 1.4, -0.8, 0.8) - flight.bank) * Math.min(1, 3 * dt);
    flight.speed += (Math.min(20, 8 + dist) - flight.speed) * Math.min(1, 2 * dt);

    activeJet.rotation.set(-flight.pitch, flight.yaw, flight.bank, 'YXZ');
    forward.set(0, 0, 1).applyQuaternion(activeJet.quaternion);
    activeJet.position.addScaledVector(forward, Math.min(flight.speed, dist / dt * 0.9) * dt);
    if (activeJet.position.y < MIN_ALT) activeJet.position.y = MIN_ALT;

    applyOrbitCamera();
  }

  Object.assign(Game, { updateFlight, updateReturn });
})();
