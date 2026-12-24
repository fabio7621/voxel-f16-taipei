// 街道車流
(() => {
  const { GROUND, CITY_HALF, scene, boxGeo, mat } = Game;

  const cars = [];
  const CAR_COLORS = [0xffc21f, 0xe23b2e, 0xf4f1e8, 0xffc21f, 0x2f7fd0, 0x3c4a68]; // 小黃最多
  for (let i = 0; i < 36; i++) {
    const m = new THREE.Mesh(boxGeo, mat(CAR_COLORS[i % CAR_COLORS.length]));
    const alongX = Math.random() < 0.5;
    const lane = (Math.floor(Math.random() * 13) - 6) * 14 + (Math.random() < .5 ? 0.7 : -0.7);
    m.scale.set(alongX ? 1.6 : 0.9, 0.55, alongX ? 0.9 : 1.6);
    m.position.y = GROUND + 0.42;
    m.castShadow = true;
    scene.add(m);
    cars.push({ m, alongX, lane, pos: (Math.random()-.5) * CITY_HALF * 2, speed: (6 + Math.random() * 6) * (Math.random() < .5 ? 1 : -1) });
  }

  function updateTraffic(dt) {
    cars.forEach(c => {
      c.pos += c.speed * dt;
      if (c.pos > CITY_HALF) c.pos = -CITY_HALF;
      if (c.pos < -CITY_HALF) c.pos = CITY_HALF;
      if (c.alongX) { c.m.position.x = c.pos; c.m.position.z = c.lane; }
      else { c.m.position.z = c.pos; c.m.position.x = c.lane; }
    });
  }

  Object.assign(Game, { updateTraffic });
})();
