// 粒子系統:火花與煙塵各用一個 InstancedMesh 一次畫完;粒子不淡出,而是縮小到消失
(() => {
  const { GROUND, scene, boxGeo } = Game;

  const MAX_PARTICLES = 500;   // 每一類的上限

  function createPool(material) {
    const mesh = new THREE.InstancedMesh(boxGeo, material, MAX_PARTICLES);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0, new THREE.Color());
    mesh.count = 0;
    scene.add(mesh);
    return { mesh, particles: [] };
  }
  const sparks = createPool(new THREE.MeshBasicMaterial());   // 自發光,會產生光暈
  const smoke = createPool(new THREE.MeshLambertMaterial());

  function spawnParticle(pos, vel, color, size, life, gravity, glowing) {
    const { particles } = glowing ? sparks : smoke;
    if (particles.length >= MAX_PARTICLES) particles.shift();
    particles.push({
      pos: pos.clone(), vel, size, life, maxLife: life, gravity,
      color: new THREE.Color(color),
      turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random()*3, Math.random()*3, 0))
    });
  }

  function moveParticle(p, dt) {
    p.vel.y -= p.gravity * dt;
    p.pos.addScaledVector(p.vel, dt);
    if (p.pos.y < GROUND + 0.25) { // 落地反彈
      p.pos.y = GROUND + 0.25;
      p.vel.y *= -0.35;
      p.vel.x *= 0.7; p.vel.z *= 0.7;
    }
  }

  const matrix = new THREE.Matrix4(), scale = new THREE.Vector3(), tint = new THREE.Color();
  function updatePool(pool, dt, brightnessAt) {
    pool.particles.forEach(p => { p.life -= dt; });
    pool.particles = pool.particles.filter(p => p.life > 0);
    pool.particles.forEach((p, i) => {
      moveParticle(p, dt);
      const remaining = p.life / p.maxLife;
      pool.mesh.setMatrixAt(i, matrix.compose(p.pos, p.turn, scale.setScalar(p.size * Math.sqrt(remaining))));
      pool.mesh.setColorAt(i, tint.copy(p.color).multiplyScalar(brightnessAt(remaining)));
    });
    pool.mesh.count = pool.particles.length;
    pool.mesh.instanceMatrix.needsUpdate = pool.mesh.instanceColor.needsUpdate = true;
  }

  function updateParticles(dt) {
    updatePool(sparks, dt, remaining => 0.5 + 2 * remaining);   // 由熾亮燒成餘燼
    updatePool(smoke, dt, () => 1);
  }

  Object.assign(Game, { spawnParticle, updateParticles });
})();
