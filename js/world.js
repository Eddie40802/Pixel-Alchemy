'use strict';
// 世界格子：以「結構陣列」方式儲存每個格子的狀態
(function (PA) {
  function World(w, h) {
    const n = w * h;
    this.w = w;
    this.h = h;
    this.n = n;
    this.type = new Uint8Array(n); // 元素 id
    this.temp = new Float32Array(n).fill(PA.settings.ambient); // 溫度 °C
    this.life = new Int16Array(n); // 壽命／燃燒時間／潛熱累積／硬化計時
    this.data = new Uint8Array(n); // 額外資料：複製目標、病毒宿主、煙火色相、生長類型…
    this.shade = new Uint8Array(n); // 顏色變化
    this.vel = new Float32Array(n); // 下落速度（格／幀）
    this.flags = new Uint8Array(n); // bit0 = 燃燒中
    this.charge = new Uint8Array(n); // 電荷狀態（波前 → 尾巴 → 0）
    this.eclock = new Uint8Array(n);
    this.clock = new Uint8Array(n); // 本幀是否已更新
    this.dir = new Int8Array(n); // 液體流向、魚的游向、樹枝方向
    for (let i = 0; i < n; i++) this.shade[i] = (Math.random() * 256) | 0;
  }

  World.prototype.snapshot = function () {
    return {
      w: this.w,
      h: this.h,
      type: this.type.slice(),
      temp: this.temp.slice(),
      life: this.life.slice(),
      data: this.data.slice(),
      shade: this.shade.slice(),
      flags: this.flags.slice(),
      dir: this.dir.slice(),
    };
  };

  World.prototype.restore = function (s) {
    if (s.w !== this.w || s.h !== this.h) return false;
    this.type.set(s.type);
    this.temp.set(s.temp);
    this.life.set(s.life);
    this.data.set(s.data);
    this.shade.set(s.shade);
    this.flags.set(s.flags);
    this.dir.set(s.dir);
    this.vel.fill(0);
    this.charge.fill(0);
    return true;
  };

  World.prototype.clear = function () {
    this.type.fill(0);
    this.temp.fill(PA.settings.ambient);
    this.life.fill(0);
    this.data.fill(0);
    this.flags.fill(0);
    this.vel.fill(0);
    this.charge.fill(0);
    this.dir.fill(0);
  };

  // 以最近鄰取樣把另一個世界的內容縮放到這裡（切換解析度時使用）
  World.prototype.resampleFrom = function (o) {
    for (let y = 0; y < this.h; y++) {
      const sy = Math.min(o.h - 1, Math.floor((y / this.h) * o.h));
      for (let x = 0; x < this.w; x++) {
        const sx = Math.min(o.w - 1, Math.floor((x / this.w) * o.w));
        const i = y * this.w + x;
        const j = sy * o.w + sx;
        this.type[i] = o.type[j];
        this.temp[i] = o.temp[j];
        this.life[i] = o.life[j];
        this.data[i] = o.data[j];
        this.flags[i] = o.flags[j];
        this.dir[i] = o.dir[j];
      }
    }
  };

  PA.World = World;
})(window.PA);
