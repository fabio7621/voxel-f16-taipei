// 畫面風格:可調參數與共用色票都集中在這裡,想換口味改這個檔就好
(() => {
  const STYLE = {
    pixelRows: 300,      // 畫面短邊約切成幾格像素,越小顆粒越粗
    ink: 0.95,           // 墨線濃度,0 = 關閉描邊
    edgeLight: 0.3,      // 稜線提亮
    hazeStart: 60,       // 這個距離以內完全沒有霧,近景保持乾淨
    hazeDistance: 170,   // 霧氣距離,越小遠景越朦朧
    hazeLevels: 9,       // 霧氣的點陣階數,越少網點越明顯
    glow: 0.9,           // 火光與太陽的光暈
    saturation: 1.1      // 整體飽和度
  };

  const COLOR = {
    ink: 0x101b3a,           // 描邊(HUD 的墨線色另外定義在 css/style.css)
    sun: 0xffdf9e,           // 午後陽光
    skyLight: 0x86aeff,      // 天空補光(影子裡的藍)
    groundLight: 0xa8917c,   // 地面反光
    zenith: 0x1546b4,        // 天頂
    sky: 0x2279e2,           // 中段天空
    lowSky: 0x62bdf2,        // 低空
    horizonCool: 0xa9dcf5,   // 背光側地平線
    horizonWarm: 0xffdc94    // 向光側地平線
  };

  // 太陽方向:台北午後,太陽在西南方(-x 為西、+z 為南)
  const SUN_DIR = new THREE.Vector3(-0.56, 0.66, 0.5).normalize();

  Object.assign(Game, { STYLE, COLOR, SUN_DIR });
})();
