// 虛擬搖桿(觸控裝置的俯仰 / 滾轉)
(() => {
  const { stickEl, knobEl, input } = Game;

  let stickId = null;
  stickEl.addEventListener('pointerdown', e => {
    e.stopPropagation(); stickId = e.pointerId;
    stickEl.setPointerCapture(e.pointerId);
    moveStick(e);
  });
  stickEl.addEventListener('pointermove', e => { if (e.pointerId === stickId) moveStick(e); });
  function endStick(e) {
    if (e.pointerId !== stickId) return;
    stickId = null;
    input.pitch = 0; input.roll = 0;
    knobEl.style.left = '50%'; knobEl.style.top = '50%';
  }
  stickEl.addEventListener('pointerup', endStick);
  stickEl.addEventListener('pointercancel', endStick);
  function moveStick(e) {
    const r = stickEl.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const max = r.width / 2 - 18;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx *= max / len; dy *= max / len; }
    knobEl.style.left = `calc(50% + ${dx}px)`;
    knobEl.style.top = `calc(50% + ${dy}px)`;
    input.roll = dx / max;
    input.pitch = -dy / max;
  }

  const isStickActive = () => stickId !== null;

  Object.assign(Game, { isStickActive });
})();
