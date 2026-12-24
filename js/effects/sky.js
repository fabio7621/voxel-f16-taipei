// 天空:網點漸層天幕、點陣積雲與太陽
(() => {
  const { GROUND, scene, camera, boxGeo, glowMat, SUN_DIR, DITHER_GLSL, SKY_GLSL } = Game;

  // ---------- 天幕:包住鏡頭的大方塊,永遠畫在最後面 ----------
  const skyDome = new THREE.Mesh(boxGeo, new THREE.ShaderMaterial({
    side: THREE.BackSide, depthTest: false, depthWrite: false,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position * 100.0, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vDir;
      ${DITHER_GLSL}
      ${SKY_GLSL}
      void main() {
        vec3 dir = normalize(vDir);
        // 仰角切成色階,階與階之間用網點過渡
        float band = ditherSteps(sqrt(max(dir.y, 0.0)), 15.0);
        vec3 color = skyColor(dir, band * band);
        float sunCloseness = max(dot(dir, SUN_DIR), 0.0);
        color = mix(color, vec3(1.0, 0.88, 0.58), ditherSteps(pow(sunCloseness, 22.0), 6.0) * 0.75);
        gl_FragColor = vec4(color, 1.0);
      }
    `
  }));
  skyDome.frustumCulled = false;
  skyDome.renderOrder = -1;
  scene.add(skyDome);

  // ---------- 積雲:寬而平的雲底,往上堆出圓頂 ----------
  // emissive 是雲的固有亮度,讓背光面呈淡藍而不是灰
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0x8a8278, emissive: 0x6b86b8 });
  const clouds = [];
  const RANGE = { x: 70, y: 26, z: 110 };
  const CLOUD_MIN_Y = GROUND + 17;
  function addPuff(cloud, x, y, z, sx, sy, sz) {
    const puff = new THREE.Mesh(boxGeo, cloudMat);
    puff.position.set(x, y, z);
    puff.scale.set(sx, sy, sz);
    cloud.add(puff);
  }
  function makeCloud() {
    const cloud = new THREE.Group();
    const length = 7 + Math.random() * 5, depth = 3.6 + Math.random() * 2;
    addPuff(cloud, 0, 0, 0, length, 1, depth);
    addPuff(cloud, (Math.random()-.5) * 2, 0.9, (Math.random()-.5), length * 0.74, 1.2, depth * 0.8);
    const puffs = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < puffs; i++) {
      const size = 1.8 + Math.random() * 1.6;
      addPuff(cloud, (i / (puffs - 1) - 0.5) * length * 0.55, 1.5 + size * 0.32, (Math.random()-.5) * depth * 0.4, size * 1.25, size, size);
    }
    return cloud;
  }
  for (let i = 0; i < 14; i++) {
    const c = makeCloud();
    c.position.set((Math.random()-.5)*RANGE.x*2, CLOUD_MIN_Y + Math.random()*26, (Math.random()-.5)*RANGE.z*2);
    c.userData.speed = 10 + Math.random() * 8;
    scene.add(c); clouds.push(c);
  }

  // ---------- 太陽:不寫入深度,因此不受霧氣與描邊影響 ----------
  const sunGroup = new THREE.Group();
  const sunRim = glowMat(0xffb52e, 1.3), sunCore = glowMat(0xffe98a, 1.35);
  sunRim.depthWrite = sunCore.depthWrite = false;
  // [寬, 高, 往鏡頭的偏移, 材質]:兩組交疊的長方形拼成階梯狀圓盤
  [[30, 14, 0, sunRim], [14, 30, 0, sunRim], [24, 24, 0, sunRim], [22, 10, 1, sunCore], [10, 22, 1, sunCore], [17, 17, 1, sunCore]].forEach(([width, height, lift, material]) => {
    const tile = new THREE.Mesh(boxGeo, material);
    tile.position.z = lift;
    tile.scale.set(width, height, 1);
    sunGroup.add(tile);
  });
  scene.add(sunGroup);

  // 雲與太陽跟著焦點移動;雲超出範圍時從另一側繞回
  const sightline = new THREE.Line3();
  const closest = new THREE.Vector3();
  function updateSky(focus, cloudSpeedScale, dt) {
    sightline.set(camera.position, focus);
    clouds.forEach(c => {
      c.position.z -= c.userData.speed * dt * cloudSpeedScale;
      ['x', 'y', 'z'].forEach(ax => {
        const r = RANGE[ax];
        if (c.position[ax] - focus[ax] > r) c.position[ax] -= r * 2;
        if (c.position[ax] - focus[ax] < -r) c.position[ax] += r * 2;
      });
      if (c.position.y < CLOUD_MIN_Y) c.position.y = CLOUD_MIN_Y + Math.random() * 18;
      // 擋在鏡頭與主角之間的雲會縮小散開,不遮住視線
      const clearance = sightline.closestPointToPoint(c.position, true, closest).distanceTo(c.position);
      c.scale.setScalar(Math.max(0.001, THREE.MathUtils.smoothstep(clearance, 5, 15)));
    });
    sunGroup.position.copy(SUN_DIR).multiplyScalar(260).add(focus);
    sunGroup.lookAt(focus);
  }

  Object.assign(Game, { updateSky });
})();
