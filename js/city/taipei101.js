// 台北 101(主角,精細堆疊)與塔頂警示燈
(() => {
  const { GROUND, city, vox, glowMat } = Game;

  const T101 = new THREE.Group();
  T101.position.set(10, GROUND, -14);
  city.add(T101);
  {
    const JADE = 0x2fa898, JADE_D = 0x1f8a80, BAND = 0xdfe8ec, GOLD = 0xffb52e;
    // 裙樓與廣場
    vox(T101, 0, 0.5, 0, 11, 1, 11, 0xd9d2c4, true);
    vox(T101, 0, 1.4, 3.2, 7, 1.2, 3.4, 0xb9c4cc);
    vox(T101, 0, 1.2, 3.2, 2.2, 1.6, 0.6, GOLD, true); // 入口金框
    // 基座收窄段(下寬上窄)
    const baseW = [7.0, 6.3, 5.6, 4.9];
    baseW.forEach((w, i) => vox(T101, 0, 1.7 + i * 1.3, -0.5, w, 1.3, w, i % 2 ? JADE_D : JADE));
    let y = 1.7 + baseW.length * 1.3;
    // 八節斗形樓段(下窄上寬,101 的招牌輪廓)
    for (let seg = 0; seg < 8; seg++) {
      const widths = [3.6, 4.05, 4.5];
      widths.forEach((w, i) => {
        vox(T101, 0, y + 0.36 + i * 0.72, -0.5, w, 0.72, w, i === 1 ? JADE : JADE_D);
      });
      y += 0.72 * 3;
      vox(T101, 0, y + 0.11, -0.5, 4.7, 0.22, 4.7, BAND, true); // 節間飾帶
      // 四面「如意」金飾
      for (const [dx, dz] of [[0, 2.42], [0, -2.42 - 1], [2.42, -0.5], [-2.42, -0.5]]) {
        const px = dx === 0 ? 0 : dx;
        const pz = dx === 0 ? (dz > 0 ? 2.42 - 0.5 + 0.5 : dz) : dz;
        vox(T101, px, y - 0.9, pz, dx === 0 ? 0.9 : 0.28, 0.55, dx === 0 ? 0.28 : 0.9, GOLD, true);
      }
      y += 0.22;
    }
    // 頂冠與塔尖
    vox(T101, 0, y + 0.6, -0.5, 2.6, 1.2, 2.6, JADE);
    vox(T101, 0, y + 1.7, -0.5, 1.6, 1.0, 1.6, JADE_D);
    vox(T101, 0, y + 2.5, -0.5, 0.9, 0.7, 0.9, BAND, true);
    vox(T101, 0, y + 4.4, -0.5, 0.22, 3.2, 0.22, 0xaab4bd, true); // 塔尖
    const beacon = vox(T101, 0, y + 6.2, -0.5, 0.4, 0.4, 0.4, 0xff2a2a, true);
    beacon.material = glowMat(0xff2a2a, 3);
    T101.userData.beacon = beacon;
    // 塔身的飾帶太細,投影會變成雜點,所以只投影、不受影
    T101.children.slice(1).forEach(part => { part.receiveShadow = false; });
  }

  // 塔頂警示燈閃爍
  function updateBeacon(t) {
    T101.userData.beacon.visible = Math.sin(t * 4.5) > 0;
  }

  Object.assign(Game, { updateBeacon });
})();
