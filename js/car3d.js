/* =========================================================
   AFS MOTORS — 3D-модель автомобиля на CSS 3D (обзор 360°)
   и SVG-рисунки машин для карточек. Без внешних картинок:
   цвет кузова меняется «вживую».
   ========================================================= */

const Car3D = (() => {
  /* Размеры 3D-кузова по типам (px). x — длина (перед = +x), y — вниз, z — ширина */
  const SHAPES = {
    sedan:  { L: 300, W: 124, bb: 20, bh: 38, ch: 36, xr: -72,  xrt: -38,  xft: 32, xf: 80,  r: 24, wb: 96,  tw: 20 },
    suv:    { L: 300, W: 136, bb: 26, bh: 52, ch: 46, xr: -132, xrt: -120, xft: 46, xf: 84,  r: 29, wb: 96,  tw: 24 },
    coupe:  { L: 300, W: 132, bb: 14, bh: 32, ch: 28, xr: -82,  xrt: -36,  xft: 6,  xf: 72,  r: 23, wb: 100, tw: 22 },
    pickup: { L: 320, W: 136, bb: 28, bh: 50, ch: 46, xr: -12,  xrt: -6,   xft: 52, xf: 88,  r: 29, wb: 108, tw: 24 },
    hatch:  { L: 270, W: 122, bb: 20, bh: 40, ch: 40, xr: -128, xrt: -112, xft: 30, xf: 72,  r: 23, wb: 86,  tw: 20 },
    van:    { L: 310, W: 134, bb: 22, bh: 50, ch: 56, xr: -150, xrt: -146, xft: 56, xf: 100, r: 26, wb: 104, tw: 22 }
  };

  const st = { ry: -35, rx: -16, zoom: 1, auto: true, raf: null, stage: null, scene: null,
               car: null, drag: null, lights: false, ac: null, onAngle: null };

  /* Осветлить/затемнить HEX-цвет на p% */
  function shade(hex, p) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = p < 0 ? 0 : 255, a = Math.abs(p) / 100;
    r = Math.round((t - r) * a) + r; g = Math.round((t - g) * a) + g; b = Math.round((t - b) * a) + b;
    return `rgb(${r},${g},${b})`;
  }

  function face(parent, w, h, transform, bg, cls = '') {
    const f = document.createElement('div');
    f.className = 'face ' + cls;
    f.style.cssText = `width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px;transform:${transform};${bg ? 'background:' + bg + ';' : ''}`;
    parent.appendChild(f);
    return f;
  }
  function group(parent, x, y, z) {
    const g = document.createElement('div');
    g.className = 'g3d';
    g.style.transform = `translate3d(${x}px,${y}px,${z}px)`;
    parent.appendChild(g);
    return g;
  }
  /* Коробка: w — по x (длина), h — по y, d — по z (ширина) */
  function box(parent, x, y, z, w, h, d, c) {
    const g = group(parent, x, y, z);
    return {
      g,
      front:  face(g, d, h, `rotateY(90deg) translateZ(${w / 2}px)`, c.front, 'front'),
      back:   face(g, d, h, `rotateY(-90deg) translateZ(${w / 2}px)`, c.back, 'back'),
      right:  face(g, w, h, `translateZ(${d / 2}px)`, c.side, 'side'),
      left:   face(g, w, h, `rotateY(180deg) translateZ(${d / 2}px)`, c.side, 'side'),
      top:    face(g, w, d, `rotateX(90deg) translateZ(${h / 2}px)`, c.top, 'top'),
      bottom: face(g, w, d, `rotateX(-90deg) translateZ(${h / 2}px)`, c.bottom, 'bottom')
    };
  }

  function build(car, color) {
    const s = SHAPES[car.type] || SHAPES.sedan;
    const ev = car.fuel === 'electric';
    const scene = document.createElement('div');
    scene.className = 'scene3d' + (st.lights ? ' lights-on' : '');
    const L = s.L, W = s.W, y0 = -(s.bb + s.bh);

    // Тень на полу
    face(scene, L + 110, W + 110, 'rotateX(90deg)',
      'radial-gradient(ellipse at center, rgba(0,0,0,.75) 0%, rgba(0,0,0,.4) 40%, transparent 70%)', 'shadow');

    // Нижняя часть кузова
    const side = `linear-gradient(180deg, ${shade(color, 28)} 0%, ${color} 28%, ${shade(color, -12)} 70%, ${shade(color, -35)} 100%)`;
    const b = box(scene, 0, -(s.bb + s.bh / 2), 0, L, s.bh, W, {
      front: `linear-gradient(180deg, ${shade(color, 10)}, ${shade(color, -25)})`,
      back:  `linear-gradient(180deg, ${shade(color, 5)}, ${shade(color, -30)})`,
      side,
      top: `linear-gradient(90deg, ${shade(color, 8)}, ${shade(color, 26)} 50%, ${shade(color, 8)})`,
      bottom: '#0b0b0b'
    });
    b.front.innerHTML = `<div class="hl l"></div><div class="hl r"></div>${ev ? '<div class="ev-strip"></div>' : '<div class="grille"></div>'}<div class="bumper"></div>`;
    b.back.innerHTML = `<div class="tl"></div><div class="plate">AFS 777</div><div class="bumper"></div>`;
    [b.right, b.left].forEach(f => {
      f.style.overflow = 'hidden';
      [-s.wb, s.wb].forEach(wx => {
        const R = s.r + 5, a = document.createElement('div');
        a.className = 'arch';
        a.style.cssText = `width:${2 * R}px;height:${2 * R}px;left:${wx + L / 2 - R}px;top:${(s.bb + s.bh) - s.r - R}px`;
        f.appendChild(a);
      });
      f.insertAdjacentHTML('beforeend', '<div class="sill"></div><div class="belt"></div>');
    });
    if (car.type === 'pickup') {
      const bedW = (s.xr + L / 2) / L * 100;
      b.top.insertAdjacentHTML('beforeend', `<div class="bed" style="left:3%;width:${bedW - 6}%"></div>`);
    }

    // Салон (стёкла + крыша)
    const Wc = W - 16, ch = s.ch, cab = group(scene, 0, 0, 0);
    const glass = 'linear-gradient(160deg, rgba(170,205,255,.6) 0%, rgba(30,40,58,.97) 32%, rgba(8,12,20,.99) 100%)';
    const sw = s.xf - s.xr;
    [1, -1].forEach(sg => {
      const f = face(cab, sw, ch,
        `translate3d(${(s.xr + s.xf) / 2}px, ${y0 - ch / 2}px, ${sg * Wc / 2}px) ${sg < 0 ? 'rotateY(180deg)' : ''}`,
        `linear-gradient(180deg, ${shade(color, 22)}, ${color})`, 'cab-side');
      const lx = X => sg > 0 ? X - s.xr : s.xf - X;
      const poly = pts => `polygon(${pts.map(p => `${lx(p[0]).toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})`;
      f.style.clipPath = poly([[s.xr, ch], [s.xf, ch], [s.xft, 0], [s.xrt, 0]]);
      const g = document.createElement('div');
      g.className = 'glass';
      g.style.background = glass;
      g.style.clipPath = poly([[s.xr + 9, ch - 4], [s.xf - 10, ch - 4], [s.xft - 2, 5], [s.xrt + 3, 5]]);
      f.appendChild(g);
      const mid = (s.xrt + s.xft) / 2 + (s.xr + s.xf - s.xrt - s.xft) / 4;
      const p = document.createElement('div');
      p.className = 'pillar';
      p.style.cssText = `left:${lx(mid) - 3}px;background:${shade(color, 5)}`;
      f.appendChild(p);
    });
    face(cab, s.xft - s.xrt, Wc, `translate3d(${(s.xrt + s.xft) / 2}px, ${y0 - ch}px, 0) rotateX(90deg)`,
      ev ? glass : `linear-gradient(90deg, ${shade(color, 5)}, ${shade(color, 24)})`, 'roof');
    // Лобовое стекло
    const dx = s.xf - s.xft, a1 = -Math.atan2(dx, ch) * 180 / Math.PI;
    face(cab, Wc, Math.hypot(dx, ch), `translate3d(${(s.xf + s.xft) / 2}px, ${y0 - ch / 2}px, 0) rotateZ(${a1}deg) rotateY(90deg)`, glass, 'wind');
    // Заднее стекло
    const dx2 = s.xrt - s.xr, a2 = Math.atan2(dx2, ch) * 180 / Math.PI;
    face(cab, Wc, Math.hypot(dx2, ch), `translate3d(${(s.xr + s.xrt) / 2}px, ${y0 - ch / 2}px, 0) rotateZ(${a2}deg) rotateY(-90deg)`, glass, 'wind');

    // Антикрыло для мощных купе
    if (car.type === 'coupe' && car.hp >= 600) {
      box(scene, -L / 2 + 22, y0 - 16, 0, 30, 4, W - 18, { front: '#111', back: '#111', side: '#111', top: '#1b1b1b', bottom: '#000' });
      [-1, 1].forEach(sg => box(scene, -L / 2 + 22, y0 - 7, sg * (W / 2 - 28), 8, 14, 4, { front: '#111', back: '#111', side: '#151515', top: '#111', bottom: '#111' }));
    }

    // Колёса
    [[-s.wb, 1], [s.wb, 1], [-s.wb, -1], [s.wb, -1]].forEach(([wx, sg]) => {
      const wg = group(scene, wx, -s.r, sg * (W / 2 + 1));
      const n = 16, seg = 2 * Math.PI * s.r / n + 1;
      for (let i = 0; i < n; i++) face(wg, s.tw, seg, `rotateZ(${i * 360 / n}deg) translateX(${s.r}px) rotateY(90deg)`, '#161616', 'tread');
      face(wg, 2 * s.r, 2 * s.r, `translateZ(${s.tw / 2}px)`, '', 'rim');
      face(wg, 2 * s.r, 2 * s.r, `rotateY(180deg) translateZ(${s.tw / 2}px)`, '', 'rim');
    });
    return scene;
  }

  function apply() {
    if (!st.scene || !st.stage) return;
    const k = Math.min(1.5, Math.max(.55, st.stage.clientWidth / 540)) * st.zoom;
    st.scene.style.transform = `scale(${k}) rotateX(${st.rx}deg) rotateY(${st.ry}deg)`;
    const ang = ((Math.round(-st.ry) % 360) + 360) % 360;
    if (st.onAngle) st.onAngle(ang);
  }
  function loop() {
    if (st.auto && !st.drag) { st.ry -= 0.3; apply(); }
    st.raf = requestAnimationFrame(loop);
  }

  function mount(stage, car, color, onAngle) {
    destroy();
    st.stage = stage; st.car = car; st.onAngle = onAngle; st.zoom = 1;
    st.scene = build(car, color);
    stage.appendChild(st.scene);
    apply();
    st.ac = new AbortController();
    const sig = { signal: st.ac.signal };
    stage.addEventListener('pointerdown', e => {
      st.drag = { x: e.clientX, y: e.clientY, ry: st.ry, rx: st.rx };
      stage.setPointerCapture(e.pointerId);
      stage.classList.add('grabbing');
      stage.querySelector('.stage-hint')?.classList.add('hide');
    }, sig);
    stage.addEventListener('pointermove', e => {
      if (!st.drag) return;
      st.ry = st.drag.ry + (e.clientX - st.drag.x) * 0.5;
      st.rx = Math.max(-45, Math.min(5, st.drag.rx - (e.clientY - st.drag.y) * 0.25));
      apply();
    }, sig);
    const end = () => { st.drag = null; stage.classList.remove('grabbing'); };
    stage.addEventListener('pointerup', end, sig);
    stage.addEventListener('pointercancel', end, sig);
    stage.addEventListener('wheel', e => { e.preventDefault(); zoomBy(e.deltaY < 0 ? .08 : -.08); }, { passive: false, signal: st.ac.signal });
    window.addEventListener('resize', apply, sig);
    loop();
  }
  function setColor(color) {
    if (!st.stage || !st.car) return;
    const old = st.scene;
    st.scene = build(st.car, color);
    st.stage.replaceChild(st.scene, old);
    apply();
  }
  function setAngle(a) { st.ry = -a; apply(); }
  function setAuto(v) { st.auto = v; return st.auto; }
  function toggleAuto() { st.auto = !st.auto; return st.auto; }
  function toggleLights() { st.lights = !st.lights; st.scene?.classList.toggle('lights-on', st.lights); return st.lights; }
  function zoomBy(d) { st.zoom = Math.max(.6, Math.min(1.7, st.zoom + d)); apply(); }
  function destroy() {
    cancelAnimationFrame(st.raf);
    st.ac?.abort();
    st.scene?.remove();
    st.scene = null; st.stage = null; st.car = null; st.drag = null;
  }

  /* ============ SVG-профиль автомобиля (карточки, чат, превью) ============ */
  const SVG_SHAPES = {
    sedan: { body: 'M15,112 L15,92 Q18,80 50,76 L118,70 L158,44 Q166,40 180,40 L262,40 Q276,40 288,52 L314,72 L366,78 Q386,82 388,98 L388,112 Q388,120 380,120 L23,120 Q15,120 15,112 Z',
      win: ['M128,70 L162,47 L214,47 L214,70 Z', 'M222,47 L262,47 Q272,47 280,55 L298,70 L222,70 Z'], line: 'M24,90 Q200,82 384,92', w: [92, 310], wy: 118, r: 25, hl: [376, 88], tl: [17, 86] },
    suv: { body: 'M15,115 L15,70 Q16,56 30,54 L60,52 L90,26 Q96,22 108,22 L268,22 Q282,22 292,34 L318,60 L370,66 Q388,70 388,88 L388,115 Q388,124 380,124 L23,124 Q15,124 15,115 Z',
      win: ['M70,56 L96,30 L170,30 L170,56 Z', 'M178,30 L266,30 Q276,30 284,40 L302,58 L178,58 Z'], line: 'M22,82 Q200,76 384,84', w: [95, 305], wy: 122, r: 28, hl: [377, 78], tl: [17, 70] },
    coupe: { body: 'M12,108 L14,92 Q20,80 60,74 L150,62 Q190,40 230,38 L250,38 Q280,40 320,66 L372,78 Q390,84 390,100 L388,110 Q386,116 378,116 L20,116 Q12,116 12,108 Z',
      win: ['M160,62 Q192,44 228,44 L228,64 Z', 'M236,44 L250,44 Q276,46 306,66 L236,66 Z'], line: 'M22,92 Q200,80 384,94', w: [88, 316], wy: 114, r: 24, hl: [378, 90], tl: [15, 90] },
    pickup: { body: 'M12,114 L12,66 L190,66 L196,30 Q198,24 208,24 L272,24 Q284,24 292,36 L314,62 L370,68 Q388,72 388,90 L388,114 Q388,122 380,122 L20,122 Q12,122 12,114 Z',
      win: ['M204,30 L240,30 L240,60 L200,60 Z', 'M248,30 L272,30 Q280,30 286,38 L302,60 L248,60 Z'], line: 'M18,84 L384,86', w: [85, 312], wy: 120, r: 27, hl: [377, 80], tl: [13, 74] },
    hatch: { body: 'M18,112 L20,56 Q24,42 44,40 L210,38 Q226,38 238,50 L268,72 L360,80 Q382,84 384,100 L384,112 Q384,120 376,120 L26,120 Q18,120 18,112 Z',
      win: ['M34,72 L40,48 L120,46 L120,72 Z', 'M128,46 L206,46 Q218,46 228,56 L248,72 L128,72 Z'], line: 'M22,88 Q200,82 380,92', w: [88, 300], wy: 118, r: 24, hl: [372, 90], tl: [20, 66] },
    van: { body: 'M14,114 L14,36 Q16,20 36,18 L240,18 Q256,18 268,32 L304,64 L366,72 Q386,76 386,94 L386,114 Q386,122 378,122 L22,122 Q14,122 14,114 Z',
      win: ['M28,58 L30,28 L150,26 L150,58 Z', 'M158,26 L238,26 Q250,26 260,38 L282,62 L158,62 Z'], line: 'M20,80 Q200,74 382,84', w: [90, 312], wy: 120, r: 26, hl: [375, 84], tl: [15, 50] }
  };
  let svgN = 0;
  function svg(type, color, opts = {}) {
    const s = SVG_SHAPES[type] || SVG_SHAPES.sedan;
    const id = 'cs' + (++svgN);
    const spokes = cx => Array.from({ length: 5 }, (_, k) => {
      const a = k * 72 * Math.PI / 180;
      return `<line x1="${cx}" y1="${s.wy}" x2="${(cx + Math.cos(a) * s.r * .58).toFixed(1)}" y2="${(s.wy + Math.sin(a) * s.r * .58).toFixed(1)}" stroke="#2b2f36" stroke-width="3.2" stroke-linecap="round"/>`;
    }).join('');
    const wheel = cx => `<g class="${opts.spin ? 'spin' : ''}"><circle cx="${cx}" cy="${s.wy}" r="${s.r}" fill="#101113"/><circle cx="${cx}" cy="${s.wy}" r="${s.r * .64}" fill="url(#${id}r)"/>${spokes(cx)}<circle cx="${cx}" cy="${s.wy}" r="${s.r * .15}" fill="#d5d9df"/></g>`;
    return `<svg viewBox="0 0 400 160" xmlns="http://www.w3.org/2000/svg" class="car-svg" aria-hidden="true">
      <defs>
        <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${shade(color, 35)}"/><stop offset=".45" stop-color="${color}"/><stop offset="1" stop-color="${shade(color, -40)}"/>
        </linearGradient>
        <linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#9cc3ff" stop-opacity=".75"/><stop offset=".35" stop-color="#1b2638"/><stop offset="1" stop-color="#070a10"/>
        </linearGradient>
        <radialGradient id="${id}r"><stop offset="0" stop-color="#f1f3f6"/><stop offset=".7" stop-color="#9aa3ad"/><stop offset="1" stop-color="#4b525c"/></radialGradient>
        <radialGradient id="${id}s"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
        <clipPath id="${id}c"><path d="${s.body}"/></clipPath>
      </defs>
      <ellipse cx="200" cy="${s.wy + s.r - 2}" rx="200" ry="11" fill="url(#${id}s)"/>
      <path d="${s.body}" fill="url(#${id}b)" stroke="${shade(color, -45)}" stroke-width="1.2"/>
      ${s.win.map(w => `<path d="${w}" fill="url(#${id}w)" stroke="${shade(color, -50)}" stroke-width="1"/>`).join('')}
      <path d="${s.line}" stroke="rgba(255,255,255,.35)" stroke-width="1.6" fill="none"/>
      <g clip-path="url(#${id}c)">${s.w.map(cx => `<circle cx="${cx}" cy="${s.wy}" r="${s.r + 5}" fill="#06070a"/>`).join('')}</g>
      <ellipse cx="${s.hl[0]}" cy="${s.hl[1]}" rx="9" ry="4" fill="#fff" class="svg-hl"/>
      <rect x="${s.tl[0]}" y="${s.tl[1]}" width="6" height="9" rx="2" fill="#ff2a2a"/>
      ${s.w.map(wheel).join('')}
    </svg>`;
  }

  return { mount, refresh: apply, setColor, setAngle, setAuto, toggleAuto, toggleLights, zoomBy, destroy, svg, shade };
})();
