'use strict';
// 程序化音效：全部用 WebAudio 即時合成，不需要任何音檔
(function (PA) {
  let ctx = null;
  let master = null;
  let noise = null;
  let enabled = PA.store.get('sound', true);
  const last = {};

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 6;
    master = ctx.createGain();
    master.gain.value = PA.settings.volume;
    master.connect(comp);
    comp.connect(ctx.destination);
    // 4 秒白噪音
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function ready() {
    if (!enabled || !ctx) return false;
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }

  // 節流：同一種聲音在 ms 內只響一次
  function gate(name, ms) {
    const now = performance.now();
    if (last[name] && now - last[name] < ms) return false;
    last[name] = now;
    return true;
  }

  function noiseSrc(dur) {
    const s = ctx.createBufferSource();
    s.buffer = noise;
    s.loop = dur > 2.9;
    const off = Math.random();
    if (s.loop) s.start(ctx.currentTime, off);
    else s.start(ctx.currentTime, off, Math.min(dur, 4 - off));
    return s;
  }

  function env(g, t0, attack, peak, decay) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
  }

  const audio = (PA.audio = {
    init,
    get enabled() {
      return enabled;
    },
    setEnabled(v) {
      enabled = v;
      PA.store.set('sound', v);
      if (v) {
        init();
        ready();
      }
    },
    setVolume(v) {
      PA.settings.volume = v;
      if (master) master.gain.value = v;
    },

    boom(size) {
      if (!ready() || !gate('boom', 70)) return;
      const t = ctx.currentTime;
      const amp = Math.min(1, 0.25 + size / 40);
      const src = noiseSrc(1.6);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, t);
      lp.frequency.exponentialRampToValueAtTime(70, t + 0.9);
      const g = ctx.createGain();
      env(g, t, 0.006, amp, 0.6 + size / 40);
      src.connect(lp).connect(g).connect(master);
      src.stop(t + 2);
      // 低頻悶響
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(70, t);
      o.frequency.exponentialRampToValueAtTime(28, t + 0.5);
      const og = ctx.createGain();
      env(og, t, 0.005, amp * 0.9, 0.5);
      o.connect(og).connect(master);
      o.start(t);
      o.stop(t + 0.7);
    },

    thunder() {
      if (!ready() || !gate('thunder', 250)) return;
      const t = ctx.currentTime;
      // 霹靂
      const c = noiseSrc(0.3);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1800;
      const cg = ctx.createGain();
      env(cg, t, 0.002, 0.7, 0.18);
      c.connect(hp).connect(cg).connect(master);
      c.stop(t + 0.4);
      // 隆隆
      const r = noiseSrc(3);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(260, t);
      lp.frequency.linearRampToValueAtTime(90, t + 2.5);
      const rg = ctx.createGain();
      rg.gain.setValueAtTime(0.0001, t);
      rg.gain.exponentialRampToValueAtTime(0.9, t + 0.12);
      for (let k = 1; k < 7; k++) rg.gain.linearRampToValueAtTime(0.3 + Math.random() * 0.6, t + 0.12 + k * 0.3);
      rg.gain.exponentialRampToValueAtTime(0.0001, t + 3);
      r.connect(lp).connect(rg).connect(master);
      r.stop(t + 3.1);
    },

    sizzle() {
      if (!ready() || !gate('sizzle', 140)) return;
      const t = ctx.currentTime;
      const s = noiseSrc(0.4);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 3800 + Math.random() * 1500;
      bp.Q.value = 0.8;
      const g = ctx.createGain();
      env(g, t, 0.02, 0.12, 0.3);
      s.connect(bp).connect(g).connect(master);
      s.stop(t + 0.5);
    },

    crackle(intensity) {
      if (!ready() || intensity <= 0) return;
      const n = Math.min(3, Math.random() * intensity * 3) | 0;
      for (let k = 0; k < n; k++) {
        const t = ctx.currentTime + Math.random() * 0.05;
        const s = noiseSrc(0.05);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1200 + Math.random() * 2500;
        const g = ctx.createGain();
        env(g, t, 0.001, 0.04 + Math.random() * 0.1 * Math.min(1, intensity), 0.02 + Math.random() * 0.03);
        s.connect(hp).connect(g).connect(master);
        s.stop(t + 0.08);
      }
    },

    whoomp(n) {
      if (!ready() || !gate('whoomp', 160)) return;
      const t = ctx.currentTime;
      const s = noiseSrc(1);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(200, t);
      lp.frequency.exponentialRampToValueAtTime(900, t + 0.15);
      lp.frequency.exponentialRampToValueAtTime(120, t + 0.7);
      const g = ctx.createGain();
      env(g, t, 0.05, Math.min(0.8, 0.2 + n / 60), 0.6);
      s.connect(lp).connect(g).connect(master);
      s.stop(t + 1);
    },

    zap() {
      if (!ready() || !gate('zap', 110)) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(110 + Math.random() * 40, t);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1600;
      bp.Q.value = 2;
      const g = ctx.createGain();
      env(g, t, 0.003, 0.05, 0.07);
      o.connect(bp).connect(g).connect(master);
      o.start(t);
      o.stop(t + 0.1);
    },

    whistle() {
      if (!ready() || !gate('whistle', 90)) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      o.type = 'sine';
      const f0 = 700 + Math.random() * 300;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f0 * 2.6, t + 0.9);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.035, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + 1.05);
    },

    pop() {
      if (!ready() || !gate('pop', 60)) return;
      const t = ctx.currentTime;
      const s = noiseSrc(0.8);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2200, t);
      lp.frequency.exponentialRampToValueAtTime(200, t + 0.5);
      const g = ctx.createGain();
      env(g, t, 0.004, 0.5, 0.55);
      s.connect(lp).connect(g).connect(master);
      s.stop(t + 0.8);
      // 劈啪的閃光
      for (let k = 0; k < 10; k++) {
        const tt = t + 0.25 + Math.random() * 0.9;
        const c = noiseSrc(0.04);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 3000;
        const cg = ctx.createGain();
        env(cg, tt, 0.001, 0.06, 0.02);
        c.connect(hp).connect(cg).connect(master);
        c.stop(tt + 0.06);
      }
    },

    chime() {
      if (!ready()) return;
      const t = ctx.currentTime;
      [1046.5, 1568, 2093].forEach((f, k) => {
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.value = f;
        const g = ctx.createGain();
        env(g, t + k * 0.07, 0.005, 0.07, 0.6);
        o.connect(g).connect(master);
        o.start(t + k * 0.07);
        o.stop(t + k * 0.07 + 0.7);
      });
    },

    tick() {
      if (!ready() || !gate('tick', 30)) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      o.type = 'square';
      o.frequency.value = 1800;
      const g = ctx.createGain();
      env(g, t, 0.001, 0.025, 0.03);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + 0.05);
    },

    // 每幀依模擬狀態播放環境音
    ambient(stats) {
      if (!enabled || !ctx) return;
      if (stats.fire + stats.burning > 0) audio.crackle((stats.fire + stats.burning) / 250);
      if (stats.sizzle > 0) audio.sizzle();
      if (stats.h2 > 0) audio.whoomp(stats.h2);
      if (stats.elec > 0 && Math.random() < 0.3) audio.zap();
    },
  });
})(window.PA);
