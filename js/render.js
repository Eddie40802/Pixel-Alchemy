'use strict';
// 繪圖：把格子轉成像素（含溫度發光、透明度、熱成像），再用 WebGL 加上多層光暈
(function (PA) {
  const { S, T, E } = PA;
  const rand = PA.rand;
  const ST = T.state, PAL = T.pal, GLOW = T.glow, ALPHA = T.alpha;
  const FIRE = E.fire, SMOKE = E.smoke, COLDVAPOR = E.coldvapor, WATER = E.water, SALTWATER = E.saltwater;
  const ACID = E.acid, LN2 = E.ln2, LAVA = E.lava, MOLTEN = E.moltenmetal, LIGHTNING = E.lightning, SPARK = E.spark;
  const FIREWORK = E.firework, CLONE = E.clone, VIRUS = E.virus, FIREFLY = E.firefly, BATTERY = E.battery;
  const HEATER = E.heater, COOLER = E.cooler, VOID = E.void, GROW = E.grow, OIL = E.oil, MERCURY = E.mercury;

  // ── 色彩表 ──
  function ramp(keys, from, to, step) {
    const size = Math.floor((to - from) / step) + 1;
    const out = new Uint8Array(size * 3);
    for (let s = 0; s < size; s++) {
      const v = from + s * step;
      let k = 0;
      while (k < keys.length - 2 && v > keys[k + 1][0]) k++;
      const a = keys[k], b = keys[k + 1];
      const f = PA.clamp((v - a[0]) / (b[0] - a[0]), 0, 1);
      out[s * 3] = Math.round(a[1] + (b[1] - a[1]) * f);
      out[s * 3 + 1] = Math.round(a[2] + (b[2] - a[2]) * f);
      out[s * 3 + 2] = Math.round(a[3] + (b[3] - a[3]) * f);
    }
    return out;
  }

  // 黑體輻射近似：0..6000°C，每 10°C 一格
  const BB = ramp(
    [[0, 0, 0, 0], [480, 60, 0, 0], [650, 150, 20, 0], [850, 230, 60, 8], [1100, 255, 120, 30], [1500, 255, 190, 90],
     [2100, 255, 236, 190], [3000, 255, 255, 250], [6000, 225, 232, 255]],
    0, 6000, 10
  );
  // 熱成像色帶：-300..4000°C，每 4°C 一格
  const HEAT_FROM = -300;
  const HEAT = ramp(
    [[-300, 255, 255, 255], [-200, 150, 90, 255], [-80, 40, 60, 230], [0, 0, 140, 255], [12, 10, 40, 80], [22, 10, 14, 34],
     [60, 70, 20, 100], [150, 160, 20, 120], [400, 235, 50, 40], [800, 255, 145, 0], [1500, 255, 230, 70], [4000, 255, 255, 255]],
    HEAT_FROM, 4000, 4
  );
  const FIRE_RAMP = ramp(
    [[0, 110, 16, 0], [6, 200, 48, 4], [14, 255, 110, 16], [24, 255, 175, 50], [31, 255, 235, 150]],
    0, 31, 1
  );

  function heatIndex(t) {
    let k = ((t - HEAT_FROM) / 4) | 0;
    if (k < 0) k = 0;
    else if (k > 1075) k = 1075;
    return k * 3;
  }

  // ── 狀態 ──
  let gw = 0, gh = 0;
  let pix = null; // RGBA，A = 發光強度（Clamped：寫入超過 255 的值會自動截斷）
  let pixU = null; // 同一塊記憶體的 Uint8Array 視圖，給 WebGL 上傳用
  let bg = null; // 背景 RGB（天空漸層，隨時間變化）
  let bgNoise = null; // 每格固定的細微雜訊，讓天空有顆粒感
  let depthRow = null, depthVal = null; // 每一欄目前液體的深度（畫水深用）
  let skyKey = '';
  let stars = null; // 星星亮度
  let starIdx = null;
  let backend = null;
  let canvas = null;

  function makeBackground(w, h) {
    bg = new Uint8ClampedArray(w * h * 3);
    bgNoise = new Int8Array(w * h);
    stars = new Uint8Array(w * h);
    const list = [];
    for (let y = 0; y < h; y++) {
      const t = y / (h - 1);
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        bgNoise[i] = Math.round((rand() - 0.5) * 3);
        if (t < 0.75 && rand() < 0.006 * (1 - t)) {
          stars[i] = 40 + ((rand() * 110) | 0);
          list.push(i);
        }
      }
    }
    starIdx = Uint32Array.from(list);
    skyKey = '';
    paintSky();
  }

  // 依目前的天色重畫背景漸層（天色沒變就跳過）
  function paintSky() {
    const s = PA.env ? PA.env.state : null;
    const top = s ? s.top : [9, 12, 26], bot = s ? s.bottom : [23, 22, 40];
    const key = Math.round(top[0]) + ',' + Math.round(top[1]) + ',' + Math.round(top[2]) + ',' + Math.round(bot[0]) + ',' + Math.round(bot[1]) + ',' + Math.round(bot[2]);
    if (key === skyKey) return;
    skyKey = key;
    for (let y = 0; y < gh; y++) {
      const f = Math.pow(y / (gh - 1), 1.5); // 地平線的顏色集中在下方
      const r = top[0] + (bot[0] - top[0]) * f, g = top[1] + (bot[1] - top[1]) * f, b = top[2] + (bot[2] - top[2]) * f;
      for (let x = 0, i = y * gw; x < gw; x++, i++) {
        const nz = bgNoise[i];
        bg[i * 3] = r + nz;
        bg[i * 3 + 1] = g + nz;
        bg[i * 3 + 2] = b + nz;
      }
    }
  }

  // 太陽與月亮：只畫在空氣上，會被地形擋住
  function drawSky() {
    const s = PA.env && PA.env.state;
    if (!s) return;
    const type = PA.world.type;
    const disc = (cx, cy, r, col, glow, moon) => {
      const x0 = Math.floor(cx - r - 1), x1 = Math.ceil(cx + r + 1), y0 = Math.floor(cy - r - 1), y1 = Math.ceil(cy + r + 1);
      for (let y = y0; y <= y1; y++) {
        if (y < 0 || y >= gh) continue;
        for (let x = x0; x <= x1; x++) {
          if (x < 0 || x >= gw) continue;
          const i = y * gw + x;
          if (type[i] !== 0) continue;
          const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
          const a = PA.clamp(r + 0.5 - Math.sqrt(dx * dx + dy * dy), 0, 1);
          if (a <= 0) continue;
          let k = 1;
          if (moon && ((dx + 1.2) * (dx + 1.2) + (dy - 0.8) * (dy - 0.8) < 1.6 || (dx - 1.4) * (dx - 1.4) + (dy + 1.3) * (dy + 1.3) < 0.9)) k = 0.82; // 月球坑
          const o = i * 4;
          pix[o] += (col[0] * k - pix[o]) * a;
          pix[o + 1] += (col[1] * k - pix[o + 1]) * a;
          pix[o + 2] += (col[2] * k - pix[o + 2]) * a;
          if (glow * a * 255 > pix[o + 3]) pix[o + 3] = glow * a * 255;
        }
      }
    };
    if (s.sun) {
      const low = PA.clamp((s.sun.y / gh - 0.25) / 0.5, 0, 1); // 越接近地平線越橘
      disc(s.sun.x, s.sun.y, 5.5, [255, 236 - 90 * low, 180 - 110 * low], 1, false);
    }
    if (s.moon && s.daylight < 0.7) disc(s.moon.x, s.moon.y, 4.2, [226, 232, 245], 0.35 * (1 - s.daylight), true);
  }

  // ── 上色 ──
  function colorize(world, heatView) {
    const { n, type, temp, shade, flags, charge, life, data, vel } = world;
    const ww = world.w;
    const frame = PA.sim.frame();
    const HEADC = PA.sim.HEAD;
    if (!depthRow || depthRow.length !== ww) {
      depthRow = new Int16Array(ww);
      depthVal = new Int16Array(ww);
    }
    depthRow.fill(-10);
    for (let i = 0, o = 0; i < n; i++, o += 4) {
      const t = type[i];
      if (heatView) {
        const k = heatIndex(temp[i]);
        let r = HEAT[k], g = HEAT[k + 1], b = HEAT[k + 2];
        if (t !== 0) {
          // 疊一點元素本色，看得出形狀
          const c = PAL[(t << 5) | (shade[i] & 31)];
          r = r * 0.8 + ((c >> 16) & 255) * 0.2;
          g = g * 0.8 + ((c >> 8) & 255) * 0.2;
          b = b * 0.8 + (c & 255) * 0.2;
        }
        pix[o] = r; pix[o + 1] = g; pix[o + 2] = b; pix[o + 3] = 0;
        continue;
      }
      const bi = i * 3;
      if (t === 0) {
        pix[o] = bg[bi]; pix[o + 1] = bg[bi + 1]; pix[o + 2] = bg[bi + 2]; pix[o + 3] = 0;
        continue;
      }
      const c = PAL[(t << 5) | (shade[i] & 31)];
      let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
      let gl = GLOW[t];
      let a = ALPHA[t];
      switch (t) {
        case FIRE: {
          const k = (life[i] > 31 ? 31 : life[i]) * 3;
          const fl = 0.85 + rand() * 0.3;
          r = FIRE_RAMP[k] * fl; g = FIRE_RAMP[k + 1] * fl; b = FIRE_RAMP[k + 2] * fl;
          gl = 0.55 + life[i] / 60;
          break;
        }
        case SMOKE:
          a = life[i] > 120 ? 0.55 : life[i] / 220;
          break;
        case COLDVAPOR:
          a = life[i] > 100 ? 0.4 : life[i] / 250;
          break;
        case WATER: case SALTWATER: case ACID: case LN2: case OIL: case MERCURY: {
          const x = i % ww, y = (i / ww) | 0;
          const s = Math.sin(x * 0.27 + frame * 0.06 + y * 0.15) * 9;
          // 水深：同一欄往下連續幾格液體，越深越暗；最上面一格是亮亮的水面
          const depth = depthRow[x] === y - 1 ? depthVal[x] + 1 : 1;
          depthRow[x] = y;
          depthVal[x] = depth;
          const f = depth === 1 ? 1.22 : 1 - (depth > 38 ? 0.42 : depth * 0.011);
          r = (r + s) * f; g = (g + s) * f; b = (b + s) * f;
          break;
        }
        case LAVA: case MOLTEN: {
          const s = Math.sin(frame * 0.07 + shade[i] * 0.3) * 22;
          r += s; g += s * 0.6;
          break;
        }
        case LIGHTNING: {
          const f = life[i] / 10;
          r = 200 + 55 * f; g = 190 + 60 * f; b = 255;
          gl = 1;
          break;
        }
        case SPARK:
          gl = 1;
          break;
        case FIREWORK: {
          const hc = HUE[data[i]];
          r = (hc >> 16) & 255; g = (hc >> 8) & 255; b = hc & 255;
          break;
        }
        case CLONE:
          if (data[i]) {
            const cc = PAL[data[i] << 5];
            r = r * 0.55 + ((cc >> 16) & 255) * 0.45;
            g = g * 0.55 + ((cc >> 8) & 255) * 0.45;
            b = b * 0.55 + (cc & 255) * 0.45;
          }
          gl = 0.12 + 0.08 * Math.sin(frame * 0.1);
          break;
        case VIRUS: {
          const s = Math.sin(frame * 0.12 + shade[i] * 0.2);
          r += s * 30; b += s * 30;
          if (data[i]) {
            const hc = PAL[data[i] << 5];
            r = r * 0.75 + ((hc >> 16) & 255) * 0.25;
            g = g * 0.75 + ((hc >> 8) & 255) * 0.25;
            b = b * 0.75 + (hc & 255) * 0.25;
          }
          gl = 0.15;
          break;
        }
        case FIREFLY: {
          const p = Math.sin(frame * 0.09 + shade[i] * 0.37);
          const on = p > 0.2 ? (p - 0.2) / 0.8 : 0;
          r = 70 + 150 * on; g = 90 + 165 * on; b = 30 + 60 * on;
          gl = on;
          break;
        }
        case BATTERY:
          if (frame % 12 < 2) { r += 30; g += 30; b += 10; gl = 0.25; }
          break;
        case HEATER:
          gl = 0.35;
          r = 230; g = 80 + Math.sin(frame * 0.05 + shade[i]) * 15; b = 40;
          break;
        case COOLER:
          gl = 0.25;
          r = 90; g = 190; b = 255;
          break;
        case VOID:
          if (rand() < 0.02) { r = 120; g = 60; b = 170; gl = 0.4; }
          break;
        case GROW:
          gl = 0.1;
          g += 25;
          break;
      }
      // 溫度發光
      const tc = temp[i];
      const st = ST[t];
      if (tc > 480 && st !== S.GAS && t !== FIRE && t !== LIGHTNING) {
        const k = (tc > 5990 ? 599 : (tc / 10) | 0) * 3;
        const f = tc > 1880 ? 0.92 : ((tc - 480) / 1400) * 0.92;
        r += (BB[k] - r) * f;
        g += (BB[k + 1] - g) * f;
        b += (BB[k + 2] - b) * f;
        if (f > gl) gl = f;
        a = 1;
      } else if (tc < -40 && st !== S.GAS) {
        const f = tc < -240 ? 0.35 : ((-40 - tc) / 200) * 0.35;
        r += (200 - r) * f;
        g += (235 - g) * f;
        b += (255 - b) * f;
      }
      if (flags[i] & 1) {
        const fl = rand();
        r += (255 - r) * (0.55 + fl * 0.35);
        g += (120 + fl * 100 - g) * 0.6;
        b *= 0.4;
        if (gl < 0.75) gl = 0.75;
        a = 1;
      }
      const ch = charge[i];
      if (ch) {
        // 通電的液體只微微發亮，不然整池水會變成一顆燈泡
        const f = (ch / HEADC) * (st === S.LIQUID ? 0.45 : 1);
        r += (255 - r) * f * 0.85;
        g += (248 - g) * f * 0.85;
        b += (170 - b) * f * 0.85;
        if (f > gl) gl = f;
      }
      if (a < 1) {
        r = bg[bi] + (r - bg[bi]) * a;
        g = bg[bi + 1] + (g - bg[bi + 1]) * a;
        b = bg[bi + 2] + (b - bg[bi + 2]) * a;
      }
      pix[o] = r; pix[o + 1] = g; pix[o + 2] = b;
      pix[o + 3] = gl > 1 ? 255 : gl * 255;
      // 動態模糊：高速下落的液體與粉末往上拖出殘影，水柱和沙流看起來才是連續的
      const v = vel[i];
      if (v > 1.5 && (st === S.LIQUID || st === S.POWDER)) {
        const len = v > 4 ? 4 : v | 0;
        for (let k = 1, j = i - ww; k <= len && j >= 0; k++, j -= ww) {
          if (type[j] !== 0) break;
          const f = 0.75 - k * 0.15, oj = j * 4;
          pix[oj] += (r - pix[oj]) * f;
          pix[oj + 1] += (g - pix[oj + 1]) * f;
          pix[oj + 2] += (b - pix[oj + 2]) * f;
        }
      }
    }
    // 星星閃爍（只畫在空氣上，白天看不到）
    const night = PA.env ? Math.pow(1 - PA.env.state.daylight, 2) : 1;
    if (!heatView && night > 0.02) {
      for (let s = 0; s < starIdx.length; s++) {
        const i = starIdx[s];
        if (type[i] !== 0) continue;
        const v = stars[i] * night * (0.6 + 0.4 * Math.sin(frame * 0.03 + i));
        const o = i * 4;
        pix[o] += v; pix[o + 1] += v; pix[o + 2] += v * 0.9;
      }
    }
  }

  // 煙火顏色
  const HUE = new Uint32Array(256);
  for (let k = 0; k < 256; k++) {
    const c = PA.hsl(k / 256, 0.85, 0.6);
    HUE[k] = (c[0] << 16) | (c[1] << 8) | c[2];
  }

  function addPix(o, r, g, b, f) {
    const R = pix[o] + r * f, G = pix[o + 1] + g * f, B = pix[o + 2] + b * f;
    pix[o] = R > 255 ? 255 : R;
    pix[o + 1] = G > 255 ? 255 : G;
    pix[o + 2] = B > 255 ? 255 : B;
    const A = f * 255;
    if (A > pix[o + 3]) pix[o + 3] = A;
  }

  function drawParticles(heatView) {
    const d = PA.fx.data();
    const K = PA.fx.K;
    const w = gw, h = gh;
    for (let k = 0; k < d.count; k++) {
      const x = Math.floor(d.px[k]), y = Math.floor(d.py[k]);
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const o = (y * w + x) * 4;
      const kind = d.pkind[k];
      if (kind === K.MATTER) {
        const el = d.pel[k];
        let r, g, b, gl = GLOW[el];
        if (heatView) {
          const hk = heatIndex(d.ptemp[k]);
          r = HEAT[hk]; g = HEAT[hk + 1]; b = HEAT[hk + 2]; gl = 0;
        } else {
          const c = PAL[(el << 5) | (d.pshade[k] & 31)];
          r = (c >> 16) & 255; g = (c >> 8) & 255; b = c & 255;
          const tc = d.ptemp[k];
          if (tc > 480) {
            const bk = (tc > 5990 ? 599 : (tc / 10) | 0) * 3;
            const f = tc > 1880 ? 0.92 : ((tc - 480) / 1400) * 0.92;
            r += (BB[bk] - r) * f; g += (BB[bk + 1] - g) * f; b += (BB[bk + 2] - b) * f;
            if (f > gl) gl = f;
          }
          if (d.pburn[k]) { r = 255; g = 140 + rand() * 80; b = 40; gl = 0.8; }
        }
        pix[o] = r; pix[o + 1] = g; pix[o + 2] = b; pix[o + 3] = gl * 255;
      } else if (kind === K.ROCKET) {
        pix[o] = 255; pix[o + 1] = 240; pix[o + 2] = 200; pix[o + 3] = 255;
      } else {
        const c = d.pcol[k];
        const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
        const f = d.plife[k] / d.pmax[k];
        let it = kind === K.GLITTER ? (rand() < 0.45 ? 1 : 0.12) : kind === K.TRAIL ? f * 0.8 : Math.min(1, f * 1.8);
        addPix(o, r, g, b, it);
        if (kind !== K.TRAIL) {
          // 拖尾
          const tx = Math.floor(d.px[k] - d.vx[k] * 1.4), ty = Math.floor(d.py[k] - d.vy[k] * 1.4);
          if ((tx !== x || ty !== y) && tx >= 0 && ty >= 0 && tx < w && ty < h) addPix((ty * w + tx) * 4, r, g, b, it * 0.45);
        }
      }
    }
  }

  // 黑洞周圍一圈發光的吸積盤（扁平、會轉）
  function drawHoles() {
    const H = PA.sim.holes;
    if (!H.length) return;
    const frame = PA.sim.frame();
    const type = PA.world.type;
    const step = H.length > 8 ? 4 : 2; // 黑洞一多就少畫幾圈
    for (let q = 0; q < H.length; q += step) {
      const cx = H[q], cy = H[q + 1];
      for (let a = 0; a < 36; a++) {
        const ang = (a / 36) * Math.PI * 2 + frame * 0.06;
        const rr = 4 + Math.sin(a * 1.7 + frame * 0.11) * 1.2;
        const x = Math.floor(cx + Math.cos(ang) * rr), y = Math.floor(cy + Math.sin(ang) * rr * 0.45);
        if (x < 0 || y < 0 || x >= gw || y >= gh || type[y * gw + x] !== 0) continue;
        const hot = (a + (frame >> 2)) % 3 === 0;
        addPix((y * gw + x) * 4, hot ? 255 : 170, hot ? 170 : 90, hot ? 90 : 255, 0.55);
      }
    }
  }

  // ── WebGL 後端 ──
  const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*0.5+0.5;gl_Position=vec4(a,0.,1.);}';
  const FS_BLUR = `precision mediump float;
uniform sampler2D u_src;uniform vec2 u_dir;uniform float u_extract;varying vec2 v;
vec3 f(vec2 c){vec4 s=texture2D(u_src,c);return u_extract>0.5?s.rgb*s.a:s.rgb;}
void main(){
  vec3 c=f(v)*0.2270270270;
  c+=(f(v+u_dir*1.3846153846)+f(v-u_dir*1.3846153846))*0.3162162162;
  c+=(f(v+u_dir*3.2307692308)+f(v-u_dir*3.2307692308))*0.0702702703;
  gl_FragColor=vec4(c,1.);
}`;
  const FS_FINAL = `precision mediump float;
uniform sampler2D u_grid,u_b1,u_b2,u_b3;
uniform float u_bloom,u_flash;uniform vec3 u_flashRGB;uniform vec2 u_shake;
varying vec2 v;
void main(){
  vec2 uv=vec2(v.x,1.-v.y)+u_shake;
  vec3 col=texture2D(u_grid,uv).rgb;
  vec3 bl=texture2D(u_b1,uv).rgb*0.9+texture2D(u_b2,uv).rgb*0.85+texture2D(u_b3,uv).rgb*1.1;
  col+=bl*u_bloom;
  col+=u_flashRGB*u_flash;
  vec2 d=v-0.5;
  col*=1.-dot(d,d)*0.42;
  vec3 k=max(col-0.82,0.);
  col=min(col,0.82)+(1.-exp(-k*4.))*0.18;
  gl_FragColor=vec4(col,1.);
}`;

  function createGL(cv) {
    let gl = null;
    try {
      gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true });
    } catch (e) {
      gl = null;
    }
    if (!gl) return null;

    function shader(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    function program(fs, uniforms) {
      const p = gl.createProgram();
      gl.attachShader(p, shader(gl.VERTEX_SHADER, VS));
      gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(p, 0, 'a');
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = { p };
      uniforms.forEach((name) => (u[name] = gl.getUniformLocation(p, name)));
      return u;
    }
    const blur = program(FS_BLUR, ['u_src', 'u_dir', 'u_extract']);
    const fin = program(FS_FINAL, ['u_grid', 'u_b1', 'u_b2', 'u_b3', 'u_bloom', 'u_flash', 'u_flashRGB', 'u_shake']);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    function tex(w, h, filter) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    function target(w, h) {
      const t = tex(w, h, gl.LINEAR);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { tex: t, fb, w, h };
    }

    let gridTex = null;
    let levels = [];
    let tw = 0, th = 0;

    function resize(w, h) {
      tw = w; th = h;
      gridTex = tex(w, h, gl.NEAREST);
      levels = [];
      let lw = w, lh = h;
      for (let l = 0; l < 3; l++) {
        lw = Math.max(1, Math.ceil(lw / 2));
        lh = Math.max(1, Math.ceil(lh / 2));
        levels.push({ a: target(lw, lh), b: target(lw, lh) });
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    function pass(src, sw, sh, dst, horizontal, extract) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
      gl.viewport(0, 0, dst.w, dst.h);
      gl.bindTexture(gl.TEXTURE_2D, src);
      gl.uniform2f(blur.u_dir, horizontal ? 1 / sw : 0, horizontal ? 0 : 1 / sh);
      gl.uniform1f(blur.u_extract, extract ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function draw(opts) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, gridTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, tw, th, gl.RGBA, gl.UNSIGNED_BYTE, pixU);
      const bloomOn = opts.bloom > 0;
      if (bloomOn) {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.useProgram(blur.p);
        gl.uniform1i(blur.u_src, 0);
        let src = gridTex, sw = tw, sh = th, extract = true;
        for (const L of levels) {
          pass(src, sw, sh, L.a, true, extract);
          pass(L.a.tex, L.a.w, L.a.h, L.b, false, false);
          src = L.b.tex; sw = L.b.w; sh = L.b.h; extract = false;
        }
        gl.bindTexture(gl.TEXTURE_2D, gridTex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, cv.width, cv.height);
      gl.useProgram(fin.p);
      for (let l = 0; l < 3; l++) {
        gl.activeTexture(gl.TEXTURE1 + l);
        gl.bindTexture(gl.TEXTURE_2D, levels[l].b.tex);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, gridTex);
      gl.uniform1i(fin.u_grid, 0);
      gl.uniform1i(fin.u_b1, 1);
      gl.uniform1i(fin.u_b2, 2);
      gl.uniform1i(fin.u_b3, 3);
      gl.uniform1f(fin.u_bloom, bloomOn ? opts.bloom : 0);
      gl.uniform1f(fin.u_flash, opts.flash);
      gl.uniform3f(fin.u_flashRGB, opts.flashRGB[0], opts.flashRGB[1], opts.flashRGB[2]);
      gl.uniform2f(fin.u_shake, opts.shakeX / tw, opts.shakeY / th);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    return { kind: 'webgl', resize, draw };
  }

  // ── Canvas 2D 後備 ──
  function create2D(cv) {
    const ctx = cv.getContext('2d');
    const off = document.createElement('canvas');
    const octx = off.getContext('2d');
    let img = null;
    return {
      kind: '2d',
      resize(w, h) {
        off.width = w;
        off.height = h;
        img = octx.createImageData(w, h);
      },
      draw(opts) {
        const d = img.data;
        for (let o = 0; o < pix.length; o += 4) {
          d[o] = pix[o]; d[o + 1] = pix[o + 1]; d[o + 2] = pix[o + 2]; d[o + 3] = 255;
        }
        octx.putImageData(img, 0, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(off, opts.shakeX, opts.shakeY, cv.width, cv.height);
        if (opts.flash > 0) {
          const c = opts.flashRGB;
          ctx.fillStyle = `rgba(${c[0] * 255 | 0},${c[1] * 255 | 0},${c[2] * 255 | 0},${Math.min(0.6, opts.flash)})`;
          ctx.fillRect(0, 0, cv.width, cv.height);
        }
      },
    };
  }

  PA.render = {
    init(cv, w, h) {
      canvas = cv;
      try {
        backend = createGL(cv);
      } catch (e) {
        console.warn('WebGL 初始化失敗，改用 Canvas 2D', e);
        backend = null;
      }
      if (!backend) backend = create2D(cv);
      this.resize(w, h);
      return backend.kind;
    },
    resize(w, h) {
      gw = w;
      gh = h;
      pix = new Uint8ClampedArray(w * h * 4);
      pixU = new Uint8Array(pix.buffer);
      makeBackground(w, h);
      backend.resize(w, h);
    },
    frame(world, opts) {
      if (!opts.heatView) paintSky();
      colorize(world, opts.heatView);
      if (!opts.heatView) drawSky();
      drawParticles(opts.heatView);
      if (!opts.heatView) drawHoles();
      const sh = PA.fx.noShake ? 0 : PA.fx.shake;
      backend.draw({
        bloom: opts.heatView ? 0 : opts.bloom,
        flash: PA.fx.flash,
        flashRGB: PA.fx.flashRGB,
        shakeX: sh ? (rand() - 0.5) * 2 * sh : 0,
        shakeY: sh ? (rand() - 0.5) * 2 * sh : 0,
      });
    },
    get kind() {
      return backend ? backend.kind : 'none';
    },
    // 以目前的像素緩衝產生縮圖（存檔用）
    thumbnail(tw) {
      const c = document.createElement('canvas');
      c.width = gw;
      c.height = gh;
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(gw, gh);
      for (let o = 0; o < pix.length; o += 4) {
        img.data[o] = pix[o]; img.data[o + 1] = pix[o + 1]; img.data[o + 2] = pix[o + 2]; img.data[o + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      const t = document.createElement('canvas');
      t.width = tw;
      t.height = Math.round((tw * gh) / gw);
      const tctx = t.getContext('2d');
      tctx.imageSmoothingEnabled = false;
      tctx.drawImage(c, 0, 0, t.width, t.height);
      return t.toDataURL('image/png');
    },
    screenshot() {
      return canvas.toDataURL('image/png');
    },
    heatCss(tc) {
      const k = heatIndex(tc);
      return `rgb(${HEAT[k]},${HEAT[k + 1]},${HEAT[k + 2]})`;
    },
  };
})(window.PA);
