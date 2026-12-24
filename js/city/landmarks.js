// 其他地標:台北大巨蛋、中正紀念堂、圓山大飯店
(() => {
  const { GROUND, city, vox } = Game;

  // ---- 台北大巨蛋 ----
  {
    const dome = new THREE.Group(); dome.position.set(30, GROUND, 8); city.add(dome);
    vox(dome, 0, 0.8, 0, 12, 1.6, 9, 0xd9dde0, true);
    [9.5, 7.5, 5.2, 2.6].forEach((w, i) =>
      vox(dome, 0, 1.6 + 0.85 * (i + 0.5), 0, w, 0.85, w * 0.78, 0xe0a83a));
  }

  // ---- 中正紀念堂 ----
  {
    const cks = new THREE.Group(); cks.position.set(-36, GROUND, 4); city.add(cks);
    vox(cks, 0, 0.12, 0, 16, 0.18, 13, 0xe6ddc8, true); // 自由廣場
    vox(cks, 0, 1.9, -2, 6, 3.6, 6, 0xeef0ee, true);    // 白色堂體
    [6.8, 5.0, 3.2].forEach((w, i) => vox(cks, 0, 3.9 + i * 0.7, -2, w, 0.7, w, 0x1f55c4, true)); // 藍琉璃頂
    vox(cks, 0, 6.2, -2, 0.5, 0.6, 0.5, 0xffb52e, true); // 寶頂
    vox(cks, 0, 1.0, 4.2, 5, 2, 1, 0xeef0ee, true);      // 牌樓
  }

  // ---- 圓山大飯店(北側紅色宮殿)----
  {
    const gh = new THREE.Group(); gh.position.set(-22, GROUND, -64); city.add(gh);
    vox(gh, 0, 0.6, 0, 13, 1.2, 5.5, 0xd9dde0, true);    // 白色基座
    vox(gh, 0, 2.6, 0, 12, 2.8, 4.8, 0xd8362a, true);    // 紅色樓體
    vox(gh, 0, 2.6, 2.5, 11, 2.2, 0.3, 0x8f1f22, true);  // 立面陰影柱列
    [12.8, 10.5].forEach((w, i) => vox(gh, 0, 4.3 + i * 0.75, 0, w, 0.75, 5.6 - i, 0xffab2b, true)); // 金黃琉璃簷
  }
})();
