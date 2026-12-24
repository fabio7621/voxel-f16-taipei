// 街區建築:磁磚公寓、信義區玻璃帷幕大樓、市郊矮房,以及屋頂的鐵皮加蓋與水塔
(() => {
  const { GROUND, CITY_HALF, city, riverXAt, mat, voxMany, pickRandom, facadeMaterial, glassMaterial, ironRoofMaterial } = Game;

  const TILE_COLORS = [0xe9dcc0, 0xdcb596, 0xc98f74, 0xd3d3cc, 0xf1ece0, 0xb7a890, 0xa96852, 0xb9cbb4];
  const GLASS_COLORS = [0x3a98d8, 0x2c7fce, 0x37b5ab, 0x558fe2];
  const IRON_COLORS = [0x2f9e78, 0x2f9e78, 0x2f78c4, 0xc4513a, 0x8fa9b5];   // 綠、藍、紅與原色鐵皮

  function blocked(x, z) {
    if (x < -50) return true;                                  // 河區
    if (Math.hypot(x - 10, z + 14) < 12) return true;          // 101
    if (Math.abs(x + 20) < 13 && Math.abs(z - 26) < 11) return true; // 公園
    if (Math.abs(x - 30) < 9 && Math.abs(z - 8) < 7) return true;    // 巨蛋
    if (Math.abs(x + 36) < 10.5 && Math.abs(z - 4) < 9) return true; // 中正紀念堂
    if (Math.abs(x + 22) < 9 && Math.abs(z + 64) < 5) return true;   // 圓山
    return false;
  }

  const tileBuildings = [], glassTowers = [], ironRoofs = [], waterTanks = [];

  function addRooftop({ x, z, sx, sy, sz }) {
    const roofY = GROUND + sy;
    if (sy < 8 && Math.random() < 0.55) {
      const h = 0.5 + Math.random() * 0.4;
      ironRoofs.push({ x: x + (Math.random()-.5) * 0.6, y: roofY + h / 2, z: z + (Math.random()-.5) * 0.6, sx: sx * 0.72, sy: h, sz: sz * 0.72, color: pickRandom(IRON_COLORS) });
    }
    if (Math.random() < 0.6) {
      const size = 0.6 + Math.random() * 0.35;
      waterTanks.push({ x: x + sx * 0.36 * (Math.random() < .5 ? -1 : 1), y: roofY + 0.45, z: z + sz * 0.36 * (Math.random() < .5 ? -1 : 1), sx: size, sy: 0.9, sz: size, color: 0xdbe4ea });
    }
  }

  function addBuilding(x, z, h, isGlass) {
    const building = {
      x, y: GROUND + h / 2, z, sx: 2.6 + Math.random() * 3, sy: h, sz: 2.6 + Math.random() * 3,
      color: pickRandom(isGlass ? GLASS_COLORS : TILE_COLORS)
    };
    (isGlass ? glassTowers : tileBuildings).push(building);
    addRooftop(building);
  }

  // ---- 市區:每個街廓 1~3 棟,信義區較高 ----
  for (let gx = -6; gx < 6; gx++) for (let gz = -6; gz < 6; gz++) {
    const cx = gx * 14 + 7, cz = gz * 14 + 7;
    const n = 1 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) {
      const x = cx + (Math.random() - .5) * 7.5;
      const z = cz + (Math.random() - .5) * 7.5;
      if (blocked(x, z)) continue;
      const nearXinyi = Math.hypot(x - 10, z + 14) < 30;
      const h = nearXinyi ? 5 + Math.random() * 9 : 2 + Math.random() * 5;
      addBuilding(x, z, h, nearXinyi && h > 7 && Math.random() < 0.6);
    }
  }

  // ---- 市郊與淡水河西岸:越往外越稀疏,填滿到山腳 ----
  const SUBURB_COUNT = 560, SUBURB_REACH = 14;   // 單位:街廓
  for (let i = 0; i < SUBURB_COUNT; i++) {
    const spread = () => (Math.random() - Math.random()) * SUBURB_REACH;
    const x = Math.floor(spread()) * 14 + 7 + (Math.random() - .5) * 7.5;
    const z = Math.floor(spread()) * 14 + 7 + (Math.random() - .5) * 7.5;
    const isDowntown = Math.max(Math.abs(x), Math.abs(z)) < CITY_HALF && x > riverXAt(z);
    if (isDowntown || Math.abs(x - riverXAt(z)) < 14) continue;
    addBuilding(x, z, 1.8 + Math.random() * 4.6, false);
  }

  voxMany(city, facadeMaterial, tileBuildings);
  voxMany(city, glassMaterial, glassTowers);
  voxMany(city, ironRoofMaterial, ironRoofs);
  voxMany(city, mat(0xffffff), waterTanks);
})();
