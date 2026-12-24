// 方塊表面花紋:用 shader 直接畫窗格、街道標線與水波,不需要任何貼圖
(() => {
  const { COLOR, SKY_GLSL, toVec3 } = Game;

  const waterTime = { value: 0 };

  const VERTEX_VARYINGS = `
    varying vec3 vCell;      // 以方塊角落為原點的座標(世界單位)
    varying vec3 vBoxSize;   // 方塊的長寬高
    varying vec3 vFace;      // 方塊自身的法線,分辨頂面與側面
    varying vec3 vWorld;     // 世界座標
    varying float vSeed;     // 每個方塊固定的亂數 0~1
  `;
  const VERTEX_ASSIGN = `
    #include <begin_vertex>
    mat4 boxMatrix = modelMatrix;
    #ifdef USE_INSTANCING
      boxMatrix = modelMatrix * instanceMatrix;
    #endif
    vBoxSize = vec3(length(boxMatrix[0].xyz), length(boxMatrix[1].xyz), length(boxMatrix[2].xyz));
    vCell = (position + 0.5) * vBoxSize;
    vFace = normal;
    vWorld = (boxMatrix * vec4(position, 1.0)).xyz;
    vSeed = fract(sin(dot(boxMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
  `;
  const PATTERN_HELPERS = `
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    // 週期為 1 的條紋,[from, to] 區間為 1;依像素寬度取平均,遠處會自然融成平均色而不閃爍
    float stripes(float x, float from, float to) {
      float width = max(fwidth(x), 0.001);
      vec2 edge = x + vec2(0.5, -0.5) * width;
      vec2 area = floor(edge) * (to - from) + clamp(fract(edge) - from, 0.0, to - from);
      return (area.x - area.y) / width;
    }
    // 圖樣小到看不清時,把逐格差異淡掉
    float detail(vec2 p) { return clamp(1.6 - 2.4 * max(fwidth(p.x), fwidth(p.y)), 0.0, 1.0); }
  `;

  // paint: GLSL 函式 vec3 paint(vec3 base),輸入底色、回傳畫上花紋後的顏色
  function createSurface(paint) {
    const material = new THREE.MeshLambertMaterial();
    material.extensions = { derivatives: true };
    material.onBeforeCompile = shader => {
      shader.uniforms.waterTime = waterTime;
      shader.vertexShader = shader.vertexShader
        .replace('void main() {', VERTEX_VARYINGS + 'void main() {')
        .replace('#include <begin_vertex>', VERTEX_ASSIGN);
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', `uniform float waterTime;${VERTEX_VARYINGS}${PATTERN_HELPERS}${paint}void main() {`)
        .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = paint(diffuseColor.rgb);');
    };
    material.customProgramCacheKey = () => paint;
    return material;
  }

  // ---------- 磁磚公寓與辦公樓:依亂數分成窗格、橫帶窗、直條窗 ----------
  const facadeMaterial = createSurface(`
    vec3 paint(vec3 wall) {
      if (abs(vFace.y) > 0.5) {                               // 屋頂:女兒牆收邊
        vec2 rim = min(vCell.xz, vBoxSize.xz - vCell.xz);
        return wall * mix(1.12, 0.84, step(0.24, min(rim.x, rim.y)));
      }
      bool facesX = abs(vFace.x) > 0.5;
      float across = facesX ? vCell.z : vCell.x;
      float width = facesX ? vBoxSize.z : vBoxSize.x;
      float columns = max(floor(width / 0.72), 2.0);
      vec2 cell = vec2(across / width * columns, vCell.y / 0.66);

      float window;
      if (vSeed < 0.5)       window = stripes(cell.x, 0.2, 0.8) * stripes(cell.y, 0.34, 0.86);
      else if (vSeed < 0.78) window = stripes(cell.y, 0.36, 0.84);
      else                   window = stripes(cell.x, 0.26, 0.74) * stripes(cell.y, 0.1, 0.94);
      window *= step(0.3, vBoxSize.y - vCell.y) * step(0.12, across) * step(0.12, width - across);

      float luck = hash(floor(cell) + vSeed * 91.0);
      vec3 glass = mix(vec3(0.16, 0.27, 0.40), vec3(0.45, 0.70, 0.84), step(0.78, luck) * detail(cell));
      return mix(wall, glass, window * 0.86);
    }
  `);

  // ---------- 玻璃帷幕大樓 ----------
  const glassMaterial = createSurface(`
    vec3 paint(vec3 glass) {
      if (abs(vFace.y) > 0.5) return glass * 0.8;
      float across = abs(vFace.x) > 0.5 ? vCell.z : vCell.x;
      vec2 cell = vec2(across / 0.5, vCell.y / 0.72);
      float panel = hash(floor(cell) + vSeed * 57.0) - 0.5;
      vec3 color = glass * (0.92 + panel * 0.34 * detail(cell));
      color = mix(color, vec3(0.80, 0.93, 0.98), smoothstep(0.35, 1.0, vCell.y / vBoxSize.y) * 0.26);   // 高處反射天光
      return mix(color, glass * 1.5 + 0.08, stripes(cell.y, 0.0, 0.2) * 0.75);                         // 樓層橫樑
    }
  `);

  // ---------- 鐵皮屋頂的浪板 ----------
  const ironRoofMaterial = createSurface(`
    vec3 paint(vec3 iron) {
      float across = vBoxSize.x > vBoxSize.z ? vCell.x : vCell.z;
      return iron * mix(1.1, 0.8, stripes(across / 0.42, 0.0, 0.42));
    }
  `);

  // ---------- 地面:街道網格(每 14 單位一條)、標線、人行道與街廓 ----------
  const groundMaterial = createSurface(`
    const float BLOCK = 14.0;
    const float ROAD_HALF = 1.3;
    // 以街道中心線為 0 的距離,是否落在 [from, to] 內(兩側對稱)
    float nearLine(float x, float from, float to) {
      float unit = x / BLOCK;
      return stripes(unit, from / BLOCK, to / BLOCK) + stripes(-unit, from / BLOCK, to / BLOCK);
    }
    vec3 paint(vec3 base) {
      vec2 p = vWorld.xz;
      vec2 road = vec2(nearLine(p.x, 0.0, ROAD_HALF), nearLine(p.y, 0.0, ROAD_HALF));
      vec2 kerb = vec2(nearLine(p.x, ROAD_HALF, 2.0), nearLine(p.y, ROAD_HALF, 2.0));

      // 街廓:草地、水泥鋪面、紅磚廣場
      float luck = hash(floor(p / BLOCK) + 3.0);
      vec3 block = luck < 0.46 ? vec3(0.42, 0.62, 0.32) : luck < 0.8 ? vec3(0.72, 0.67, 0.57) : vec3(0.71, 0.50, 0.40);
      block *= 0.95 + 0.1 * step(0.5, hash(floor(p / 0.9))) * detail(p / 0.9);

      vec3 color = mix(block, vec3(0.80, 0.77, 0.70), clamp(kerb.x + kerb.y, 0.0, 1.0));
      float asphalt = clamp(road.x + road.y, 0.0, 1.0);
      color = mix(color, vec3(0.30, 0.33, 0.41), asphalt);

      // 標線避開路口:黃色分向線與斑馬線
      vec2 offRoad = 1.0 - road;
      float center = nearLine(p.x, 0.0, 0.09) * stripes(p.y / 1.75, 0.0, 0.6) * (1.0 - nearLine(p.y, 0.0, 2.6))
                   + nearLine(p.y, 0.0, 0.09) * stripes(p.x / 1.75, 0.0, 0.6) * (1.0 - nearLine(p.x, 0.0, 2.6));
      float zebra = road.x * nearLine(p.y, 1.5, 2.3) * stripes(p.x / 0.43, 0.0, 0.5)
                  + road.y * nearLine(p.x, 1.5, 2.3) * stripes(p.y / 0.43, 0.0, 0.5);
      color = mix(color, vec3(0.98, 0.76, 0.24), clamp(center, 0.0, 1.0));
      return mix(color, vec3(0.93, 0.92, 0.88), clamp(zebra, 0.0, 1.0) * 0.85);
    }
  `);

  // ---------- 淡水河:點陣水波與夕照粼光 ----------
  const waterMaterial = createSurface(`
    ${SKY_GLSL}
    vec3 paint(vec3 water) {
      if (vFace.y < 0.5) return water * 0.7;
      vec2 p = floor(vWorld.xz * vec2(0.9, 2.4)) / vec2(0.9, 2.4);     // 對齊成橫向短格
      float wave = sin(p.x * 0.8 + sin(p.y * 0.32 + waterTime * 0.5) * 1.8) + sin(p.y * 0.9 - waterTime * 1.1 + sin(p.x * 0.45) * 1.3);
      vec3 color = water * (wave > 1.0 ? 1.28 : wave < -0.9 ? 0.82 : 1.0);

      // 朝太陽看時,水面反射出金色粼光
      vec3 toEye = normalize(cameraPosition - vWorld);
      float mirror = max(dot(reflect(-toEye, vec3(0.0, 1.0, 0.0)), SUN_DIR), 0.0);
      float twinkle = hash(p + floor(waterTime * 4.0 + hash(p) * 4.0));
      return mix(color, ${toVec3(COLOR.sun)} * 1.5, step(1.0 - pow(mirror, 12.0) * 0.36, twinkle));
    }
  `);

  const updateWater = t => { waterTime.value = t; };

  Object.assign(Game, { facadeMaterial, glassMaterial, ironRoofMaterial, groundMaterial, waterMaterial, updateWater });
})();
