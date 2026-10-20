'use strict';
// 模擬引擎：移動、溫度、相變、燃燒、電流、爆炸、閃電、植物生長
(function (PA) {
  const { S, ACT, T, E, NT } = PA;
  const rand = PA.rand;
  const DX8 = PA.DX8;
  const DY8 = PA.DY8;
  const BURN = 1;
  const HEAD = 4; // 電流波前；之後 3、2、1 是不反應期，回到 0 才能再次導電
  const GRAV = 0.22;
  const MAXV = 7;

  const EMPTY = 0;
  const SAND = E.sand, DIRT = E.dirt, GRAVEL = E.gravel, SNOW = E.snow, SALT = E.salt;
  const GUNPOWDER = E.gunpowder, THERMITE = E.thermite, ASH = E.ash, EMBER = E.ember, FIREWORK = E.firework;
  const WATER = E.water, SALTWATER = E.saltwater, OIL = E.oil, LAVA = E.lava, ACID = E.acid;
  const LN2 = E.ln2, MOLTEN = E.moltenmetal, NITRO = E.nitro, CONCRETE = E.concrete;
  const STEAM = E.steam, SMOKE = E.smoke, HYDROGEN = E.hydrogen, COLDVAPOR = E.coldvapor;
  const WALL = E.wall, STONE = E.stone, METAL = E.metal, WOOD = E.wood, GLASS = E.glass, ICE = E.ice, FUSE = E.fuse;
  const FIRE = E.fire, SPARK = E.spark, LIGHTNING = E.lightning, BATTERY = E.battery, HEATER = E.heater, COOLER = E.cooler;
  const SEED = E.seed, PLANT = E.plant, LEAF = E.leaf, FISH = E.fish, FIREFLY = E.firefly, VIRUS = E.virus, GROW = E.grow;
  const CLONE = E.clone, VOID = E.void;
  const MERCURY = E.mercury, MOLTENWAX = E.moltenwax, CLOUD = E.cloud, WAX = E.wax, ANT = E.ant, BLACKHOLE = E.blackhole;
  const HOLE_R = 30; // 黑洞的引力範圍
  const DIGGABLE = new Uint8Array(NT); // 螞蟻挖得動的東西
  [DIRT, SAND, SNOW, ASH].forEach((t) => (DIGGABLE[t] = 1));

  const ST = T.state, DEN = T.density, COND = T.cond, ICAP = T.invCap, CD = T.canDisp, TEMP0 = T.temp0;
  const SLIDE = T.slide, DISP = T.disperse, VISC = T.visc, RISE = T.rise, SINK = T.sink;
  const HIT = T.hiT, HIACT = T.hiAct, HIINTO = T.hiInto, HICH = T.hiChance, HILAT = T.hiLatent;
  const LOT = T.loT, LOACT = T.loAct, LOINTO = T.loInto, LOCH = T.loChance, LOLAT = T.loLatent;
  const FLAM = T.flam, BURNT = T.burnT, BMIN = T.burnMin, BMAX = T.burnMax, BINTO = T.burnInto, NOEXT = T.noExt, FLAME = T.flame;
  const BLAST = T.blast, ACIDRES = T.acid, CONDE = T.conductive, INDES = T.indestructible, DEBRIS = T.debris;
  const LMIN = T.lifeMin, LMAX = T.lifeMax, DETR = T.detR, DETP = T.detP;

  let w = 0, h = 0, n = 0;
  let type, temp, life, data, shade, vel, flags, charge, eclock, clock, dir;
  let tick = 1, etick = 1, frame = 0;
  let voidEdges = false;
  let windDir = 1; // 雲飄的方向

  const stats = { fire: 0, burning: 0, explosions: 0, elec: 0, h2: 0, sizzle: 0, eaten: 0 };
  // 累計計數（任務模式用，切換場景時歸零）
  const totals = { rockets: 0, trees: 0, explosions: 0, eaten: 0, lightning: 0 };
  // 本幀所有黑洞的位置（給粒子系統計算引力）
  const holes = [];

  function bind(world) {
    w = world.w; h = world.h; n = world.n;
    type = world.type; temp = world.temp; life = world.life; data = world.data; shade = world.shade;
    vel = world.vel; flags = world.flags; charge = world.charge; eclock = world.eclock; clock = world.clock; dir = world.dir;
  }

  function discover(k) {
    if (!PA.found[k]) PA.discover(k);
  }

  // ───────────────────────── 基本操作 ─────────────────────────

  function swap(i, j) {
    let a = type[i]; type[i] = type[j]; type[j] = a;
    let f = temp[i]; temp[i] = temp[j]; temp[j] = f;
    a = life[i]; life[i] = life[j]; life[j] = a;
    a = data[i]; data[i] = data[j]; data[j] = a;
    a = shade[i]; shade[i] = shade[j]; shade[j] = a;
    f = vel[i]; vel[i] = vel[j]; vel[j] = f;
    a = flags[i]; flags[i] = flags[j]; flags[j] = a;
    a = charge[i]; charge[i] = charge[j]; charge[j] = a;
    a = dir[i]; dir[i] = dir[j]; dir[j] = a;
    clock[i] = tick;
    clock[j] = tick;
  }

  function initLife(el) {
    const lm = LMIN[el];
    return lm ? lm + ((rand() * (LMAX[el] - lm + 1)) | 0) : 0;
  }

  function create(i, el) {
    type[i] = el;
    const t0 = TEMP0[el];
    temp[i] = t0 === t0 ? t0 : PA.settings.ambient;
    life[i] = initLife(el);
    data[i] = 0;
    flags[i] = 0;
    charge[i] = 0;
    vel[i] = 0;
    dir[i] = rand() < 0.5 ? -1 : 1;
    shade[i] = (rand() * 256) | 0;
    if (el === FIREWORK) data[i] = (rand() * 256) | 0;
    else if (el === FIREFLY) data[i] = (rand() * 8) | 0;
  }

  // 變成另一種元素，但保留溫度與顏色變化
  function transmute(i, el) {
    type[i] = el;
    life[i] = initLife(el);
    data[i] = el === FIREWORK ? (rand() * 256) | 0 : 0;
    flags[i] = 0;
    if (!CONDE[el]) charge[i] = 0;
  }

  function setEmpty(i) {
    type[i] = EMPTY;
    life[i] = 0;
    data[i] = 0;
    flags[i] = 0;
    charge[i] = 0;
    vel[i] = 0;
  }

  // 從粒子系統落回格子
  function place(i, el, tmp, sh, burning, vy) {
    type[i] = el;
    temp[i] = tmp;
    shade[i] = sh;
    life[i] = initLife(el);
    data[i] = el === FIREWORK ? (rand() * 256) | 0 : 0;
    flags[i] = 0;
    charge[i] = 0;
    vel[i] = vy > 0 ? Math.min(vy, MAXV) : 0;
    dir[i] = rand() < 0.5 ? -1 : 1;
    clock[i] = tick;
    if (burning && FLAM[el] > 0) {
      flags[i] = BURN;
      life[i] = BMIN[el] + ((rand() * (BMAX[el] - BMIN[el] + 1)) | 0);
    }
  }

  // 隨機進位：life 是整數陣列，0.6° 這種小數要用機率累積，不然永遠存不起來
  function roundRand(v) {
    const f = Math.floor(v);
    return rand() < v - f ? f + 1 : f;
  }

  function rnb(x, y) {
    const k = (rand() * 8) | 0;
    const nx = x + DX8[k], ny = y + DY8[k];
    if (nx < 0 || ny < 0 || nx >= w || ny >= h) return -1;
    return ny * w + nx;
  }

  function nearType(x, y, el) {
    for (let k = 0; k < 8; k++) {
      const nx = x + DX8[k], ny = y + DY8[k];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (type[ny * w + nx] === el) return true;
    }
    return false;
  }

  function ignite(j) {
    const tj = type[j];
    const act = HIACT[tj];
    if (act === ACT.DETONATE || (act === ACT.CUSTOM && FLAM[tj] > 0)) {
      if (temp[j] < HIT[tj] + 250) temp[j] = HIT[tj] + 250; // 留足餘裕，免得熱傳導先把它冷回燃點以下
      return;
    }
    if (FLAM[tj] === 0 || flags[j] & BURN) return;
    // 蠟只有上面露出來的那一格會燒，蠟燭才會從頂端一層層慢慢燒短
    if (tj === WAX && j >= w) {
      const up = type[j - w];
      if (up !== EMPTY && up !== FIRE && ST[up] !== S.GAS) return;
    }
    flags[j] |= BURN;
    life[j] = BMIN[tj] + ((rand() * (BMAX[tj] - BMIN[tj] + 1)) | 0);
    if (temp[j] < HIT[tj]) temp[j] = HIT[tj] + 10;
    if (tj === FUSE) discover('fuse');
    else if (tj === THERMITE) discover('thermite');
  }

  // ───────────────────────── 移動 ─────────────────────────

  function powder(i, x, y, t) {
    const base = t * NT;
    // 浮力：比上方液體輕就往上浮
    if (y > 0) {
      const u = i - w, tu = type[u];
      if (ST[tu] === S.LIQUID && DEN[tu] > DEN[t] && rand() < 0.25) {
        swap(i, u);
        return u;
      }
    }
    if (y === h - 1) {
      if (voidEdges) { setEmpty(i); return -1; }
      vel[i] = 0;
      return i;
    }
    let v = vel[i] + GRAV;
    if (v > MAXV) v = MAXV;
    const steps = 1 + (v | 0);
    let cur = i, cy = y;
    for (let s = 0; s < steps; s++) {
      if (cy === h - 1) {
        if (voidEdges) { setEmpty(cur); return -1; }
        break;
      }
      const b = cur + w, tb = type[b];
      if (CD[base + tb] !== 1) break;
      if (ST[tb] === S.LIQUID) {
        // 在液體中下沉得比較慢
        if (rand() < 0.5) { swap(cur, b); cur = b; cy++; }
        v = 1;
        break;
      }
      swap(cur, b);
      cur = b;
      cy++;
    }
    if (cur !== i) { vel[cur] = v; return cur; }
    vel[i] = 0;
    if (rand() >= SLIDE[t]) return i;
    const d = rand() < 0.5 ? -1 : 1;
    let nx = x + d;
    if (nx >= 0 && nx < w) {
      const j = i + w + d;
      if (CD[base + type[j]] === 1) { swap(i, j); return j; }
    }
    nx = x - d;
    if (nx >= 0 && nx < w) {
      const j = i + w - d;
      if (CD[base + type[j]] === 1) { swap(i, j); return j; }
    }
    return i;
  }

  function liquid(i, x, y, t) {
    const base = t * NT;
    if (y === h - 1) {
      if (voidEdges) { setEmpty(i); return -1; }
    } else {
      let v = vel[i] + GRAV;
      if (v > MAXV) v = MAXV;
      const steps = 1 + (v | 0);
      let cur = i, cy = y;
      for (let s = 0; s < steps; s++) {
        if (cy === h - 1) {
          if (voidEdges) { setEmpty(cur); return -1; }
          break;
        }
        const b = cur + w;
        if (CD[base + type[b]] !== 1) break;
        swap(cur, b);
        cur = b;
        cy++;
      }
      if (cur !== i) { vel[cur] = v; return cur; }
      vel[i] = 0;
      const d0 = dir[i] || (rand() < 0.5 ? -1 : 1);
      for (let k = 0; k < 2; k++) {
        const dx = k === 0 ? d0 : -d0;
        const nx = x + dx;
        if (nx < 0 || nx >= w) continue;
        const j = i + w + dx;
        if (CD[base + type[j]] === 1) {
          swap(i, j);
          dir[j] = dx;
          return j;
        }
      }
    }
    // 水平擴散
    if (VISC[t] > 0 && rand() < VISC[t]) return i;
    let d = dir[i] || (rand() < 0.5 ? -1 : 1);
    // 偏好的方向走不通，就看看另一邊
    const fx = x + d;
    if (fx < 0 || fx >= w || CD[base + type[i + d]] !== 1) {
      const bx = x - d;
      if (bx >= 0 && bx < w && CD[base + type[i - d]] === 1) d = -d;
    }
    const range = DISP[t];
    let cur = i, cx = x;
    for (let s = 0; s < range; s++) {
      const nx = cx + d;
      if (nx < 0 || nx >= w) break;
      const j = cur + d;
      if (CD[base + type[j]] !== 1) break;
      swap(cur, j);
      cur = j;
      cx = nx;
      if (y < h - 1 && CD[base + type[cur + w]] === 1) break; // 下面空了，下一幀往下流
    }
    if (cur === i) {
      // 只有撞到牆（或別的東西）才轉向；被同種液體擋住就保持方向，整條河才會往同一邊流
      const nx = x + d;
      if (nx < 0 || nx >= w || type[i + d] !== t) dir[i] = -d;
      return i;
    }
    dir[cur] = d;
    return cur;
  }

  function gas(i, x, y, t) {
    const r = rand();
    const up = RISE[t], dn = SINK[t];
    const dy = r < up ? -1 : r < up + dn ? 1 : 0;
    const dx = dy === 0 ? (rand() < 0.5 ? -1 : 1) : ((rand() * 3) | 0) - 1;
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || nx >= w || ny < 0 || ny >= h) {
      if (voidEdges && rand() < 0.2) { setEmpty(i); return -1; }
      return i;
    }
    const j = ny * w + nx, tj = type[j];
    if (tj === EMPTY) { swap(i, j); return j; }
    const sj = ST[tj];
    // 氣泡：穿過上方的液體或粉末
    if (dy === -1 && (sj === S.LIQUID || sj === S.POWDER) && tj !== FISH && rand() < 0.5) { swap(i, j); return j; }
    if (sj === S.GAS && tj !== t && ((dy === -1 && DEN[t] < DEN[tj]) || (dy === 1 && DEN[t] > DEN[tj]))) {
      swap(i, j);
      return j;
    }
    return i;
  }

  // ───────────────────────── 相變 ─────────────────────────

  function high(i, x, y, t, tc) {
    switch (HIACT[t]) {
      case ACT.TRANSFORM: {
        if (flags[i] & BURN) return false; // 正在燃燒的蠟不會先融化，會慢慢燒完
        const L = HILAT[t];
        if (L > 0) {
          // 潛熱：先累積超出的熱量，累積夠了才真正相變
          const acc = life[i] + roundRand(tc - HIT[t]);
          temp[i] = HIT[t];
          if (acc < L) { life[i] = acc > 30000 ? 30000 : acc; return false; }
        }
        if (rand() >= HICH[t]) return false;
        const into = HIINTO[t];
        transmute(i, into);
        afterTransform(i, x, y, t, into);
        return true;
      }
      case ACT.IGNITE:
        if (!(flags[i] & BURN)) ignite(i);
        return false;
      case ACT.DETONATE:
        detonate(i, x, y, t);
        return true;
      case ACT.CUSTOM:
        return customHigh(i, x, y, t);
    }
    return false;
  }

  function low(i, x, y, t, tc) {
    if (LOACT[t] === ACT.CUSTOM) return customLow(i, x, y, t);
    const L = LOLAT[t];
    if (L > 0) {
      const acc = life[i] + roundRand(LOT[t] - tc);
      temp[i] = LOT[t];
      if (acc < L) { life[i] = acc > 30000 ? 30000 : acc; return false; }
    }
    if (rand() >= LOCH[t]) return false;
    const into = LOINTO[t];
    transmute(i, into);
    afterTransform(i, x, y, t, into);
    return true;
  }

  function afterTransform(i, x, y, from, to) {
    switch (from) {
      case WATER:
        if (to === STEAM) discover('steam');
        else if (to === ICE) {
          discover('ice');
          if (nearType(x, y, LN2) || nearType(x, y, COLDVAPOR)) discover('ln2_freeze');
        }
        break;
      case SALTWATER:
        if (to === STEAM && rand() < 0.35) {
          transmute(i, SALT);
          discover('evaporate_salt');
        }
        break;
      case STEAM:
        // 升到高空才冷卻的蒸氣凝結成雲
        if (y < h * 0.3 && rand() < 0.6) {
          transmute(i, CLOUD);
          temp[i] = PA.settings.ambient;
          discover('water_cycle');
          break;
        }
        // 雨滴在空中早就散熱了，不然落進湖裡會把魚燙熟
        if (temp[i] > 35) temp[i] = 25 + rand() * 10;
        discover('rain');
        break;
      case LAVA: discover('obsidian'); break;
      case STONE: case GRAVEL: discover('stone_melt'); break;
      case SAND: discover('glass'); break;
      case METAL: discover('melt_metal'); break;
      case LN2: temp[i] = -190; break;
    }
  }

  function customHigh(i, x, y, t) {
    if (t === FIREWORK) {
      const hue = data[i];
      setEmpty(i);
      PA.fx.rocket(x + 0.5, y + 0.5, hue);
      totals.rockets++;
      return true;
    }
    if (t === HYDROGEN) {
      stats.h2++;
      if (rand() < 0.3) { transmute(i, STEAM); temp[i] = 300; }
      else { transmute(i, FIRE); life[i] = 4 + ((rand() * 8) | 0); temp[i] = 1600; }
      // 氫氣和空氣混合後很稀薄，火焰要能跳過小空隙才會一路燒過去
      for (let dy = -2; dy <= 2; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          const j = ny * w + nx;
          if (type[j] === HYDROGEN && temp[j] < 900) temp[j] = 900;
        }
      }
      discover('hydrogen_burn');
      return true;
    }
    if (t === VIRUS) { cure(i); return true; }
    if (t === FISH) { transmute(i, ASH); discover('cooked'); return true; }
    return false;
  }

  function customLow(i, x, y, t) {
    if (t === VIRUS) { cure(i); return true; }
    return false;
  }

  function cure(i) {
    const host = data[i];
    if (host && host !== VIRUS) {
      type[i] = host;
      data[i] = host === FIREWORK ? (rand() * 256) | 0 : 0;
      life[i] = 0;
    } else setEmpty(i);
    discover('cure');
  }

  function detonate(i, x, y, t) {
    transmute(i, FIRE);
    temp[i] = 2200;
    explode(x, y, DETR[t], DETP[t]);
  }

  // ───────────────────────── 燃燒 ─────────────────────────

  function burn(i, x, y, t) {
    stats.burning++;
    if (t === WAX || t === MOLTENWAX) discover('candle');
    const bt = BURNT[t];
    if (temp[i] < bt) temp[i] = bt;
    if (y > 0 && rand() < FLAME[t]) {
      const nx = x + ((rand() * 3) | 0) - 1;
      if (nx >= 0 && nx < w) {
        const k = i - w + (nx - x);
        if (type[k] === EMPTY) { create(k, FIRE); clock[k] = tick; }
      }
    }
    const j = rnb(x, y);
    if (j >= 0) {
      const tj = type[j];
      if ((tj === WATER || tj === SALTWATER) && !NOEXT[t]) {
        flags[i] &= ~BURN;
        temp[i] = 60;
        transmute(j, STEAM);
        temp[j] = 105;
        stats.sizzle++;
        return false;
      }
      if (FLAM[tj] > 0 && rand() < FLAM[tj] * 2) ignite(j);
    }
    if (--life[i] <= 0) {
      const into = BINTO[t];
      if (into === EMPTY) {
        if (rand() < 0.25 && t !== WAX) transmute(i, SMOKE);
        else setEmpty(i);
        // 蠟燭：這一格燒完，火焰像燭芯一樣交棒給下方最近的蠟或蠟油，才不會整根熄掉
        if (t === WAX || t === MOLTENWAX) {
          for (let dy = 1; dy <= 3 && y + dy < h; dy++) {
            const j = i + dy * w, tj = type[j];
            if (tj !== WAX && tj !== MOLTENWAX) {
              if (tj !== EMPTY) break;
              continue;
            }
            if (!(flags[j] & BURN)) {
              flags[j] |= BURN;
              life[j] = BMIN[tj] + ((rand() * (BMAX[tj] - BMIN[tj] + 1)) | 0);
            }
            break;
          }
        }
      } else {
        transmute(i, into);
        if (t === WOOD) discover('ember');
      }
      return true;
    }
    return false;
  }

  // ───────────────────────── 元素行為 ─────────────────────────

  function update(i, x, y, t) {
    const tc = temp[i];
    if (tc > HIT[t]) {
      if (high(i, x, y, t, tc)) return;
    } else if (tc < LOT[t]) {
      if (low(i, x, y, t, tc)) return;
    } else if (life[i] !== 0 && (HILAT[t] > 0 || LOLAT[t] > 0)) {
      life[i] = (life[i] * 0.92) | 0;
    }
    if (flags[i] & BURN) {
      if (burn(i, x, y, t)) return;
    }

    switch (t) {
      case DIRT: dirt(i, x, y); return;
      case SAND: case GRAVEL: case SNOW: case GUNPOWDER: case THERMITE: case ASH: case FIREWORK:
        powder(i, x, y, t);
        return;
      case EMBER:
        if (tc > 480 && y > 0 && rand() < 0.01 && type[i - w] === EMPTY) {
          create(i - w, FIRE);
          clock[i - w] = tick;
        }
        powder(i, x, y, t);
        return;
      case SALT: salt(i, x, y); return;
      case SEED: seed(i, x, y); return;
      case FISH: fish(i, x, y); return;
      case WATER: case SALTWATER: case OIL: case LN2: case MOLTEN: case MERCURY: case MOLTENWAX:
        liquid(i, x, y, t);
        return;
      case LAVA:
        if (y > 0 && rand() < 0.002 && type[i - w] === EMPTY) {
          create(i - w, rand() < 0.5 ? FIRE : SMOKE);
          clock[i - w] = tick;
        }
        liquid(i, x, y, t);
        return;
      case ACID: acid(i, x, y); return;
      case NITRO: nitro(i, x, y); return;
      case CONCRETE: concrete(i, x, y); return;
      case STEAM: case HYDROGEN:
        gas(i, x, y, t);
        return;
      case SMOKE: case COLDVAPOR:
        if (--life[i] <= 0) { setEmpty(i); return; }
        gas(i, x, y, t);
        return;
      case FIRE: fire(i, x, y); return;
      case SPARK: spark(i, x, y); return;
      case LIGHTNING:
        if (--life[i] <= 0) setEmpty(i);
        else temp[i] = 6000;
        return;
      case BATTERY: battery(i, x, y); return;
      case HEATER: temp[i] = 1000; return;
      case COOLER: temp[i] = -150; return;
      case PLANT: plant(i, x, y); return;
      case GROW: grow(i, x, y); return;
      case FIREFLY: firefly(i, x, y); return;
      case VIRUS: virus(i, x, y); return;
      case CLONE: clone(i, x, y); return;
      case VOID: voidCell(i, x, y); return;
      case BLACKHOLE: blackhole(i, x, y); return;
      case CLOUD: cloud(i, x, y); return;
      case ANT: ant(i, x, y); return;
    }
  }

  function fire(i, x, y) {
    const l = life[i] - 1;
    if (l <= 0) {
      if (rand() < 0.2) transmute(i, SMOKE);
      else setEmpty(i);
      return;
    }
    life[i] = l;
    stats.fire++;
    if (temp[i] < 750) temp[i] = 750 + rand() * 250;
    const j = rnb(x, y);
    if (j >= 0) {
      const tj = type[j];
      if (tj === WATER || tj === SALTWATER) {
        setEmpty(i);
        if (rand() < 0.3) { transmute(j, STEAM); temp[j] = 105; }
        stats.sizzle++;
        return;
      }
      if (FLAM[tj] > 0 && rand() < FLAM[tj]) ignite(j);
    }
    if (y > 0 && rand() < 0.75) {
      const nx = x + ((rand() * 3) | 0) - 1;
      if (nx >= 0 && nx < w) {
        const k = i - w + (nx - x), tk = type[k];
        if (tk === EMPTY || (ST[tk] === S.GAS && tk !== HYDROGEN && tk !== FIREFLY)) swap(i, k);
      }
    }
  }

  function spark(i, x, y) {
    if (--life[i] <= 0) { setEmpty(i); return; }
    for (let k = 0; k < 8; k++) {
      const nx = x + DX8[k], ny = y + DY8[k];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx, tj = type[j];
      if (CONDE[tj]) { if (charge[j] === 0) charge[j] = HEAD; }
      else if (FLAM[tj] > 0 && rand() < 0.2) ignite(j);
    }
  }

  function battery(i, x, y) {
    if (frame % 12 !== 0) return;
    for (let k = 0; k < 4; k++) {
      const nx = x + (k === 0 ? -1 : k === 1 ? 1 : 0), ny = y + (k === 2 ? -1 : k === 3 ? 1 : 0);
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx;
      if (CONDE[type[j]] && charge[j] === 0) {
        charge[j] = HEAD;
        discover('electricity');
      }
    }
  }

  function salt(i, x, y) {
    const j = rnb(x, y);
    if (j >= 0) {
      const tj = type[j];
      if (tj === WATER && rand() < 0.08) {
        transmute(j, SALTWATER);
        setEmpty(i);
        discover('saltwater');
        return;
      }
      if ((tj === ICE || tj === SNOW) && rand() < 0.04) {
        transmute(j, WATER);
        discover('salt_ice');
      }
    }
    powder(i, x, y, SALT);
  }

  function seed(i, x, y) {
    const ni = powder(i, x, y, SEED);
    if (ni !== i || y >= h - 1 || y === 0) return;
    if (rand() > 0.02) return;
    if (type[i - w] !== EMPTY) return;
    const tc = temp[i];
    if (tc < 3 || tc > 50) return;
    const below = type[i + w];
    if (below === DIRT || ((below === SAND || below === ASH) && nearType(x, y + 1, WATER))) {
      transmute(i, GROW);
      life[i] = 16 + ((rand() * 26) | 0);
      data[i] = 0;
      dir[i] = 0;
      discover('sprout');
    }
  }

  function toWood(i) {
    type[i] = WOOD;
    life[i] = 0;
    data[i] = 0;
  }

  function grow(i, x, y) {
    if (rand() > 0.14) return;
    const kind = data[i]; // 0 = 主幹, 1 = 樹枝
    const len = life[i];
    if (len <= 0 || y === 0) {
      canopy(x, y, kind === 0 ? 4 + ((rand() * 3) | 0) : 2 + ((rand() * 2) | 0));
      toWood(i);
      if (kind === 0) { totals.trees++; discover('tree'); }
      return;
    }
    let dx = 0;
    if (kind === 0) {
      if (rand() < 0.1) dx = rand() < 0.5 ? -1 : 1;
    } else {
      dx = dir[i];
      if (rand() < 0.3) dx = 0;
    }
    const nx = x + dx;
    if (nx < 0 || nx >= w) { canopy(x, y, 2); toWood(i); return; }
    const j = i - w + dx, tj = type[j];
    if (tj === EMPTY || tj === LEAF || ST[tj] === S.GAS) {
      const d = dir[i];
      toWood(i);
      // 樹幹下半部加粗
      if (kind === 0 && len > 14 && x + 1 < w && type[i + 1] === EMPTY) { create(i + 1, WOOD); clock[i + 1] = tick; }
      create(j, GROW);
      life[j] = len - 1;
      data[j] = kind;
      dir[j] = d;
      temp[j] = temp[i];
      clock[j] = tick;
      if (kind === 0 && len > 5 && rand() < 0.22) {
        const bd = rand() < 0.5 ? -1 : 1, bx = x + bd;
        if (bx >= 0 && bx < w) {
          const b = i + bd;
          if (type[b] === EMPTY) {
            create(b, GROW);
            life[b] = (len * (0.35 + rand() * 0.3)) | 0;
            data[b] = 1;
            dir[b] = bd;
            clock[b] = tick;
          }
        }
      }
    } else {
      canopy(x, y, 2 + ((rand() * 2) | 0));
      toWood(i);
    }
  }

  function canopy(cx, cy, r) {
    const r2 = r * r + r;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r - 1; dx <= r + 1; dx++) {
        if (dx * dx * 0.8 + dy * dy * 1.3 > r2) continue;
        if (rand() < 0.15) continue;
        const x = cx + dx, y = cy + dy - 1;
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const i = y * w + x;
        if (type[i] === EMPTY) { create(i, LEAF); clock[i] = tick; }
      }
    }
  }

  function plant(i, x, y) {
    if (rand() > 0.05) return;
    const j = rnb(x, y);
    if (j >= 0 && type[j] === WATER) {
      transmute(j, PLANT);
      shade[j] = (rand() * 256) | 0;
      discover('plant_grow');
    }
  }

  function acid(i, x, y) {
    const j = rnb(x, y);
    if (j >= 0) {
      const tj = type[j];
      if (tj !== EMPTY && tj !== ACID && rand() > ACIDRES[tj]) {
        if (rand() < 0.2) transmute(j, SMOKE);
        else setEmpty(j);
        temp[i] += 15;
        discover('acid');
        if (rand() < 0.3) { setEmpty(i); return; }
      }
    }
    liquid(i, x, y, ACID);
  }

  function nitro(i, x, y) {
    const pv = vel[i];
    const ni = liquid(i, x, y, NITRO);
    if (ni >= 0 && pv > 3 && vel[ni] < 0.5) {
      // 高速下落後突然停住 = 撞擊
      discover('nitro');
      detonate(ni, ni % w, (ni / w) | 0, NITRO);
    }
  }

  function concrete(i, x, y) {
    const ni = liquid(i, x, y, CONCRETE);
    if (ni < 0) return;
    if (ni === i) {
      if (++life[i] > 200 && rand() < 0.05) {
        transmute(i, STONE);
        discover('concrete');
      }
    } else if (life[ni] > 0) life[ni] -= 1;
  }

  function fish(i, x, y) {
    let wet = false;
    if (y > 0) { const a = type[i - w]; if (a === WATER || a === SALTWATER) wet = true; }
    if (!wet && y < h - 1) { const a = type[i + w]; if (a === WATER || a === SALTWATER) wet = true; }
    if (!wet && x > 0) { const a = type[i - 1]; if (a === WATER || a === SALTWATER) wet = true; }
    if (!wet && x < w - 1) { const a = type[i + 1]; if (a === WATER || a === SALTWATER) wet = true; }
    if (!wet) {
      if (++life[i] > 360) { transmute(i, ASH); return; }
      // 在岸上撲騰
      if (y > 0 && rand() < 0.04 && type[i - w] === EMPTY) { swap(i, i - w); vel[i - w] = 0; return; }
      powder(i, x, y, FISH);
      return;
    }
    life[i] = 0;
    if (rand() > 0.35) return;
    let d = dir[i] || 1;
    if (rand() < 0.015) d = -d;
    const r = rand();
    const dy = r < 0.12 ? -1 : r < 0.24 ? 1 : 0;
    const nx = x + d, ny = y + dy;
    if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
      const j = ny * w + nx, tj = type[j];
      if (tj === WATER || tj === SALTWATER) {
        swap(i, j);
        dir[j] = d;
        return;
      }
    }
    dir[i] = -d;
  }

  function firefly(i, x, y) {
    if (rand() < 0.45) return;
    let d = data[i] & 7;
    if (rand() < 0.12) d = (d + (rand() < 0.5 ? 1 : 7)) & 7;
    const nx = x + DX8[d], ny = y + DY8[d];
    if (nx < 0 || ny < 0 || nx >= w || ny >= h) { data[i] = (d + 4) & 7; return; }
    const j = ny * w + nx;
    if (type[j] === EMPTY) {
      swap(i, j);
      data[j] = d;
    } else data[i] = (d + 3 + ((rand() * 3) | 0)) & 7;
  }

  function virus(i, x, y) {
    if (rand() < 0.07) {
      const j = rnb(x, y);
      if (j >= 0) {
        const tj = type[j];
        if (tj !== EMPTY && tj !== VIRUS && !INDES[tj] && ST[tj] !== S.ENERGY && tj !== GROW) {
          data[j] = tj;
          type[j] = VIRUS;
          flags[j] = 0;
          life[j] = 0;
          charge[j] = 0;
          discover('virus');
        }
      }
    }
    // 被感染的物質仍保留宿主的運動方式
    const host = data[i];
    const hs = ST[host];
    if (hs === S.POWDER) powder(i, x, y, host);
    else if (hs === S.LIQUID) liquid(i, x, y, host);
    else if (hs === S.GAS) gas(i, x, y, host);
  }

  function clone(i, x, y) {
    const c = data[i];
    if (c === 0) {
      const j = rnb(x, y);
      if (j >= 0) {
        const tj = type[j];
        if (tj !== EMPTY && tj !== CLONE && tj !== WALL && tj !== VOID && tj !== GROW && tj !== LIGHTNING) {
          data[i] = tj;
          discover('clone');
        }
      }
      return;
    }
    for (let d = 0; d < 8; d++) {
      if (rand() >= 0.22) continue;
      const nx = x + DX8[d], ny = y + DY8[d];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx, tj = type[j];
      if (tj === EMPTY) {
        create(j, c);
        clock[j] = tick;
      } else if (tj === c && d < 3 && ST[c] === S.LIQUID) {
        // 泉眼：液體被「壓」上去，穿過自己湧出的液體往上找空位
        let k = j;
        for (let s = 0; s < 6; s++) {
          k -= w;
          if (k < 0) break;
          const tk = type[k];
          if (tk === EMPTY) { create(k, c); clock[k] = tick; break; }
          if (tk !== c) break;
        }
      }
    }
  }

  function voidCell(i, x, y) {
    for (let k = 0; k < 8; k++) {
      const nx = x + DX8[k], ny = y + DY8[k];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx, tj = type[j];
      if (tj !== EMPTY && tj !== VOID && tj !== WALL && tj !== CLONE) {
        setEmpty(j);
        discover('void');
      }
    }
  }

  // 黑洞：吞掉相鄰的一切，並把引力範圍內鬆散的物質拉成繞轉的粒子
  function blackhole(i, x, y) {
    const first = holes.length < 32; // 最多 16 個黑洞格子負責吸引，避免一大片黑洞拖慢速度
    if (first) holes.push(x + 0.5, y + 0.5);
    for (let k = 0; k < 8; k++) {
      const nx = x + DX8[k], ny = y + DY8[k];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx, tj = type[j];
      if (tj !== EMPTY && tj !== BLACKHOLE && !INDES[tj]) {
        setEmpty(j);
        stats.eaten++;
        totals.eaten++;
      }
    }
    if (!first) return;
    const R = HOLE_R;
    for (let s = 0; s < 16; s++) {
      const dx = ((rand() * 2 - 1) * R) | 0, dy = ((rand() * 2 - 1) * R) | 0;
      const d2 = dx * dx + dy * dy;
      if (d2 > R * R || d2 < 4) continue;
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx, t = type[j], st = ST[t];
      if (st !== S.POWDER && st !== S.LIQUID && st !== S.GAS) continue;
      const d = Math.sqrt(d2);
      // 只拉得動表面的顆粒：朝黑洞那一格必須是空的，不然拉出來馬上又卡住
      const sx = nx - Math.round(dx / d), sy = ny - Math.round(dy / d);
      if (sx < 0 || sy < 0 || sx >= w || sy >= h || type[sy * w + sx] !== EMPTY) continue;
      if (!PA.fx.room()) return;
      const pull = 0.5 * (1 - d / R) + 0.15;
      // 切線方向的初速：物質會繞著黑洞旋轉，慢慢盤旋進去，而不是直直掉進去
      const tx = -dy / d, ty = dx / d;
      PA.fx.matter(nx + 0.5, ny + 0.5, (-dx / d) * pull + tx * 0.9, (-dy / d) * pull + ty * 0.9, t, temp[j], shade[j], flags[j] & BURN);
      setEmpty(j);
    }
    discover('blackhole');
  }

  // 雲：隨風飄、下雨（夠冷就下雪），偶爾打雷
  function cloud(i, x, y) {
    if (y < h - 1 && rand() < 0.0025) {
      const j = i + w;
      if (type[j] === EMPTY) {
        const snow = temp[i] < 0 || PA.settings.ambient < 1;
        create(j, snow ? SNOW : WATER);
        if (!snow && temp[j] > 15) temp[j] = 15;
        clock[j] = tick;
        discover(snow ? 'snowfall' : 'cloud_rain');
      }
    }
    if (rand() < 0.000005) lightning(x, y + 1, x, y + 1);
    if (rand() < 0.035) {
      let nx = x + windDir;
      if (nx < 0) nx = w - 1;
      else if (nx >= w) nx = 0; // 從另一邊飄回來
      const j = y * w + nx;
      if (type[j] === EMPTY) swap(i, j);
    } else if (rand() < 0.006) {
      const ny = y + (rand() < 0.5 ? -1 : 1);
      if (ny >= 0 && ny < h && type[ny * w + x] === EMPTY) swap(i, ny * w + x);
    }
  }

  // 螞蟻：沿著地面走、爬過障礙、挖地道，把挖出來的土搬到地表堆成蟻丘
  function solidish(t) {
    const s = ST[t];
    return t !== EMPTY && s !== S.GAS && s !== S.ENERGY && s !== S.LIQUID;
  }

  function ant(i, x, y) {
    // 泡在水裡太久會淹死
    let wet = false;
    if (y > 0 && (type[i - w] === WATER || type[i - w] === SALTWATER)) wet = true;
    if (!wet && y < h - 1 && (type[i + w] === WATER || type[i + w] === SALTWATER)) wet = true;
    if (wet) {
      if (++life[i] > 400) { transmute(i, ASH); return; }
    } else if (life[i] > 0) life[i]--;

    const below = y < h - 1 ? type[i + w] : WALL;
    if (!solidish(below)) {
      const l = x > 0 ? type[i - 1] : WALL, r = x < w - 1 ? type[i + 1] : WALL;
      if (!(solidish(l) || solidish(r)) || rand() < 0.25) {
        powder(i, x, y, ANT);
        return;
      }
    }
    if (rand() > 0.3) return;
    let d = dir[i] || 1;
    if (rand() < 0.015) d = -d;
    const lw = x > 0 ? type[i - 1] : WALL, rw = x < w - 1 ? type[i + 1] : WALL;
    const shaft = solidish(lw) && solidish(rw); // 兩側都是牆：在豎井裡
    const sky = skyAbove(i, y) && !shaft;
    const fx = x + d;
    const fwd = fx >= 0 && fx < w ? i + d : -1;
    const tf = fwd >= 0 ? type[fwd] : WALL;

    if (sky) {
      // 在地面上：偶爾決定往下挖一個新洞
      if (y < h - 1 && DIGGABLE[type[i + w]] && rand() < 0.02) { antDig(i, i + w); return; }
      antWalk(i, x, y, d);
      return;
    }
    // 在地底：偶爾沿著地道爬回地面（斜上方能站就走斜的，免得爬出洞口又掉回去）
    if (rand() < 0.06 && y > 0) {
      if (fwd >= 0 && type[fwd - w] === EMPTY && solidish(tf)) { swap(i, fwd - w); dir[fwd - w] = d; return; }
      if (type[i - w] === EMPTY) { swap(i, i - w); return; }
    }
    // 主要工作：橫向挖坑道，偶爾往下或斜上挖
    const r = rand();
    if (y < h - 1 && DIGGABLE[type[i + w]] && r < (shaft ? 0.14 : 0.03)) { antDig(i, i + w); return; }
    if (fwd >= 0 && DIGGABLE[tf] && r < 0.45) { antDig(i, fwd); return; }
    if (fwd >= 0 && y > 0 && DIGGABLE[type[fwd - w]] && r < 0.5) { antDig(i, fwd - w); return; }
    antWalk(i, x, y, d);
  }

  // 泥土：靜止一陣子就會壓實、黏在一起，地道和土坡才撐得住
  const PACKED = 2;
  function dirt(i, x, y) {
    if (flags[i] & PACKED) {
      // 底下完全懸空時偶爾會崩落
      if (y < h - 1 && type[i + w] === EMPTY && rand() < 0.002) flags[i] &= ~PACKED;
      return;
    }
    const ni = powder(i, x, y, DIRT);
    if (ni === i && rand() < 0.03) flags[i] |= PACKED;
  }

  // 頭上 8 格都是空的才算在地面上（在豎井裡往上看會看到洞口外的天空，但不會被誤判）
  function skyAbove(i, y) {
    for (let k = 1; k <= 8; k++) {
      if (y - k < 0) return true;
      const t = type[i - k * w];
      if (t !== EMPTY && ST[t] !== S.GAS) return false;
    }
    return true;
  }

  // 挖掉一格往前鑽，挖出來的土堆到正上方的地面上（螞蟻來回搬土的簡化版），蟻丘就會長在坑道上方
  function antDig(i, j) {
    const tj = type[j];
    setEmpty(j);
    swap(i, j);
    const sx = PA.clamp((j % w) + ((rand() * 7) | 0) - 3, 0, w - 1);
    for (let y = 0; y < h; y++) {
      const k = y * w + sx, tk = type[k];
      if (tk !== EMPTY && ST[tk] !== S.GAS) {
        // 找到的是地道本身（豎井正上方）就不要堆，免得把洞口填回去
        if (y > 0 && y < ((j / w) | 0) - 1 && tk !== ANT && type[k - w] === EMPTY) {
          create(k - w, tj);
          clock[k - w] = tick;
          discover('anthill');
        }
        break;
      }
    }
  }

  // 往前走；擋住就試著爬上去，再不行就轉頭。回傳新位置（沒動就回 -1）
  function antWalk(i, x, y, d) {
    const fx = x + d;
    if (fx < 0 || fx >= w) { dir[i] = -d; return -1; }
    const f = i + d, tf = type[f];
    if (tf === EMPTY || ST[tf] === S.GAS) { swap(i, f); dir[f] = d; return f; }
    if (y > 0) {
      const u = f - w;
      if (type[u] === EMPTY && type[i - w] === EMPTY) { swap(i, u); dir[u] = d; return u; }
    }
    dir[i] = -d;
    return -1;
  }

  // ───────────────────────── 熱傳導 ─────────────────────────

  function heat() {
    const amb = PA.settings.ambient;
    for (let y = 0; y < h; y++) {
      const row = y * w;
      const notLast = y < h - 1;
      for (let x = 0; x < w; x++) {
        const i = row + x;
        const t = type[i];
        const ci = COND[t];
        const ii = ICAP[t];
        let ti = temp[i];
        if (x < w - 1) {
          const j = i + 1, tj = type[j], cj = COND[tj], k = ci < cj ? ci : cj;
          if (k > 0) { const d = (temp[j] - ti) * k; ti += d * ii; temp[j] -= d * ICAP[tj]; }
        }
        if (notLast) {
          const j = i + w, tj = type[j], cj = COND[tj], k = ci < cj ? ci : cj;
          if (k > 0) { const d = (temp[j] - ti) * k; ti += d * ii; temp[j] -= d * ICAP[tj]; }
        }
        if (t === EMPTY) {
          ti += (amb - ti) * 0.02;
          // 對流：熱空氣往上
          if (y > 0) {
            const j = i - w;
            if (type[j] === EMPTY) {
              const tu = temp[j];
              if (ti > tu + 3) { temp[j] = ti; ti = tu; }
            }
          }
        }
        temp[i] = ti;
      }
    }
  }

  // ───────────────────────── 電流 ─────────────────────────

  function elec() {
    etick = etick === 255 ? 1 : etick + 1;
    for (let i = 0; i < n; i++) {
      const c = charge[i];
      if (c === 0 || eclock[i] === etick) continue;
      const t = type[i];
      if (CONDE[t] === 0) { charge[i] = 0; continue; }
      if (c === HEAD) {
        stats.elec++;
        const x = i % w, y = (i / w) | 0;
        const wire = t !== WATER && t !== SALTWATER; // 只有金屬導線會迸出點火的電火花
        for (let k = 0; k < 8; k++) {
          const nx = x + DX8[k], ny = y + DY8[k];
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const j = ny * w + nx, tj = type[j];
          const cj = CONDE[tj];
          if (cj) {
            if (charge[j] === 0 && (cj === 2 || rand() < 0.5)) {
              charge[j] = HEAD;
              eclock[j] = etick;
            }
          } else if (tj !== EMPTY) {
            if (tj === FISH) {
              transmute(j, ASH);
              discover('electrocute');
            } else if (wire && (FLAM[tj] >= 0.05 || HIACT[tj] === ACT.DETONATE) && rand() < 0.15) ignite(j);
          }
        }
        if (t === METAL) temp[i] += 3;
        else if ((t === WATER || t === SALTWATER) && rand() < 0.0015) {
          transmute(i, HYDROGEN);
          discover('electrolysis');
          continue;
        }
      }
      charge[i] = c - 1;
    }
  }

  // ───────────────────────── 爆炸 ─────────────────────────

  function explode(cx, cy, r, power) {
    stats.explosions++;
    totals.explosions++;
    const r2 = r * r;
    const heatAmt = 500 + power * 450;
    for (let dy = -r; dy <= r; dy++) {
      const y = cy + dy;
      if (y < 0 || y >= h) continue;
      for (let dx = -r; dx <= r; dx++) {
        const x = cx + dx;
        if (x < 0 || x >= w) continue;
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        const i = y * w + x;
        const t = type[i];
        if (INDES[t]) continue;
        const dist = Math.sqrt(d2);
        const f = 1 - dist / (r + 0.5);
        temp[i] += heatAmt * f;
        if (t === EMPTY) {
          if (f > 0.35 && rand() < 0.55) {
            create(i, FIRE);
            temp[i] = 1000 + 600 * f;
            clock[i] = tick;
          }
          continue;
        }
        const act = HIACT[t];
        if (act === ACT.DETONATE || (act === ACT.CUSTOM && FLAM[t] > 0)) {
          // 被波及的炸藥：中心直接燒掉，外圍延遲引爆形成連鎖
          if (f > 0.55 && act === ACT.DETONATE) { create(i, FIRE); temp[i] = 2000; clock[i] = tick; }
          else if (temp[i] < 3000) temp[i] = 3000;
          continue;
        }
        if (ST[t] === S.ENERGY) continue;
        if (rand() > (1 - BLAST[t]) * (0.35 + f)) continue;
        if (f > 0.6 && rand() < 0.65) {
          if (rand() < 0.5) { create(i, FIRE); temp[i] = 1200; clock[i] = tick; }
          else setEmpty(i);
          continue;
        }
        const el = DEBRIS[t];
        if (el === 0 || !PA.fx.room()) { setEmpty(i); continue; }
        const inv = 1 / (dist || 1);
        const sp = power * (0.8 + f * 1.6) * (0.7 + rand() * 0.6);
        PA.fx.matter(
          x + 0.5, y + 0.5,
          dx * inv * sp + (rand() - 0.5) * 0.6,
          dy * inv * sp - power * 0.45 * (0.5 + rand()),
          el, temp[i], shade[i], flags[i] & BURN
        );
        setEmpty(i);
      }
    }
    shockwave(cx, cy, r, power);
    PA.fx.kick(power, r);
    discover('explosion');
  }

  // 外圍衝擊波：爆炸半徑外的鬆散物質（沙、水…）被往外、往上推開，
  // 埋在沙堆裡的炸藥才會把上面的沙整片掀起來
  function shockwave(cx, cy, r, power) {
    const R = Math.round(r * 2.1) + 1;
    const r2 = r * r, R2 = R * R;
    for (let dy = -R; dy <= R; dy++) {
      const y = cy + dy;
      if (y < 0 || y >= h) continue;
      for (let dx = -R; dx <= R; dx++) {
        const x = cx + dx;
        if (x < 0 || x >= w) continue;
        const d2 = dx * dx + dy * dy;
        if (d2 <= r2 || d2 > R2) continue;
        const i = y * w + x;
        const t = type[i], st = ST[t];
        if (st !== S.POWDER && st !== S.LIQUID) continue;
        const dist = Math.sqrt(d2);
        const g = 1 - (dist - r) / (R - r); // 1 = 緊貼爆炸邊緣，0 = 最外圈
        if (rand() > 0.75 * g || !PA.fx.room()) continue;
        const sp = power * (0.8 + 0.8 * rand()) * g + 1.5;
        PA.fx.matter(
          x + 0.5, y + 0.5,
          (dx / dist) * sp + (rand() - 0.5) * 0.5,
          (dy / dist) * sp - power * 0.6 * g,
          t, temp[i], shade[i], flags[i] & BURN
        );
        setEmpty(i);
      }
    }
  }

  // ───────────────────────── 閃電 ─────────────────────────

  function jag(pts, iterations, rough) {
    for (let k = 0; k < iterations; k++) {
      const out = [pts[0]];
      for (let s = 0; s < pts.length - 1; s++) {
        const a = pts[s], b = pts[s + 1];
        const dx = b[0] - a[0], dy = b[1] - a[1];
        const len = Math.hypot(dx, dy) || 1;
        const off = (rand() - 0.5) * len * rough;
        out.push([(a[0] + b[0]) / 2 - (dy / len) * off, (a[1] + b[1]) / 2 + (dx / len) * off]);
        out.push(b);
      }
      pts = out;
    }
    return pts;
  }

  // 沿折線畫出閃電，回傳擊中的格子（沒擊中回傳 -1）
  function bolt(pts, thick) {
    for (let k = 0; k < pts.length - 1; k++) {
      let x0 = Math.round(pts[k][0]), y0 = Math.round(pts[k][1]);
      const x1 = Math.round(pts[k + 1][0]), y1 = Math.round(pts[k + 1][1]);
      const ddx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
      const ddy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
      let err = ddx + ddy;
      for (;;) {
        if (x0 >= 0 && y0 >= 0 && x0 < w && y0 < h) {
          const i = y0 * w + x0, t = type[i];
          if (t === CLOUD) {
            // 閃電穿過雲層，不破壞雲
          } else if (t === EMPTY || ST[t] === S.GAS || t === LIGHTNING || t === FIRE) {
            create(i, LIGHTNING);
            clock[i] = tick;
            if (thick && x0 + 1 < w && rand() < 0.5 && type[i + 1] === EMPTY) { create(i + 1, LIGHTNING); clock[i + 1] = tick; }
          } else return i;
        }
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= ddy) { err += ddy; x0 += sx; }
        if (e2 <= ddx) { err += ddx; y0 += sy; }
      }
    }
    return -1;
  }

  function lightning(tx, ty, fromX, fromY) {
    tx = PA.clamp(tx | 0, 0, w - 1);
    ty = PA.clamp(ty | 0, 0, h - 1);
    const sx = fromX != null ? PA.clamp(fromX | 0, 0, w - 1) : PA.clamp((tx + (rand() - 0.5) * Math.min(90, h * 0.5)) | 0, 0, w - 1);
    let pts = jag([[sx, fromY != null ? fromY : 0], [tx, ty]], 6, 0.42);
    // 經過目標點後繼續往下，直到打中東西
    let x = tx, y = ty;
    while (y < h - 1) {
      y++;
      x = PA.clamp(x + ((rand() * 3) | 0) - 1, 0, w - 1);
      pts.push([x, y]);
    }
    const hit = bolt(pts, true);
    const limit = hit >= 0 ? Math.max(2, pts.findIndex((p) => Math.round(p[1]) >= ((hit / w) | 0))) : pts.length;
    const branches = 2 + ((rand() * 4) | 0);
    for (let b = 0; b < branches; b++) {
      const p = pts[(rand() * Math.min(limit, pts.length - 1) * 0.8) | 0];
      const ang = Math.PI / 2 + (rand() - 0.5) * 2.2;
      const len = 10 + rand() * 35;
      bolt(jag([[p[0], p[1]], [p[0] + Math.cos(ang) * len, p[1] + Math.sin(ang) * len]], 4, 0.6), false);
    }
    if (hit >= 0) strike(hit);
    PA.fx.thunder();
    totals.lightning++;
    discover('lightning');
  }

  function strike(i) {
    const x = i % w, y = (i / w) | 0;
    const t = type[i];
    if (CONDE[t]) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const j = ny * w + nx;
          if (CONDE[type[j]]) charge[j] = HEAD;
        }
      }
    } else {
      explode(x, Math.max(0, y - 1), 2, 1);
    }
    // 雷擊高溫：沙子瞬間熔成玻璃（閃電熔岩管）
    let fulg = false;
    const r = 4;
    for (let dy = -1; dy <= r + 2; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const d = Math.sqrt(dx * dx + dy * dy * 0.5);
        if (d > r) continue;
        const j = ny * w + nx, tj = type[j];
        const f = 1 - d / (r + 1);
        temp[j] += 2200 * f;
        if (tj === SAND && rand() < 0.85 * f + 0.2) {
          transmute(j, GLASS);
          fulg = true;
        } else if (FLAM[tj] > 0) ignite(j);
      }
    }
    if (fulg) discover('fulgurite');
  }

  // ───────────────────────── 對外 API ─────────────────────────

  function step() {
    frame++;
    tick = tick === 255 ? 1 : tick + 1;
    voidEdges = PA.settings.edges === 'void';
    stats.fire = stats.burning = stats.explosions = stats.elec = stats.h2 = stats.sizzle = stats.eaten = 0;
    holes.length = 0;
    if (frame % 3600 === 0 && rand() < 0.5) windDir = -windDir;
    const even = (frame & 1) === 0;
    for (let y = h - 1; y >= 0; y--) {
      const row = y * w;
      if (even) {
        for (let x = 0; x < w; x++) {
          const i = row + x, t = type[i];
          if (t !== 0 && clock[i] !== tick) { clock[i] = tick; update(i, x, y, t); }
        }
      } else {
        for (let x = w - 1; x >= 0; x--) {
          const i = row + x, t = type[i];
          if (t !== 0 && clock[i] !== tick) { clock[i] = tick; update(i, x, y, t); }
        }
      }
    }
    heat();
    elec();
    elec();
    if (stats.explosions >= 25) discover('chain');
  }

  function paint(i, el, replace) {
    const t = type[i];
    if (el === EMPTY) {
      if (t !== EMPTY) { setEmpty(i); temp[i] = PA.settings.ambient; }
      return;
    }
    if (el === SPARK && CONDE[t]) {
      if (charge[i] === 0) charge[i] = HEAD;
      return;
    }
    if (el === FIRE && t !== EMPTY && (FLAM[t] > 0 || HIACT[t] === ACT.DETONATE)) {
      ignite(i);
      return;
    }
    if (t === el) return;
    if (t !== EMPTY && !replace && ST[t] !== S.GAS) return;
    create(i, el);
  }

  function addHeat(i, amt) {
    let v = temp[i] + amt;
    if (v < -273) v = -273;
    else if (v > 9999) v = 9999;
    temp[i] = v;
  }

  // 引力工具：把可移動的格子吸成飛行粒子
  function lift(cx, cy, r, chance) {
    const r2 = r * r;
    for (let dy = -r; dy <= r; dy++) {
      const y = cy + dy;
      if (y < 0 || y >= h) continue;
      for (let dx = -r; dx <= r; dx++) {
        const x = cx + dx;
        if (x < 0 || x >= w || dx * dx + dy * dy > r2) continue;
        const i = y * w + x, t = type[i], s = ST[t];
        if ((s === S.POWDER || s === S.LIQUID || s === S.GAS) && rand() < chance && PA.fx.room()) {
          PA.fx.matter(x + 0.5, y + 0.5, (rand() - 0.5) * 0.4, -0.3 - rand() * 0.5, t, temp[i], shade[i], flags[i] & BURN);
          setEmpty(i);
        }
      }
    }
  }

  function floodFill(sx, sy, el) {
    const start = sy * w + sx;
    const target = type[start];
    if (target === el) return 0;
    const seen = new Uint8Array(n);
    const stack = [start];
    seen[start] = 1;
    let count = 0;
    while (stack.length) {
      const i = stack.pop();
      if (el === EMPTY) setEmpty(i);
      else create(i, el);
      count++;
      const x = i % w, y = (i / w) | 0;
      if (x > 0 && !seen[i - 1] && type[i - 1] === target) { seen[i - 1] = 1; stack.push(i - 1); }
      if (x < w - 1 && !seen[i + 1] && type[i + 1] === target) { seen[i + 1] = 1; stack.push(i + 1); }
      if (y > 0 && !seen[i - w] && type[i - w] === target) { seen[i - w] = 1; stack.push(i - w); }
      if (y < h - 1 && !seen[i + w] && type[i + w] === target) { seen[i + w] = 1; stack.push(i + w); }
    }
    return count;
  }

  // 場景用：瞬間長出一棵完整的樹
  function plantTree(x, groundY, height) {
    branch(x, groundY, -Math.PI / 2, height, 0);
  }

  function branch(x, y, ang, len, depth) {
    let cx = x, cy = y;
    for (let s = 0; s < len; s++) {
      cx += Math.cos(ang);
      cy += Math.sin(ang);
      ang += (rand() - 0.5) * 0.25;
      if (depth > 0) ang += (-Math.PI / 2 - ang) * 0.04; // 樹枝慢慢往上彎
      const ix = Math.round(cx), iy = Math.round(cy);
      if (ix < 0 || iy < 0 || ix >= w || iy >= h) break;
      const i = iy * w + ix;
      if (type[i] === EMPTY || type[i] === LEAF) create(i, WOOD);
      if (depth === 0 && s < len * 0.45 && ix + 1 < w && type[i + 1] === EMPTY) create(i + 1, WOOD);
      if (depth < 3 && s > len * 0.35 && rand() < 0.12) {
        const side = rand() < 0.5 ? -1 : 1;
        branch(ix, iy, ang + side * (0.55 + rand() * 0.4), len * (0.45 + rand() * 0.2), depth + 1);
      }
    }
    canopy(Math.round(cx), Math.round(cy) + 1, depth === 0 ? 5 : 3 + ((rand() * 2) | 0));
  }

  PA.sim = {
    bind,
    step,
    create,
    transmute,
    setEmpty,
    place,
    paint,
    ignite,
    explode,
    lightning,
    lift,
    floodFill,
    plantTree,
    canopy,
    addHeat,
    stats,
    totals,
    holes,
    HOLE_R,
    resetTotals() {
      for (const k in totals) totals[k] = 0;
    },
    setWind(d) {
      windDir = d < 0 ? -1 : 1;
    },
    HEAD,
    BURN,
    frame: () => frame,
  };
})(window.PA);
