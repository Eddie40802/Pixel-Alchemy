'use strict';
// 粒子系統：爆炸碎片、引力工具吸起的物質、煙火、火花，以及畫面震動與閃光
(function (PA) {
  const { S, T } = PA;
  const rand = PA.rand;
  const ST = T.state;

  const MAXP = 20000;
  const px = new Float32Array(MAXP);
  const py = new Float32Array(MAXP);
  const vx = new Float32Array(MAXP);
  const vy = new Float32Array(MAXP);
  const ptemp = new Float32Array(MAXP);
  const pel = new Uint8Array(MAXP);
  const pkind = new Uint8Array(MAXP);
  const pshade = new Uint8Array(MAXP);
  const pburn = new Uint8Array(MAXP);
  const plife = new Int16Array(MAXP);
  const pmax = new Int16Array(MAXP);
  const pcol = new Uint32Array(MAXP);
  let count = 0;

  const K = { MATTER: 0, SPARK: 1, ROCKET: 2, GLITTER: 3, TRAIL: 4, WILLOW: 5 };

  let world = null;

  const fx = (PA.fx = {
    K,
    shake: 0,
    flash: 0,
    flashRGB: [1, 1, 1],
    attract: { active: false, x: 0, y: 0, r: 20, repel: false },
  });

  fx.bind = function (wd) {
    world = wd;
    count = 0;
  };
  fx.room = () => count < MAXP - 400;
  fx.count = () => count;
  fx.clear = () => (count = 0);
  fx.data = () => ({ count, px, py, vx, vy, ptemp, pel, pkind, pshade, pburn, plife, pmax, pcol });

  fx.matter = function (x, y, ivx, ivy, el, tmp, sh, burning) {
    if (count >= MAXP) return;
    const k = count++;
    px[k] = x; py[k] = y; vx[k] = ivx; vy[k] = ivy;
    pel[k] = el; ptemp[k] = tmp; pshade[k] = sh; pburn[k] = burning ? 1 : 0;
    pkind[k] = K.MATTER; plife[k] = 900; pmax[k] = 900;
  };

  function spark(x, y, ivx, ivy, rgb, life, kind) {
    if (count >= MAXP) return;
    const k = count++;
    px[k] = x; py[k] = y; vx[k] = ivx; vy[k] = ivy;
    pcol[k] = rgb; plife[k] = life; pmax[k] = life; pkind[k] = kind;
  }
  const pack = (c) => (c[0] << 16) | (c[1] << 8) | c[2];

  fx.rocket = function (x, y, hue) {
    if (count >= MAXP) return;
    const k = count++;
    px[k] = x; py[k] = y;
    vx[k] = (rand() - 0.5) * 0.35;
    vy[k] = -(1.9 + rand() * 1.1);
    pcol[k] = hue;
    plife[k] = 35 + ((rand() * 35) | 0);
    pmax[k] = plife[k];
    pkind[k] = K.ROCKET;
    PA.audio.whistle();
  };

  fx.burst = function (x, y, hue) {
    const h1 = hue / 256;
    const h2 = (h1 + 0.1 + rand() * 0.5) % 1;
    const c1 = pack(PA.hsl(h1, 1, 0.62));
    const c2 = pack(PA.hsl(h2, 1, 0.68));
    const gold = pack([255, 196, 92]);
    const pattern = (rand() * 4) | 0;
    const n = 90 + ((rand() * 80) | 0);
    for (let k = 0; k < n; k++) {
      const a = rand() * Math.PI * 2;
      let sp, col, life, kind = rand() < 0.2 ? K.GLITTER : K.SPARK;
      if (pattern === 0) { sp = 0.35 + rand() * 1.75; col = k % 3 === 0 ? c2 : c1; life = 45 + rand() * 40; } // 牡丹
      else if (pattern === 1) { sp = 1.55 + rand() * 0.2; col = c1; life = 40 + rand() * 30; } // 光環
      else if (pattern === 2) { sp = 0.3 + rand() * 1.15; col = gold; life = 100 + rand() * 60; kind = K.WILLOW; } // 垂柳
      else { sp = (k & 1 ? 1.8 : 0.85) + rand() * 0.2; col = k & 1 ? c1 : c2; life = 45 + rand() * 35; } // 雙層
      spark(x, y, Math.cos(a) * sp, Math.sin(a) * sp, col, life | 0, kind);
    }
    const fc = PA.hsl(h1, 1, 0.7);
    fx.flashRGB = [fc[0] / 255, fc[1] / 255, fc[2] / 255];
    fx.flash = Math.max(fx.flash, 0.14);
    PA.audio.pop();
    if (!PA.found.firework) PA.discover('firework');
  };

  fx.kick = function (power, r) {
    fx.shake = Math.min(9, fx.shake + power * r * 0.12);
    fx.flashRGB = [1, 0.75, 0.45];
    fx.flash = Math.min(0.5, fx.flash + power * r * 0.008);
    PA.audio.boom(power * r);
  };

  fx.thunder = function () {
    fx.flashRGB = [0.85, 0.85, 1];
    fx.flash = 0.9;
    fx.shake = Math.min(9, fx.shake + 3);
    PA.audio.thunder();
  };

  function copy(s, d) {
    px[d] = px[s]; py[d] = py[s]; vx[d] = vx[s]; vy[d] = vy[s];
    ptemp[d] = ptemp[s]; pel[d] = pel[s]; pkind[d] = pkind[s]; pshade[d] = pshade[s];
    pburn[d] = pburn[s]; plife[d] = plife[s]; pmax[d] = pmax[s]; pcol[d] = pcol[s];
  }

  // 落回格子：從撞擊點往上找空位
  function settle(k, x, y, uy) {
    const w = world.w, type = world.type;
    const gasP = ST[pel[k]] === S.GAS;
    for (let tries = 0; tries < 8 && y >= 0; tries++, y--) {
      const i = y * w + x;
      const t = type[i];
      if (t === 0 || (!gasP && ST[t] === S.GAS)) {
        PA.sim.place(i, pel[k], ptemp[k], pshade[k], pburn[k], uy);
        return;
      }
    }
  }

  function updMatter(k) {
    const w = world.w, h = world.h, type = world.type;
    const st = ST[pel[k]];
    const g = st === S.GAS ? -0.04 : 0.16;
    let x = px[k], y = py[k], ux = vx[k], uy = vy[k] + g;
    const at = fx.attract;
    if (at.active) {
      const dx = at.x - x, dy = at.y - y, d2 = dx * dx + dy * dy;
      const R = at.r * 2.2;
      if (d2 < R * R) {
        const d = Math.sqrt(d2) + 0.5;
        if (at.repel) {
          ux -= (dx / d) * 1.1;
          uy -= (dy / d) * 1.1;
        } else {
          ux += (dx / d) * 0.6;
          uy += (dy / d) * 0.6 - g;
          ux *= 0.9;
          uy *= 0.9;
        }
      }
    }
    // 黑洞引力：越近越強，太近就被吞掉
    const H = PA.sim.holes;
    if (H.length) {
      const HR = PA.sim.HOLE_R * 1.6, HR2 = HR * HR;
      for (let q = 0; q < H.length; q += 2) {
        const dx = H[q] - x, dy = H[q + 1] - y, d2 = dx * dx + dy * dy;
        if (d2 > HR2) continue;
        if (d2 < 2.2) return false;
        const d = Math.sqrt(d2);
        const a = 4 / (d2 + 8);
        ux += (dx / d) * a;
        uy += (dy / d) * a - g * (1 - d / HR);
      }
      const sp2 = ux * ux + uy * uy;
      if (sp2 > 16) {
        const f = 4 / Math.sqrt(sp2);
        ux *= f;
        uy *= f;
      }
    }
    ux *= 0.995;
    uy *= 0.995;
    if (--plife[k] <= 0) {
      settle(k, PA.clamp(x | 0, 0, w - 1), PA.clamp(y | 0, 0, h - 1), 0);
      return false;
    }
    const sp = Math.max(Math.abs(ux), Math.abs(uy));
    const steps = Math.max(1, Math.ceil(sp));
    const sx = ux / steps, sy = uy / steps;
    let lx = PA.clamp(Math.floor(x), 0, w - 1), ly = PA.clamp(Math.floor(y), 0, h - 1);
    for (let s = 0; s < steps; s++) {
      const nx = x + sx, ny = y + sy;
      const cx = Math.floor(nx), cy = Math.floor(ny);
      if (cx < 0 || cx >= w || cy < 0 || cy >= h) {
        if (PA.settings.edges === 'void') return false;
        if (cy >= h) { settle(k, lx, ly, uy); return false; }
        if (cx < 0 || cx >= w) ux = -ux * 0.4;
        if (cy < 0) uy = -uy * 0.4;
        break;
      }
      if (cx !== lx || cy !== ly) {
        const ci = cy * w + cx;
        const t = type[ci];
        if (t !== 0 && ST[t] !== S.GAS && ST[t] !== S.ENERGY) {
          const st2 = ST[t];
          if (ux * ux + uy * uy > 4 && (st2 === S.POWDER || st2 === S.LIQUID) && count < MAXP - 400) {
            // 動量傳遞：高速碎片撞上鬆散的物質，把它也撞飛，自己減速後繼續
            fx.matter(cx + 0.5, cy + 0.5, ux * 0.8 + (rand() - 0.5) * 0.9, uy * 0.8 + (rand() - 0.5) * 0.9, t, world.temp[ci], world.shade[ci], world.flags[ci] & 1);
            PA.sim.setEmpty(ci);
            px[k] = nx; py[k] = ny; vx[k] = ux * 0.6; vy[k] = uy * 0.6;
            return true;
          }
          settle(k, lx, ly, uy);
          return false;
        }
        lx = cx;
        ly = cy;
      }
      x = nx;
      y = ny;
    }
    px[k] = x; py[k] = y; vx[k] = ux; vy[k] = uy;
    return true;
  }

  function updSpark(k) {
    const w = world.w, h = world.h, type = world.type;
    const kind = pkind[k];
    const willow = kind === K.WILLOW;
    const g = kind === K.TRAIL ? 0.01 : willow ? 0.016 : 0.028;
    const drag = willow ? 0.982 : 0.968;
    let ux = vx[k] * drag, uy = vy[k] * drag + g;
    const x = px[k] + ux, y = py[k] + uy;
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    const t = type[(y | 0) * w + (x | 0)];
    if (t !== 0 && ST[t] !== S.GAS && ST[t] !== S.ENERGY) return false;
    if (--plife[k] <= 0) return false;
    // 垂柳的尾巴：沿路留下金色餘光
    if (willow && rand() < 0.25 && count < MAXP) spark(x, y, 0, 0.05, pcol[k], 12 + ((rand() * 10) | 0), K.TRAIL);
    px[k] = x; py[k] = y; vx[k] = ux; vy[k] = uy;
    return true;
  }

  function updRocket(k) {
    const w = world.w, h = world.h, type = world.type;
    vx[k] += (rand() - 0.5) * 0.05;
    vy[k] += 0.012;
    const x = px[k] + vx[k], y = py[k] + vy[k];
    // 尾焰
    spark(px[k], py[k], (rand() - 0.5) * 0.3, 0.15 + rand() * 0.3, pack([255, 150 + ((rand() * 80) | 0), 60]), 8 + ((rand() * 10) | 0), K.TRAIL);
    let blocked = x < 0 || y < 0 || x >= w || y >= h;
    if (!blocked) {
      const t = type[(y | 0) * w + (x | 0)];
      blocked = t !== 0 && ST[t] !== S.GAS && ST[t] !== S.ENERGY;
    }
    if (blocked || --plife[k] <= 0 || vy[k] > -0.25) {
      fx.burst(PA.clamp(px[k], 1, w - 2), PA.clamp(py[k], 1, h - 2), pcol[k] & 255);
      return false;
    }
    px[k] = x;
    py[k] = y;
    return true;
  }

  fx.update = function () {
    if (!world) return;
    let k = 0;
    while (k < count) {
      const kind = pkind[k];
      const alive = kind === K.MATTER ? updMatter(k) : kind === K.ROCKET ? updRocket(k) : updSpark(k);
      if (alive) k++;
      else {
        count--;
        if (k !== count) copy(count, k);
      }
    }
  };

  // 每個顯示幀衰減一次
  fx.decay = function () {
    fx.shake *= 0.86;
    if (fx.shake < 0.05) fx.shake = 0;
    fx.flash *= 0.8;
    if (fx.flash < 0.01) fx.flash = 0;
  };
})(window.PA);
