// 環繞模式的軌道攝影機
(() => {
  const { camera } = Game;

  const orbit = { theta: 0.7, phi: 1.02, radius: 24, target: new THREE.Vector3(0, 0.5, 0) };
  function applyOrbitCamera() {
    const { theta, phi, radius, target } = orbit;
    camera.position.set(
      target.x + radius * Math.sin(phi) * Math.sin(theta),
      target.y + radius * Math.cos(phi),
      target.z + radius * Math.sin(phi) * Math.cos(theta)
    );
    camera.lookAt(target);
  }

  Object.assign(Game, { orbit, applyOrbitCamera });
})();
