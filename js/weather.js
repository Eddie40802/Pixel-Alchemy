'use strict';
// 環境：天氣（雨、雪、雷雨）、日夜循環、太陽曬乾水面的水循環
(function (PA) {
  const { E, S, T } = PA;
  const rand = PA.rand;
  const ST = T.state;
  const DAY_STEPS = 60 * 180; // 一天 = 3 分鐘

  // 天空色帶：[時間, 天頂 RGB, 地平線 RGB]，0 = 午夜、0.25 = 日出、0.5 = 正午、0.75 = 日落
  const SKY = [
    [0.0, [9, 12, 26], [23, 22, 40]],
    [0.2, [12, 16, 36], [34, 28, 52]],
    [0.27, [44, 54, 104], [226, 140, 112]],
    [0.34, [72, 122, 196], [176, 202, 232]],
    [0.5, [62, 128, 210], [168, 210, 240]],
    [0.66, [72, 118, 190], [186, 200, 226]],
    [0.73, [52, 42, 92], [242, 122, 82]],
    [0.8, [14, 16, 38], [40, 30, 56]],
    [1.0, [9, 12, 26], [23, 22, 40]],
  ];

  let t = 0; // 一天中的時刻 0..1
  let stepCount = 0;
  const state = {
    t: 0,
    daylight: 0,
    top: [9, 12, 26],
    bottom: [23, 22, 40],
    sun: null,
    moon: null,
  };

  function mix(a, b, f) {
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }

  function updateSky() {
    const mode = PA.settings.sky;
    if (mode === 'night') t = 0;
    else if (mode === 'day') t = 0.5;
    let k = 0;
    while (k < SKY.length - 2 && t > SKY[k + 1][0]) k++;
    const a = SKY[k], b = SKY[k + 1];
    const f = PA.clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
    state.t = t;
    state.top = mix(a[1], b[1], f);
    state.bottom = mix(a[2], b[2], f);
    const elev = Math.sin(2 * Math.PI * (t - 0.25)); // -1 午夜 … 1 正午
    state.daylight = PA.clamp(elev * 1.6 + 0.35, 0, 1);
    // 太陽從左邊升起、右邊落下；月亮剛好相反半圈
    const w = PA.world.w, h = PA.world.h;
    const arc = (p) => (p < 0 || p > 1 ? null : { x: w * (0.06 + 0.88 * p), y: h * 0.78 - Math.sin(Math.PI * p) * h * 0.66 });
    state.sun = arc((t - 0.22) / 0.56);
    state.moon = arc(((t + 0.5) % 1 - 0.22) / 0.56);
  }

  // 往畫面頂端灑雨或雪
  function precipitate(mode) {
    const W = PA.world;
    const rate = mode === 'storm' ? 3.2 : mode === 'rain' ? 1.2 : 0.9;
    let n = Math.floor(rate) + (rand() < rate % 1 ? 1 : 0);
    const snow = mode === 'snow';
    while (n-- > 0) {
      const i = (rand() * W.w) | 0;
      if (W.type[i] !== 0) continue;
      PA.sim.create(i, snow ? E.snow : E.water);
      if (snow) W.temp[i] = -6;
      else {
        W.temp[i] = 14;
        W.vel[i] = 2.5;
      }
    }
    if (mode === 'storm' && rand() < 0.0035) {
      PA.sim.lightning(((0.05 + rand() * 0.9) * W.w) | 0, ((0.3 + rand() * 0.3) * W.h) | 0);
    }
  }

  // 白天陽光把水面的水曬成蒸氣，蒸氣升到高空變成雲，雲再下雨：完整的水循環
  function evaporate() {
    const W = PA.world, w = W.w, h = W.h, type = W.type;
    for (let s = 0; s < 8; s++) {
      if (rand() > 0.05 * state.daylight) continue;
      const x = (rand() * w) | 0;
      for (let y = 1; y < h; y++) {
        const i = y * w + x, tt = type[i];
        if (tt === 0 || ST[tt] === S.GAS) continue;
        if (tt === E.water) {
          PA.sim.transmute(i, E.steam);
          W.temp[i] = 101;
        }
        break;
      }
    }
  }

  PA.env = {
    state,
    step() {
      stepCount++;
      if (PA.settings.sky === 'cycle') t = (t + 1 / DAY_STEPS) % 1;
      if (stepCount % 4 === 0 || PA.settings.sky !== 'cycle') updateSky();
      const mode = PA.settings.weather;
      if (mode && mode !== 'clear') precipitate(mode);
      if (state.daylight > 0.3) evaporate();
    },
    refresh: updateSky,
    setTime(v) {
      t = ((v % 1) + 1) % 1;
      updateSky();
    },
    clock() {
      const mins = Math.floor(state.t * 24 * 60);
      return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
    },
  };
})(window.PA);
