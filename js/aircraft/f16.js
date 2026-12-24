// 點陣 F-16 模型
(() => {
  const { boxGeo, glowMat, vox } = Game;

  const BODY = 0xc3cedd, BODY_D = 0x7f90aa, DARK = 0x45536d,
        CANOPY = 0xd98a1f, NOSE = 0x5b6980, MISSILE_W = 0xf6f4ec;

  // 尾焰:外層粗短、內層細長,疊成錐形;原點在噴嘴口,往後拉長
  function buildFlame(s) {
    const flame = new THREE.Group();
    flame.position.z = -5.2 * s;
    [[0.52, 0.5, 0xff3d14, 1.6], [0.36, 0.95, 0xff8a1e, 2.2], [0.2, 1.35, 0xffe9a0, 3]].forEach(([width, length, color, brightness]) => {
      const layer = new THREE.Mesh(boxGeo, glowMat(color, brightness));
      layer.scale.set(width, width, length);
      layer.position.z = -length / 2;
      flame.add(layer);
    });
    return flame;
  }

  // power: 1 為巡航、約 2 為後燃器;每次呼叫都帶一點隨機抖動
  function flickerFlame(jet, power) {
    const width = 0.85 + Math.random() * 0.3;
    jet.userData.flame.scale.set(width, width, power + Math.random() * 0.8);
  }

  function buildF16() {
    const jet = new THREE.Group();
    const s = 0.5;
    const v = (x,y,z,sx,sy,sz,c,e) => vox(jet, x*s,y*s,z*s, sx*s,sy*s,sz*s, c, e);

    v(0, 0, 7.6, 0.9, 0.9, 1.4, NOSE);
    v(0, 0.05, 6.2, 1.5, 1.3, 1.6, BODY);
    v(0, 0.1, 4.0, 2.1, 1.7, 2.8, BODY);
    v(0, 1.25, 3.4, 1.3, 0.9, 2.4, CANOPY, true);
    v(0, 1.78, 3.4, 0.9, 0.32, 1.6, 0xffcf6b, true); // 座艙罩的金色鍍膜
    v(0, 0, 0.6, 2.5, 1.9, 4.0, BODY);
    v(0, 0.55, 0.6, 1.7, 1.0, 4.0, BODY_D);
    v(0, -1.15, 2.6, 1.5, 0.95, 2.6, DARK);
    v(0, -1.15, 4.0, 1.3, 0.75, 0.5, 0x10161c, true);
    v(0, 0, -2.6, 2.2, 1.7, 2.4, BODY_D);
    v(0, 0, -4.3, 1.6, 1.4, 1.2, DARK);
    v(0, 0, -5.0, 1.2, 1.0, 0.5, 0x10161c, true);

    for (const side of [-1, 1]) {
      v(side*2.1, -0.1, -0.4, 2.0, 0.35, 3.4, BODY);
      v(side*3.7, -0.1, -1.0, 1.6, 0.32, 2.6, BODY);
      v(side*4.9, -0.1, -1.5, 1.0, 0.3, 1.8, BODY_D);
      v(side*5.6, -0.1, -0.6, 0.45, 0.45, 2.6, MISSILE_W, true);
      v(side*5.6, -0.1, 0.85, 0.4, 0.4, 0.5, 0xe8322a, true);
      v(side*2.2, 0, -4.4, 1.8, 0.3, 1.5, BODY_D);
    }
    v(0, 1.5, -3.9, 0.45, 1.6, 1.7, BODY);
    v(0, 2.9, -4.3, 0.4, 1.3, 1.2, BODY_D);
    v(0, 3.6, -4.5, 0.38, 0.5, 0.9, 0xe8322a, true);

    jet.traverse(part => { part.receiveShadow = false; });  // 機身靠描邊呈現層次,不自我投影
    jet.userData.flame = buildFlame(s);
    jet.add(jet.userData.flame);
    jet.userData.hardpoints = [
      new THREE.Vector3(-5.6*s, -0.1*s, 1.2*s),
      new THREE.Vector3( 5.6*s, -0.1*s, 1.2*s)
    ];
    jet.userData.nextHp = 0;
    jet.userData.isJet = true;
    jet.rotation.order = 'YXZ';
    return jet;
  }

  Object.assign(Game, { buildF16, flickerFlame });
})();
