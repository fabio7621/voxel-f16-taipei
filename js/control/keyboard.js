// 鍵盤:飛行操作、發射與返回編隊
(() => {
  const { fireMissile, state, input, releaseControl, isStickActive } = Game;

  const keys = {};

  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (e.code === 'Space') { e.preventDefault(); if (state.mode === 'fly') fireMissile(state.activeJet); }
    if (e.code === 'Escape' && state.mode === 'fly') releaseControl();
  });
  window.addEventListener('keyup', e => keys[e.code] = false);

  // 鍵盤優先;沒按鍵且搖桿也放開時,輸入歸零
  function readKeyInput() {
    let p = 0, rl = 0;
    if (keys['ArrowUp'] || keys['KeyW']) p += 1;
    if (keys['ArrowDown'] || keys['KeyS']) p -= 1;
    if (keys['ArrowRight'] || keys['KeyD']) rl += 1;
    if (keys['ArrowLeft'] || keys['KeyA']) rl -= 1;
    if (p || rl) { input.pitch = p; input.roll = rl; }
    else if (!isStickActive()) { input.pitch = 0; input.roll = 0; }
    input.boost = !!keys['ShiftLeft'] || !!keys['ShiftRight'];
  }

  Object.assign(Game, { readKeyInput });
})();
