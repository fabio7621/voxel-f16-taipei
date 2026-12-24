// 渲染器、場景與攝影機
(() => {
  const canvas = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.5, 900);

  Object.assign(Game, { canvas, renderer, scene, camera });
})();
