// 各 shader 共用的 GLSL 片段:點陣抖色與天空顏色
(() => {
  const { COLOR, SUN_DIR } = Game;

  const toVec3 = hex => {
    const { r, g, b } = new THREE.Color(hex);
    return `vec3(${r.toFixed(4)}, ${g.toFixed(4)}, ${b.toFixed(4)})`;
  };

  // 4×4 Bayer 矩陣:把漸層變成網點
  const DITHER_GLSL = `
    float bayer2(vec2 p) { p = floor(p); return fract(p.x * 0.5 + p.y * p.y * 0.75); }
    float bayer4(vec2 p) { return bayer2(p * 0.5) * 0.25 + bayer2(p); }
    // 將 0~1 的漸層切成 levels 階,階與階之間用網點過渡
    float ditherSteps(float value, float levels) {
      return floor(value * levels + bayer4(gl_FragCoord.xy) + 0.03) / levels;
    }
  `;

  const SKY_GLSL = `
    const vec3 SUN_DIR = vec3(${SUN_DIR.toArray().map(n => n.toFixed(4)).join(', ')});
    // 地平線顏色:越靠近太陽方位越暖
    vec3 horizonColor(vec3 dir) {
      vec2 heading = dir.xz / max(length(dir.xz), 0.001);
      float towardSun = max(dot(heading, normalize(SUN_DIR.xz)), 0.0);
      return mix(${toVec3(COLOR.horizonCool)}, ${toVec3(COLOR.horizonWarm)}, towardSun * towardSun);
    }
    // height: 視線仰角的正弦值,0 = 地平線、1 = 天頂
    vec3 skyColor(vec3 dir, float height) {
      vec3 color = mix(horizonColor(dir), ${toVec3(COLOR.lowSky)}, smoothstep(0.0, 0.09, height));
      color = mix(color, ${toVec3(COLOR.sky)}, smoothstep(0.05, 0.25, height));
      return mix(color, ${toVec3(COLOR.zenith)}, smoothstep(0.22, 0.75, height));
    }
  `;

  Object.assign(Game, { DITHER_GLSL, SKY_GLSL, toVec3 });
})();
