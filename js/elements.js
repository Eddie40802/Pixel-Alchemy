'use strict';
// 元素定義：每個元素的物理性質都被展開成型別陣列，讓模擬迴圈可以快速查表
(function (PA) {
  const S = (PA.S = { EMPTY: 0, SOLID: 1, POWDER: 2, LIQUID: 3, GAS: 4, ENERGY: 5 });
  const ACT = (PA.ACT = { NONE: 0, TRANSFORM: 1, IGNITE: 2, DETONATE: 3, CUSTOM: 4 });
  PA.STATE_NAME = ['空', '固體', '粉末', '液體', '氣體', '能量'];

  PA.CATS = [
    ['powder', '粉末'],
    ['liquid', '液體'],
    ['gas', '氣體'],
    ['solid', '固體'],
    ['energy', '能量'],
    ['life', '生命'],
    ['special', '特殊'],
  ];

  const DEFS = [
    { key: 'empty', name: '空氣', state: S.EMPTY, colors: ['#000000'], cond: 0.006, hidden: true, acid: 1 },

    // ── 粉末 ──
    { key: 'sand', name: '沙子', cat: 'powder', state: S.POWDER, colors: ['#e3c588', '#d9b871', '#edd29c', '#cfae66'], vary: 0.06, density: 3, slide: 1, cond: 0.04, blast: 0.1, acid: 0.75,
      hi: { t: 1300, into: 'glass', chance: 0.02 }, desc: '最經典的粉末。1300°C 以上熔成玻璃。' },
    { key: 'dirt', name: '泥土', cat: 'powder', state: S.POWDER, colors: ['#6b4a2e', '#7a5536', '#5d3f26', '#664529'], vary: 0.08, density: 2.8, slide: 0.3, cond: 0.04, blast: 0.1, acid: 0.55,
      desc: '堆得比沙子陡。種子會在泥土上發芽。' },
    { key: 'gravel', name: '碎石', cat: 'powder', state: S.POWDER, colors: ['#77726d', '#625e5a', '#8a847e'], vary: 0.12, density: 3.4, slide: 0.55, cond: 0.05, blast: 0.35, acid: 0.85,
      hi: { t: 1100, into: 'lava', chance: 0.03 }, desc: '岩石碎塊，爆炸後常會看到。1100°C 熔化。' },
    { key: 'snow', name: '雪', cat: 'powder', state: S.POWDER, colors: ['#f2f7ff', '#e6eefc', '#ffffff'], vary: 0.03, density: 0.9, slide: 0.2, cond: 0.05, temp: -8, blast: 0.05, acid: 0.2,
      hi: { t: 2, into: 'water', latent: 20 }, desc: '鬆軟的雪，-8°C。遇熱或遇鹽會融化。' },
    { key: 'salt', name: '鹽', cat: 'powder', state: S.POWDER, colors: ['#f4f4f4', '#e9e9ee', '#ffffff'], vary: 0.04, density: 2.2, slide: 0.9, cond: 0.05, blast: 0.1, acid: 0.4,
      desc: '溶於水變成鹽水，也能讓冰雪融化。' },
    { key: 'gunpowder', name: '火藥', cat: 'powder', state: S.POWDER, colors: ['#3c3c3c', '#4a4a4a', '#2e2e2e', '#555050'], vary: 0.08, density: 2.2, slide: 0.8, cond: 0.05, flam: 0.6, blast: 0, acid: 0.3,
      hi: { t: 220, act: 'detonate' }, det: [3, 1.5], desc: '遇火或 220°C 就爆炸，會一路連鎖反應。' },
    { key: 'thermite', name: '鋁熱劑', cat: 'powder', state: S.POWDER, colors: ['#8c5a4a', '#a3695a', '#7a4c3e'], vary: 0.07, density: 3, slide: 0.8, cond: 0.06, flam: 0.01, blast: 0.1, acid: 0.5,
      hi: { t: 800, act: 'ignite' }, burn: { temp: 2800, time: [150, 240], into: 'moltenmetal' }, noExt: true,
      desc: '很難點燃（800°C），一旦燒起來可達 2800°C，水也撲不滅。' },
    { key: 'ash', name: '灰燼', cat: 'powder', state: S.POWDER, colors: ['#9e9a95', '#8a8682', '#b0aca7'], vary: 0.05, density: 0.6, slide: 0.3, cond: 0.03, blast: 0, acid: 0.1,
      desc: '燃燒後的殘渣，輕到可以浮在水面上。' },
    { key: 'ember', name: '餘燼', cat: 'powder', state: S.POWDER, colors: ['#3a2a22', '#2c201a', '#47322a'], vary: 0.08, density: 1.8, slide: 0.5, cond: 0.05, temp: 750, blast: 0.05, acid: 0.2,
      lo: { t: 250, into: 'ash', chance: 0.004 }, desc: '發光的炭火，會慢慢冷卻成灰燼。' },
    { key: 'firework', name: '煙火', cat: 'powder', state: S.POWDER, colors: ['#e64980'], vary: 0, density: 1.6, slide: 0.7, cond: 0.05, flam: 0.5, blast: 0, acid: 0.2,
      hi: { t: 150, act: 'custom' }, desc: '點燃後衝上天空綻放，每一顆的顏色都不一樣。' },

    // ── 液體 ──
    { key: 'water', name: '水', cat: 'liquid', state: S.LIQUID, colors: ['#2a7bd6', '#2f86e0', '#2670c4'], vary: 0.03, alpha: 0.82, density: 1, disperse: 5, cond: 0.12, conductive: 1, acid: 1, blast: 0,
      hi: { t: 100, into: 'steam', latent: 180 }, lo: { t: -1, into: 'ice', latent: 20 }, desc: '0°C 結冰、100°C 沸騰。能導電，也能滅火。' },
    { key: 'saltwater', name: '鹽水', cat: 'liquid', state: S.LIQUID, colors: ['#3a8bc0', '#4194c9', '#3480b2'], vary: 0.03, alpha: 0.82, density: 1.15, disperse: 4, cond: 0.12, conductive: 2, acid: 1, blast: 0,
      hi: { t: 102, into: 'steam', latent: 180 }, lo: { t: -18, into: 'ice', latent: 60 }, desc: '比水重、更導電。煮乾後會留下鹽。' },
    { key: 'oil', name: '油', cat: 'liquid', state: S.LIQUID, colors: ['#4a3b1a', '#57461f', '#3e3115'], vary: 0.06, alpha: 0.95, density: 0.8, disperse: 3, cond: 0.05, flam: 0.3, blast: 0, acid: 0.6,
      hi: { t: 220, act: 'ignite' }, burn: { temp: 900, time: [120, 220], into: 'empty' }, noExt: true, desc: '浮在水上，非常易燃，水撲不滅。' },
    { key: 'lava', name: '熔岩', cat: 'liquid', state: S.LIQUID, colors: ['#ff5a1f', '#ff7b2e', '#e8430f', '#ff9440'], vary: 0.06, density: 3.1, disperse: 2, visc: 0.6, cond: 0.045, temp: 1550, glow: 0.85, blast: 0.3, acid: 1,
      lo: { t: 750, into: 'stone', chance: 0.04 }, cap: 6, desc: '1550°C 的熔融岩石，冷到 750°C 以下凝固成石頭。' },
    { key: 'acid', name: '酸液', cat: 'liquid', state: S.LIQUID, colors: ['#9bea2b', '#86d61d', '#b3f24a'], vary: 0.05, alpha: 0.85, density: 1.25, disperse: 3, cond: 0.1, glow: 0.12, blast: 0, acid: 1,
      desc: '腐蝕大部分物質。玻璃和牆壁擋得住它。' },
    { key: 'ln2', name: '液態氮', cat: 'liquid', state: S.LIQUID, colors: ['#cfefff', '#b9e6ff', '#dff5ff'], vary: 0.03, alpha: 0.7, density: 0.81, disperse: 6, cond: 0.1, temp: -196, blast: 0, acid: 1,
      hi: { t: -190, into: 'coldvapor', latent: 30 }, desc: '-196°C，瞬間凍結碰到的一切。' },
    { key: 'moltenmetal', name: '熔融金屬', cat: 'liquid', state: S.LIQUID, colors: ['#ffb347', '#ffc06a', '#ff9f2a'], vary: 0.05, density: 7, disperse: 2, visc: 0.5, cond: 0.2, temp: 1650, glow: 0.9, conductive: 2, blast: 0.3, acid: 0.9,
      lo: { t: 1300, into: 'metal', chance: 0.05 }, desc: '1650°C 的液態金屬，冷卻後變回金屬。' },
    { key: 'nitro', name: '硝化甘油', cat: 'liquid', state: S.LIQUID, colors: ['#e8f59a', '#d6e682', '#eef8b4'], vary: 0.04, alpha: 0.9, density: 1.6, disperse: 3, cond: 0.05, flam: 0.5, blast: 0, acid: 0.3,
      hi: { t: 160, act: 'detonate' }, det: [8, 3], desc: '極不穩定。受熱、通電或從高處落下撞擊都會爆炸。' },
    { key: 'concrete', name: '水泥', cat: 'liquid', state: S.LIQUID, colors: ['#9a9a95', '#a5a5a0', '#8e8e89'], vary: 0.05, density: 2.4, disperse: 1, visc: 0.8, cond: 0.06, blast: 0.2, acid: 0.7,
      desc: '緩慢流動的泥漿，靜置幾秒後硬化成石頭。' },
    { key: 'mercury', name: '水銀', cat: 'liquid', state: S.LIQUID, colors: ['#c9ced6', '#b7bdc7', '#dde2e9'], vary: 0.04, density: 13.5, disperse: 4, cond: 0.18, conductive: 2, blast: 0, acid: 0.9,
      desc: '常溫下的液態金屬，非常重又導電，沙子和石頭都會浮在它上面。' },
    { key: 'moltenwax', name: '蠟油', state: S.LIQUID, colors: ['#f6e7b8', '#f2dea6', '#f9edc8'], vary: 0.03, alpha: 0.92, density: 0.9, disperse: 2, visc: 0.5, cond: 0.05, temp: 80, flam: 0.001, blast: 0, acid: 0.5,
      hi: { t: 280, act: 'ignite' }, burn: { temp: 220, time: [150, 260], into: 'empty', flame: 0.15 }, lo: { t: 55, into: 'wax', chance: 0.03 }, hidden: true, pick: 'wax' },

    // ── 氣體 ──
    { key: 'steam', name: '蒸氣', cat: 'gas', state: S.GAS, colors: ['#dfe9f3', '#cfdbe8', '#e9f0f7'], vary: 0.03, alpha: 0.42, density: 0.5, cond: 0.05, temp: 110, acid: 1,
      lo: { t: 96, into: 'water', chance: 0.015 }, rise: 0.55, desc: '熱騰騰的水蒸氣，冷卻後凝結成雨。' },
    { key: 'smoke', name: '煙', cat: 'gas', state: S.GAS, colors: ['#6a6a6a', '#575757', '#7a7a7a'], vary: 0.05, alpha: 0.55, density: 0.7, cond: 0.02, life: [80, 200], acid: 1,
      rise: 0.5, desc: '燃燒產生的煙，過一陣子就會消散。' },
    { key: 'hydrogen', name: '氫氣', cat: 'gas', state: S.GAS, colors: ['#e7d4ff'], vary: 0.02, alpha: 0.2, density: 0.1, cond: 0.05, flam: 0.7, acid: 1,
      hi: { t: 500, act: 'custom' }, rise: 0.8, desc: '最輕的氣體，遇火劇烈燃燒並生成水蒸氣。' },
    { key: 'coldvapor', name: '冷霧', state: S.GAS, colors: ['#e9f6ff', '#dcefff'], vary: 0.02, alpha: 0.35, density: 1.3, cond: 0.06, temp: -150, life: [60, 150], acid: 1,
      rise: 0.06, sink: 0.4, hidden: true, pick: 'ln2' },
    { key: 'cloud', name: '雲', cat: 'gas', state: S.GAS, colors: ['#e8ecf2', '#d9dee7', '#f2f4f8', '#c9ced8'], vary: 0.04, alpha: 0.8, density: 0.45, cond: 0.005, acid: 1,
      hi: { t: 500, into: 'steam', chance: 0.02 }, desc: '飄在空中會下雨；天氣夠冷就下雪，偶爾還會打雷。' },

    // ── 固體 ──
    { key: 'wall', name: '牆壁', cat: 'solid', state: S.SOLID, colors: ['#4b5263', '#454b5b', '#525a6c'], vary: 0.04, cond: 0.01, indestructible: true, blast: 1, acid: 1,
      desc: '堅不可摧也不導熱，什麼都擋得住。' },
    { key: 'stone', name: '石頭', cat: 'solid', state: S.SOLID, colors: ['#8a8580', '#6f6b67', '#9b958f', '#7d7873'], vary: 0.07, cond: 0.06, blast: 0.55, acid: 0.88, debris: 'gravel',
      hi: { t: 1100, into: 'lava', chance: 0.03 }, desc: '堅固的岩石，1100°C 以上熔成熔岩。' },
    { key: 'metal', name: '金屬', cat: 'solid', state: S.SOLID, colors: ['#a7b0bd', '#98a1ae', '#b3bcc8'], vary: 0.04, cond: 0.22, conductive: 2, blast: 0.85, acid: 0.93, debris: 'gravel',
      hi: { t: 1450, into: 'moltenmetal', chance: 0.04 }, desc: '良好的電與熱導體，接上電池試試看。1450°C 熔化。' },
    { key: 'wood', name: '木頭', cat: 'solid', state: S.SOLID, colors: ['#7b5531', '#6e4a2a', '#86603a'], vary: 0.08, cond: 0.03, flam: 0.05, blast: 0.35, acid: 0.65, debris: 'ember',
      hi: { t: 260, act: 'ignite' }, burn: { temp: 750, time: [220, 380], into: 'ember' }, desc: '260°C 起火，燒完留下餘燼。' },
    { key: 'glass', name: '玻璃', cat: 'solid', state: S.SOLID, colors: ['#bfe6f2', '#cdeef7'], vary: 0.03, alpha: 0.35, cond: 0.04, blast: 0.2, acid: 1, debris: 'sand',
      desc: '透明又耐酸，最適合做容器。' },
    { key: 'ice', name: '冰', cat: 'solid', state: S.SOLID, colors: ['#a8d8ff', '#bfe3ff', '#9fd0f7'], vary: 0.03, alpha: 0.85, cond: 0.12, temp: -15, blast: 0.3, acid: 0.5, debris: 'snow',
      hi: { t: 1, into: 'water', latent: 60 }, desc: '-15°C 的冰塊，融化時會吸收周圍的熱。' },
    { key: 'fuse', name: '引信', cat: 'solid', state: S.SOLID, colors: ['#c9a227', '#b58e1f', '#d6b23a'], vary: 0.06, cond: 0.05, flam: 0.04, blast: 0.2, acid: 0.3,
      hi: { t: 140, act: 'ignite' }, burn: { temp: 800, time: [7, 11], into: 'empty' }, desc: '沿著路徑穩定燃燒，用來點燃遠處的炸藥。' },
    { key: 'c4', name: 'C4 炸藥', cat: 'solid', state: S.SOLID, colors: ['#e8e0c0', '#ded5b2', '#f0e9cf'], vary: 0.03, cond: 0.03, flam: 0.3, blast: 0, acid: 0.4,
      hi: { t: 400, act: 'detonate' }, det: [12, 3.4], desc: '威力強大的塑膠炸藥，需要高溫或電流引爆。' },
    { key: 'wax', name: '蠟', cat: 'solid', state: S.SOLID, colors: ['#f7ecc9', '#f1e3b5', '#fbf3da'], vary: 0.03, cond: 0.02, flam: 0.08, blast: 0.15, acid: 0.4, burn: { temp: 220, time: [150, 260], into: 'empty', flame: 0.15 },
      hi: { t: 62, into: 'moltenwax', chance: 0.02, latent: 150 }, desc: '62°C 融成蠟油，蠟油能慢慢燃燒。在蠟柱頂端點火，就是一根蠟燭。' },

    // ── 能量 ──
    { key: 'fire', name: '火焰', cat: 'energy', state: S.ENERGY, colors: ['#ff8c1a'], vary: 0, density: 0.2, cond: 0.15, temp: 900, glow: 1, life: [14, 40], acid: 1, brush: 0.5,
      desc: '點燃可燃物。畫在木頭或油上會直接點火。' },
    { key: 'spark', name: '電流', cat: 'energy', state: S.ENERGY, colors: ['#fff59e'], vary: 0, cond: 0.1, temp: 300, glow: 1, life: [2, 4], acid: 1, brush: 1,
      desc: '畫在導體上讓它通電；畫在空中只會閃一下。' },
    { key: 'lightning', name: '閃電', state: S.ENERGY, colors: ['#e6e3ff'], vary: 0, cond: 0.24, temp: 9000, glow: 1, life: [6, 14], acid: 1, hidden: true, pick: 'spark' },
    { key: 'battery', name: '電池', cat: 'energy', state: S.SOLID, colors: ['#3f4656', '#373d4b'], vary: 0.03, cond: 0.05, blast: 0.7, acid: 0.95, debris: 'gravel',
      desc: '持續向相鄰的導體送出電流脈衝。' },
    { key: 'heater', name: '加熱器', cat: 'energy', state: S.SOLID, colors: ['#b03a2e', '#a33327'], vary: 0.03, cond: 0.24, temp: 1000, blast: 0.8, acid: 0.95, debris: 'gravel',
      desc: '恆溫 1000°C 的熱源。' },
    { key: 'cooler', name: '冷卻器', cat: 'energy', state: S.SOLID, colors: ['#2e6db0', '#2762a0'], vary: 0.03, cond: 0.24, temp: -150, blast: 0.8, acid: 0.95, debris: 'gravel',
      desc: '恆溫 -150°C 的冷源。' },

    // ── 生命 ──
    { key: 'seed', name: '種子', cat: 'life', state: S.POWDER, colors: ['#c4a35a', '#b08d48', '#d1b06a'], vary: 0.05, density: 1.3, slide: 0.6, cond: 0.03, flam: 0.1, blast: 0, acid: 0,
      hi: { t: 200, act: 'ignite' }, burn: { temp: 500, time: [10, 20], into: 'ash' }, brush: 0.04, desc: '落在泥土上會發芽，長成一棵樹。' },
    { key: 'plant', name: '藤蔓', cat: 'life', state: S.SOLID, colors: ['#2f9e44', '#37b24d', '#2b8a3e'], vary: 0.07, cond: 0.04, flam: 0.05, blast: 0.1, acid: 0.2, debris: 'ash',
      hi: { t: 180, act: 'ignite' }, burn: { temp: 650, time: [30, 60], into: 'ash' }, desc: '吸收相鄰的水分並向外生長。' },
    { key: 'leaf', name: '樹葉', cat: 'life', state: S.SOLID, colors: ['#3a9d3a', '#4caf50', '#2e7d32', '#66bb6a', '#81c784'], vary: 0.05, cond: 0.03, flam: 0.12, blast: 0.05, acid: 0.1,
      hi: { t: 160, act: 'ignite' }, burn: { temp: 650, time: [20, 40], into: 'ash' }, desc: '樹冠上的葉子，非常易燃。' },
    { key: 'fish', name: '魚', cat: 'life', state: S.POWDER, colors: ['#ff8c1a', '#ff7a00', '#ffa040'], vary: 0.04, density: 1.05, slide: 0.3, cond: 0.05, blast: 0, acid: 0,
      hi: { t: 48, act: 'custom' }, brush: 0.02, desc: '在水裡游來游去。離水太久、水太燙或觸電都會死。' },
    { key: 'firefly', name: '螢火蟲', cat: 'life', state: S.GAS, colors: ['#d8ff5a', '#c6f04a'], vary: 0.03, density: 0.4, cond: 0.02, flam: 0.3, glow: 0.8, blast: 0, acid: 0,
      hi: { t: 120, act: 'ignite' }, burn: { temp: 400, time: [3, 6], into: 'empty' }, brush: 0.01, desc: '在空中飛舞，一閃一閃發光。' },
    { key: 'virus', name: '病毒', cat: 'life', state: S.SOLID, colors: ['#b22fd0', '#9a1fb8', '#c84be0'], vary: 0.06, cond: 0.05, blast: 0.1, acid: 0.3,
      hi: { t: 120, act: 'custom' }, lo: { t: -60, act: 'custom' }, desc: '把碰到的東西變成病毒。高溫或極低溫能消滅它並恢復原狀。' },
    { key: 'ant', name: '螞蟻', cat: 'life', state: S.POWDER, colors: ['#3a1d14', '#4a2418', '#2d150f'], vary: 0.05, density: 1.1, slide: 0.2, cond: 0.03, flam: 0.4, blast: 0, acid: 0,
      hi: { t: 70, act: 'ignite' }, burn: { temp: 400, time: [2, 4], into: 'ash' }, brush: 0.03, desc: '在泥土和沙子裡挖地道，把挖出來的土搬到地面堆成蟻丘。' },
    { key: 'grow', name: '樹苗', state: S.SOLID, colors: ['#7a5a2c'], vary: 0.05, cond: 0.03, flam: 0.05, blast: 0.3, acid: 0.4, debris: 'ember',
      hi: { t: 260, act: 'ignite' }, burn: { temp: 750, time: [150, 300], into: 'ember' }, hidden: true, pick: 'seed' },

    // ── 特殊 ──
    { key: 'clone', name: '複製器', cat: 'special', state: S.SOLID, colors: ['#d4b106', '#c4a304'], vary: 0.03, cond: 0, indestructible: true, blast: 1, acid: 1,
      desc: '記住第一個碰到的元素，然後不斷複製它。' },
    { key: 'void', name: '虛空', cat: 'special', state: S.SOLID, colors: ['#0b0b12', '#120f1c'], vary: 0.02, cond: 0, indestructible: true, blast: 1, acid: 1,
      desc: '吞噬碰到的一切。' },
    { key: 'blackhole', name: '黑洞', cat: 'special', state: S.SOLID, colors: ['#000000'], vary: 0, cond: 0, indestructible: true, blast: 1, acid: 1, brush: 1,
      desc: '把周圍的物質吸過來，繞成一圈吸積盤之後吞掉。點一個點就夠了。' },
  ];

  const NT = (PA.NT = 64); // 查表寬度（元素數量上限）
  const EL = (PA.EL = []);
  const E = (PA.E = {});
  DEFS.forEach((d, i) => {
    d.id = i;
    EL.push(d);
    E[d.key] = i;
  });
  if (EL.length > NT) throw new Error('元素太多');

  const f32 = (v) => new Float32Array(NT).fill(v);
  const T = (PA.T = {
    state: new Uint8Array(NT),
    density: f32(0),
    cond: f32(0.03),
    temp0: f32(20),
    glow: f32(0),
    alpha: f32(1),
    slide: f32(0),
    disperse: new Uint8Array(NT),
    visc: f32(0),
    rise: f32(0.5),
    sink: f32(0.05),
    hiT: f32(Infinity),
    hiAct: new Uint8Array(NT),
    hiInto: new Uint8Array(NT),
    hiChance: f32(1),
    hiLatent: f32(0),
    loT: f32(-Infinity),
    loAct: new Uint8Array(NT),
    loInto: new Uint8Array(NT),
    loChance: f32(1),
    loLatent: f32(0),
    flam: f32(0),
    burnT: f32(0),
    burnMin: new Int16Array(NT),
    burnMax: new Int16Array(NT),
    burnInto: new Uint8Array(NT),
    noExt: new Uint8Array(NT),
    flame: f32(0.4), // 燃燒時每幀冒出火焰的機率
    blast: f32(0),
    acid: f32(0),
    conductive: new Uint8Array(NT),
    indestructible: new Uint8Array(NT),
    debris: new Uint8Array(NT),
    lifeMin: new Int16Array(NT),
    lifeMax: new Int16Array(NT),
    detR: new Uint8Array(NT),
    detP: f32(0),
    invCap: f32(1), // 1 / 熱容量：數字越小，溫度越不容易改變
    pal: new Uint32Array(NT * 32),
    canDisp: new Uint8Array(NT * NT),
  });

  const actOf = (a) => (a === 'ignite' ? ACT.IGNITE : a === 'detonate' ? ACT.DETONATE : a === 'custom' ? ACT.CUSTOM : ACT.TRANSFORM);

  for (const d of EL) {
    const i = d.id;
    T.state[i] = d.state;
    T.density[i] = d.density != null ? d.density : d.state === S.GAS ? 0.5 : d.state === S.SOLID ? 10 : 1;
    T.cond[i] = d.cond != null ? d.cond : 0.05;
    T.temp0[i] = d.temp != null ? d.temp : NaN; // NaN = 使用環境溫度
    T.glow[i] = d.glow || 0;
    T.alpha[i] = d.alpha != null ? d.alpha : 1;
    T.slide[i] = d.slide != null ? d.slide : 0.5;
    T.disperse[i] = d.disperse || 0;
    T.visc[i] = d.visc || 0;
    if (d.rise != null) T.rise[i] = d.rise;
    if (d.sink != null) T.sink[i] = d.sink;
    if (d.hi) {
      T.hiT[i] = d.hi.t;
      T.hiAct[i] = actOf(d.hi.act);
      T.hiChance[i] = d.hi.chance != null ? d.hi.chance : 1;
      T.hiLatent[i] = d.hi.latent || 0;
    }
    if (d.lo) {
      T.loT[i] = d.lo.t;
      T.loAct[i] = actOf(d.lo.act);
      T.loChance[i] = d.lo.chance != null ? d.lo.chance : 1;
      T.loLatent[i] = d.lo.latent || 0;
    }
    T.flam[i] = d.flam || 0;
    if (d.burn) {
      T.burnT[i] = d.burn.temp;
      T.burnMin[i] = d.burn.time[0];
      T.burnMax[i] = d.burn.time[1];
    }
    T.noExt[i] = d.noExt ? 1 : 0;
    if (d.burn && d.burn.flame != null) T.flame[i] = d.burn.flame;
    T.blast[i] = d.blast || 0;
    T.acid[i] = d.acid || 0;
    T.conductive[i] = d.conductive || 0;
    T.indestructible[i] = d.indestructible ? 1 : 0;
    if (d.life) {
      T.lifeMin[i] = d.life[0];
      T.lifeMax[i] = d.life[1];
    }
    if (d.det) {
      T.detR[i] = d.det[0];
      T.detP[i] = d.det[1];
    }
  }
  // 熱容量：熔岩、水這類東西要吸收（或放出）很多熱才會變溫
  const CAPS = { lava: 6, moltenmetal: 5, water: 3, saltwater: 3, ice: 3, ember: 4, stone: 2, gravel: 2, snow: 2, ln2: 2, concrete: 2, sand: 1.5, metal: 1.5, glass: 1.5 };
  for (const d of EL) T.invCap[d.id] = 1 / (d.cap || CAPS[d.key] || 1);

  // 第二輪：解析參照其他元素的欄位
  for (const d of EL) {
    const i = d.id;
    if (d.hi && d.hi.into) T.hiInto[i] = E[d.hi.into];
    if (d.lo && d.lo.into) T.loInto[i] = E[d.lo.into];
    if (d.burn) T.burnInto[i] = E[d.burn.into];
    // 固體被炸飛時變成什麼（0 = 直接消滅）
    T.debris[i] = d.state === S.SOLID ? (d.debris ? E[d.debris] : 0) : i;
  }

  // 色盤：每個元素 32 種微小變化，讓畫面有顆粒感
  for (const d of EL) {
    const base = d.colors.map(PA.hex);
    const vary = d.vary || 0;
    for (let k = 0; k < 32; k++) {
      const c = base[k % base.length];
      const f = 1 + (PA.rand() * 2 - 1) * vary;
      const r = PA.clamp(Math.round(c[0] * f), 0, 255);
      const g = PA.clamp(Math.round(c[1] * f), 0, 255);
      const b = PA.clamp(Math.round(c[2] * f), 0, 255);
      T.pal[d.id * 32 + k] = (r << 16) | (g << 8) | b;
    }
  }

  // 位移表：a 能否移入 b 所在的格子（兩者交換位置）
  for (let a = 0; a < EL.length; a++) {
    for (let b = 0; b < EL.length; b++) {
      const sa = T.state[a];
      const sb = T.state[b];
      let v = 0;
      if (b === 0) v = sa === S.POWDER || sa === S.LIQUID || sa === S.GAS || sa === S.ENERGY ? 1 : 0;
      else if (sa === S.POWDER || sa === S.LIQUID)
        v = sb === S.GAS || sb === S.ENERGY || (sb === S.LIQUID && T.density[a] > T.density[b]) ? 1 : 0;
      T.canDisp[a * NT + b] = v;
    }
  }

  // UI 用：元素主色（CSS）
  PA.cssColor = function (id, k) {
    const c = T.pal[id * 32 + (k || 0)];
    return `rgb(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255})`;
  };
})(window.PA);
