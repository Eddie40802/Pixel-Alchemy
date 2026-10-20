'use strict';
// 預設場景：全部用程式生成，所以任何解析度都能用
(function (PA) {
  const E = PA.E;
  const rand = PA.rand;

  function makeApi(world) {
    const { w, h, type, temp, data } = world;
    const sim = PA.sim;
    const a = {
      w,
      h,
      idx: (x, y) => y * w + x,
      inside: (x, y) => x >= 0 && y >= 0 && x < w && y < h,
      set(x, y, el) {
        x = Math.round(x);
        y = Math.round(y);
        if (x < 0 || y < 0 || x >= w || y >= h) return -1;
        const i = y * w + x;
        if (el === 0) {
          sim.setEmpty(i);
          temp[i] = PA.settings.ambient;
        } else sim.create(i, el);
        return i;
      },
      get(x, y) {
        return a.inside(x, y) ? type[y * w + x] : E.wall;
      },
      rect(x0, y0, x1, y1, el, density) {
        const d = density == null ? 1 : density;
        for (let y = Math.round(y0); y <= Math.round(y1); y++)
          for (let x = Math.round(x0); x <= Math.round(x1); x++) if (rand() < d) a.set(x, y, el);
      },
      ellipse(cx, cy, rx, ry, el, density) {
        const d = density == null ? 1 : density;
        for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
          for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
            const nx = (x - cx) / rx, ny = (y - cy) / ry;
            if (nx * nx + ny * ny <= 1 && rand() < d) a.set(x, y, el);
          }
      },
      line(x0, y0, x1, y1, el, thick) {
        const t = thick || 1;
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
        for (let s = 0; s <= n; s++) {
          const x = x0 + ((x1 - x0) * s) / n, y = y0 + ((y1 - y0) * s) / n;
          for (let dy = 0; dy < t; dy++) for (let dx = 0; dx < t; dx++) a.set(x + dx, y + dy, el);
        }
      },
      poly(pts, el) {
        let minY = Infinity, maxY = -Infinity;
        for (const p of pts) {
          minY = Math.min(minY, p[1]);
          maxY = Math.max(maxY, p[1]);
        }
        for (let y = Math.floor(minY); y <= Math.floor(maxY); y++) {
          // 在格子中心取樣，並夾在多邊形範圍內，這樣最上和最下一列也會被填滿
          const yc = Math.min(Math.max(y + 0.5, minY + 1e-3), maxY - 1e-3);
          const xs = [];
          for (let k = 0; k < pts.length; k++) {
            const p = pts[k], q = pts[(k + 1) % pts.length];
            if ((p[1] <= yc && q[1] > yc) || (q[1] <= yc && p[1] > yc)) xs.push(p[0] + ((yc - p[1]) * (q[0] - p[0])) / (q[1] - p[1]));
          }
          xs.sort((m, n) => m - n);
          for (let k = 0; k + 1 < xs.length; k += 2)
            for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) a.set(x, y, el);
        }
      },
      // 從 top(x) 往下填到底
      ground(top, el, bedrock) {
        for (let x = 0; x < w; x++) {
          const gy = Math.round(top(x));
          for (let y = Math.max(0, gy); y < h; y++) a.set(x, y, bedrock && y >= h - bedrock - ((rand() * 2) | 0) ? E.stone : el);
        }
      },
      setTemp(x, y, v) {
        x = Math.round(x);
        y = Math.round(y);
        if (a.inside(x, y)) temp[y * w + x] = v;
      },
      clone(x, y, el) {
        const i = a.set(x, y, E.clone);
        if (i >= 0) data[i] = el;
      },
      tree(x, gy, height) {
        sim.plantTree(Math.round(x), Math.round(gy), Math.round(height));
      },
      scatter(x0, y0, x1, y1, el, count, onlyIn) {
        let placed = 0;
        for (let tries = 0; tries < count * 40 && placed < count; tries++) {
          const x = Math.round(x0 + rand() * (x1 - x0)), y = Math.round(y0 + rand() * (y1 - y0));
          if (!a.inside(x, y)) continue;
          const t = type[y * w + x];
          if (onlyIn != null ? t === onlyIn : t === 0) {
            a.set(x, y, el);
            placed++;
          }
        }
      },
      ignite(x, y) {
        if (a.inside(x, y)) sim.ignite(y * w + x);
      },
    };
    return a;
  }

  // 平滑的地形函式
  const hills = (h, base, amp1, f1, amp2, f2, ph) => (x) =>
    h * base + Math.sin(x * f1 + ph) * h * amp1 + Math.sin(x * f2 + ph * 2.3) * h * amp2;

  const SCENES = [
    {
      key: 'valley',
      name: '火山谷',
      hint: '火山正在噴發，熔岩會慢慢流向森林和湖泊。',
      build(a) {
        const { w, h } = a;
        const g = hills(h, 0.72, 0.045, 0.018, 0.016, 0.061, 0.6);
        a.ground(g, E.dirt, 6);

        // 左側雪山
        const mx = w * 0.07;
        a.poly([[-2, h - 1], [-2, h * 0.36], [mx, h * 0.33], [w * 0.13, h * 0.42], [w * 0.2, g(w * 0.2)], [w * 0.22, h - 1]], E.stone);
        for (let x = 0; x < w * 0.17; x++) {
          let y = 0;
          while (y < h && a.get(x, y) === 0) y++;
          const depth = 2 + ((rand() * 3) | 0);
          for (let k = 1; k <= depth; k++) if (y - k < h * 0.5) a.set(x, y - k, E.snow);
        }

        // 湖
        const lx0 = Math.round(w * 0.27), lx1 = Math.round(w * 0.49);
        const surface = Math.round(Math.max(g(lx0), g(lx1))) + 2;
        for (let x = lx0; x <= lx1; x++) {
          const t = (x - lx0) / (lx1 - lx0);
          const bottom = surface + Math.round(Math.sin(t * Math.PI) * h * 0.13);
          for (let y = Math.round(g(x)); y < bottom; y++) a.set(x, y, y >= surface ? E.water : 0);
          for (let y = bottom; y < bottom + 3; y++) a.set(x, y, E.sand);
        }
        for (const bx of [lx0 - 4, lx1 + 1]) {
          for (let x = bx; x < bx + 4; x++) {
            const gy = Math.round(g(x));
            a.set(x, gy, E.sand);
            a.set(x, gy + 1, E.sand);
          }
        }
        a.scatter(lx0 + 3, surface + 2, lx1 - 3, surface + h * 0.11, E.fish, 9, E.water);

        // 草地（用樹葉當草，不會吃水）
        for (let x = 0; x < w; x++) {
          const gy = Math.round(g(x));
          if ((x > w * 0.2 && x < lx0 - 5) || (x > lx1 + 5 && x < w * 0.66)) a.set(x, gy - 1, E.leaf);
        }

        // 火山
        const vx = Math.round(w * 0.82), peak = Math.round(h * 0.3), half = Math.round(w * 0.17);
        const left = [], right = [];
        for (let k = 0; k <= 8; k++) {
          const t = k / 8;
          const y = peak + (h - 1 - peak) * t;
          left.push([vx - 5 - (half - 5) * t + (k > 0 && k < 8 ? (rand() - 0.5) * 4 : 0), y]);
          right.push([vx + 5 + (half - 5) * t + (k > 0 && k < 8 ? (rand() - 0.5) * 4 : 0), y]);
        }
        a.poly([...left.reverse(), [vx - 3, peak + 4], [vx + 3, peak + 4], ...right], E.stone);
        // 火山內部是溫的：越靠近岩漿通道越燙
        for (let y = peak; y < h; y++) {
          for (let x = vx - half - 4; x <= vx + half + 4; x++) {
            if (a.get(x, y) !== E.stone) continue;
            a.setTemp(x, y, Math.max(PA.settings.ambient, 420 - Math.abs(x - vx) * 12));
          }
        }
        // 岩漿通道與岩漿庫
        for (let y = peak + 5; y < h * 0.84; y++) a.rect(vx - 1, y, vx + 1, y, E.lava);
        a.ellipse(vx, h * 0.87, w * 0.035, h * 0.04, E.lava);
        a.rect(vx - 3, h * 0.91, vx + 3, h * 0.91, E.heater);
        // 火山口內襯一層加熱器，讓湧出的熔岩保持液態，滿出來後才沿山坡冷卻
        for (let y = peak - 1; y <= peak + 6; y++) {
          for (let x = vx - 8; x <= vx + 8; x++) {
            if (a.get(x, y) !== E.stone) continue;
            let open = false;
            for (let dy = -1; dy <= 1 && !open; dy++) for (let dx = -1; dx <= 1; dx++) if (a.get(x + dx, y + dy) === 0 && y + dy >= peak) open = true;
            if (open) a.set(x, y, E.heater);
          }
        }
        a.clone(vx, peak + 4, E.lava);

        // 樹
        a.tree(w * 0.23, g(w * 0.23) - 1, h * 0.17);
        a.tree(w * 0.54, g(w * 0.54) - 1, h * 0.2);
        a.tree(w * 0.6, g(w * 0.6) - 1, h * 0.15);
        a.scatter(w * 0.18, h * 0.35, w * 0.64, h * 0.6, E.firefly, 14);

        // 雲：蒸氣冷卻後會下雨
        a.ellipse(w * 0.38, h * 0.1, w * 0.07, h * 0.035, E.steam, 0.7);
      },
    },
    {
      key: 'lab',
      name: '化學實驗室',
      hint: '加熱器正在煮水，電解槽冒出氫氣。用「火焰」點燃上方的氫氣看看。',
      build(a) {
        const { w, h } = a;
        a.rect(0, h - 6, w - 1, h - 1, E.wall);
        const floor = h - 7;
        const iw = Math.max(8, Math.round(w * 0.065));
        const ih = Math.round(h * 0.24);
        const beaker = (x0, y1, fill, level, top) => {
          const y0 = y1 - ih;
          a.rect(x0, y0, x0, y1, E.glass);
          a.rect(x0 + iw + 1, y0, x0 + iw + 1, y1, E.glass);
          a.rect(x0, y1, x0 + iw + 1, y1, E.glass);
          if (fill) a.rect(x0 + 1, y1 - Math.round((ih - 1) * level), x0 + iw, y1 - 1, fill);
          if (top) a.rect(x0 + 1, y1 - Math.round((ih - 1) * level) - Math.round(ih * 0.25), x0 + iw, y1 - Math.round((ih - 1) * level) - 1, top);
          return x0 + iw + 2;
        };
        let x = Math.round(w * 0.03);
        const gap = Math.round(w * 0.025);
        x = beaker(x, floor, E.water, 0.7) + gap;
        a.scatter(Math.round(w * 0.03) + 1, floor - ih * 0.6, Math.round(w * 0.03) + iw, floor - 2, E.fish, 3, E.water);
        x = beaker(x, floor, E.acid, 0.6) + gap;
        x = beaker(x, floor, E.water, 0.45, E.oil) + gap;
        x = beaker(x, floor, E.saltwater, 0.7) + gap;
        x = beaker(x, floor, E.ln2, 0.55) + gap;

        // 本生燈：加熱器 + 金屬架 + 燒杯
        const bx = x + gap;
        a.rect(bx + 2, floor - 2, bx + iw - 1, floor, E.heater);
        a.rect(bx - 1, floor - 6, bx - 1, floor, E.metal);
        a.rect(bx + iw + 2, floor - 6, bx + iw + 2, floor, E.metal);
        beaker(bx, floor - 7, E.water, 0.6);

        // 架子
        const shelfY = Math.round(h * 0.42);
        a.rect(Math.round(w * 0.02), shelfY, Math.round(w * 0.6), shelfY + 1, E.wood);
        a.rect(Math.round(w * 0.02), shelfY + 2, Math.round(w * 0.02) + 1, floor - ih - 2, E.wood);

        // 電解槽：電池 → 金屬電極 → 鹽水
        const tx = Math.round(w * 0.2), tw2 = Math.round(w * 0.16), th2 = Math.round(h * 0.16);
        a.rect(tx, shelfY - th2, tx, shelfY - 1, E.glass);
        a.rect(tx + tw2, shelfY - th2, tx + tw2, shelfY - 1, E.glass);
        a.rect(tx + 1, shelfY - Math.round(th2 * 0.75), tx + tw2 - 1, shelfY - 1, E.saltwater);
        const batX = Math.round(w * 0.06);
        a.rect(batX, shelfY - 6, batX + 4, shelfY - 1, E.battery);
        a.line(batX + 5, shelfY - 4, tx + 4, shelfY - 4, E.metal);

        // 鋁熱劑：放在金屬板上
        const mx = Math.round(w * 0.45);
        a.rect(mx - 8, shelfY - 1, mx + 8, shelfY - 1, E.metal);
        a.ellipse(mx, shelfY - 4, 6, 3, E.thermite);

        // 右側：冰塊與雪
        a.rect(w * 0.72, floor - h * 0.18, w * 0.85, floor, E.ice);
        a.rect(w * 0.72, floor - h * 0.18 - 3, w * 0.85, floor - h * 0.18 - 1, E.snow);
        a.rect(w * 0.9, floor - h * 0.3, w * 0.97, floor, E.wall);
        a.ellipse(w * 0.935, floor - h * 0.3 - 4, w * 0.03, 4, E.salt);
      },
    },
    {
      key: 'circuit',
      name: '電路與炸藥',
      hint: '電線中間有個缺口。選「金屬」把它補上，看看會發生什麼事。',
      build(a) {
        const { w, h } = a;
        a.rect(0, h - 5, w - 1, h - 1, E.wall);
        const floor = h - 6;
        // 電池
        const by = Math.round(h * 0.45);
        a.rect(w * 0.04, by - 5, w * 0.04 + 6, by + 5, E.battery);
        // 電線（中間留缺口）
        const x0 = Math.round(w * 0.04) + 7, gapX = Math.round(w * 0.38);
        const wy = by;
        a.line(x0, wy, gapX - 2, wy, E.metal);
        a.line(gapX + 2, wy, w * 0.55, wy, E.metal);
        a.line(w * 0.55, wy, w * 0.55, h * 0.25, E.metal);
        a.line(w * 0.55, h * 0.25, w * 0.78, h * 0.25, E.metal);
        // 碉堡裡的 C4（先蓋碉堡，再把電線穿過屋頂接進去）
        const cx = Math.round(w * 0.78);
        a.rect(cx - 16, floor - 22, cx + 16, floor - 20, E.stone);
        a.rect(cx - 16, floor - 19, cx - 14, floor, E.stone);
        a.rect(cx + 14, floor - 19, cx + 16, floor, E.stone);
        a.rect(cx - 8, floor - 12, cx + 8, floor, E.c4);
        a.line(cx, h * 0.25, cx, floor - 13, E.metal);
        // 碉堡周圍的沙包與木箱
        a.rect(cx - 30, floor - 6, cx - 20, floor, E.sand);
        a.rect(cx + 20, floor - 10, cx + 30, floor, E.wood);
        // 缺口之後的分支：通電到養著魚的鹽水池
        const px0 = Math.round(w * 0.41), px1 = Math.round(w * 0.6);
        a.rect(px0, floor - 14, px0, floor, E.glass);
        a.rect(px1, floor - 14, px1, floor, E.glass);
        a.rect(px0 + 1, floor - 10, px1 - 1, floor, E.saltwater);
        a.scatter(px0 + 3, floor - 9, px1 - 3, floor - 1, E.fish, 5, E.saltwater);
        a.line(w * 0.5, wy, w * 0.5, floor - 6, E.metal);
        // 左邊地上：一條引信接到火藥堆，點燃引信的起點試試
        a.rect(w * 0.08, floor - 1, w * 0.3, floor, E.fuse);
        a.rect(w * 0.08, floor - 7, w * 0.08 + 1, floor - 2, E.fuse);
        a.ellipse(w * 0.34, floor - 6, w * 0.045, 6, E.gunpowder);
      },
    },
    {
      key: 'fireworks',
      name: '煙火之夜',
      hint: '引信已經點燃，往後靠，好好欣賞。',
      build(a) {
        const { w, h } = a;
        const g = hills(h, 0.86, 0.012, 0.02, 0.006, 0.09, 1.2);
        a.ground(g, E.dirt, 4);
        for (let x = 0; x < w; x++) a.set(x, Math.round(g(x)) - 1, E.leaf);
        // 樹影
        a.tree(w * 0.05, g(w * 0.05) - 1, h * 0.2);
        a.tree(w * 0.95, g(w * 0.95) - 1, h * 0.24);
        a.tree(w * 0.13, g(w * 0.13) - 1, h * 0.13);
        // 引信沿著地面蜿蜒，經過一個個煙火堆
        const fy = (x) => Math.round(g(x)) - 2;
        const x0 = Math.round(w * 0.18), x1 = Math.round(w * 0.86);
        for (let x = x0; x <= x1; x++) {
          a.set(x, fy(x), E.fuse);
          a.set(x, fy(x) + 1, E.fuse);
        }
        const piles = 9;
        for (let k = 0; k < piles; k++) {
          const px = Math.round(x0 + 10 + ((x1 - x0 - 16) * k) / (piles - 1));
          const top = fy(px) - 1;
          a.rect(px - 1, top - 2, px + 1, top, E.firework);
        }
        a.ignite(x0, fy(x0));
        a.scatter(w * 0.02, h * 0.55, w * 0.98, h * 0.8, E.firefly, 16);
      },
    },
    {
      key: 'icefire',
      name: '冰與火',
      hint: '熔岩瀑布砸向冰川。按 H 打開熱成像看溫度怎麼流動。',
      build(a) {
        const { w, h } = a;
        a.rect(0, h - 8, w - 1, h - 1, E.stone);
        const floor = h - 9;
        // 冰川
        a.poly([[0, floor], [0, h * 0.42], [w * 0.12, h * 0.38], [w * 0.3, h * 0.5], [w * 0.46, floor]], E.ice);
        for (let x = 0; x < w * 0.46; x++) {
          let y = 0;
          while (y < h && a.get(x, y) === 0) y++;
          for (let k = 1; k <= 3; k++) a.set(x, y - k, E.snow);
        }
        // 熔岩台地
        const sy = Math.round(h * 0.3);
        a.rect(w * 0.4, sy, w - 1, sy + 4, E.stone);
        a.rect(w * 0.4, sy - 8, w * 0.42, sy, E.stone);
        a.rect(w * 0.5, sy - 10, w - 2, sy - 1, E.lava);
        a.rect(w * 0.4, sy - 4, w * 0.42, sy - 1, 0);
        // 台地本身是燙的，熔岩流到出口前才不會先凝固堵住
        for (let y = sy - 8; y <= sy + 4; y++)
          for (let x = Math.round(w * 0.4); x < w; x++) if (a.get(x, y) === E.stone) a.setTemp(x, y, 1050);
        for (let k = 1; k <= 6; k++) a.clone(w - 2, sy - k, E.lava);
        // 台地下方支柱
        a.rect(w * 0.8, sy + 5, w * 0.84, floor, E.stone);
      },
    },
    {
      key: 'forest',
      name: '森林',
      hint: '平靜的森林與小木屋。試試閃電工具，或在油桶旁邊點火。',
      build(a) {
        const { w, h } = a;
        const g = hills(h, 0.78, 0.04, 0.015, 0.012, 0.07, 2.2);
        a.ground(g, E.dirt, 5);
        // 小河
        const rx0 = Math.round(w * 0.62), rx1 = Math.round(w * 0.7);
        const surf = Math.round(Math.max(g(rx0), g(rx1))) + 1;
        for (let x = rx0; x <= rx1; x++) {
          const t = (x - rx0) / (rx1 - rx0);
          const bottom = surf + Math.round(Math.sin(t * Math.PI) * h * 0.06);
          for (let y = Math.round(g(x)); y < bottom; y++) a.set(x, y, y >= surf ? E.water : 0);
        }
        a.scatter(rx0 + 2, surf + 1, rx1 - 2, surf + h * 0.05, E.fish, 3, E.water);
        for (let x = 0; x < w; x++) if (x < rx0 - 2 || x > rx1 + 2) a.set(x, Math.round(g(x)) - 1, E.leaf);
        // 樹
        const xs = [0.04, 0.1, 0.17, 0.25, 0.47, 0.55, 0.76, 0.83, 0.9, 0.97];
        xs.forEach((p, k) => a.tree(w * p, g(w * p) - 1, h * (0.13 + ((k * 37) % 10) / 100)));
        // 小木屋
        const cx = Math.round(w * 0.36), cy = Math.round(g(cx)) - 1, cw = Math.round(w * 0.06), ch = Math.round(h * 0.09);
        a.rect(cx - cw, cy - ch, cx + cw, cy, E.wood);
        a.rect(cx - cw + 2, cy - ch + 2, cx + cw - 2, cy, 0);
        a.rect(cx - 2, cy - 5, cx + 1, cy, 0);
        a.poly([[cx - cw - 3, cy - ch], [cx, cy - ch - Math.round(ch * 0.7)], [cx + cw + 3, cy - ch]], E.wood);
        // 油桶
        const ox = cx + cw + 6;
        a.rect(ox, cy - 7, ox, cy, E.metal);
        a.rect(ox + 5, cy - 7, ox + 5, cy, E.metal);
        a.rect(ox + 1, cy - 6, ox + 4, cy, E.oil);
        a.scatter(w * 0.02, h * 0.3, w * 0.98, h * 0.62, E.firefly, 18);
      },
    },
    {
      key: 'waterfall',
      name: '瀑布',
      hint: '泉水由複製器源源不絕地湧出，多餘的水流進右下角的虛空。',
      build(a) {
        const { w, h } = a;
        a.rect(0, h - 5, w - 1, h - 1, E.stone);
        const floor = h - 6;
        // 懸崖：頂端平坦、崖面往內凹，水才會直直落下
        const top = Math.round(h * 0.32);
        const edge = Math.round(w * 0.36);
        a.poly([[0, floor], [0, top], [edge, top], [edge - 2, top + 8], [edge - 5, top + 40], [edge - 3, floor]], E.stone);
        a.rect(0, top - 4, edge, top - 1, E.dirt);
        for (let x = 0; x <= Math.round(w * 0.12); x++) a.set(x, top - 5, E.leaf);
        // 河道：從泉眼一路挖到崖邊
        const sx = Math.round(w * 0.13);
        a.rect(sx, top - 4, edge, top - 2, 0);
        for (let k = 0; k < 6; k++) a.clone(sx + k, top - 2, E.water);
        // 崖壁上的泉眼：水直接從岩壁裡噴出來
        for (let y = top + 2; y <= top + 7; y++) {
          a.rect(edge - 1, y, edge + 2, y, 0);
          a.clone(edge - 2, y, E.water);
        }
        // 水潭
        const px0 = edge - 4, px1 = Math.round(w * 0.86);
        a.rect(px1, floor - Math.round(h * 0.14), px1 + 2, floor, E.stone);
        a.rect(px0 + 1, floor - Math.round(h * 0.1), px1 - 1, floor, E.water);
        a.scatter(px0 + 4, floor - h * 0.09, px1 - 4, floor - 2, E.fish, 8, E.water);
        a.rect(px0 + 4, floor - 2, px1 - 4, floor, E.sand);
        // 排水的虛空
        a.rect(w - 3, floor - 2, w - 1, floor, E.void);
        // 右岸
        a.rect(px1 + 3, floor - 1, w - 4, floor, E.dirt);
        a.tree(w * 0.04, top - 5, h * 0.17);
        a.tree(w * 0.1, top - 5, h * 0.13);
        a.tree(w * 0.93, floor - 2, h * 0.2);
        a.scatter(w * 0.4, h * 0.2, w * 0.95, h * 0.55, E.firefly, 10);
      },
    },
    {
      key: 'antfarm',
      name: '螞蟻農場',
      hint: '玻璃箱裡的螞蟻會挖出地道，把土堆到上面。等個一分鐘再回來看。',
      build(a) {
        const { w, h } = a;
        a.rect(0, h - 5, w - 1, h - 1, E.wall);
        const floor = h - 6;
        const x0 = Math.round(w * 0.2), x1 = Math.round(w * 0.8), top = Math.round(h * 0.25);
        a.rect(x0, top, x0 + 1, floor, E.glass);
        a.rect(x1 - 1, top, x1, floor, E.glass);
        a.rect(x0, floor, x1, floor, E.glass);
        // 一層層的土和沙
        const soilTop = Math.round(h * 0.45);
        for (let y = soilTop; y < floor; y++) {
          const band = Math.floor((y - soilTop) / 9) % 4 === 2 ? E.sand : E.dirt;
          for (let x = x0 + 2; x < x1 - 1; x++) a.set(x, y, band);
        }
        for (let k = 0; k < 12; k++) a.set(x0 + 6 + ((x1 - x0 - 12) * k) / 11, soilTop - 1, E.ant);
        // 箱子外面
        a.rect(0, floor - 3, x0 - 1, floor - 1, E.dirt);
        a.rect(x1 + 1, floor - 3, w - 1, floor - 1, E.dirt);
        a.tree(w * 0.08, floor - 4, h * 0.3);
        a.tree(w * 0.92, floor - 4, h * 0.26);
      },
    },
    {
      key: 'candles',
      name: '燭光晚餐',
      hint: '蠟燭會慢慢燒短，融化的蠟油沿著燭身流下來。試試把燭台推倒（引力工具）。',
      build(a) {
        const { w, h } = a;
        a.rect(0, h - 5, w - 1, h - 1, E.wall);
        const floor = h - 6;
        // 石頭桌子（木頭桌子會被滴下來的蠟點燃）
        const ty = Math.round(h * 0.62);
        a.rect(w * 0.12, ty, w * 0.88, ty + 3, E.stone);
        a.rect(w * 0.16, ty + 4, w * 0.16 + 3, floor, E.stone);
        a.rect(w * 0.84 - 3, ty + 4, w * 0.84, floor, E.stone);
        // 三根蠟燭
        const candle = (cx, hh) => {
          a.rect(cx - 6, ty - 2, cx + 6, ty - 1, E.metal);
          a.rect(cx - 2, ty - 2 - hh, cx + 1, ty - 3, E.wax);
          PA.sim.ignite((ty - 2 - hh) * w + cx);
          PA.sim.ignite((ty - 2 - hh) * w + cx - 1);
        };
        candle(Math.round(w * 0.3), 30);
        candle(Math.round(w * 0.5), 42);
        candle(Math.round(w * 0.7), 24);
        // 一杯水
        const gx = Math.round(w * 0.4);
        a.rect(gx - 5, ty - 14, gx - 5, ty - 1, E.glass);
        a.rect(gx + 5, ty - 14, gx + 5, ty - 1, E.glass);
        a.rect(gx - 5, ty - 1, gx + 5, ty - 1, E.glass);
        a.rect(gx - 4, ty - 10, gx + 4, ty - 2, E.water);
      },
    },
    {
      key: 'hourglass',
      name: '沙漏',
      hint: '經典沙漏。試著用加熱工具把它熔掉，或用炸彈炸開。',
      build(a) {
        const { w, h } = a;
        const cx = Math.round(w / 2), y0 = Math.round(h * 0.08), y1 = Math.round(h * 0.92), mid = Math.round(h / 2);
        const half = Math.round(h * 0.3);
        const edge = (y) => {
          const t = y < mid ? (mid - y) / (mid - y0) : (y - mid) / (y1 - mid);
          return 1.5 + (half - 1.5) * Math.pow(t, 0.9);
        };
        for (let y = y0; y <= y1; y++) {
          const e = edge(y);
          a.set(cx - e - 1, y, E.glass);
          a.set(cx - e - 2, y, E.glass);
          a.set(cx + e + 1, y, E.glass);
          a.set(cx + e + 2, y, E.glass);
          if (y > y0 + 4 && y < mid - 1) for (let x = Math.ceil(cx - e); x <= Math.floor(cx + e); x++) a.set(x, y, E.sand);
        }
        a.rect(cx - half - 8, y0 - 4, cx + half + 8, y0 - 1, E.wood);
        a.rect(cx - half - 8, y1 + 1, cx + half + 8, y1 + 4, E.wood);
        a.rect(cx - half - 8, y0 - 1, cx - half - 6, y1 + 1, E.wood);
        a.rect(cx + half + 6, y0 - 1, cx + half + 8, y1 + 1, E.wood);
      },
    },
    {
      key: 'empty',
      name: '空白畫布',
      hint: '從零開始。右側選元素，按住滑鼠左鍵畫，右鍵擦除。',
      build() {},
    },
  ];

  PA.scenes = {
    list: SCENES,
    load(key, world) {
      const sc = SCENES.find((s) => s.key === key) || SCENES[0];
      world.clear();
      PA.fx.clear();
      sc.build(makeApi(world));
      return sc;
    },
    api: makeApi,
  };
})(window.PA);
