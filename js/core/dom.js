// HUD 與控制項的 DOM 參考
(() => {
  const countEl = document.getElementById('count');
  const flashEl = document.getElementById('flash');
  const helpEl  = document.getElementById('help');
  const tagEl   = document.getElementById('tag');
  const exitBtn = document.getElementById('exitBtn');
  const stickEl = document.getElementById('stick');
  const knobEl  = document.getElementById('knob');
  const spdEl   = document.getElementById('spd');
  const altEl   = document.getElementById('alt');

  Object.assign(Game, { countEl, flashEl, helpEl, tagEl, exitBtn, stickEl, knobEl, spdEl, altEl });
})();
