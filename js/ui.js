'use strict';
// 介面：工具、元素櫃、輸入、彈出視窗、圖鑑與提示
(function (PA) {
  const { E, EL, S, T } = PA;
  const rand = PA.rand;
  const tr = PA.tr;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  const svg = (body, fill) =>
    `<svg viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const ICON = {
    play: svg('<path d="M7 4.5v15l12.5-7.5z"/>', true),
    pause: svg('<rect x="6" y="4.5" width="4.2" height="15" rx="1"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1"/>', true),
    step: svg('<path d="M5 5l10 7-10 7z" fill="currentColor"/><path d="M19 5v14"/>'),
    undo: svg('<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/>'),
    trash: svg('<path d="M4 7h16M10 11v6M14 11v6M5.5 7l1 13h11l1-13M9 7V4h6v3"/>'),
    camera: svg('<rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8.5 7l1.5-3h4l1.5 3"/>'),
    gear: svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>'),
    help: svg('<circle cx="12" cy="12" r="9.5"/><path d="M9.5 9.3a2.6 2.6 0 015 .9c0 1.8-2.5 2.3-2.5 4"/><circle cx="12" cy="17.3" r="0.6" fill="currentColor"/>'),
    brush: svg('<path d="M19.5 3.5l1 1-8.8 8.8-2-2z"/><path d="M9.6 12.4c-2.6-.3-4.4 1.6-4.6 4.2-.1 1.4-.9 2.4-2 2.9 3.6 1 7.5.2 8.4-3.1.4-1.6 0-3-1.8-4z"/>'),
    line: svg('<path d="M6 18L18 6"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/>'),
    rect: svg('<rect x="4" y="6" width="16" height="12" rx="1.5"/>'),
    fill: svg('<path d="M4.5 11.5l7-7 7 7-7 7z"/><path d="M4.5 11.5h14"/><path d="M20.5 15.5c.8 1.3 1.3 2.1 1.3 2.8a1.3 1.3 0 01-2.6 0c0-.7.5-1.5 1.3-2.8z" fill="currentColor"/>'),
    erase: svg('<path d="M15.5 4.5l4.5 4.5-9.5 9.5H6L3.5 16z"/><path d="M10 10l4.5 4.5"/><path d="M12 20h8"/>'),
    heat: svg('<path d="M12 3c.8 3.6 5.5 5.3 5.5 10.2a5.5 5.5 0 01-11 0c0-2.6 1.5-3.8 1.9-6.2 1.7 1 2.6 2.7 2.6 4.4 1.3-1.9 1.4-5.2 1-8.4z"/>'),
    cool: svg('<path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5"/><path d="M9.3 4.2L12 6l2.7-1.8M9.3 19.8L12 18l2.7 1.8"/>'),
    gravity: svg('<circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="6" stroke-dasharray="2.6 2.6"/><circle cx="12" cy="12" r="9.8" stroke-dasharray="1.6 3.4"/>'),
    wind: svg('<path d="M3 8.5h10.5a2.8 2.8 0 10-2.8-2.8"/><path d="M3 12.5h15a3 3 0 11-3 3"/><path d="M3 16.5h6.5"/>'),
    lightning: svg('<path d="M13.5 2.5L4.5 14h7l-1.2 7.5 9.2-11.8h-7z"/>'),
    bomb: svg('<circle cx="10" cy="14" r="6.8"/><path d="M14.8 9.2l2.7-2.7"/><path d="M19 3v2M21.5 5.5h-2M20.5 3.8l-1 1"/>'),
    pick: svg('<path d="M19.2 4.8a2.6 2.6 0 010 3.7l-2.6 2.6-3.7-3.7 2.6-2.6a2.6 2.6 0 013.7 0z"/><path d="M11.4 6l6.6 6.6"/><path d="M14.4 9.6l-8 8-2.6.8.8-2.6 8-8"/>'),
  };

  const TOOLS = [
    { key: 'brush', name: '畫筆', hot: '1', desc: '按住拖曳畫出元素' },
    { key: 'line', name: '直線', hot: '2', desc: '拖曳拉出一條直線' },
    { key: 'rect', name: '矩形', hot: '3', desc: '拖曳畫出實心矩形，按住 Shift 只畫外框' },
    { key: 'fill', name: '填滿', hot: '4', desc: '把相連的同種元素整片換掉' },
    { key: 'erase', name: '橡皮擦', hot: '5', desc: '擦掉元素（右鍵也可以）' },
    { key: 'heat', name: '加熱', hot: '6', desc: '按住持續加熱' },
    { key: 'cool', name: '冷卻', hot: '7', desc: '按住持續降溫' },
    { key: 'gravity', name: '引力', hot: '8', desc: '把物質吸到游標周圍，按住 Shift 變成斥力' },
    { key: 'wind', name: '強風', hot: '9', desc: '朝拖曳方向把物質吹飛' },
    { key: 'lightning', name: '閃電', hot: '0', desc: '從天而降的閃電，會劈中第一個碰到的東西' },
    { key: 'bomb', name: '炸彈', hot: '-', desc: '在點擊處引爆，威力隨筆刷大小變化' },
    { key: 'pick', name: '吸管', hot: 'I', desc: '選取畫面上的元素（滑鼠中鍵也可以）' },
  ];
  const PAINT_TOOLS = ['brush', 'line', 'rect', 'fill'];
  const COARSE = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

  const DISCOVERIES = [
    ['steam', '💨', '沸騰', '水加熱到 100°C 變成蒸氣。', '把水加熱看看'],
    ['ice', '🧊', '結冰', '水降到 0°C 以下會結冰。', '讓水變得很冷'],
    ['rain', '🌧️', '降雨', '蒸氣冷卻後凝結成水滴落下。', '蒸氣升空之後呢？'],
    ['obsidian', '🪨', '熔岩凝固', '熔岩冷卻成堅硬的石頭。', '讓熔岩冷下來'],
    ['stone_melt', '🌋', '岩石熔化', '石頭在 1100°C 熔成熔岩。', '極高溫的石頭'],
    ['glass', '🔮', '玻璃', '沙子在 1300°C 熔成玻璃。', '沙子加上大量熱'],
    ['fulgurite', '⚡', '閃電熔岩管', '閃電擊中沙子，瞬間形成玻璃。', '閃電遇上沙地'],
    ['melt_metal', '🫕', '熔融金屬', '金屬在 1450°C 熔化。', '金屬加上極高溫'],
    ['thermite', '✨', '鋁熱反應', '鋁熱劑燃燒到 2800°C，留下熔融金屬。', '點燃鋁熱劑（不容易）'],
    ['electricity', '🔋', '通電', '電池讓導體帶電。', '電池旁邊放金屬'],
    ['electrolysis', '🫧', '電解', '電流通過水，冒出氫氣泡泡。', '讓水通電'],
    ['hydrogen_burn', '💥', '氫氣燃燒', '氫氣燃燒後生成水蒸氣。', '點燃氫氣'],
    ['explosion', '💣', '爆炸', '轟！', '點燃火藥'],
    ['chain', '🎆', '連鎖反應', '一瞬間超過 25 次爆炸。', '大量的炸藥'],
    ['nitro', '⚠️', '撞擊引爆', '硝化甘油從高處落下就爆炸了。', '讓硝化甘油自由落體'],
    ['fuse', '🧨', '引信', '引信沿著路徑燃燒。', '點燃引信'],
    ['ember', '🔥', '餘燼', '木頭燒完留下發光的餘燼。', '燒木頭'],
    ['sprout', '🌱', '發芽', '種子在泥土上發芽了。', '種子加泥土'],
    ['tree', '🌳', '大樹', '種子長成了一棵樹。', '耐心等待發芽'],
    ['plant_grow', '🌿', '吸水', '藤蔓吸收水分生長。', '藤蔓碰到水'],
    ['saltwater', '🧂', '溶解', '鹽溶進水裡變成鹽水。', '鹽加水'],
    ['salt_ice', '❄️', '融雪鹽', '鹽讓冰雪融化。', '鹽撒在冰上'],
    ['evaporate_salt', '🏝️', '曬鹽', '鹽水蒸發後留下鹽。', '把鹽水煮乾'],
    ['ln2_freeze', '🥶', '急速冷凍', '液態氮瞬間凍結了水。', '液態氮加水'],
    ['acid', '🧪', '腐蝕', '酸液溶解了物質。', '酸液碰到東西'],
    ['concrete', '🏗️', '凝固', '水泥靜置後硬化成石頭。', '倒水泥然後等待'],
    ['clone', '🧬', '複製', '複製器開始複製它碰到的元素。', '讓東西碰到複製器'],
    ['void', '🕳️', '虛空', '虛空吞噬了一切。', '把東西丟進虛空'],
    ['virus', '🦠', '感染', '病毒開始擴散……', '放出病毒'],
    ['cure', '💉', '消毒', '溫度殺死了病毒，物質恢復原狀。', '加熱或冷凍被感染的東西'],
    ['cooked', '🍣', '煮熟', '魚被燙熟了。', '熱水裡的魚'],
    ['electrocute', '⚡', '觸電', '魚觸電了。', '讓有魚的水通電'],
    ['firework', '🎇', '煙火', '煙火在夜空綻放。', '點燃煙火'],
    ['lightning', '🌩️', '雷擊', '召喚了一道閃電。', '使用閃電工具'],
    ['blackhole', '🌌', '事件視界', '黑洞把周圍的物質捲成一圈吸積盤。', '放一顆黑洞在沙堆旁'],
    ['cloud_rain', '☁️', '人造雨', '雲下雨了。', '畫一朵雲'],
    ['water_cycle', '🌦️', '水循環', '湖水被太陽曬成蒸氣，升到高空凝結成雲。', '白天的太陽加上一片湖'],
    ['snowfall', '🌨️', '降雪', '天氣夠冷，雲改下雪了。', '讓雲變冷'],
    ['anthill', '🐜', '蟻丘', '螞蟻把挖出來的土堆成了蟻丘。', '把螞蟻放在泥土上'],
    ['candle', '🕯️', '蠟燭', '蠟油燃燒著，慢慢融化下面的蠟。', '在蠟的頂端點火'],
    ['gravity', '🌀', '引力', '把物質吸到半空中。', '使用引力工具'],
  ];
  const DISC_MAP = Object.fromEntries(DISCOVERIES.map((d) => [d[0], d]));

  const state = (PA.state = {
    el: E.sand,
    tool: 'brush',
    size: 6,
    shape: 'circle',
    replace: false,
    paused: false,
    stepOnce: false,
    speed: 1,
    heatView: false,
    bloom: true,
    scene: 'valley',
  });
  const ptr = { down: false, tool: null, start: null, last: null, shift: false, cur: null, inside: false };
  const undoStack = [];
  let world = null;

  const ui = (PA.ui = { ptr });

  // ───────────────────────── 小工具 ─────────────────────────

  function swatchCss(id) {
    const key = EL[id].key;
    if (key === 'fire') return 'linear-gradient(160deg,#fff1a8,#ff9a2e 45%,#d6340c)';
    if (key === 'firework') return 'conic-gradient(#ff5d8f,#ffd43b,#69db7c,#4dabf7,#b197fc,#ff5d8f)';
    if (key === 'spark') return 'radial-gradient(circle,#fffbe0,#ffe066 50%,#c99a00)';
    if (key === 'empty') return 'repeating-conic-gradient(#2a3147 0 25%, #1b2236 0 50%) 0 0/8px 8px';
    return `linear-gradient(135deg,${PA.cssColor(id, 0)},${PA.cssColor(id, 9)} 50%,${PA.cssColor(id, 21)})`;
  }

  function toast(html, cls, ms) {
    const box = $('toasts');
    const t = document.createElement('div');
    t.className = 'toast' + (cls ? ' ' + cls : '');
    t.innerHTML = html;
    box.appendChild(t);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => {
      t.classList.add('out');
      setTimeout(() => t.remove(), 320);
    }, ms || 2600);
  }
  ui.toast = toast;

  function openModal(title, html, mount) {
    $('modalTitle').textContent = title;
    const body = $('modalBody');
    body.innerHTML = html;
    $('modal').hidden = false;
    if (mount) mount(body);
    $('modalClose').focus();
  }
  function closeModal() {
    $('modal').hidden = true;
    $('modalBody').innerHTML = '';
  }

  function pushUndo() {
    undoStack.push(world.snapshot());
    if (undoStack.length > 24) undoStack.shift();
  }
  ui.pushUndo = pushUndo;

  function undo() {
    const s = undoStack.pop();
    if (!s) { toast(tr('沒有可以復原的步驟')); return; }
    // 退回到任務開始之前，就順便離開任務
    if (PA.challenges.active && undoStack.length < challengeMark) PA.challenges.stop();
    if (!world.restore(s)) { toast(tr('解析度已改變，無法復原')); return; }
    PA.fx.clear();
    toast(tr('已復原'));
  }

  // ───────────────────────── 元素與工具面板 ─────────────────────────

  function renderTools() {
    $('tools').innerHTML = TOOLS.map(
      (t) => `<button type="button" class="tool" data-tool="${t.key}" title="${tr('{name}（{hot}）— {desc}', { name: tr(t.name), hot: t.hot, desc: tr(t.desc) })}" aria-label="${tr(t.name)}">${ICON[t.key]}<kbd>${t.hot}</kbd></button>`
    ).join('');
  }

  function buildTools() {
    renderTools();
    $('tools').addEventListener('click', (e) => {
      const b = e.target.closest('[data-tool]');
      if (b) setTool(b.dataset.tool);
    });
  }

  function setTool(key) {
    if (!PA.challenges.allowed('tools', key)) {
      toast(tr('這個任務不能用這個工具'), '', 1400);
      return;
    }
    state.tool = key;
    markTool();
  }
  function markTool() {
    const key = state.tool;
    document.querySelectorAll('.tool').forEach((b) => b.classList.toggle('on', b.dataset.tool === key));
    const t = TOOLS.find((x) => x.key === key);
    $('toolName').textContent = t ? tr(t.name) : '';
  }
  ui.setTool = setTool;

  const chipHtml = (d) =>
    `<button type="button" class="chip" data-el="${d.id}" aria-label="${tr(d.name)}" title="${esc(d.desc ? tr('{name}：{desc}', { name: tr(d.name), desc: tr(d.desc) }) : tr(d.name))}"><span class="sw" style="background:${swatchCss(d.id)}"></span><span class="nm">${tr(d.name)}</span></button>`;

  function renderElements() {
    const box = $('elements');
    let html = '<div class="elcat recent" id="recentCat" hidden><h3>' + tr('最近使用') + '</h3><div class="elgrid" id="recentGrid"></div></div>';
    let count = 0;
    for (const [cat, label] of PA.CATS) {
      const items = EL.filter((d) => d.cat === cat && !d.hidden);
      if (!items.length) continue;
      count += items.length;
      html += `<div class="elcat" data-cat="${cat}"><h3>${tr(label)}</h3><div class="elgrid">${items.map(chipHtml).join('')}</div></div>`;
    }
    html += '<p class="el-empty" id="elEmpty" hidden>' + tr('找不到符合的元素') + '</p>';
    box.innerHTML = html;
    $('elCount').textContent = tr('{n} 種', { n: count });
    renderRecent();
    markElement();
  }
  function markElement() {
    document.querySelectorAll('.chip').forEach((b) => b.classList.toggle('on', +b.dataset.el === state.el));
  }

  function buildElements() {
    renderElements();
    $('elements').addEventListener('click', (e) => {
      const b = e.target.closest('[data-el]');
      if (b) selectElement(+b.dataset.el);
    });
    $('elSearch').addEventListener('input', filterElements);
    $('elSearch').addEventListener('keydown', (e) => {
      // 按 Enter 直接選第一個符合的元素
      if (e.key === 'Enter') {
        const first = document.querySelector('.elcat[data-cat] .chip:not([hidden])');
        if (first) selectElement(+first.dataset.el);
        e.target.blur();
      }
    });
  }

  function filterElements() {
    const q = $('elSearch').value.trim().toLowerCase();
    let any = false;
    document.querySelectorAll('.elcat[data-cat]').forEach((cat) => {
      let shown = 0;
      cat.querySelectorAll('.chip').forEach((b) => {
        const d = EL[+b.dataset.el];
        const hit = !q || d.key.includes(q) || [d.name, d.desc || '', tr(d.name), tr(d.desc || '')].some((s) => s.toLowerCase().includes(q));
        b.hidden = !hit;
        if (hit) shown++;
      });
      cat.hidden = shown === 0;
      if (shown) any = true;
    });
    $('elEmpty').hidden = any;
    $('recentCat').hidden = !!q || !recent.length;
  }

  // 最近用過的元素（不含目前選的）
  let recent = PA.store.get('recent', []).filter((k) => E[k] != null);
  function renderRecent() {
    const list = recent.filter((k) => E[k] !== state.el).slice(0, 6);
    $('recentGrid').innerHTML = list.map((k) => chipHtml(EL[E[k]])).join('');
    $('recentCat').hidden = !list.length || !!$('elSearch').value.trim();
    if (PA.challenges) applyLocks();
  }
  function pushRecent(id) {
    const key = EL[id].key;
    recent = [key, ...recent.filter((k) => k !== key)].slice(0, 8);
    PA.store.set('recent', recent);
  }

  function selectElement(id, reveal) {
    if (!PA.challenges.allowed('el', EL[id].key)) {
      toast(tr('這個任務不能用「{name}」', { name: tr(EL[id].name) }), '', 1400);
      return;
    }
    if (state.el !== id) pushRecent(state.el);
    state.el = id;
    renderRecent();
    markElement();
    if (!PAINT_TOOLS.includes(state.tool) && PA.challenges.allowed('tools', 'brush')) setTool('brush');
    renderInfo(id);
    if (reveal) {
      const chip = document.querySelector(`.chip[data-el="${id}"]`);
      if (chip) chip.scrollIntoView({ block: 'nearest' });
    }
  }
  ui.selectElement = selectElement;

  const TRIGGER_LABEL = { firework: '點燃', virus: '消滅', fish: '耐熱上限', hydrogen: '燃點' };

  function renderInfo(id) {
    const d = EL[id];
    const props = [`<span>${tr('狀態')} <b>${tr(PA.STATE_NAME[d.state])}</b></span>`];
    if (d.state !== S.SOLID && d.density != null) props.push(`<span>${tr('密度')} <b>${d.density}</b></span>`);
    if (d.temp != null) props.push(`<span>${tr('溫度')} <b class="${d.temp >= 100 ? 'hot' : d.temp < 0 ? 'cold' : ''}">${d.temp}°C</b></span>`);
    if (d.hi) {
      const label =
        TRIGGER_LABEL[d.key] ||
        (d.hi.act === 'ignite' ? '燃點' : d.hi.act === 'detonate' ? '引爆' : d.state === S.LIQUID ? '沸點' : '熔點');
      props.push(`<span>${tr(label)} <b class="hot">${d.hi.t}°C</b></span>`);
    }
    if (d.lo) {
      const label = d.key === 'virus' ? '凍死' : d.state === S.GAS ? '凝結' : d.state === S.LIQUID ? '凝固|temp' : '冷卻成灰';
      props.push(`<span>${tr(label)} <b class="cold">${d.lo.t}°C</b></span>`);
    }
    if (d.conductive) props.push(`<span><b>${tr('導電')}</b></span>`);
    if (d.burn) props.push(`<span>${tr('燃燒')} <b class="hot">${d.burn.temp}°C</b></span>`);
    $('elInfo').innerHTML = `
      <span class="big-sw" style="background:${swatchCss(id)}"></span>
      <h4>${tr(d.name)} <span class="pill">${tr((PA.CATS.find((c) => c[0] === d.cat) || ['', ''])[1])}</span></h4>
      <div class="props">${props.join('')}</div>
      <p>${esc(tr(d.desc || ''))}</p>`;
  }

  // ───────────────────────── 開關與控制列 ─────────────────────────

  function setPaused(p) {
    state.paused = p;
    const b = $('btnPlay');
    b.innerHTML = p ? ICON.play : ICON.pause;
    b.setAttribute('aria-label', tr(p ? '繼續' : '暫停'));
    b.title = tr(p ? '繼續（空白鍵）' : '暫停（空白鍵）');
  }
  function setPressed(id, v) {
    $(id).setAttribute('aria-pressed', v ? 'true' : 'false');
  }
  function toggleHeat() {
    state.heatView = !state.heatView;
    setPressed('btnHeat', state.heatView);
  }
  function toggleBloom() {
    state.bloom = !state.bloom;
    setPressed('btnBloom', state.bloom);
    PA.store.set('bloomOn', state.bloom);
  }
  function toggleSound() {
    PA.audio.setEnabled(!PA.audio.enabled);
    setPressed('btnSound', PA.audio.enabled);
  }
  function setSpeed(v) {
    state.speed = v;
    document.querySelectorAll('#speedSeg button').forEach((b) => b.classList.toggle('on', +b.dataset.speed === v));
  }
  function setSize(v) {
    state.size = PA.clamp(v | 0, 1, 40);
    $('brushSize').value = state.size;
    $('brushVal').textContent = state.size;
  }
  function clearAll() {
    if (PA.challenges.active) {
      PA.challenges.restart();
      toast(tr('任務重新開始'));
      return;
    }
    pushUndo();
    world.clear();
    PA.fx.clear();
    toast(tr('畫面已清空，按 Ctrl+Z 可以復原'));
  }

  function loadScene(key, quiet) {
    if (PA.challenges.active) PA.challenges.stop();
    if (!quiet) pushUndo();
    const sc = PA.scenes.load(key, world);
    state.scene = sc.key;
    PA.store.set('scene', sc.key);
    if (!quiet) toast(`<span><b>${tr(sc.name)}</b>　${esc(tr(sc.hint))}</span>`, '', 4200);
  }
  ui.loadScene = loadScene;

  function bindControls() {
    $('btnStep').innerHTML = ICON.step;
    $('btnUndo').innerHTML = ICON.undo;
    $('btnClear').innerHTML = ICON.trash;
    $('btnShot').innerHTML = ICON.camera;
    $('btnSettings').innerHTML = ICON.gear;
    $('btnHelp').innerHTML = ICON.help;
    setPaused(false);

    $('btnPlay').onclick = () => setPaused(!state.paused);
    $('btnStep').onclick = () => {
      setPaused(true);
      state.stepOnce = true;
    };
    $('btnUndo').onclick = undo;
    $('btnClear').onclick = clearAll;
    $('btnHeat').onclick = toggleHeat;
    $('btnBloom').onclick = toggleBloom;
    $('btnSound').onclick = toggleSound;
    $('btnScenes').onclick = scenesModal;
    $('btnChallenges').onclick = challengesModal;
    $('hudRetry').onclick = () => PA.challenges.restart();
    $('hudQuit').onclick = () => PA.challenges.stop();
    $('hudNext').onclick = () => {
      const list = PA.challenges.list;
      const k = list.findIndex((c) => c === PA.challenges.active.def);
      startChallenge(list[(k + 1) % list.length].key);
    };
    PA.challenges.onChange(renderHud);
    $('btnSaves').onclick = savesModal;
    $('btnShot').onclick = shotModal;
    $('btnDisc').onclick = discModal;
    $('btnSettings').onclick = settingsModal;
    $('btnHelp').onclick = helpModal;
    $('btnLang').onclick = () => {
      PA.setLang(PA.lang === 'en' ? 'zh' : 'en');
      refreshLang();
    };
    $('modalClose').onclick = closeModal;
    $('modal').addEventListener('click', (e) => {
      if (e.target === $('modal')) closeModal();
    });
    $('speedSeg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-speed]');
      if (b) setSpeed(+b.dataset.speed);
    });
    $('shapeSeg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-shape]');
      if (!b) return;
      state.shape = b.dataset.shape;
      document.querySelectorAll('#shapeSeg button').forEach((x) => x.classList.toggle('on', x === b));
    });
    $('brushSize').addEventListener('input', (e) => setSize(+e.target.value));
    $('replaceChk').addEventListener('change', (e) => (state.replace = e.target.checked));
    bindEnv();

    state.bloom = PA.store.get('bloomOn', true);
    setPressed('btnBloom', state.bloom);
    setPressed('btnSound', PA.audio.enabled);
    setPressed('btnHeat', false);

    document.addEventListener('keydown', onKey);
  }

  const WEATHER_NAME = { clear: '晴天', rain: '下雨', snow: '下雪', storm: '雷雨' };
  function syncEnv() {
    const st = PA.settings;
    document.querySelectorAll('#weatherSeg button').forEach((b) => b.classList.toggle('on', b.dataset.weather === st.weather));
    document.querySelectorAll('#skySeg button').forEach((b) => b.classList.toggle('on', b.dataset.sky === st.sky));
    $('ambSide').value = st.ambient;
    $('ambSideVal').textContent = st.ambient + '°C';
  }
  ui.syncEnv = syncEnv;

  function bindEnv() {
    $('weatherSeg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-weather]');
      if (!b) return;
      PA.settings.weather = b.dataset.weather;
      PA.saveSettings();
      syncEnv();
      toast(tr('天氣：{name}', { name: tr(WEATHER_NAME[b.dataset.weather]) }), '', 1200);
    });
    $('skySeg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-sky]');
      if (!b) return;
      const prev = PA.settings.sky;
      PA.settings.sky = b.dataset.sky;
      PA.saveSettings();
      // 從固定的夜晚／白天切到循環時，從目前的時刻接著走
      if (b.dataset.sky === 'cycle' && prev !== 'cycle') PA.env.setTime(prev === 'day' ? 0.5 : 0.22);
      PA.env.refresh();
      syncEnv();
    });
    $('ambSide').addEventListener('input', (e) => {
      PA.settings.ambient = +e.target.value;
      $('ambSideVal').textContent = PA.settings.ambient + '°C';
      PA.saveSettings();
    });
    syncEnv();
  }

  function onKey(e) {
    if (e.target.matches && e.target.matches('input, textarea, select')) {
      if (e.key === 'Escape') e.target.blur();
      return;
    }
    if (!$('modal').hidden) {
      if (e.key === 'Escape') closeModal();
      return;
    }
    const k = e.key;
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') {
      e.preventDefault();
      undo();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === ' ') {
      e.preventDefault();
      setPaused(!state.paused);
    } else if (k === '.' || k === 'f' || k === 'F') {
      setPaused(true);
      state.stepOnce = true;
    } else if (k === '[') setSize(state.size - 1);
    else if (k === ']') setSize(state.size + 1);
    else if (k === 'h' || k === 'H') toggleHeat();
    else if (k === 'b' || k === 'B') toggleBloom();
    else if (k === 'm' || k === 'M') toggleSound();
    else if (k === 'Delete') clearAll();
    else if (k === '?') helpModal();
    else if (k === '/') {
      e.preventDefault();
      $('elSearch').focus();
    }
    else if (k === 'Escape' && ptr.down) cancelPointer();
    else {
      const t = TOOLS.find((x) => x.hot.toLowerCase() === k.toLowerCase());
      if (t) setTool(t.key);
    }
  }

  // ───────────────────────── 畫布輸入 ─────────────────────────

  function toGrid(e) {
    const r = $('overlay').getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    const x = Math.floor(fx * world.w), y = Math.floor(fy * world.h);
    return {
      x: PA.clamp(x, 0, world.w - 1),
      y: PA.clamp(y, 0, world.h - 1),
      inside: fx >= 0 && fy >= 0 && fx < 1 && fy < 1,
    };
  }

  function brushDensity(el) {
    const d = EL[el];
    if (d.brush != null) return d.brush;
    return d.state === S.SOLID ? 1 : 0.32;
  }

  function stamp(p, mode, density) {
    const r = (state.size - 1) / 2;
    const R = Math.ceil(r);
    const el = mode === 'erase' ? 0 : state.el;
    const dens = density != null ? density : mode === 'brush' ? brushDensity(el) : 1;
    const { w, h } = world;
    const r2 = r * r + r * 0.8;
    for (let dy = -R; dy <= R; dy++) {
      const y = p.y + dy;
      if (y < 0 || y >= h) continue;
      for (let dx = -R; dx <= R; dx++) {
        const x = p.x + dx;
        if (x < 0 || x >= w) continue;
        if (state.shape === 'circle' && dx * dx + dy * dy > r2) continue;
        const i = y * w + x;
        if (mode === 'heat') PA.sim.addHeat(i, 35);
        else if (mode === 'cool') PA.sim.addHeat(i, -35);
        else if (dens >= 1 || rand() < dens) PA.sim.paint(i, el, state.replace || mode === 'erase');
      }
    }
  }

  function stampLine(a, b, mode, density) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const dist = Math.max(Math.abs(dx), Math.abs(dy));
    const spacing = Math.max(1, state.size / 3);
    const n = Math.max(1, Math.ceil(dist / spacing));
    for (let s = 1; s <= n; s++) stamp({ x: Math.round(a.x + (dx * s) / n), y: Math.round(a.y + (dy * s) / n) }, mode, density);
  }

  function wind(a, b) {
    const vx = PA.clamp((b.x - a.x) * 0.5, -7, 7), vy = PA.clamp((b.y - a.y) * 0.5, -7, 7);
    if (!vx && !vy) return;
    const r = Math.max(2, Math.round(state.size / 2 + 1));
    const { w, h, type, temp, shade, flags } = world;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        const x = b.x + dx, y = b.y + dy;
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const i = y * w + x, t = type[i], st = T.state[t];
        if ((st === S.POWDER || st === S.LIQUID || st === S.GAS) && rand() < 0.4 && PA.fx.room()) {
          PA.fx.matter(x + 0.5, y + 0.5, vx + (rand() - 0.5), vy + (rand() - 0.5) - 0.3, t, temp[i], shade[i], flags[i] & 1);
          PA.sim.setEmpty(i);
        }
      }
    }
  }

  function pick(p) {
    let t = world.type[p.y * world.w + p.x];
    if (!t) return;
    const d = EL[t];
    if (d.hidden) t = d.pick ? E[d.pick] : 0;
    if (!t) return;
    selectElement(t, true);
    toast(tr('已選取：<b>{name}</b>', { name: tr(EL[t].name) }), '', 1400);
  }

  function bombRadius() {
    return PA.clamp(Math.round(state.size * 1.1), 4, 32);
  }

  function onDown(e) {
    PA.audio.init();
    if (e.button > 2) return;
    e.preventDefault();
    const ov = $('overlay');
    ov.setPointerCapture(e.pointerId);
    const p = toGrid(e);
    ptr.cur = p;
    ptr.inside = true;
    if (e.button === 1) {
      pick(p);
      return;
    }
    ptr.down = true;
    ptr.start = p;
    ptr.last = p;
    ptr.shift = e.shiftKey;
    const tool = e.button === 2 ? 'erase' : state.tool;
    if (e.button === 2 && !PA.challenges.allowed('tools', 'erase')) {
      ptr.down = false;
      return;
    }
    ptr.tool = tool;
    switch (tool) {
      case 'brush': case 'erase':
        pushUndo();
        stamp(p, tool);
        break;
      case 'heat': case 'cool':
        stamp(p, tool);
        break;
      case 'line': case 'rect':
        pushUndo();
        break;
      case 'fill':
        pushUndo();
        PA.sim.floodFill(p.x, p.y, state.el);
        ptr.down = false;
        break;
      case 'gravity':
        pushUndo();
        if (!PA.found.gravity) PA.discover('gravity');
        break;
      case 'wind':
        pushUndo();
        break;
      case 'lightning':
        pushUndo();
        PA.sim.lightning(p.x, p.y);
        ptr.down = false;
        break;
      case 'bomb': {
        pushUndo();
        const r = bombRadius();
        PA.sim.explode(p.x, p.y, r, 1.6 + r / 9);
        ptr.down = false;
        break;
      }
      case 'pick':
        pick(p);
        ptr.down = false;
        break;
    }
  }

  function onMove(e) {
    const p = toGrid(e);
    ptr.cur = p;
    ptr.inside = p.inside || ptr.down;
    ptr.shift = e.shiftKey;
    if (!ptr.down) return;
    switch (ptr.tool) {
      case 'brush': case 'erase': case 'heat': case 'cool':
        stampLine(ptr.last, p, ptr.tool);
        break;
      case 'wind':
        wind(ptr.last, p);
        break;
    }
    ptr.last = p;
  }

  function onUp(e) {
    if (!ptr.down) return;
    const p = ptr.cur || ptr.last;
    if (ptr.tool === 'line') {
      stampLine(ptr.start, p, 'brush', 1);
      stamp(ptr.start, 'brush', 1);
    } else if (ptr.tool === 'rect') {
      commitRect(ptr.start, p, e && e.shiftKey);
    }
    cancelPointer();
  }

  function cancelPointer() {
    ptr.down = false;
    ptr.tool = null;
    PA.fx.attract.active = false;
  }

  function commitRect(a, b, outline) {
    const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y);
    const th = Math.max(1, Math.round(state.size / 3));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (outline && x - x0 >= th && x1 - x >= th && y - y0 >= th && y1 - y >= th) continue;
        PA.sim.paint(y * world.w + x, state.el, state.replace);
      }
    }
  }

  function bindPointer() {
    const ov = $('overlay');
    ov.addEventListener('pointerdown', onDown);
    ov.addEventListener('pointermove', onMove);
    ov.addEventListener('pointerup', onUp);
    ov.addEventListener('pointercancel', cancelPointer);
    ov.addEventListener('pointerleave', () => {
      if (!ptr.down) ptr.inside = false;
    });
    ov.addEventListener('contextmenu', (e) => e.preventDefault());
    ov.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        setSize(state.size + (e.deltaY < 0 ? 1 : -1));
      },
      { passive: false }
    );
    // 第一次互動時才能啟動音效
    window.addEventListener('pointerdown', () => PA.audio.init(), { once: true });
  }

  // 每個模擬步驟呼叫：按住不放時持續作用
  ui.tickInput = function () {
    const at = PA.fx.attract;
    if (!ptr.down) {
      at.active = false;
      return;
    }
    const p = ptr.last;
    switch (ptr.tool) {
      case 'brush':
        if (T.state[state.el] !== S.SOLID) stamp(p, 'brush');
        break;
      case 'erase':
        stamp(p, 'erase');
        break;
      case 'heat': case 'cool':
        stamp(p, ptr.tool);
        break;
      case 'gravity': {
        const r = Math.max(4, state.size);
        at.active = true;
        at.x = p.x + 0.5;
        at.y = p.y + 0.5;
        at.r = r;
        at.repel = ptr.shift;
        PA.sim.lift(p.x, p.y, ptr.shift ? Math.round(r * 0.8) : Math.round(r * 1.2), ptr.shift ? 0.2 : 0.1);
        break;
      }
    }
  };

  // ───────────────────────── 疊加層（游標、預覽） ─────────────────────────

  let octx = null;
  let spin = 0;
  ui.drawOverlay = function () {
    const ov = $('overlay');
    if (!octx) octx = ov.getContext('2d');
    octx.clearRect(0, 0, ov.width, ov.height);
    if (!ptr.inside || !ptr.cur) return;
    const sx = ov.width / world.w, sy = ov.height / world.h;
    const p = ptr.cur;
    const cx = (p.x + 0.5) * sx, cy = (p.y + 0.5) * sy;
    const tool = ptr.down && ptr.tool ? ptr.tool : state.tool;
    const dpr = ov.width / ov.clientWidth || 1;
    octx.lineWidth = 1.5 * dpr;
    const gold = 'rgba(243,205,122,0.9)', dark = 'rgba(0,0,0,0.55)';
    const outline = (fn) => {
      octx.strokeStyle = dark;
      octx.lineWidth = 3 * dpr;
      fn();
      octx.stroke();
      octx.strokeStyle = gold;
      octx.lineWidth = 1.4 * dpr;
      fn();
      octx.stroke();
    };
    spin += 0.03;

    if (tool === 'line' && ptr.down) {
      const a = ptr.start;
      octx.strokeStyle = PA.cssColor(state.el, 0);
      octx.globalAlpha = 0.7;
      octx.lineCap = 'round';
      octx.lineWidth = Math.max(1, state.size) * sx;
      octx.beginPath();
      octx.moveTo((a.x + 0.5) * sx, (a.y + 0.5) * sy);
      octx.lineTo(cx, cy);
      octx.stroke();
      octx.globalAlpha = 1;
      return;
    }
    if (tool === 'rect' && ptr.down) {
      const a = ptr.start;
      const x0 = Math.min(a.x, p.x) * sx, y0 = Math.min(a.y, p.y) * sy;
      const ww = (Math.abs(p.x - a.x) + 1) * sx, hh = (Math.abs(p.y - a.y) + 1) * sy;
      octx.fillStyle = PA.cssColor(state.el, 0);
      octx.globalAlpha = 0.35;
      octx.fillRect(x0, y0, ww, hh);
      octx.globalAlpha = 1;
      outline(() => {
        octx.beginPath();
        octx.rect(x0, y0, ww, hh);
      });
      return;
    }
    if (tool === 'lightning') {
      octx.setLineDash([4 * dpr, 6 * dpr]);
      outline(() => {
        octx.beginPath();
        octx.moveTo(cx, 0);
        octx.lineTo(cx, cy - 8 * dpr);
      });
      octx.setLineDash([]);
      outline(() => {
        octx.beginPath();
        octx.arc(cx, cy, 5 * dpr, 0, Math.PI * 2);
      });
      return;
    }
    if (tool === 'bomb') {
      const r = bombRadius() * sx;
      octx.setLineDash([6 * dpr, 5 * dpr]);
      outline(() => {
        octx.beginPath();
        octx.arc(cx, cy, r, 0, Math.PI * 2);
      });
      octx.setLineDash([]);
      return;
    }
    if (tool === 'gravity') {
      const r = Math.max(4, state.size) * sx * 2.2;
      octx.setLineDash([3 * dpr, 7 * dpr]);
      octx.lineDashOffset = (ptr.shift ? 1 : -1) * spin * 40;
      outline(() => {
        octx.beginPath();
        octx.arc(cx, cy, r, 0, Math.PI * 2);
      });
      octx.lineDashOffset = 0;
      octx.setLineDash([]);
      outline(() => {
        octx.beginPath();
        octx.arc(cx, cy, 3 * dpr, 0, Math.PI * 2);
      });
      return;
    }
    if (tool === 'pick') {
      outline(() => {
        octx.beginPath();
        octx.rect(p.x * sx - 2, p.y * sy - 2, sx + 4, sy + 4);
      });
      return;
    }
    // 一般筆刷
    const size = tool === 'wind' ? Math.max(2, Math.round(state.size / 2 + 1)) * 2 + 1 : state.size;
    const half = (size / 2) * sx;
    outline(() => {
      octx.beginPath();
      if (state.shape === 'square' && tool !== 'wind') octx.rect(cx - half, cy - half, half * 2, half * 2);
      else octx.arc(cx, cy, Math.max(half, 2 * dpr), 0, Math.PI * 2);
    });
  };

  // ───────────────────────── 狀態列 ─────────────────────────

  let lastStatus = 0;
  let cellCount = 0;
  ui.updateStatus = function (fps, simMs) {
    const now = performance.now();
    if (now - lastStatus < 250) return;
    lastStatus = now;
    $('stFps').textContent = Math.round(fps);
    $('stMs').textContent = simMs.toFixed(1);
    $('stParts').textContent = PA.fx.count();
    updateHudTime();
    let c = 0;
    const type = world.type;
    for (let i = 0; i < type.length; i++) if (type[i]) c++;
    cellCount = c;
    $('stCells').textContent = cellCount.toLocaleString();
    const sky = PA.settings.sky;
    $('envClock').textContent = sky === 'cycle' ? `${tr(PA.env.state.daylight > 0.3 ? '白天' : '夜晚')} ${PA.env.clock()}` : tr(sky === 'day' ? '白天' : '夜晚');
    const el = $('stCursor');
    if (ptr.inside && ptr.cur) {
      const i = ptr.cur.y * world.w + ptr.cur.x;
      const t = world.type[i];
      const tc = world.temp[i];
      const name = tr(t ? EL[t].name : '空氣');
      const extra = t && world.flags[i] & 1 ? ' · ' + tr('燃燒中') : world.charge[i] ? ' · ' + tr('帶電') : '';
      el.innerHTML = `<span>(${ptr.cur.x}, ${ptr.cur.y})</span><span>${name}${extra}</span><span class="tchip" style="background:${PA.render.heatCss(tc)}"></span><b>${Math.round(tc)}°C</b>`;
    } else el.textContent = tr(COARSE ? '按住畫面就能作畫' : '把滑鼠移到畫面上');
  };

  // ───────────────────────── 畫布尺寸 ─────────────────────────

  ui.fit = function () {
    const vp = $('viewport');
    const fr = $('frame');
    const r = vp.getBoundingClientRect();
    const pad = window.innerWidth > 900 ? 16 : 0;
    const scale = Math.min((r.width - pad) / world.w, (r.height - pad) / world.h);
    const cw = Math.max(1, Math.floor(world.w * scale)), ch = Math.max(1, Math.floor(world.h * scale));
    fr.style.width = cw + 'px';
    fr.style.height = ch + 'px';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const id of ['view', 'overlay']) {
      const c = $(id);
      c.width = Math.round(cw * dpr);
      c.height = Math.round(ch * dpr);
    }
  };

  // ───────────────────────── 圖鑑 ─────────────────────────

  function updateDiscCount() {
    const n = DISCOVERIES.filter((d) => PA.found[d[0]]).length;
    $('discCount').textContent = `${n}/${DISCOVERIES.length}`;
  }

  function initDiscoveries() {
    Object.assign(PA.found, PA.store.get('found', {}));
    updateDiscCount();
    PA.on('discover', (key) => {
      PA.store.set('found', PA.found);
      updateDiscCount();
      const d = DISC_MAP[key];
      if (!d) return;
      PA.audio.chime();
      toast(`<span class="e">${d[1]}</span><span><span class="k">NEW DISCOVERY</span><span class="t">${tr(d[2])}</span>　${tr(d[3])}</span>`, 'found', 3600);
    });
  }

  function discModal() {
    const n = DISCOVERIES.filter((d) => PA.found[d[0]]).length;
    const cards = DISCOVERIES.map((d) =>
      PA.found[d[0]]
        ? `<div class="dcard"><span class="e">${d[1]}</span><span class="t">${tr(d[2])}</span><span class="d">${tr(d[3])}</span></div>`
        : `<div class="dcard locked"><span class="e">${d[1]}</span><span class="t">${tr('尚未發現')}</span><span class="d">${tr('提示：{hint}', { hint: tr(d[4]) })}</span></div>`
    ).join('');
    openModal(
      tr('反應圖鑑　{n} / {total}', { n, total: DISCOVERIES.length }),
      `<div class="progress"><i style="width:${(n / DISCOVERIES.length) * 100}%"></i></div><div class="disc-grid">${cards}</div>
       <div class="io-row"><button class="ghost" id="discReset" type="button">${tr('重設圖鑑')}</button></div>`,
      (body) => {
        const btn = body.querySelector('#discReset');
        btn.onclick = () => {
          if (btn.dataset.armed) {
            for (const k in PA.found) delete PA.found[k];
            PA.store.set('found', {});
            updateDiscCount();
            discModal();
          } else {
            btn.dataset.armed = '1';
            btn.textContent = tr('再按一次確認重設');
          }
        };
      }
    );
  }

  // ───────────────────────── 場景 ─────────────────────────

  // ───────────────────────── 任務 ─────────────────────────

  function applyLocks() {
    const C = PA.challenges;
    document.querySelectorAll('.chip').forEach((b) => b.classList.toggle('locked', !C.allowed('el', EL[+b.dataset.el].key)));
    document.querySelectorAll('.tool').forEach((b) => b.classList.toggle('locked', !C.allowed('tools', b.dataset.tool)));
  }

  let challengeMark = 0;
  function startChallenge(key) {
    if (!PA.challenges.active) {
      pushUndo();
      challengeMark = undoStack.length;
    }
    PA.challenges.start(key);
    const def = PA.challenges.active.def;
    // 換成這關能用的第一個元素與工具
    const el = E[def.allow.el[0]];
    state.el = el;
    document.querySelectorAll('.chip').forEach((b) => b.classList.toggle('on', +b.dataset.el === el));
    renderInfo(el);
    const tool = def.allow.tools.includes('brush') ? 'brush' : def.allow.tools[0];
    setTool(tool);
    if (state.paused) setPaused(false);
  }
  ui.startChallenge = startChallenge;

  const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  function renderHud(a) {
    applyLocks();
    const hud = $('hud');
    hud.hidden = !a;
    if (!a) return;
    const def = a.def;
    hud.classList.toggle('won', a.status === 'won');
    hud.classList.toggle('lost', a.status === 'lost');
    $('hudKicker').textContent = tr(a.status === 'won' ? '完成' : a.status === 'lost' ? '失敗' : '任務|hud');
    $('hudName').textContent = tr(def.name);
    $('hudGoal').textContent = tr(def.goal);
    $('hudHint').textContent = a.status === 'running' ? tr('提示：{hint}', { hint: tr(def.hint) }) : '';
    $('hudHint').hidden = a.status !== 'running';
    $('hudBar').style.width = (a.progress * 100).toFixed(1) + '%';
    if (a.status === 'won') {
      $('hudLabel').textContent = tr(a.best ? '用時 {t} 秒・新紀錄' : '用時 {t} 秒', { t: a.elapsed.toFixed(1) });
    } else $('hudLabel').textContent = tr(a.label);
    $('hudNext').hidden = a.status !== 'won';
    updateHudTime();
    if (a.status === 'won' && !a.announced) {
      a.announced = true;
      toast(`<span class="e">🏆</span><span><span class="k">CHALLENGE CLEAR</span><span class="t">${tr(def.name)}</span>　${tr('用時 {t} 秒', { t: a.elapsed.toFixed(1) })}</span>`, 'found', 4200);
    }
  }

  function updateHudTime() {
    const a = PA.challenges.active;
    if (!a) return;
    const limit = a.def.time;
    const el = $('hudTime');
    el.textContent = limit ? fmtTime(Math.max(0, limit - a.elapsed)) : fmtTime(a.elapsed);
    el.classList.toggle('warn', !!limit && a.status === 'running' && limit - a.elapsed < 15);
  }

  function challengesModal() {
    const res = PA.challenges.results();
    const done = PA.challenges.list.filter((c) => res[c.key]).length;
    const cards = PA.challenges.list
      .map((c, k) => {
        const r = res[c.key];
        const els = c.allow.el.map((key) => `<span class="tag">${tr(EL[E[key]].name)}</span>`).join('');
        return `<button class="card ch-card" type="button" data-ch="${c.key}">
          <span class="num">LEVEL ${k + 1}</span>
          <span class="t">${tr(c.name)}</span>
          <span class="d">${esc(tr(c.goal))}</span>
          <span class="meta">${els}${c.time ? `<span class="tag">${tr('限時 {t} 秒', { t: c.time })}</span>` : ''}${r ? `<span class="tag done">${tr('最佳 {t} 秒', { t: r.best })}</span>` : ''}</span>
        </button>`;
      })
      .join('');
    openModal(
      tr('任務　{n} / {total}', { n: done, total: PA.challenges.list.length }),
      `<div class="cards">${cards}</div><p class="note">${tr('每一關只能用指定的元素和工具。開始任務會取代目前的畫面，可以用 Ctrl+Z 回到原本的畫面。')}</p>`,
      (body) => {
        body.querySelectorAll('[data-ch]').forEach((b) => {
          b.onclick = () => {
            closeModal();
            startChallenge(b.dataset.ch);
          };
        });
      }
    );
  }

  const thumbCache = {};
  function sceneThumb(sc) {
    if (thumbCache[sc.key]) return thumbCache[sc.key];
    const tw = new PA.World(192, 108);
    PA.sim.bind(tw);
    try {
      sc.build(PA.scenes.api(tw));
    } finally {
      PA.sim.bind(world);
    }
    const c = document.createElement('canvas');
    c.width = tw.w;
    c.height = tw.h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(tw.w, tw.h);
    for (let i = 0; i < tw.n; i++) {
      const t = tw.type[i];
      const o = i * 4;
      if (!t) {
        const f = Math.floor(i / tw.w) / tw.h;
        img.data[o] = 9 + 14 * f; img.data[o + 1] = 12 + 10 * f; img.data[o + 2] = 26 + 14 * f;
      } else {
        const col = T.pal[(t << 5) | (tw.shade[i] & 31)];
        const a = T.alpha[t];
        img.data[o] = ((col >> 16) & 255) * a + 12 * (1 - a);
        img.data[o + 1] = ((col >> 8) & 255) * a + 15 * (1 - a);
        img.data[o + 2] = (col & 255) * a + 30 * (1 - a);
      }
      img.data[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return (thumbCache[sc.key] = c.toDataURL());
  }

  function scenesModal() {
    const cards = PA.scenes.list
      .map(
        (s) => `<button class="card" type="button" data-scene="${s.key}">
          <img class="mini" src="${sceneThumb(s)}" alt="">
          <span class="t">${tr(s.name)}</span><span class="d">${esc(tr(s.hint))}</span></button>`
      )
      .join('');
    openModal(tr('場景'),`<div class="cards">${cards}</div><p class="note">${tr('載入場景會取代目前的畫面，可以用 Ctrl+Z 復原。')}</p>`, (body) => {
      body.querySelectorAll('[data-scene]').forEach((b) => {
        b.onclick = () => {
          closeModal();
          loadScene(b.dataset.scene);
        };
      });
    });
  }

  // ───────────────────────── 存檔 ─────────────────────────

  function savesModal() {
    const meta = PA.saves.meta();
    const fmt = (ts) => new Date(ts).toLocaleString(PA.lang === 'en' ? 'en' : 'zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    const cards = meta
      .map(
        (m, k) => `<div class="card slot">
          ${m ? `<img class="mini" src="${m.thumb}" alt="${tr('存檔 {n} 的縮圖', { n: k + 1 })}">` : '<div class="mini"></div>'}
          <span class="t">${tr('存檔 {n}', { n: k + 1 })}</span>
          <span class="meta">${m ? `${fmt(m.time)} · ${m.w}×${m.h}` : tr('空的欄位')}</span>
          <div class="actions">
            <button class="ghost" type="button" data-act="save" data-k="${k}">${tr(m ? '覆寫' : '存到這裡')}</button>
            <button class="ghost" type="button" data-act="load" data-k="${k}" ${m ? '' : 'disabled'}>${tr('讀取')}</button>
            <button class="ghost" type="button" data-act="del" data-k="${k}" ${m ? '' : 'disabled'}>${tr('刪除')}</button>
          </div></div>`
      )
      .join('');
    openModal(
      tr('存檔'),
      `<div class="cards">${cards}</div>
       <div class="io-row">
         <button class="ghost" type="button" id="btnExport">${tr('匯出成檔案')}</button>
         <button class="ghost" type="button" id="btnImport">${tr('從檔案匯入')}</button>
       </div>
       <p class="note">${tr('存檔只保存在這個瀏覽器裡。想換電腦玩，就用「匯出成檔案」。')}</p>`,
      (body) => {
        body.querySelectorAll('[data-act]').forEach((b) => {
          b.onclick = async () => {
            const k = +b.dataset.k;
            try {
              if (b.dataset.act === 'save') {
                await PA.saves.save(k, world);
                toast(tr('已存到存檔 {n}', { n: k + 1 }));
                savesModal();
              } else if (b.dataset.act === 'load') {
                pushUndo();
                await PA.saves.load(k, world);
                closeModal();
                toast(tr('已讀取存檔 {n}', { n: k + 1 }));
              } else {
                PA.saves.remove(k);
                savesModal();
              }
            } catch (err) {
              toast(tr('失敗：{msg}', { msg: esc(err.message || err) }));
            }
          };
        });
        body.querySelector('#btnExport').onclick = async () => {
          try {
            const json = await PA.saves.exportJSON(world);
            await offerFile(`pixel-alchemy-${new Date().toISOString().slice(0, 10)}.json`, json);
          } catch (err) {
            toast(tr('匯出失敗：{msg}', { msg: esc(err.message || err) }));
          }
        };
        body.querySelector('#btnImport').onclick = () => $('fileInput').click();
      }
    );
  }

  function bindImport() {
    $('fileInput').addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!f) return;
      try {
        const bytes = new Uint8Array(await f.arrayBuffer());
        pushUndo();
        await PA.saves.importBytes(bytes, world);
        closeModal();
        toast(tr('已匯入「{name}」', { name: esc(f.name) }));
      } catch (err) {
        toast(tr('匯入失敗：{msg}', { msg: esc(err.message || err) }));
      }
    });
  }

  // ───────────────────────── 截圖、設定、說明 ─────────────────────────

  // 把檔案交給使用者：在 claude.ai 的 Artifact 裡走 downloads 能力（會先詢問），一般瀏覽器就用下載連結
  let downloadsNs;
  function downloadsCap() {
    if (downloadsNs === undefined) {
      downloadsNs = window.claude && typeof window.claude.use === 'function'
        ? window.claude.use('downloads').catch(() => null)
        : Promise.resolve(false);
    }
    return downloadsNs;
  }

  async function offerFile(filename, data) {
    const dl = await downloadsCap();
    if (dl) {
      try {
        await dl.save({ filename, data });
        toast(tr('已儲存「{name}」', { name: esc(filename) }));
      } catch (err) {
        const code = err && err.code;
        if (code === 'declined') return;
        if (code === 'rate_limited') toast(tr('上一個儲存視窗還開著，請稍後再試'));
        else toast(tr('這裡無法儲存檔案'));
      }
      return;
    }
    if (dl === null) {
      toast(tr('這個檢視模式不支援下載檔案'));
      return;
    }
    const blob = data instanceof Blob ? data : new Blob([data]);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  function shotModal() {
    const url = PA.render.screenshot();
    openModal(
      tr('截圖'),
      `<div class="shot"><img src="${url}" alt="${tr('目前畫面的截圖')}"></div>
       <div class="io-row"><button class="ghost" type="button" id="btnSaveShot">${tr('儲存 PNG')}</button></div>
       <p class="note">${tr('也可以在圖片上按右鍵另存。')}</p>`,
      (body) => {
        body.querySelector('#btnSaveShot').onclick = () => {
          const bin = atob(url.slice(url.indexOf(',') + 1));
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          offerFile(`pixel-alchemy-${Date.now()}.png`, new Blob([bytes], { type: 'image/png' }));
        };
      }
    );
  }

  function settingsModal() {
    const st = PA.settings;
    const resBtns = Object.entries(PA.RES)
      .map(([k, r]) => `<button type="button" data-res="${k}" class="${st.res === k ? 'on' : ''}">${tr(r.label)}</button>`)
      .join('');
    openModal(
      tr('設定'),
      `<div class="form-grid">
        <label>${tr('解析度')}</label><div class="seg small" id="resSeg">${resBtns}</div>
        <label>${tr('邊界')}</label><div class="seg small" id="edgeSeg">
          <button type="button" data-edge="wall" class="${st.edges === 'wall' ? 'on' : ''}">${tr('牆壁')}</button>
          <button type="button" data-edge="void" class="${st.edges === 'void' ? 'on' : ''}">${tr('掉出畫面')}</button></div>
        <label for="bloomRange">${tr('光暈強度')}</label><div class="slider"><input type="range" id="bloomRange" min="0.2" max="2" step="0.1" value="${st.bloom}"><span class="val" id="bloomVal">${st.bloom.toFixed(1)}</span></div>
        <label for="volRange">${tr('音量')}</label><div class="slider"><input type="range" id="volRange" min="0" max="1" step="0.05" value="${st.volume}"><span class="val" id="volVal">${Math.round(st.volume * 100)}%</span></div>
      </div>
      <p class="note">${tr(PA.render.kind === 'webgl' ? '繪圖引擎：WebGL（含多層光暈）。解析度越大越細緻，但也越吃效能。' : '繪圖引擎：Canvas 2D（瀏覽器不支援 WebGL，光暈已停用）。解析度越大越細緻，但也越吃效能。')}</p>`,
      (body) => {
        body.querySelector('#resSeg').onclick = (e) => {
          const b = e.target.closest('[data-res]');
          if (!b || b.dataset.res === st.res) return;
          st.res = b.dataset.res;
          PA.saveSettings();
          PA.main.setResolution(st.res);
          body.querySelectorAll('#resSeg button').forEach((x) => x.classList.toggle('on', x === b));
        };
        body.querySelector('#edgeSeg').onclick = (e) => {
          const b = e.target.closest('[data-edge]');
          if (!b) return;
          st.edges = b.dataset.edge;
          PA.saveSettings();
          body.querySelectorAll('#edgeSeg button').forEach((x) => x.classList.toggle('on', x === b));
        };
        const bl = body.querySelector('#bloomRange');
        bl.oninput = () => {
          st.bloom = +bl.value;
          body.querySelector('#bloomVal').textContent = st.bloom.toFixed(1);
          PA.saveSettings();
        };
        const vol = body.querySelector('#volRange');
        vol.oninput = () => {
          PA.audio.setVolume(+vol.value);
          body.querySelector('#volVal').textContent = Math.round(+vol.value * 100) + '%';
          PA.saveSettings();
        };
      }
    );
  }

  function helpModal() {
    openModal(
      tr('操作說明'),
      PA.lang === 'en' ? PA.HELP_EN : `<h4>滑鼠與觸控</h4>
      <div class="keys">
        <span><kbd>左鍵</kbd></span><span>使用目前的工具（預設是畫筆）</span>
        <span><kbd>右鍵</kbd></span><span>擦除</span>
        <span><kbd>中鍵</kbd></span><span>吸取畫面上的元素</span>
        <span><kbd>滾輪</kbd></span><span>調整筆刷大小</span>
      </div>
      <h4>鍵盤</h4>
      <div class="keys">
        <span><kbd>空白鍵</kbd></span><span>暫停／繼續</span>
        <span><kbd>.</kbd> <kbd>F</kbd></span><span>暫停並前進一幀</span>
        <span><kbd>1</kbd>–<kbd>0</kbd> <kbd>-</kbd> <kbd>I</kbd></span><span>切換工具</span>
        <span><kbd>[</kbd> <kbd>]</kbd></span><span>縮小／放大筆刷</span>
        <span><kbd>H</kbd> <kbd>B</kbd> <kbd>M</kbd></span><span>熱成像、光暈、音效</span>
        <span><kbd>Ctrl</kbd>+<kbd>Z</kbd></span><span>復原</span>
        <span><kbd>Delete</kbd></span><span>清空畫面（任務中則是重新開始）</span>
        <span><kbd>/</kbd></span><span>搜尋元素，按 Enter 選第一個結果</span>
      </div>
      <h4>實驗點子</h4>
      <ul class="recipes">
        <li><b>熔岩</b>倒進<b>水</b>裡：冷卻成石頭，冒出大量蒸氣</li>
        <li>用<b>閃電</b>劈<b>沙地</b>：留下玻璃狀的閃電熔岩管</li>
        <li><b>電池</b>接上<b>金屬</b>線，再接到<b>C4 炸藥</b></li>
        <li>讓<b>鹽水</b>通電產生<b>氫氣</b>，再點一把火</li>
        <li>在<b>泥土</b>上撒<b>種子</b>，等它長成大樹，然後放火</li>
        <li>把<b>硝化甘油</b>從高處倒下來</li>
        <li><b>鋁熱劑</b>放在<b>金屬</b>板上，用加熱工具點燃</li>
        <li>用<b>引力</b>工具把整池水吸到半空中再放開</li>
        <li>畫一圈<b>病毒</b>，再用<b>加熱</b>工具消毒</li>
        <li>在沙堆旁點一顆<b>黑洞</b>，看沙子繞成吸積盤</li>
        <li>把<b>螞蟻</b>放在<b>泥土</b>上，過一陣子就是一座螞蟻農場</li>
        <li>堆一根<b>蠟</b>柱，在頂端點<b>火</b>，就是一根蠟燭</li>
        <li>天空切到<b>日夜循環</b>：白天太陽曬乾湖水，水氣升空變成<b>雲</b>再下雨</li>
      </ul>`
    );
  }

  // ───────────────────────── 初始化 ─────────────────────────

  ui.setWorld = function (w) {
    world = w;
    undoStack.length = 0;
  };

  function syncLangButton() {
    const b = $('btnLang');
    b.textContent = PA.lang === 'en' ? '中文' : 'EN';
    b.title = PA.lang === 'en' ? '切換成中文' : 'Switch to English';
    b.lang = PA.lang === 'en' ? 'zh-Hant' : 'en';
  }

  // 切換語言：只重畫介面文字，不動畫布
  function refreshLang() {
    PA.applyStatic();
    syncLangButton();
    renderTools();
    markTool();
    renderElements();
    filterElements();
    renderInfo(state.el);
    setPaused(state.paused);
    updateDiscCount();
    PA.challenges.evaluate(); // 進行中的任務要重新產生進度文字
    renderHud(PA.challenges.active);
    lastStatus = 0;
  }

  ui.init = function (w) {
    world = w;
    PA.collectStatic();
    PA.applyStatic();
    syncLangButton();
    buildTools();
    buildElements();
    bindControls();
    bindPointer();
    bindImport();
    initDiscoveries();
    setTool('brush');
    setSize(state.size);
    selectElement(E.sand);
    if (!PA.store.get('welcomed', false)) {
      $('welcome').hidden = false;
      $('welcomeGo').onclick = () => {
        $('welcome').hidden = true;
        PA.store.set('welcomed', true);
        PA.audio.init();
      };
    }
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) PA.fx.noShake = true;
  };
})(window.PA);
