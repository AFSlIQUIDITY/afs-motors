/* =========================================================
   AFS MOTORS — реалистичный звук двигателя
   1) Физическая модель ДВС: вспышки в каждом цилиндре по
      порядку работы, отдельные выпускные коллекторы для
      каждого ряда (V8 crossplane «булькает», V12 «поёт»),
      резонанс выхлопа, глушитель, впуск, турбина, блоу-офф,
      отсечка и «выстрелы» в выхлоп, стартер.
   2) Электромобили: вой электромотора и редуктора, инвертор,
      звук предупреждения пешеходов, шум шин и ветра, разгон по
      реальной динамике 0–100 модели.
   3) Реальные записи: если на Wikimedia Commons есть запись
      этой модели — её можно включить отдельной кнопкой.
   Свои записи: положите mp3 в папку sounds/ и пропишите:
   ========================================================= */
const SOUND_OVERRIDE = {
  // 'Huracán STO': 'sounds/huracan-sto.mp3',
};

const EngineSound = (() => {
  const SR = 44100;
  const alt = n => Array.from({ length: n }, (_, i) => i % 2);
  /* banks — к какому ряду (выпускному коллектору) относится каждая вспышка по порядку работы */
  const P = {
    i4:   { cyl: 4,  banks: [0, 0, 0, 0],             idle: 850,  max: 6500,  up: 3.0, down: 1.6, thump: 2.4, rasp: .25, hdr: 1.6, pipe: 7.5, lp: 2000 },
    i6:   { cyl: 6,  banks: [0, 0, 0, 0, 0, 0],       idle: 750,  max: 7200,  up: 3.4, down: 1.7, thump: 1.9, rasp: .38, hdr: 1.2, pipe: 8.0, lp: 3200 },
    v6:   { cyl: 6,  banks: alt(6),                   idle: 750,  max: 6800,  up: 3.2, down: 1.6, thump: 2.2, rasp: .3,  hdr: 1.4, pipe: 9.0, lp: 2600 },
    v8:   { cyl: 8,  banks: [0, 1, 0, 0, 1, 0, 1, 1], idle: 650,  max: 6800,  up: 2.8, down: 1.4, thump: 3.2, rasp: .22, hdr: 1.8, pipe: 11,  lp: 1700, lope: .14 },
    v8hi: { cyl: 8,  banks: alt(8),                   idle: 1000, max: 10000, up: 5.0, down: 2.4, thump: 1.5, rasp: .45, hdr: .9,  pipe: 6.0, lp: 5200 },
    v10:  { cyl: 10, banks: alt(10),                  idle: 1000, max: 8500,  up: 4.5, down: 2.2, thump: 1.6, rasp: .45, hdr: 1.0, pipe: 6.5, lp: 4800 },
    v12:  { cyl: 12, banks: alt(12),                  idle: 950,  max: 9000,  up: 4.2, down: 2.0, thump: 1.4, rasp: .5,  hdr: .9,  pipe: 6.0, lp: 5600 },
    b6:   { cyl: 6,  banks: alt(6),                   idle: 900,  max: 7500,  up: 4.0, down: 2.0, thump: 1.8, rasp: .55, hdr: 1.1, pipe: 5.5, lp: 4200 },
    b6hi: { cyl: 6,  banks: alt(6),                   idle: 1000, max: 9000,  up: 5.5, down: 2.4, thump: 1.5, rasp: .6,  hdr: .9,  pipe: 5.0, lp: 5600 }
  };
  const DUR_ICE = 7.6, DUR_EV = 7.4;

  let ctx = null, rev = null, nodes = [], raf = null, endTimer = null, tick = null, audioEl = null, lastUnit = 'об/мин';
  const cache = new Map();

  /* ---------- утилиты ---------- */
  function rng(seed) {
    return () => {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  function bp(f, Q) { const w = 2 * Math.PI * f / SR, a = Math.sin(w) / (2 * Q), c = Math.cos(w), a0 = 1 + a; return [a / a0, 0, -a / a0, -2 * c / a0, (1 - a) / a0]; }
  function hp(f, Q = .707) { const w = 2 * Math.PI * f / SR, a = Math.sin(w) / (2 * Q), c = Math.cos(w), a0 = 1 + a; return [(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0, -2 * c / a0, (1 - a) / a0]; }
  class BQ {
    constructor(co) { this.set(co); this.x1 = this.x2 = this.y1 = this.y2 = 0; }
    set(co) { [this.b0, this.b1, this.b2, this.a1, this.a2] = co; }
    run(x) { const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; }
  }
  function optsFor(c) {
    const e = c.engine || '';
    return {
      turbo: /turbo/i.test(e) && !/supercharged/i.test(e),
      sc: /supercharged/i.test(e),
      pops: (c.hp || 0) >= 450 && !/Maybach|Escalade|Tahoe|Silverado|S 580|X7|GLS/i.test(c.name || ''),
      seed: hash(c.name)
    };
  }
  function master(L, R, N, maxGain = 50) {
    let pk = 1e-9;
    for (let n = 0; n < N; n++) pk = Math.max(pk, Math.abs(L[n]), Math.abs(R[n]));
    const k = Math.min(maxGain, 1 / pk), th = Math.tanh(1.5), fi = .02 * SR, fo = .5 * SR;
    for (let n = 0; n < N; n++) {
      const env = Math.min(1, n / fi, (N - n) / fo);
      L[n] = Math.tanh(1.5 * L[n] * k) / th * .92 * env;
      R[n] = Math.tanh(1.5 * R[n] * k) / th * .92 * env;
    }
  }

  /* ---------- Двигатель внутреннего сгорания ---------- */
  function renderICE(p, o) {
    const rnd = rng(o.seed), N = Math.floor(DUR_ICE * SR), dt = 1 / SR;
    const B = [new Float32Array(N + 4000), new Float32Array(N + 4000)];
    const loadArr = new Float32Array(N), ex = new Float32Array(N);
    const L = new Float32Array(N), R = new Float32Array(N), tl = [];
    // шаблон импульса давления в выпуске
    const PT = Math.floor(SR * .016), thump = new Float32Array(PT), nenv = new Float32Array(PT);
    const td = p.thump / 1000; let pk = 0;
    for (let i = 0; i < PT; i++) { const x = i / SR; thump[i] = Math.exp(-x / td) - Math.exp(-x / .0003); pk = Math.max(pk, thump[i]); nenv[i] = Math.exp(-x / (td * .5)) * (1 - Math.exp(-x / .0002)); }
    for (let i = 0; i < PT; i++) thump[i] /= pk;
    const NZ = SR, nz = new Float32Array(NZ);
    for (let i = 0; i < NZ; i++) nz[i] = rnd() * 2 - 1;
    const cv = Array.from({ length: p.cyl }, () => .85 + rnd() * .3);   // разброс цилиндров
    const slotDeg = 720 / p.cyl;
    let rpm = 0, ph = 0, next = 0, slot = 0, cut = false, load = 0, boost = 0, bov = 0, prevThr = 0, scPh = 0, tPh = 0, stPh = 0;
    const fire = (n, amp, b) => {
      if (n >= N) return;
      const buf = B[b], off = (rnd() * (NZ - PT)) | 0, rz = p.rasp * (.4 + .6 * load);
      for (let i = 0; i < PT; i++) buf[n + i] += amp * (thump[i] + rz * nz[off + i] * nenv[i]);
    };
    // педаль газа: схватывание → холостые → перегазовка → полный газ до отсечки → сброс
    const throttle = t => (t >= .75 && t < 1.0) ? .32 : (t >= 2.45 && t < 2.68) ? .6 : (t >= 3.6 && t < 5.05) ? 1 : 0;
    const inBP = new BQ(bp(600, 1.2)), bovHP = new BQ(hp(1500));
    const crankF = 220 / 60 * p.cyl / 2;
    for (let n = 0; n < N; n++) {
      const t = n * dt, thr = throttle(t);
      if (t < .75) {   // работа стартера
        rpm = 220 + 60 * Math.sin(2 * Math.PI * crankF * t);
        stPh += 2 * Math.PI * (120 + 15 * Math.sin(2 * Math.PI * crankF * t)) * dt;
        ex[n] += .16 * Math.tanh(2.5 * Math.sin(stPh) + .8 * Math.sin(2.03 * stPh)) * (.55 + .45 * Math.sin(2 * Math.PI * crankF * t)) + .012 * (rnd() * 2 - 1);
        loadArr[n] = .2;
        ph += rpm / 60 * 360 * dt;
        while (ph >= next) { next += slotDeg; slot = (slot + 1) % p.cyl; }
        if (ph >= 720) { ph -= 720; next -= 720; }
        if (n % 441 === 0) tl.push(rpm);
        continue;
      }
      if (rpm < 400) rpm = 450;
      const wob = 1 + .012 * Math.sin(2 * Math.PI * .8 * t) + .008 * Math.sin(2 * Math.PI * 2.3 * t + 1);
      const target = p.idle * wob + thr * (p.max * 1.08 - p.idle);
      if (cut) { rpm -= 5200 * dt; if (rpm < p.max - 200) cut = false; }
      else rpm += (target - rpm) * (target > rpm ? p.up : p.down) * dt;
      if (rpm >= p.max) cut = true;   // отсечка
      const lt = thr > .02 ? .35 + .65 * thr : (rpm > p.idle * 1.35 ? .07 : .32);
      load += (lt - load) * dt / .03;
      loadArr[n] = load;
      ph += rpm / 60 * 360 * dt;
      while (ph >= next) {
        const b = p.banks[slot];
        if (!cut) {
          let a = load * cv[slot] * (1 + (rnd() - .5) * .12);
          if (p.lope && rpm < p.idle * 1.5) a *= 1 + (rnd() - .5) * p.lope * 3;
          fire(n, a, b);
        } else fire(n, .05, b);
        if (o.pops && thr < .02 && rpm > p.max * .35 && rnd() < .05) {   // «выстрелы» на сбросе
          fire(n, 2.2 + rnd() * 1.5, b);
          fire(n + ((rnd() * 400) | 0), .8 + rnd(), 1 - b);
        }
        next += slotDeg; slot = (slot + 1) % p.cyl;
      }
      if (ph >= 720) { ph -= 720; next -= 720; }
      if (n % 128 === 0) inBP.set(bp(250 + 900 * rpm / p.max, 1.6));   // впуск
      ex[n] += inBP.run(rnd() * 2 - 1) * .12 * load * load * (rpm / p.max);
      if (o.turbo) {   // турбина и блоу-офф
        const bt = (thr > .5 && rpm > p.max * .3) ? 1 : 0;
        boost += (bt - boost) * dt * (bt > boost ? 1.6 : 3.5);
        tPh += 2 * Math.PI * (1800 + 7500 * boost * rpm / p.max) * dt;
        ex[n] += Math.sin(tPh) * .03 * boost;
        if (prevThr >= .5 && thr < .1 && boost > .35) bov = boost;
        bov *= Math.exp(-dt / .22);
        ex[n] += bovHP.run(rnd() * 2 - 1) * .4 * bov;
      }
      if (o.sc) { scPh += 2 * Math.PI * rpm * .42 * dt; ex[n] += Math.sin(scPh) * .035 * (.3 + .7 * load); }   // нагнетатель
      prevThr = thr;
      if (n % 441 === 0) tl.push(rpm);
    }
    // выпуск каждого ряда: отражение в коллекторе → глушитель → резонанс трубы
    for (let b = 0; b < 2; b++) {
      const x = B[b], z = new Float32Array(N);
      const D1 = Math.round(p.hdr * (1 + .08 * b) * SR / 1000), D2 = Math.round(p.pipe * (1 + .06 * b) * SR / 1000);
      let l1 = 0, l2 = 0, dc = 0, pin = 0;
      for (let n = 0; n < N; n++) {
        const y = x[n] + .5 * (n >= D1 ? x[n - D1] : 0);
        const al = 1 - Math.exp(-2 * Math.PI * p.lp * (.35 + .65 * loadArr[n]) / SR);
        l1 += (y - l1) * al; l2 += (l1 - l2) * al;
        const v = l2 - .38 * (n >= D2 ? z[n - D2] : 0);
        z[n] = v;
        const out = v - pin + .995 * dc; pin = v; dc = out;
        x[n] = out;
      }
    }
    let pkE = 1e-9;
    for (let n = 0; n < N; n++) pkE = Math.max(pkE, Math.abs(B[0][n] + B[1][n]));
    const g = 1 / pkE, two = p.banks.includes(1);
    for (let n = 0; n < N; n++) {
      const a = B[0][n] * g, c = B[1][n] * g, e = ex[n];
      if (two) { L[n] = a * .85 + c * .5 + e; R[n] = c * .85 + a * .5 + e; }
      else { L[n] = R[n] = a + c + e; }
    }
    master(L, R, N);
    return { L, R, tl, dur: DUR_ICE, scale: Math.ceil(p.max / 1000) * 1000 + 1000, unit: 'об/мин', ev: false };
  }

  /* ---------- Электромобиль / гибрид с генератором ---------- */
  function renderEV(c, hybrid) {
    const rnd = rng(hash(c.name)), N = Math.floor(DUR_EV * SR), dt = 1 / SR;
    const L = new Float32Array(N), R = new Float32Array(N), tl = [];
    const vmax = Math.max(120, Math.min(c.top || 200, 230)), acc = c.acc || 6;
    const tau = -acc / Math.log(1 - 100 / vmax);
    const tA = .9, tB = 5.5;
    let v = 0, vB = 0, gPh = 0, g2Ph = 0, mPh = 0, m2Ph = 0, aPh = 0, pwmPh = 0, brL = 0, brR = 0, l1 = 0, l2 = 0, hPh = 0;
    const wL = new BQ(bp(900, .8)), wR = new BQ(bp(950, .8));
    for (let n = 0; n < N; n++) {
      const t = n * dt;
      if (t < tA) v = 0;
      else if (t < tB) v = vmax * (1 - Math.exp(-(t - tA) / tau));
      else { if (!vB) vB = v; v = Math.max(0, vB - 16 * (t - tB)); }
      const accel = t >= tA && t < tB, regen = t >= tB;
      const load = accel ? .45 + .55 * Math.max(0, 1 - v / vmax * .9) : regen ? .35 : 0;
      const ms = v / 3.6 / (2 * Math.PI * .34) * 9;   // обороты мотора, об/с
      gPh += 2 * Math.PI * ms * 21 * dt; g2Ph += 2 * Math.PI * ms * 42 * dt;
      mPh += 2 * Math.PI * ms * 4 * dt; m2Ph += 2 * Math.PI * ms * 12 * dt;
      const on = Math.min(1, v / 4);
      let s = on * load * (.09 * Math.sin(gPh) + .03 * Math.sin(g2Ph) + .05 * Math.sin(mPh) + .025 * Math.sin(m2Ph));
      if (v > 0 && v < 45) { pwmPh += 2 * Math.PI * (2600 + ms * 8) * dt; s += .012 * (1 - v / 45) * load * Math.sin(pwmPh); }
      if (t > .6 && v < 30) { aPh += 2 * Math.PI * (180 + v * 9) * dt; s += .025 * (1 - v / 30) * (Math.sin(aPh) + .4 * Math.sin(2.01 * aPh)); }
      for (const [f, t0] of [[880, .1], [1318.5, .33]]) if (t > t0 && t < t0 + .6) s += .06 * Math.sin(2 * Math.PI * f * (t - t0)) * Math.exp(-(t - t0) / .15);
      if (hybrid && t > 2.2) {   // генератор EREV / DM-i
        hPh += 2 * Math.PI * 80 * dt;
        const fade = Math.min(1, (t - 2.2) / .6);
        s += .05 * fade * Math.tanh(1.8 * (Math.sin(hPh) + .5 * Math.sin(2 * hPh) + .3 * Math.sin(3 * hPh + .5) + .15 * (rnd() - .5)));
      }
      const road = Math.pow(v / 150, 1.2), wind = Math.pow(v / 200, 2);
      brL = (brL + .02 * (rnd() * 2 - 1)) * .996; brR = (brR + .02 * (rnd() * 2 - 1)) * .996;
      l1 += (brL - l1) * .08; l2 += (brR - l2) * .08;
      if (n % 256 === 0) { wL.set(bp(700 + v * 6, .7)); wR.set(bp(760 + v * 6, .7)); }
      L[n] = s + l1 * 2.4 * road + wL.run(rnd() * 2 - 1) * .11 * wind;
      R[n] = s + l2 * 2.4 * road + wR.run(rnd() * 2 - 1) * .11 * wind;
      if (n % 441 === 0) tl.push(v);
    }
    master(L, R, N, 6);
    return { L, R, tl, dur: DUR_EV, scale: Math.ceil(vmax / 50) * 50, unit: 'км/ч', ev: true };
  }

  /* ---------- Воспроизведение ---------- */
  function ensureCtx() {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    if (!rev) {   // акустика шоурума
      const len = Math.floor(SR * 1.3), b = ctx.createBuffer(2, len, SR), r = rng(7);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = i < SR * .004 ? 0 : (r() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
      rev = ctx.createConvolver(); rev.buffer = b;
    }
  }
  function render(car) {
    if (cache.has(car.name)) return cache.get(car.name);
    const p = P[car.sound];
    const r = p ? renderICE(p, optsFor(car)) : renderEV(car, car.sound === 'hybrid');
    cache.set(car.name, r);
    return r;
  }
  function play(car, onTick, onEnd) {
    stop();
    if (typeof car === 'string') car = { sound: car, name: car, engine: '', hp: 300 };
    ensureCtx();
    const r = render(car);
    lastUnit = r.unit;
    const buf = ctx.createBuffer(2, r.L.length, SR);
    buf.copyToChannel(r.L, 0); buf.copyToChannel(r.R, 1);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const dry = ctx.createGain(); dry.gain.value = .9;
    const wet = ctx.createGain(); wet.gain.value = .22;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 4;
    const out = ctx.createGain(); out.gain.value = .9;
    src.connect(dry).connect(comp);
    src.connect(rev); rev.connect(wet).connect(comp);
    comp.connect(out).connect(ctx.destination);
    nodes = [src, dry, wet, comp, out];
    const t0 = ctx.currentTime + .03;
    src.start(t0);
    tick = onTick;
    const loop = () => {
      const t = ctx.currentTime - t0, i = Math.max(0, Math.min(r.tl.length - 1, Math.floor(t * 100))), v = r.tl[i];
      if (tick) tick({ value: r.ev ? Math.round(v) : Math.round(v / 10) * 10, frac: v / r.scale, unit: r.unit });
      raf = requestAnimationFrame(loop);
    };
    loop();
    endTimer = setTimeout(() => { stop(); onEnd && onEnd(); }, (r.dur + .3) * 1000);
  }
  /* Настоящая аудиозапись (mp3/ogg) */
  function playRecording(rec, onTick, onEnd) {
    stop();
    audioEl = new Audio(rec.src);
    audioEl.play().catch(() => { stop(); onEnd && onEnd(); });
    audioEl.onended = () => { stop(); onEnd && onEnd(); };
    tick = onTick; lastUnit = 'запись';
    const loop = () => { if (tick) tick({ value: 'REC', frac: .25 + Math.random() * .5, unit: 'запись' }); raf = setTimeout(() => { raf = requestAnimationFrame(loop); }, 90); };
    loop();
  }
  function stop() {
    cancelAnimationFrame(raf); clearTimeout(raf); clearTimeout(endTimer);
    nodes.forEach(n => { try { n.stop && n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} });
    nodes = [];
    try { rev && rev.disconnect(); } catch (e) {}
    if (audioEl) { audioEl.pause(); audioEl.src = ''; audioEl = null; }
    if (tick) { const t = tick; tick = null; t({ value: 0, frac: 0, unit: lastUnit === 'запись' ? 'об/мин' : lastUnit, stopped: true }); }
  }
  const isPlaying = () => nodes.length > 0 || !!audioEl;

  /* Поиск настоящей записи двигателя на Wikimedia Commons */
  const recCache = {};
  const plain = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  async function findRecording(c) {
    const own = SOUND_OVERRIDE[c.name] || SOUND_OVERRIDE[c.model];
    if (own) return { src: own, page: null, credit: 'AFS MOTORS', file: own };
    if (c.name in recCache) return recCache[c.name];
    const brand = plain(c.brand === 'GM' ? c.model.split(' ')[0] : c.brand.split('-')[0]);
    const mTok = plain(c.brand === 'GM' ? c.model.split(' ').slice(1).join(' ') : c.model).split(' ').filter(w => w && !['4matic', 'coupe', 'xdrive', 'awd', 'ev', 'amg', 'dm', 'i'].includes(w));
    const key = mTok[0] && mTok[0].length <= 2 && mTok[1] ? mTok[0] + ' ' + mTok[1] : mTok[0];
    const queries = [...new Set([c.name + ' engine sound', c.name, `${brand} ${key || ''}`.trim()])];
    let found = null;
    for (const q of queries) {
      try {
        const url = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({
          action: 'query', format: 'json', origin: '*', generator: 'search', gsrnamespace: 6, gsrlimit: 20,
          gsrsearch: 'filetype:audio ' + q, prop: 'videoinfo|imageinfo', viprop: 'url|derivatives|duration', iiprop: 'url'
        });
        const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 8000);
        const d = await (await fetch(url, { signal: ac.signal })).json();
        clearTimeout(tm);
        const pages = Object.values(d.query?.pages || {}).sort((a, b) => a.index - b.index);
        for (const pg of pages) {
          const f = ' ' + plain(pg.title) + ' ';
          if (!f.includes(' ' + brand + ' ') || (key && !f.includes(' ' + key + ' '))) continue;
          if (/speech|pronunc|spoken|music|song|anthem|radio|interview|podcast|horn|alarm|voice/i.test(pg.title)) continue;
          const vi = pg.videoinfo && pg.videoinfo[0], ii = pg.imageinfo && pg.imageinfo[0];
          const dur = vi && vi.duration;
          if (dur && (dur < 2 || dur > 300)) continue;
          const mp3 = vi && (vi.derivatives || []).find(x => /mpeg|mp3/.test(x.type || x.transcodekey || ''));
          const src = (mp3 && mp3.src) || (vi && vi.url) || (ii && ii.url);
          if (!src) continue;
          found = { src, page: (vi && vi.descriptionurl) || (ii && ii.descriptionurl) || 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(pg.title), credit: 'Wikimedia Commons', file: pg.title.replace(/^File:/, '') };
          break;
        }
      } catch (e) { break; }
      if (found) break;
    }
    recCache[c.name] = found;
    return found;
  }

  return { play, playRecording, stop, isPlaying, findRecording, render };
})();
