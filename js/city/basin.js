// 台北盆地遠景:環抱盆地的群山,淡水河由西北方的缺口流出
(() => {
  const { GROUND, city, riverXAt, mat, voxMany } = Game;

  // 依實際地理排列(由 OpenStreetMap 的山峰座標算出)
  // heading:從台北 101 望去的方位角,北 0°、東 90°;height:依望去的仰角換算並略為誇大;spread:山體寬度(度)
  const PEAKS = [
    { name: '七星山',     heading: 356, height: 50, spread: 10 },
    { name: '石梯嶺',     heading: 9,   height: 42, spread: 10 },
    { name: '五指山',     heading: 22,  height: 40, spread: 12 },
    { name: '汐止大尖山', heading: 80,  height: 29, spread: 12 },
    { name: '南港山',     heading: 112, height: 38, spread: 14 },
    { name: '二格山',     heading: 143, height: 46, spread: 16 },
    { name: '大桶山',     heading: 180, height: 35, spread: 16 },
    { name: '獅仔頭山',   heading: 207, height: 36, spread: 12 },
    { name: '天上山',     heading: 228, height: 20, spread: 14 },
    { name: '林口台地',   heading: 274, height: 11, spread: 24 },
    { name: '觀音山',     heading: 309, height: 28, spread: 9 },
    { name: '大屯山',     heading: 345, height: 45, spread: 8 }
  ];
  const FOOTHILL_HEIGHT = 6;   // 山與山之間的丘陵
  const RIDGE_COLORS = [0x3f9a55, 0x2f8450, 0x276f52];
  const COLUMN_WIDTH = 11;
  const VALLEY_HALF = 20;      // 河谷半寬

  // 該方位的山稜高度:取影響最大的那座山峰
  function ridgeHeightAt(heading) {
    return PEAKS.reduce((highest, peak) => {
      const apart = Math.abs(((heading - peak.heading + 540) % 360) - 180);
      return Math.max(highest, peak.height * Math.exp(-Math.pow(apart / peak.spread, 2)));
    }, FOOTHILL_HEIGHT);
  }

  const columns = [];
  RIDGE_COLORS.forEach((color, layer) => {
    const reach = 215 + layer * 26;
    const count = Math.round(2 * Math.PI * reach / COLUMN_WIDTH);
    for (let i = 0; i < count; i++) {
      const heading = i / count * 360;
      const radians = THREE.MathUtils.degToRad(heading);
      const x = Math.sin(radians) * reach, z = -Math.cos(radians) * reach;
      if (Math.abs(x - riverXAt(z)) < VALLEY_HALF) continue;   // 讓出河道

      const wobble = Math.sin(i * 1.7 + layer * 2.1) * 2.4 + Math.sin(i * 0.61) * 2.8;
      const h = Math.max(4, Math.round((ridgeHeightAt(heading) * (0.5 + layer * 0.25) + wobble) / 2) * 2); // 高度取整,形成階梯狀稜線
      columns.push({ x, y: GROUND + h / 2, z, sx: COLUMN_WIDTH + 1, sy: h, sz: 26, turn: -radians, color });
    }
  });
  const mountains = voxMany(city, mat(0xffffff), columns);
  mountains.castShadow = mountains.receiveShadow = false;
})();
