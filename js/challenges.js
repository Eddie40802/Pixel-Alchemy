'use strict';
// 任務模式：每一關有場景、限定可用的元素與工具、目標，以及（可能的）時間限制
(function (PA) {
  const E = PA.E;
  const rand = PA.rand;
  const tr = PA.tr;
  const FPS = 60;

  const hills = (h, base, amp, f, ph) => (x) => h * base + Math.sin(x * f + ph) * h * amp + Math.sin(x * f * 3.7 + ph * 2) * h * amp * 0.3;

  const LIST = [
    {
      key: 'firefighter',
      name: '森林救火隊',
      goal: '撲滅所有火焰，並保住至少 35% 的森林。',
      hint: '先在火勢前方鋪一道水或雪當防火線，再回頭滅火。',
      allow: { el: ['water', 'snow', 'sand', 'ln2'], tools: ['brush', 'line', 'cool'] },
      setup(a) {
        const { w, h } = a;
        const g = hills(h, 0.82, 0.015, 0.02, 0.8);
        a.ground(g, E.dirt, 5);
        // 一排樹冠剛好碰在一起的樹，火會一棵一棵往右燒
        const n = 13;
        for (let k = 0; k < n; k++) {
          const x = w * (0.07 + (0.86 * k) / (n - 1));
          a.tree(x, g(x) - 1, h * (0.2 + (k % 3) * 0.03));
        }
        // 從最左邊兩棵樹開始燒
        for (const fx of [0.07, 0.07 + 0.86 / (n - 1)]) {
          const x0 = Math.round(w * fx);
          for (let y = 0; y < h; y++) {
            const t = a.get(x0, y);
            if (t === E.leaf || t === E.wood) {
              for (let k = 0; k < 7; k++) PA.sim.ignite(y * w + x0 + k - 3);
              break;
            }
          }
        }
      },
      init(ctx) {
        ctx.forest = ctx.count('wood') + ctx.count('leaf');
        ctx.calm = 0;
      },
      check(ctx) {
        const fire = ctx.count('fire') + ctx.burning();
        const left = (ctx.count('wood') + ctx.count('leaf')) / Math.max(1, ctx.forest);
        if (left < 0.35) return { fail: '森林燒掉太多了。', label: tr('森林只剩 {p}%', { p: Math.round(left * 100) }) };
        ctx.calm = fire === 0 ? ctx.calm + 1 : 0;
        return {
          done: ctx.calm >= 3,
          progress: fire === 0 ? 1 : Math.max(0, 1 - fire / 400),
          label: tr('火勢 {n} 格 · 森林保留 {p}%', { n: fire, p: Math.round(left * 100) }),
        };
      },
    },
    {
      key: 'obsidian',
      name: '黑曜石工廠',
      goal: '90 秒內做出 400 格石頭。',
      hint: '熔岩自己冷卻太慢了。把水倒在熔岩上，冷卻得快多了。',
      time: 90,
      allow: { el: ['water', 'ice', 'snow', 'saltwater'], tools: ['brush', 'line', 'rect', 'erase'] },
      setup(a) {
        const { w, h } = a;
        a.rect(0, h - 5, w - 1, h - 1, E.wall);
        // 高台上的熔岩泉
        a.rect(0, h * 0.35, w * 0.18, h * 0.35 + 3, E.wall);
        a.rect(w * 0.18 - 2, h * 0.35 - 6, w * 0.18, h * 0.35, E.wall);
        for (let k = 0; k < 3; k++) a.clone(4 + k, h * 0.35 - 1, E.lava);
        a.rect(w * 0.18 - 2, h * 0.35 - 3, w * 0.18, h * 0.35 - 1, 0);
        // 坑
        a.rect(w * 0.15, h * 0.62, w * 0.15 + 2, h - 6, E.wall);
        a.rect(w * 0.7, h * 0.62, w * 0.7 + 2, h - 6, E.wall);
        a.rect(w * 0.8, h * 0.5, w * 0.95, h - 6, E.wall);
      },
      init() {},
      check(ctx) {
        const made = ctx.count('stone');
        return { done: made >= 400, progress: made / 400, label: tr('石頭 {n} / 400', { n: made }) };
      },
    },
    {
      key: 'circuit',
      name: '接通電路',
      goal: '只用金屬，讓電流繞過高牆，引爆碉堡裡的 C4。',
      hint: '直線工具拉電線很方便。電線要接到電池旁邊，另一頭要碰到 C4。',
      allow: { el: ['metal'], tools: ['brush', 'line', 'erase'] },
      setup(a) {
        const { w, h } = a;
        a.rect(0, h - 5, w - 1, h - 1, E.wall);
        const floor = h - 6;
        a.rect(w * 0.06, floor - 12, w * 0.06 + 6, floor, E.battery);
        a.line(w * 0.06 + 7, floor - 6, w * 0.2, floor - 6, E.metal);
        // 中間的高牆，底下還有一池水
        a.rect(w * 0.45, h * 0.18, w * 0.48, floor, E.wall);
        a.rect(w * 0.3, floor - 8, w * 0.3, floor, E.glass);
        a.rect(w * 0.44, floor - 8, w * 0.44, floor, E.glass);
        a.rect(w * 0.3 + 1, floor - 6, w * 0.44 - 1, floor, E.water);
        // 碉堡
        const cx = Math.round(w * 0.8);
        a.rect(cx - 18, floor - 24, cx + 18, floor - 22, E.stone);
        a.rect(cx - 18, floor - 21, cx - 16, floor, E.stone);
        a.rect(cx + 16, floor - 21, cx + 18, floor, E.stone);
        a.rect(cx - 9, floor - 12, cx + 9, floor, E.c4);
      },
      init() {},
      check(ctx) {
        const c4 = ctx.count('c4');
        return { done: c4 === 0, progress: c4 === 0 ? 1 : 0, label: c4 ? tr('C4 還在（{n} 格）', { n: c4 }) : tr('轟！') };
      },
    },
    {
      key: 'gardener',
      name: '沙漠綠洲',
      goal: '在這片沙漠裡種出 3 棵樹。',
      hint: '種子只會在泥土上發芽，或是在有水的沙子上。',
      allow: { el: ['seed', 'dirt', 'water'], tools: ['brush', 'line', 'rect', 'erase'] },
      setup(a) {
        const { w, h } = a;
        a.ground(hills(h, 0.78, 0.05, 0.02, 0.4), E.sand, 5);
      },
      init() {},
      check(ctx) {
        const n = ctx.totals.trees;
        return { done: n >= 3, progress: n / 3, label: tr('長出的樹 {n} / 3', { n }) };
      },
    },
    {
      key: 'fireworks',
      name: '煙火大會',
      goal: '讓 30 發煙火升空。',
      hint: '用引信把一排煙火串起來，一次點燃。',
      allow: { el: ['firework', 'fuse', 'fire'], tools: ['brush', 'line', 'rect', 'erase'] },
      setup(a) {
        const { w, h } = a;
        const g = hills(h, 0.86, 0.015, 0.03, 1);
        a.ground(g, E.dirt, 4);
        for (let x = 0; x < w; x++) a.set(x, Math.round(g(x)) - 1, E.leaf);
        a.tree(w * 0.06, g(w * 0.06) - 1, h * 0.18);
        a.tree(w * 0.94, g(w * 0.94) - 1, h * 0.2);
      },
      init() {},
      check(ctx) {
        const n = ctx.totals.rockets;
        return { done: n >= 30, progress: n / 30, label: tr('升空 {n} / 30', { n }) };
      },
    },
    {
      key: 'iceage',
      name: '冰河時期',
      goal: '把整座湖凍成冰，水要剩不到 5%。',
      hint: '冷卻器丟進湖裡會一直吸熱；液態氮倒在湖面上最快。這裡的氣溫是 -15°C。',
      ambient: -15,
      allow: { el: ['ln2', 'cooler', 'snow', 'ice'], tools: ['brush', 'line', 'cool', 'erase'] },
      setup(a) {
        const { w, h } = a;
        a.rect(0, h - 5, w - 1, h - 1, E.stone);
        const floor = h - 6;
        a.poly([[0, floor], [0, h * 0.5], [w * 0.2, h * 0.55], [w * 0.3, floor]], E.stone);
        a.poly([[w, floor], [w, h * 0.5], [w * 0.8, h * 0.55], [w * 0.7, floor]], E.stone);
        for (let y = Math.round(h * 0.7); y <= floor; y++)
          for (let x = 0; x < w; x++) if (a.get(x, y) === 0) { a.set(x, y, E.water); a.setTemp(x, y, 6); }
      },
      init(ctx) {
        ctx.water = ctx.count('water');
      },
      check(ctx) {
        const left = ctx.count('water') / Math.max(1, ctx.water);
        return { done: left <= 0.05, progress: (1 - left) / 0.95, label: tr('剩下的水 {p}%', { p: Math.round(left * 100) }) };
      },
    },
    {
      key: 'disinfect',
      name: '病毒爆發',
      goal: '120 秒內消滅所有病毒。',
      hint: '病毒怕高溫也怕極低溫。被感染的東西消毒後會恢復原狀。',
      time: 120,
      allow: { el: ['fire', 'ln2'], tools: ['heat', 'cool', 'brush'] },
      setup(a) {
        const { w, h } = a;
        a.rect(0, h - 5, w - 1, h - 1, E.wall);
        const floor = h - 6;
        a.rect(w * 0.05, floor - 30, w * 0.3, floor, E.sand);
        a.rect(w * 0.35, floor - 14, w * 0.35, floor, E.glass);
        a.rect(w * 0.6, floor - 14, w * 0.6, floor, E.glass);
        a.rect(w * 0.35 + 1, floor - 10, w * 0.6 - 1, floor, E.water);
        a.rect(w * 0.68, floor - 40, w * 0.72, floor, E.wood);
        a.rect(w * 0.68, floor - 42, w * 0.95, floor - 40, E.wood);
        a.rect(w * 0.78, floor - 20, w * 0.92, floor, E.dirt);
        a.set(w * 0.15, floor - 31, E.virus);
        a.set(w * 0.47, floor - 11, E.virus);
        a.set(w * 0.85, floor - 21, E.virus);
      },
      init() {},
      check(ctx) {
        const v = ctx.count('virus');
        return { done: v === 0, progress: v === 0 ? 1 : Math.max(0, 1 - v / 1500), label: tr('病毒 {n} 格', { n: v }) };
      },
    },
    {
      key: 'glassmaker',
      name: '玻璃工匠',
      goal: '把沙子燒成 300 格玻璃。',
      hint: '沙子要到 1300°C 才會熔化。閃電、鋁熱劑和熔岩都夠熱。',
      allow: { el: ['lava', 'thermite', 'fire'], tools: ['brush', 'lightning', 'heat'] },
      setup(a) {
        const { w, h } = a;
        a.ground(hills(h, 0.7, 0.04, 0.025, 2), E.sand, 6);
      },
      init() {},
      check(ctx) {
        const n = ctx.count('glass');
        return { done: n >= 300, progress: n / 300, label: tr('玻璃 {n} / 300', { n }) };
      },
    },
    {
      key: 'cleanup',
      name: '黑洞清道夫',
      goal: '用黑洞吸走 90% 的沙子、碎石和水。',
      hint: '黑洞放在沙堆底部，沙子會自己一直滑進去。剩下的零星沙堆再補幾顆黑洞。',
      allow: { el: ['blackhole'], tools: ['brush'] },
      setup(a) {
        const { w, h } = a;
        a.rect(0, h - 5, w - 1, h - 1, E.wall);
        for (let k = 0; k < 6; k++) {
          const cx = w * (0.1 + k * 0.16);
          a.ellipse(cx, h * 0.75, w * 0.06, h * 0.18, k % 3 === 0 ? E.gravel : E.sand, 0.95);
        }
        a.rect(w * 0.3, h * 0.2, w * 0.7, h * 0.3, E.water);
      },
      init(ctx) {
        ctx.mess = ctx.count('sand') + ctx.count('gravel') + ctx.count('water');
      },
      check(ctx) {
        const left = (ctx.count('sand') + ctx.count('gravel') + ctx.count('water')) / Math.max(1, ctx.mess);
        return { done: left <= 0.1, progress: (1 - left) / 0.9, label: tr('還剩 {p}%', { p: Math.round(left * 100) }) };
      },
    },
  ];

  let active = null;
  let counts = null;
  let savedAmbient = null;
  function restoreAmbient() {
    if (savedAmbient != null) {
      PA.settings.ambient = savedAmbient;
      savedAmbient = null;
    }
  }
  const listeners = [];

  function makeCtx() {
    return {
      totals: PA.sim.totals,
      count(key) {
        return counts[E[key]];
      },
      burning() {
        let c = 0;
        const f = PA.world.flags, t = PA.world.type;
        for (let i = 0; i < f.length; i++) if (f[i] & 1 && t[i]) c++;
        return c;
      },
    };
  }

  function recount() {
    counts = new Uint32Array(PA.NT);
    const t = PA.world.type;
    for (let i = 0; i < t.length; i++) counts[t[i]]++;
  }

  const results = () => PA.store.get('challenges', {});

  const api = (PA.challenges = {
    list: LIST,
    get active() {
      return active;
    },
    results,
    allowed(kind, key) {
      if (!active) return true;
      const list = active.def.allow[kind];
      return !list || list.includes(key);
    },
    onChange(fn) {
      listeners.push(fn);
    },
    start(key) {
      const def = LIST.find((c) => c.key === key);
      if (!def) return;
      const W = PA.world;
      // 有些關卡有自己的氣溫；離開任務時還原玩家原本的設定
      restoreAmbient();
      if (def.ambient != null) {
        savedAmbient = PA.settings.ambient;
        PA.settings.ambient = def.ambient;
      }
      if (PA.ui && PA.ui.syncEnv) PA.ui.syncEnv();
      W.clear();
      PA.fx.clear();
      def.setup(PA.scenes.api(W));
      PA.sim.resetTotals();
      recount();
      const ctx = makeCtx();
      def.init(ctx);
      active = { def, ctx, startFrame: PA.sim.frame(), status: 'running', progress: 0, label: '', elapsed: 0 };
      api.evaluate();
      listeners.forEach((fn) => fn(active));
    },
    stop() {
      active = null;
      restoreAmbient();
      if (PA.ui && PA.ui.syncEnv) PA.ui.syncEnv();
      listeners.forEach((fn) => fn(null));
    },
    restart() {
      if (active) api.start(active.def.key);
    },
    // 每個模擬步驟呼叫；每 20 步檢查一次目標
    tick() {
      if (!active || active.status !== 'running') return;
      active.elapsed = (PA.sim.frame() - active.startFrame) / FPS;
      if ((PA.sim.frame() - active.startFrame) % 20 === 0) api.evaluate();
    },
    evaluate() {
      if (!active || active.status !== 'running') return;
      recount();
      const r = active.def.check(active.ctx) || {};
      active.progress = PA.clamp(r.progress || 0, 0, 1);
      active.label = r.label || '';
      const limit = active.def.time;
      if (r.done) {
        active.status = 'won';
        const res = results();
        const prev = res[active.def.key];
        const t = Math.round(active.elapsed * 10) / 10;
        active.best = !prev || t < prev.best;
        res[active.def.key] = { best: prev ? Math.min(prev.best, t) : t };
        PA.store.set('challenges', res);
        celebrate();
      } else if (r.fail) {
        active.status = 'lost';
        active.label = r.fail;
      } else if (limit && active.elapsed >= limit) {
        active.status = 'lost';
        active.label = '時間到了。';
      }
      listeners.forEach((fn) => fn(active));
    },
  });

  // 過關：放一輪煙火慶祝
  function celebrate() {
    const W = PA.world;
    for (let k = 0; k < 6; k++) {
      setTimeout(() => PA.fx.rocket(W.w * (0.15 + 0.7 * rand()), W.h - 8, (rand() * 256) | 0), k * 260);
    }
    PA.audio.chime();
  }
})(window.PA);
