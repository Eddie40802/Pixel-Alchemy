'use strict';
// 像素煉金術 — 共用工具與全域命名空間
(function () {
  const PA = (window.PA = {});

  // xorshift32：比 Math.random 更快，而且模擬迴圈會大量呼叫
  let seed = (Math.random() * 0xffffffff) >>> 0 || 0x2545f491;
  PA.rand = function () {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) * 2.3283064365386963e-10;
  };

  PA.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  PA.lerp = (a, b, t) => a + (b - a) * t;

  PA.hex = function (hex) {
    const h = hex.replace('#', '');
    const v = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  };

  PA.hsl = function (h, s, l) {
    // h: 0..1, s/l: 0..1 → [r,g,b] 0..255
    const k = (n) => (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
  };

  // localStorage 在私密視窗或沙盒中可能丟例外
  PA.store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem('pxa:' + key);
        return v == null ? fallback : JSON.parse(v);
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem('pxa:' + key, JSON.stringify(value));
        return true;
      } catch (e) {
        return false;
      }
    },
    remove(key) {
      try {
        localStorage.removeItem('pxa:' + key);
      } catch (e) {}
    },
  };

  // 極簡事件匯流排
  const listeners = {};
  PA.on = (name, fn) => (listeners[name] = listeners[name] || []).push(fn);
  PA.emit = (name, payload) => (listeners[name] || []).forEach((fn) => fn(payload));

  PA.settings = Object.assign(
    {
      ambient: 20, // 環境溫度 °C
      edges: 'wall', // 'wall' | 'void'
      bloom: 1,
      volume: 0.6,
      res: 'M',
      weather: 'clear', // 'clear' | 'rain' | 'snow' | 'storm'
      sky: 'night', // 'night' | 'day' | 'cycle'
    },
    PA.store.get('settings', {})
  );
  PA.saveSettings = () => PA.store.set('settings', PA.settings);

  PA.RES = {
    S: { w: 256, h: 144, label: '小 256×144' },
    M: { w: 384, h: 216, label: '中 384×216' },
    L: { w: 512, h: 288, label: '大 512×288' },
  };

  // 圖鑑：已發現的反應（UI 會載入存檔並監聽 discover 事件）
  PA.found = {};
  PA.discover = function (key) {
    if (PA.found[key]) return;
    PA.found[key] = true;
    PA.emit('discover', key);
  };

  // 8 鄰居方向表
  PA.DX8 = [-1, 0, 1, -1, 1, -1, 0, 1];
  PA.DY8 = [-1, -1, -1, 0, 0, 1, 1, 1];
})();
