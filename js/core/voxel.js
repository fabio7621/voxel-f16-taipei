// 點陣方塊工具:共用幾何體、材質快取、單顆與大量方塊、亂數向量
(() => {
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const matCache = {};
  const mat = c => matCache[c] || (matCache[c] = new THREE.MeshLambertMaterial({ color: c }));
  // 自發光材質:brightness 大於 1 時,後製會替它加上光暈
  const glowMat = (color, brightness) => {
    const material = new THREE.MeshBasicMaterial({ color });
    material.color.multiplyScalar(brightness);
    return material;
  };
  function jitter(hex, amt) {
    const c = new THREE.Color(hex);
    c.offsetHSL(0, 0, (Math.random() - 0.5) * amt);
    return c.getHex();
  }
  function vox(group, x, y, z, sx, sy, sz, color, exact) {
    const m = new THREE.Mesh(boxGeo, mat(exact ? color : jitter(color, 0.07)));
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  }
  // 大量方塊用 InstancedMesh 一次畫完;boxes: [{ x, y, z, sx, sy, sz, color, turn }]
  function voxMany(group, material, boxes) {
    const mesh = new THREE.InstancedMesh(boxGeo, material, boxes.length);
    const placer = new THREE.Object3D(), tint = new THREE.Color();
    boxes.forEach((box, i) => {
      placer.position.set(box.x, box.y, box.z);
      placer.scale.set(box.sx, box.sy, box.sz);
      placer.rotation.y = box.turn || 0;
      placer.updateMatrix();
      mesh.setMatrixAt(i, placer.matrix);
      mesh.setColorAt(i, tint.set(box.color));
    });
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  const randVec = r => new THREE.Vector3((Math.random()-.5)*r, (Math.random()-.5)*r, (Math.random()-.5)*r);
  const pickRandom = list => list[Math.floor(Math.random() * list.length)];

  Object.assign(Game, { boxGeo, mat, glowMat, vox, voxMany, randVec, pickRandom });
})();
