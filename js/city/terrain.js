// 地形:地面(含街道網格)、淡水河與跨河橋
(() => {
  const { GROUND, CITY_HALF, scene, mat, vox, voxMany, groundMaterial, waterMaterial } = Game;

  const LAND_SIZE = 1100;    // 地面延伸到盆地外,邊緣隱沒在霧氣裡
  const RIVER_REACH = 320;

  const city = new THREE.Group();
  scene.add(city);

  // 地面:街道、標線、人行道都由 groundMaterial 畫出
  const land = vox(city, 0, GROUND - 0.6, 0, LAND_SIZE, 1.2, LAND_SIZE, 0xffffff, true);
  land.material = groundMaterial;
  land.castShadow = false;

  // ---- 淡水河(西側蜿蜒;出了市區向西北流往出海口)----
  const riverXAt = z => -64 + Math.sin(z * 0.045) * 6 - Math.max(0, -CITY_HALF - z) * 0.4;
  const water = [], banks = [];
  for (let z = -RIVER_REACH; z <= RIVER_REACH; z += 8) {
    const x = riverXAt(z);
    water.push({ x, y: GROUND + 0.1, z, sx: 15, sy: 0.22, sz: 8.4, color: 0x2f8fdc });
    for (const side of [-1, 1]) banks.push({ x: x + side * 8.7, y: GROUND + 0.18, z, sx: 2.4, sy: 0.4, sz: 8.4, color: 0x5fae48 }); // 河濱綠帶
  }
  voxMany(city, waterMaterial, water).castShadow = false;
  voxMany(city, mat(0xffffff), banks).castShadow = false;

  // 跨河橋
  for (const bz of [-22, 34]) {
    const x = riverXAt(bz);
    vox(city, x, GROUND + 0.9, bz, 24, 0.5, 3, 0xc9cdd2, true);
    vox(city, x, GROUND + 1.3, bz - 1.4, 24, 0.3, 0.2, 0xd8362a, true);
    vox(city, x, GROUND + 1.3, bz + 1.4, 24, 0.3, 0.2, 0xd8362a, true);
    vox(city, x, GROUND + 3.4, bz, 0.7, 5, 0.7, 0xd8362a, true); // 橋塔
  }

  Object.assign(Game, { city, riverXAt });
})();
