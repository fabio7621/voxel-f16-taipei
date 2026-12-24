// 點陣後製:先把場景畫到低解析度畫布,再加上墨線描邊、網點霧氣與光暈
(() => {
  const { canvas, renderer, scene, camera, STYLE, COLOR, DITHER_GLSL, SKY_GLSL, toVec3 } = Game;

  // 半浮點畫布可保留大於 1 的亮度,只有真正發光的東西才會產生光暈
  const canStoreGlow = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  const bufferOptions = { type: canStoreGlow ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
  const sceneBuffer = new THREE.WebGLRenderTarget(1, 1, {
    ...bufferOptions, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType)
  });
  const glowBuffers = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, {
    ...bufferOptions, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false
  }));

  const VERTEX = `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
  `;

  // ---------- 光暈:取出過亮的部分後做高斯模糊 ----------
  const glowMaterial = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { source: { value: null }, stride: { value: new THREE.Vector2() }, threshold: { value: 0 } },
    vertexShader: VERTEX,
    fragmentShader: `
      uniform sampler2D source;
      uniform vec2 stride;
      uniform float threshold;
      varying vec2 vUv;
      vec3 glowAt(float offset) {
        return clamp(texture2D(source, vUv + stride * offset).rgb - threshold, 0.0, 3.0);
      }
      void main() {
        vec3 sum = glowAt(0.0) * 0.2;
        sum += (glowAt(1.0) + glowAt(-1.0)) * 0.17;
        sum += (glowAt(2.0) + glowAt(-2.0)) * 0.12;
        sum += (glowAt(3.0) + glowAt(-3.0)) * 0.07;
        sum += (glowAt(4.0) + glowAt(-4.0)) * 0.04;
        gl_FragColor = vec4(sum, 1.0);
      }
    `
  });

  // ---------- 合成 ----------
  const composeMaterial = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: {
      tColor: { value: sceneBuffer.texture },
      tDepth: { value: sceneBuffer.depthTexture },
      tGlow: { value: glowBuffers[1].texture },
      texel: { value: new THREE.Vector2() },
      halfView: { value: new THREE.Vector2() },     // 視野半寬、半高的正切值
      pixelAngle: { value: 0 },                     // 距離 1 單位處,一個像素涵蓋的寬度
      cameraWorld: { value: camera.matrixWorld },
      near: { value: camera.near }, far: { value: camera.far },
      ink: { value: STYLE.ink }, edgeLight: { value: STYLE.edgeLight }, glow: { value: STYLE.glow },
      hazeStart: { value: STYLE.hazeStart }, hazeDistance: { value: STYLE.hazeDistance }, hazeLevels: { value: STYLE.hazeLevels },
      saturation: { value: STYLE.saturation }
    },
    vertexShader: VERTEX,
    fragmentShader: `
      uniform sampler2D tColor, tDepth, tGlow;
      uniform vec2 texel, halfView;
      uniform float pixelAngle, near, far, ink, edgeLight, glow, hazeStart, hazeDistance, hazeLevels, saturation;
      uniform mat4 cameraWorld;
      varying vec2 vUv;
      ${DITHER_GLSL}
      ${SKY_GLSL}

      // 深度的倒數(1/z)在平面上沿螢幕呈線性,拿來做差分就不會把斜面誤判成邊緣
      float inverseDepth(vec2 uv) {
        return 1.0 / near - texture2D(tDepth, uv).x * (1.0 / near - 1.0 / far);
      }
      float hazeAt(float depth) {
        return 1.0 - exp(-pow(max(depth - hazeStart, 0.0) / hazeDistance, 1.3));
      }

      void main() {
        vec3 color = texture2D(tColor, vUv).rgb;
        float here = inverseDepth(vUv);
        float depth = 1.0 / here;
        bool isSky = depth > far * 0.98;

        // 找出上下左右最靠近鏡頭的鄰居;第二圈只用來替近物加粗輪廓
        vec2 nearestUv = vUv, outerUv = vUv;
        float nearest = here, outerNearest = here, sum = 0.0;
        for (int i = 0; i < 4; i++) {
          vec2 side = i == 0 ? vec2(1.0, 0.0) : i == 1 ? vec2(-1.0, 0.0) : i == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
          vec2 uv = vUv + side * texel, uv2 = uv + side * texel;
          float neighbor = inverseDepth(uv), neighbor2 = inverseDepth(uv2);
          sum += neighbor;
          if (neighbor > nearest) { nearest = neighbor; nearestUv = uv; }
          if (neighbor2 > outerNearest) { outerNearest = neighbor2; outerUv = uv2; }
        }
        // 二階差分:平面為 0,凹角與「物體外緣」為正,凸角為負(單位:像素寬)
        float bend = sum - 4.0 * here;
        float gap = bend / nearest / pixelAngle;
        float inkAmount = smoothstep(1.2, 5.0, gap) * ink;
        float ridge = smoothstep(0.7, 2.0, -bend / here / pixelAngle) * (1.0 - smoothstep(6.0, 12.0, -bend / here / pixelAngle));

        // 視線方向,用來決定霧氣顏色
        vec2 screen = (vUv * 2.0 - 1.0) * halfView;
        vec3 dir = normalize((cameraWorld * vec4(screen, -1.0, 0.0)).xyz);

        if (!isSky) {
          color *= 1.0 + ridge * edgeLight;
          color = mix(color, horizonColor(dir), ditherSteps(hazeAt(depth), hazeLevels));
        }

        // 近處物體與背景距離拉得越開,輪廓越粗,戰機才會從城市裡跳出來
        float outerDepth = 1.0 / outerNearest;
        float bold = smoothstep(8.0, 16.0, depth - outerDepth) * (1.0 - smoothstep(30.0, 48.0, outerDepth)) * ink;
        if (bold > inkAmount) { inkAmount = bold; nearest = outerNearest; nearestUv = outerUv; }

        // 墨線取鄰居的深色調,而不是死黑;越遠越淡
        vec3 edgeColor = mix(min(texture2D(tColor, nearestUv).rgb, 1.5) * 0.3, ${toVec3(COLOR.ink)}, 0.65);
        color = mix(color, edgeColor, inkAmount * (1.0 - smoothstep(70.0, 210.0, 1.0 / nearest)));

        // 光暈也切成網點
        vec3 halo = texture2D(tGlow, vUv).rgb * glow;
        float haloLight = max(max(halo.r, halo.g), halo.b);
        color += halo * (ditherSteps(min(haloLight, 1.0), 5.0) / max(haloLight, 0.001)) * step(0.02, haloLight);

        float luma = dot(color, vec3(0.299, 0.587, 0.114));
        gl_FragColor = vec4(mix(vec3(luma), color, saturation), 1.0);
      }
    `
  });

  // ---------- 全螢幕繪製 ----------
  const screenCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const screenQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), composeMaterial);
  screenQuad.frustumCulled = false;
  const screenScene = new THREE.Scene();
  screenScene.add(screenQuad);

  function drawFullscreen(material, target) {
    screenQuad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(screenScene, screenCamera);
  }

  function blurGlow(source, target, strideX, strideY, threshold) {
    glowMaterial.uniforms.source.value = source.texture;
    glowMaterial.uniforms.stride.value.set(strideX, strideY);
    glowMaterial.uniforms.threshold.value = threshold;
    drawFullscreen(glowMaterial, target);
  }

  // 畫面切成大顆像素,顆粒對齊裝置像素,在任何螢幕縮放比例下都大小一致
  function resize() {
    const { innerWidth, innerHeight, devicePixelRatio } = window;
    const wantedGrain = Math.max(2, Math.round(Math.min(innerWidth, innerHeight) / STYLE.pixelRows));
    const grain = Math.round(wantedGrain * devicePixelRatio) / devicePixelRatio;
    const columns = Math.ceil(innerWidth / grain), rows = Math.ceil(innerHeight / grain);

    renderer.setSize(columns, rows, false);
    canvas.style.width = columns * grain + 'px';
    canvas.style.height = rows * grain + 'px';
    camera.aspect = columns / rows;
    camera.updateProjectionMatrix();

    sceneBuffer.setSize(columns, rows);
    glowBuffers.forEach(buffer => buffer.setSize(Math.ceil(columns / 2), Math.ceil(rows / 2)));
    const { texel, halfView, pixelAngle } = composeMaterial.uniforms;
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    texel.value.set(1 / columns, 1 / rows);
    halfView.value.set(halfHeight * camera.aspect, halfHeight);
    pixelAngle.value = 2 * halfHeight / rows;
  }
  window.addEventListener('resize', resize);

  function renderFrame() {
    renderer.setRenderTarget(sceneBuffer);
    renderer.render(scene, camera);
    const { x, y } = composeMaterial.uniforms.texel.value;
    blurGlow(sceneBuffer, glowBuffers[0], x * 2, 0, 1.25);
    blurGlow(glowBuffers[0], glowBuffers[1], 0, y * 2, 0);
    drawFullscreen(composeMaterial, null);
  }

  Object.assign(Game, { resize, renderFrame });
})();
