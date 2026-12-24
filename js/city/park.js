// 綠地:大安森林公園、101 周邊與各街廓的行道樹
(() => {
  const { GROUND, city, mat, vox, voxMany, pickRandom } = Game;

  const LEAF_COLORS = [0x2f9a46, 0x1f7f3f, 0x57b648, 0x3d8f3a];

  vox(city, -20, GROUND + 0.08, 26, 21, 0.16, 17, 0x6cc04f, true).castShadow = false;

  const treeSpots = [];
  for (let i = 0; i < 34; i++) treeSpots.push([-20 + (Math.random()-.5)*18, 26 + (Math.random()-.5)*14]);
  for (let i = 0; i < 16; i++) treeSpots.push([10 + (Math.random()-.5)*16, -2 + (Math.random()-.5)*6]); // 101 周邊
  for (let gx = -3; gx < 6; gx++) for (let gz = -6; gz < 6; gz++) for (let i = 0; i < 3; i++) {       // 街廓邊緣
    const along = (Math.random()-.5) * 9, edge = Math.random() < .5 ? -4.6 : 4.6;
    const [dx, dz] = Math.random() < .5 ? [along, edge] : [edge, along];
    treeSpots.push([gx * 14 + 7 + dx, gz * 14 + 7 + dz]);
  }

  voxMany(city, mat(0xffffff), treeSpots.map(([x, z]) => {
    const s = 0.9 + Math.random() * 0.8;
    return { x, y: GROUND + 0.45 + s * 0.5, z, sx: s, sy: s * 1.1, sz: s, turn: Math.random() * Math.PI, color: pickRandom(LEAF_COLORS) };
  }));
})();
