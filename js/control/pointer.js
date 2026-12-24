// 指標事件:拖曳環繞、縮放、點擊接管或射擊
(() => {
  const { canvas, camera, jets, fireMissile, state, takeControl, orbit } = Game;

  let dragging = false, moved = 0, lastX = 0, lastY = 0, pinchDist = 0;
  const pointers = new Map();

  canvas.addEventListener('pointerdown', e => {
    pointers.set(e.pointerId, e);
    dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, e);
    if (state.mode !== 'orbit') return;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (pinchDist) orbit.radius = THREE.MathUtils.clamp(orbit.radius * (pinchDist / d), 8, 70);
      pinchDist = d; moved = 99;
      return;
    }
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    moved += Math.abs(dx) + Math.abs(dy);
    orbit.theta -= dx * 0.006;
    orbit.phi = THREE.MathUtils.clamp(orbit.phi - dy * 0.005, 0.2, Math.PI / 2 + 0.45);
    lastX = e.clientX; lastY = e.clientY;
  });
  canvas.addEventListener('pointerup', e => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchDist = 0;
    if (pointers.size === 0) dragging = false;
    if (moved < 6) fireOrSelectAt(e.clientX, e.clientY);
  });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    if (state.mode === 'orbit') orbit.radius = THREE.MathUtils.clamp(orbit.radius + e.deltaY * 0.02, 8, 70);
  }, { passive: false });

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function fireOrSelectAt(cx, cy) {
    if (state.mode === 'fly') { fireMissile(state.activeJet); return; }
    if (state.mode !== 'orbit') return;
    ndc.set((cx / canvas.clientWidth) * 2 - 1, -(cy / canvas.clientHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(jets, true);
    if (!hits.length) return;
    let obj = hits[0].object;
    while (obj && !obj.userData.isJet) obj = obj.parent;
    if (obj) takeControl(obj);
  }
})();
