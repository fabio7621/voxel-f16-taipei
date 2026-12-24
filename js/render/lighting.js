// 光影:午後斜陽、天空補光與硬邊陰影
(() => {
  const { GROUND, renderer, scene, COLOR, SUN_DIR } = Game;

  const SHADOW_REACH = 128;   // 陰影涵蓋範圍(以市中心為準)

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;   // 不柔化,保留點陣的銳利邊

  scene.add(new THREE.HemisphereLight(COLOR.skyLight, COLOR.groundLight, 0.8));

  const sunLight = new THREE.DirectionalLight(COLOR.sun, 1.12);
  sunLight.target.position.set(0, GROUND, 0);
  sunLight.position.copy(SUN_DIR).multiplyScalar(220).add(sunLight.target.position);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.bias = -0.0004;
  Object.assign(sunLight.shadow.camera, {
    left: -SHADOW_REACH, right: SHADOW_REACH, top: SHADOW_REACH * 0.8, bottom: -SHADOW_REACH * 0.8, near: 20, far: 420
  });
  scene.add(sunLight, sunLight.target);
})();
