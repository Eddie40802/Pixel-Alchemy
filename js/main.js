'use strict';
// 主迴圈：固定 60 步／秒的模擬，加上每個顯示幀的繪製
(function (PA) {
  const main = (PA.main = {});
  const STEP = 1000 / 60;
  let world = null;
  let last = performance.now();
  let acc = 0;
  let fps = 60;
  let simMs = 0;

  function makeWorld(key) {
    const r = PA.RES[key] || PA.RES.M;
    return new PA.World(r.w, r.h);
  }

  function attach(w) {
    world = w;
    PA.world = w;
    PA.sim.bind(w);
    PA.fx.bind(w);
  }

  main.setResolution = function (key) {
    const nw = makeWorld(key);
    nw.resampleFrom(world);
    attach(nw);
    PA.render.resize(nw.w, nw.h);
    PA.ui.setWorld(nw);
    PA.ui.fit();
  };

  function simStep() {
    PA.ui.tickInput();
    const t0 = performance.now();
    PA.sim.step();
    PA.env.step();
    PA.challenges.tick();
    PA.fx.update();
    simMs = simMs * 0.9 + (performance.now() - t0) * 0.1;
    PA.audio.ambient(PA.sim.stats);
  }

  function loop(now) {
    const dt = Math.min(100, Math.max(0, now - last));
    last = now;
    if (dt > 0) fps = fps * 0.94 + (1000 / dt) * 0.06;
    const st = PA.state;
    if (!st.paused) {
      acc += dt * st.speed;
      let n = 0;
      while (acc >= STEP && n < 4) {
        simStep();
        acc -= STEP;
        n++;
      }
      if (n === 4) acc = 0; // 電腦跟不上時寧可變慢，也不要越積越多
    } else if (st.stepOnce) {
      st.stepOnce = false;
      simStep();
    } else if (PA.ui.ptr.down) {
      PA.ui.tickInput(); // 暫停時也能畫
    }
    PA.render.frame(world, { heatView: st.heatView, bloom: st.bloom ? PA.settings.bloom : 0 });
    PA.fx.decay();
    PA.ui.drawOverlay();
    PA.ui.updateStatus(fps, simMs);
    requestAnimationFrame(loop);
  }

  function boot() {
    attach(makeWorld(PA.settings.res));
    PA.env.refresh();
    PA.render.init(document.getElementById('view'), world.w, world.h);
    PA.ui.init(world);
    PA.ui.fit();
    if (window.ResizeObserver) new ResizeObserver(() => PA.ui.fit()).observe(document.getElementById('viewport'));
    window.addEventListener('resize', () => PA.ui.fit());
    PA.ui.loadScene(PA.store.get('scene', 'valley'), true);
    requestAnimationFrame((t) => {
      last = t;
      requestAnimationFrame(loop);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window.PA);
