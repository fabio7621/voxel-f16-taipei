// 模式狀態:環繞 / 駕駛 / 歸隊的切換與共用飛行狀態
(() => {
  const { scene, helpEl, tagEl, exitBtn, stickEl } = Game;

  // mode:'orbit' 環繞 / 'fly' 駕駛 / 'return' 歸隊中
  const state = { mode: 'orbit', activeJet: null };
  const flight = { yaw: 0, pitch: 0, bank: 0, speed: 17 };
  const input = { pitch: 0, roll: 0, boost: false };

  const HELP_ORBIT = '編隊繞行台北市巡航中\n拖曳　360° 環繞檢視　　滾輪 / 雙指　縮放\n點擊戰機　接管駕駛\n試試低空穿越台北 101!';
  const HELP_FLY = '↑↓ / W S　俯仰　　← → / A D　滾轉\nSHIFT　加速　　空白鍵 / 點擊畫面　發射飛彈\n壓坡度才會轉彎 · 俯衝增速 / 爬升減速\nESC　返回編隊';
  helpEl.textContent = HELP_ORBIT;

  function setMode(m) {
    state.mode = m;
    const flying = m === 'fly';
    exitBtn.style.display = flying ? 'block' : 'none';
    stickEl.style.display = flying ? 'block' : 'none';
    helpEl.textContent = flying ? HELP_FLY : HELP_ORBIT;
  }

  function takeControl(jet) {
    state.activeJet = jet;
    jet.userData.docking = false;
    scene.attach(jet);
    const e = new THREE.Euler().setFromQuaternion(jet.getWorldQuaternion(new THREE.Quaternion()), 'YXZ');
    flight.yaw = e.y; flight.pitch = -e.x; flight.bank = e.z;
    setMode('fly');
    tagEl.textContent = '→ 接管 ' + jet.userData.base.name;
    tagEl.style.opacity = 1;
    setTimeout(() => tagEl.style.opacity = 0, 1400);
  }

  function releaseControl() {
    if (!state.activeJet) return;
    setMode('return');
    tagEl.textContent = '← ' + state.activeJet.userData.base.name + ' 歸隊中';
    tagEl.style.opacity = 1;
    setTimeout(() => tagEl.style.opacity = 0, 1400);
  }

  exitBtn.addEventListener('click', releaseControl);

  Object.assign(Game, { state, flight, input, setMode, takeControl, releaseControl });
})();
