'use strict';
/* =========================================================
   AFS MOTORS — основная логика сайта
   Навигация по вкладкам, каталог, фильтры, конфигуратор,
   бронирование, сохранение заказов в файл, кредит, формы.
   ========================================================= */

/* ---------- Утилиты ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const defaultFilters = () => ({ brand: 'all', types: new Set(), fuels: new Set(), min: null, max: null, q: '', fav: false, sort: 'popular' });
const state = {
  currency: store.get('afs_currency', 'USD'),
  favs: store.get('afs_favs', []),
  compare: store.get('afs_compare', []),
  records: store.get('afs_records', []),
  autoDownload: store.get('afs_autodl', true),
  fileHandle: null,
  filters: defaultFilters(),
  cfg: null,
  ordersFilter: 'all',
  lastRecord: null
};

const round100 = v => Math.round(v / 100) * 100;
const lux = c => c.price > 300000 ? 4 : c.price > 120000 ? 2.5 : c.price > 60000 ? 1.5 : 1;
function fmt(usd) {
  if (state.currency === 'UZS') return Math.round(usd * CONFIG.usdToUzs).toLocaleString('ru-RU') + ' сум';
  return '$ ' + Math.round(usd).toLocaleString('ru-RU');
}
const fmtUSD = usd => '$ ' + Math.round(usd).toLocaleString('ru-RU');
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[áàâ]/g, 'a').replace(/[éè]/g, 'e');
const carById = id => CARS.find(c => c.id === Number(id));
const brandOf = key => BRANDS.find(b => b.key === key) || { title: key, color: '#888' };

/* ---------- Реальные фото: подмена рисунка на фото ---------- */
function upgradePic(el) {
  if (el.querySelector('img.car-photo')) return;
  const c = carById(el.dataset.pic), p = c && Photos.get(c);
  if (!p) return;
  const img = new Image();
  img.className = 'car-photo';
  img.alt = c.name;
  img.referrerPolicy = 'no-referrer';
  if (el.dataset.big !== '1') img.loading = 'lazy';
  img.onload = () => el.classList.add('has-photo');
  img.onerror = () => img.remove();
  img.src = el.dataset.big === '1' ? p.src : Photos.small(p.src);
  el.appendChild(img);
}
function applyPics(root = document) { $$('[data-pic]', root).forEach(upgradePic); }
const pic = (c, color, cls = '', big = false) => `<div class="pic ${cls}" data-pic="${c.id}" ${big ? 'data-big="1"' : ''}>${Car3D.svg(c.type, color || c.colors[c.defColor].h)}</div>`;
function uid(prefix) {
  const d = new Date();
  return `${prefix}-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}
const dateStr = iso => new Date(iso).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };

function toast(msg, type = 'success') {
  const icons = { success: 'bi-check-circle-fill', danger: 'bi-x-circle-fill', warning: 'bi-exclamation-triangle-fill', info: 'bi-info-circle-fill' };
  const el = document.createElement('div');
  el.className = `toast afs-toast t-${type}`;
  el.setAttribute('role', 'alert');
  el.innerHTML = `<div class="d-flex align-items-center"><div class="toast-body"><i class="bi ${icons[type] || icons.info} me-2"></i>${msg}</div><button type="button" class="btn-close btn-close-white me-2" data-bs-dismiss="toast"></button></div>`;
  $('#toastBox').appendChild(el);
  const t = new bootstrap.Toast(el, { delay: type === 'warning' ? 7000 : 3500 });
  t.show();
  el.addEventListener('hidden.bs.toast', () => el.remove());
}

/* ---------- Навигация (вкладки-страницы) ---------- */
const PAGES = ['home', 'catalog', 'compare', 'credit', 'testdrive', 'tradein', 'service', 'about', 'contacts', 'orders'];
function go(page, push = true) {
  if (!PAGES.includes(page)) page = 'home';
  $$('.page').forEach(p => p.classList.remove('active'));
  const el = $('#page-' + page);
  el.classList.add('active');
  $$('.navbar .nav-link[data-page]').forEach(a => a.classList.toggle('active', a.dataset.page === page));
  if (push && location.hash !== '#' + page) history.pushState(null, '', '#' + page);
  window.scrollTo({ top: 0, behavior: 'instant' });
  const nav = $('#navMenu');
  if (nav.classList.contains('show')) bootstrap.Collapse.getOrCreateInstance(nav).hide();
  if (page === 'catalog') { syncFilterUI(); renderCatalog(); }
  if (page === 'compare') renderCompare();
  if (page === 'orders') renderOrders();
  observeReveal(el);
}
function initNav() {
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-page]');
    if (!a) return;
    e.preventDefault();
    const m = a.closest('.modal');
    if (m) bootstrap.Modal.getInstance(m)?.hide();
    if (a.dataset.brand) { resetFilters(); state.filters.brand = a.dataset.brand; }
    if (a.dataset.favfilter) { resetFilters(); state.filters.fav = true; }
    if (a.dataset.type) { resetFilters(); state.filters.types.add(a.dataset.type); }
    if (a.dataset.fuel) { resetFilters(); state.filters.fuels.add(a.dataset.fuel); }
    go(a.dataset.page);
  });
  window.addEventListener('popstate', () => go(location.hash.slice(1) || 'home', false));
  window.addEventListener('scroll', () => {
    $('#mainNav').classList.toggle('scrolled', scrollY > 30);
    $('#toTop').classList.toggle('show', scrollY > 600);
  });
  $('#toTop').addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
}

/* ---------- Анимации появления ---------- */
let revealObs;
function initReveal() {
  revealObs = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('in');
    if (en.target.classList.contains('counter')) runCounter(en.target);
    revealObs.unobserve(en.target);
  }), { threshold: .12 });
}
function observeReveal(root = document) { $$('.reveal:not(.in), .counter:not(.done)', root).forEach(el => revealObs.observe(el)); }
function runCounter(el) {
  if (el.classList.contains('done')) return;
  el.classList.add('done');
  const to = +el.dataset.to, suf = el.dataset.suffix || '', t0 = performance.now(), dur = 1600;
  const step = t => {
    const p = Math.min(1, (t - t0) / dur), v = Math.round(to * (1 - Math.pow(1 - p, 3)));
    el.textContent = v.toLocaleString('ru-RU') + suf;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function bindTilt(root) {
  if (matchMedia('(hover: none)').matches) return;
  $$('.car-card', root).forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      card.style.transform = `perspective(900px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg) translateY(-6px)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });
}

/* ---------- Валюта и счётчики ---------- */
function initCurrency() {
  $$('[data-cur]').forEach(b => {
    b.classList.toggle('active', b.dataset.cur === state.currency);
    b.addEventListener('click', () => {
      state.currency = b.dataset.cur;
      store.set('afs_currency', state.currency);
      $$('[data-cur]').forEach(x => x.classList.toggle('active', x.dataset.cur === state.currency));
      refreshPrices();
      toast(`Цены показаны в ${state.currency === 'USD' ? 'долларах США' : 'сумах (курс ' + CONFIG.usdToUzs.toLocaleString('ru-RU') + ')'}`, 'info');
    });
  });
}
function refreshPrices() {
  renderFeatured();
  if ($('#page-catalog').classList.contains('active')) renderCatalog();
  if ($('#page-compare').classList.contains('active')) renderCompare();
  if ($('#page-orders').classList.contains('active')) renderOrders();
  if (state.cfg && $('#carModal').classList.contains('show')) updateCfg();
  updateTdPreview();
  calcCredit();
}
function updateBadges() {
  const set = (id, n) => { const el = $(id); el.textContent = n; el.classList.toggle('d-none', !n); };
  set('#favCount', state.favs.length);
  set('#cmpCount', state.compare.length);
  set('#ordCount', state.records.length);
}

/* ---------- Карточка авто ---------- */
function carCard(c, i = 0) {
  const b = brandOf(c.brand), fav = state.favs.includes(c.id), cmp = state.compare.includes(c.id), f = FUELS[c.fuel];
  return `<div class="col-sm-6 col-xl-4 reveal" style="--d:${(i % 6) * 70}ms">
    <article class="car-card h-100" style="--brand:${b.color}">
      <div class="car-card-top" data-open="${c.id}">
        ${c.tag ? `<span class="car-tag">${c.tag}</span>` : ''}
        <span class="brand-chip">${b.title}</span>
        <div class="car-img pic" data-pic="${c.id}">${Car3D.svg(c.type, c.colors[c.defColor].h)}</div>
      </div>
      <div class="card-actions">
        <button class="icon-btn ${fav ? 'on' : ''}" data-fav="${c.id}" title="В избранное"><i class="bi ${fav ? 'bi-heart-fill' : 'bi-heart'}"></i></button>
        <button class="icon-btn ${cmp ? 'on' : ''}" data-compare="${c.id}" title="Сравнить"><i class="bi bi-arrow-left-right"></i></button>
        <button class="icon-btn" data-sound="${c.id}" title="Звук двигателя"><i class="bi bi-volume-up"></i></button>
      </div>
      <div class="p-3 pt-2">
        <h5 class="car-name" data-open="${c.id}">${esc(c.name)}</h5>
        <div class="car-meta">${c.year} · ${TYPES[c.type]} · <span style="color:${f.c}"><i class="bi ${f.i}"></i> ${f.n}</span></div>
        <div class="spec-row">
          <div><i class="bi bi-speedometer2"></i><b>${c.hp}</b><small>л.с.</small></div>
          <div><i class="bi bi-stopwatch"></i><b>${c.acc}</b><small>0–100, с</small></div>
          <div><i class="bi bi-wind"></i><b>${c.top}</b><small>км/ч</small></div>
        </div>
        <div class="color-dots">${c.colors.slice(0, 7).map(col => `<span style="--c:${col.h}" title="${esc(col.n)}"></span>`).join('')}${c.colors.length > 7 ? `<small>+${c.colors.length - 7}</small>` : ''}</div>
        <div class="d-flex justify-content-between align-items-end mt-3">
          <div><div class="price-label">${c.stock}</div><div class="price">${fmt(c.price)}</div></div>
          <button class="btn btn-sm btn-accent" data-open="${c.id}">Подробнее <i class="bi bi-arrow-right"></i></button>
        </div>
      </div>
    </article>
  </div>`;
}

function toggleFav(id) {
  const i = state.favs.indexOf(id);
  if (i >= 0) state.favs.splice(i, 1); else state.favs.push(id);
  store.set('afs_favs', state.favs);
  const on = state.favs.includes(id);
  $$(`[data-fav="${id}"]`).forEach(b => { b.classList.toggle('on', on); const ic = b.querySelector('i'); if (ic) ic.className = 'bi ' + (on ? 'bi-heart-fill' : 'bi-heart'); });
  updateBadges();
  toast(on ? `${carById(id).name} добавлен в избранное` : 'Удалено из избранного', on ? 'success' : 'info');
  if (state.filters.fav && $('#page-catalog').classList.contains('active')) renderCatalog();
}
function toggleCompare(id) {
  const i = state.compare.indexOf(id);
  if (i >= 0) state.compare.splice(i, 1);
  else {
    if (state.compare.length >= 3) { toast('Можно сравнить максимум 3 автомобиля', 'warning'); return; }
    state.compare.push(id);
  }
  store.set('afs_compare', state.compare);
  const on = state.compare.includes(id);
  $$(`[data-compare="${id}"]`).forEach(b => b.classList.toggle('on', on));
  updateBadges();
  toast(on ? `Добавлено к сравнению (${state.compare.length}/3)` : 'Убрано из сравнения', on ? 'success' : 'info');
  if ($('#page-compare').classList.contains('active')) renderCompare();
}
function quickSound(id, btn) {
  const c = carById(id);
  $$('[data-sound].playing').forEach(b => b.classList.remove('playing'));
  if (btn) btn.classList.add('playing');
  EngineSound.play(c, null, () => btn && btn.classList.remove('playing'));
  toast(`🔊 ${c.name}: ${c.engine}`, 'info');
}

/* ---------- Главная ---------- */
function initHome() {
  $('#heroCar').innerHTML = Car3D.svg('coupe', '#e11d1d', { spin: true });
  // Печатающийся текст
  const phrases = ['Mercedes-Benz, BMW и Porsche', 'Lamborghini и Tesla', 'BYD, ZEEKR и Li Auto', 'Leapmotor и Deepal', 'Chevrolet и Cadillac', 'Trade-in и кредит за 30 минут'];
  let pi = 0, ci = 0, del = false;
  const typed = $('#typed');
  (function type() {
    const p = phrases[pi];
    typed.textContent = p.slice(0, ci);
    if (!del && ci < p.length) ci++;
    else if (!del) { del = true; return setTimeout(type, 1600); }
    else if (ci > 0) ci--;
    else { del = false; pi = (pi + 1) % phrases.length; }
    setTimeout(type, del ? 35 : 70);
  })();
  // Бегущая строка брендов
  const mq = BRANDS.map(b => `<span>${b.title}</span><i class="bi bi-dot"></i>`).join('');
  $('#brandMarquee').innerHTML = mq + mq;
  // Бренды
  $('#brandGrid').innerHTML = BRANDS.map((b, i) => {
    const list = CARS.filter(c => c.brand === b.key), min = Math.min(...list.map(c => c.price));
    return `<div class="col-6 col-md-4 col-lg-3 reveal" style="--d:${i * 50}ms">
      <a href="#catalog" class="brand-card" data-page="catalog" data-brand="${b.key}" style="--brand:${b.color}">
        <div class="brand-name">${b.title}</div>
        <div class="brand-full">${b.full}</div>
        <div class="brand-foot"><span>${list.length} моделей</span><span class="brand-min" data-min="${min}">от ${fmt(min)}</span></div>
        <i class="bi bi-arrow-up-right brand-arrow"></i>
      </a></div>`;
  }).join('');
  renderFeatured();
  $('#totalModels').textContent = CARS.length;
  // Таймер акции до конца месяца
  const now = new Date(), end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  $('#offerTitle').textContent = now.getMonth() === 11 ? 'Новогодняя акция AFS' : 'Акция месяца AFS';
  const tick = () => {
    let s = Math.max(0, Math.floor((end - new Date()) / 1000));
    const d = Math.floor(s / 86400); s %= 86400;
    const h = Math.floor(s / 3600); s %= 3600;
    const m = Math.floor(s / 60); s %= 60;
    [['#cdDays', d], ['#cdHours', h], ['#cdMins', m], ['#cdSecs', s]].forEach(([id, v]) => { $(id).textContent = String(v).padStart(2, '0'); });
  };
  tick(); setInterval(tick, 1000);
  initParticles();
}
function renderFeatured() {
  const names = ['Revuelto', 'Model S Plaid', 'M5', 'AMG G 63', '911 Turbo S', '001 FR'];
  const list = names.map(n => CARS.find(c => c.model === n)).filter(Boolean);
  $('#featuredCars').innerHTML = list.map(carCard).join('');
  applyPics($('#featuredCars'));
  $$('.brand-min').forEach(el => { el.textContent = 'от ' + fmt(+el.dataset.min); });
  bindTilt($('#featuredCars'));
  if (revealObs) observeReveal($('#featuredCars'));
}
function initParticles() {
  const cv = $('#particles'), ctx = cv.getContext('2d');
  let W, H, pts;
  const resize = () => {
    W = cv.width = cv.offsetWidth; H = cv.height = cv.offsetHeight;
    pts = Array.from({ length: Math.min(70, Math.floor(W / 18)) }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .4, vy: (Math.random() - .5) * .4 }));
  };
  resize(); addEventListener('resize', resize);
  (function draw() {
    if ($('#page-home').classList.contains('active') && !document.hidden) {
      ctx.clearRect(0, 0, W, H);
      pts.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
        ctx.fillStyle = 'rgba(255,120,60,.7)';
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.6, 0, 7); ctx.fill();
      });
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 110) { ctx.strokeStyle = `rgba(255,90,40,${.18 * (1 - d / 110)})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
    }
    requestAnimationFrame(draw);
  })();
}

/* ---------- Каталог ---------- */
function resetFilters() { state.filters = defaultFilters(); }
function filteredCars() {
  const f = state.filters, q = norm(f.q).trim();
  const list = CARS.filter(c =>
    (f.brand === 'all' || c.brand === f.brand) &&
    (!f.types.size || f.types.has(c.type)) &&
    (!f.fuels.size || f.fuels.has(c.fuel)) &&
    (f.min == null || c.price >= f.min) &&
    (f.max == null || c.price <= f.max) &&
    (!f.fav || state.favs.includes(c.id)) &&
    (!q || norm(`${c.brand} ${c.name} ${c.engine} ${TYPES[c.type]} ${FUELS[c.fuel].n}`).includes(q)));
  const s = {
    popular: (a, b) => (b.tag === 'Хит продаж') - (a.tag === 'Хит продаж') || a.id - b.id,
    priceAsc: (a, b) => a.price - b.price, priceDesc: (a, b) => b.price - a.price,
    hp: (a, b) => b.hp - a.hp, acc: (a, b) => a.acc - b.acc, year: (a, b) => b.year - a.year || b.price - a.price
  }[f.sort];
  return list.sort(s);
}
function renderBrandTabs() {
  const f = state.filters;
  $('#brandTabs').innerHTML = [{ key: 'all', title: 'Все марки' }, ...BRANDS].map(b => {
    const n = b.key === 'all' ? CARS.length : CARS.filter(c => c.brand === b.key).length;
    return `<button class="brand-tab ${f.brand === b.key ? 'active' : ''}" data-btab="${b.key}" style="--brand:${b.color || '#ff5a1f'}">${b.title}<span>${n}</span></button>`;
  }).join('');
}
function renderCatalog() {
  renderBrandTabs();
  const list = filteredCars();
  $('#catCount').innerHTML = `Найдено: <b>${list.length}</b> из ${CARS.length}`;
  $('#carGrid').innerHTML = list.map(carCard).join('');
  applyPics($('#carGrid'));
  $('#catEmpty').classList.toggle('d-none', list.length > 0);
  bindTilt($('#carGrid'));
  observeReveal($('#carGrid'));
}
function syncFilterUI() {
  const f = state.filters;
  $('#fSearch').value = f.q;
  $('#fMin').value = f.min ?? '';
  $('#fMax').value = f.max ?? '';
  $('#fFav').checked = f.fav;
  $('#fSort').value = f.sort;
  $$('#fTypes .chip').forEach(ch => ch.classList.toggle('active', f.types.has(ch.dataset.v)));
  $$('#fFuels .chip').forEach(ch => ch.classList.toggle('active', f.fuels.has(ch.dataset.v)));
  $$('.price-preset').forEach(p => p.classList.toggle('active', String(f.min ?? '') === p.dataset.min && String(f.max ?? '') === p.dataset.max));
}
function initCatalogFilters() {
  $('#fTypes').innerHTML = Object.entries(TYPES).map(([k, v]) => `<button class="chip" data-v="${k}">${v}</button>`).join('');
  $('#fFuels').innerHTML = Object.entries(FUELS).filter(([k]) => CARS.some(c => c.fuel === k)).map(([k, v]) => `<button class="chip" data-v="${k}"><i class="bi ${v.i}"></i> ${v.n}</button>`).join('');
  $('#brandTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-btab]'); if (!b) return;
    state.filters.brand = b.dataset.btab; renderCatalog();
  });
  const chipGroup = (sel, key) => $(sel).addEventListener('click', e => {
    const ch = e.target.closest('.chip'); if (!ch) return;
    const set = state.filters[key];
    set.has(ch.dataset.v) ? set.delete(ch.dataset.v) : set.add(ch.dataset.v);
    ch.classList.toggle('active');
    renderCatalog();
  });
  chipGroup('#fTypes', 'types'); chipGroup('#fFuels', 'fuels');
  let deb;
  $('#fSearch').addEventListener('input', e => { clearTimeout(deb); deb = setTimeout(() => { state.filters.q = e.target.value; renderCatalog(); }, 160); });
  const num = v => v === '' ? null : Math.max(0, +v);
  $('#fMin').addEventListener('change', e => { state.filters.min = num(e.target.value); syncFilterUI(); renderCatalog(); });
  $('#fMax').addEventListener('change', e => { state.filters.max = num(e.target.value); syncFilterUI(); renderCatalog(); });
  $$('.price-preset').forEach(p => p.addEventListener('click', () => {
    state.filters.min = p.dataset.min ? +p.dataset.min : null;
    state.filters.max = p.dataset.max ? +p.dataset.max : null;
    syncFilterUI(); renderCatalog();
  }));
  $('#fFav').addEventListener('change', e => { state.filters.fav = e.target.checked; renderCatalog(); });
  $('#fSort').addEventListener('change', e => { state.filters.sort = e.target.value; renderCatalog(); });
  $$('.f-reset').forEach(b => b.addEventListener('click', () => { resetFilters(); syncFilterUI(); renderCatalog(); }));
}

/* ---------- Глобальные клики по карточкам ---------- */
function initCardActions() {
  document.addEventListener('click', e => {
    if (e.target.closest('#chatBox')) return;
    const o = e.target.closest('[data-open]'); if (o) { openCar(+o.dataset.open); return; }
    const f = e.target.closest('[data-fav]'); if (f) { toggleFav(+f.dataset.fav); return; }
    const c = e.target.closest('[data-compare]'); if (c) { toggleCompare(+c.dataset.compare); return; }
    const s = e.target.closest('[data-sound]'); if (s) { quickSound(+s.dataset.sound, s); }
  });
}

/* ---------- Конфигуратор (модальное окно модели) ---------- */
let carModal, bookingModal, successModal;
function optPrice(o, c) { return round100(o.p * lux(c)); }
function cfgPrice(cfg) {
  const c = cfg.car;
  const trimAdd = round100(c.price * c.trims[cfg.trim].k);
  const colorAdd = round100(c.price * c.colors[cfg.color].k);
  const intAdd = round100(INTERIORS[cfg.interior].p * lux(c));
  const opts = [...cfg.opts].reduce((s, id) => s + optPrice(OPTIONS.find(o => o.id === id), c), 0);
  return { base: c.price, trimAdd, colorAdd, intAdd, opts, total: c.price + trimAdd + colorAdd + intAdd + opts };
}
const monthlyPay = (price, dp = .3, n = 60, rate = CONFIG.creditRate) => { const loan = price * (1 - dp), r = rate / 1200; return loan * r / (1 - Math.pow(1 + r, -n)); };

function specsTable(c) {
  const rows = [
    ['Марка', brandOf(c.brand).full], ['Год выпуска', c.year], ['Кузов', TYPES[c.type]], ['Двигатель', c.engine],
    ['Тип топлива', FUELS[c.fuel].n], ['Мощность', `${c.hp} л.с. / ${c.kw} кВт`], ['Крутящий момент', `${c.nm} Нм`],
    ['Разгон 0–100 км/ч', `${c.acc} с`], ['Макс. скорость', `${c.top} км/ч`], ['Привод', c.drive],
    ['Коробка передач', c.gear], ['Мест', c.seats], [c.fuel === 'electric' ? 'Запас хода' : 'Расход / запас', c.range], ['Наличие', c.stock]
  ];
  return `<table class="table table-sm spec-table mb-0"><tbody>${rows.map(r => `<tr><th>${r[0]}</th><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table>`;
}
function carModalHTML(cfg) {
  const c = cfg.car, b = brandOf(c.brand), f = FUELS[c.fuel];
  const bar = (v, max) => `<div class="mini-bar"><span style="width:${Math.min(100, v / max * 100)}%"></span></div>`;
  return `
  <div class="row g-4">
    <div class="col-lg-7">
      <div class="viewer">
        <div class="view-switch">
          <button data-view="photo"><i class="bi bi-camera"></i> Фото</button>
          <button data-view="3d"><i class="bi bi-badge-3d"></i> 360°</button>
          <button data-view="side"><i class="bi bi-image"></i> Профиль</button>
        </div>
        <div class="photo-view d-none" id="photoView">
          <div class="pv-main" id="pvMain">
            <div class="pv-empty" id="pvEmpty"><div class="spinner-border text-warning mb-2"></div><div>Загружаем реальные фото…</div></div>
            <img id="pvImg" alt="${esc(c.name)}" referrerpolicy="no-referrer">
            <button class="pv-nav prev" id="pvPrev" aria-label="Предыдущее"><i class="bi bi-chevron-left"></i></button>
            <button class="pv-nav next" id="pvNext" aria-label="Следующее"><i class="bi bi-chevron-right"></i></button>
            <a class="pv-credit" id="pvCredit" target="_blank" rel="noopener"></a>
            <span class="pv-count" id="pvCount"></span>
          </div>
          <div class="pv-thumbs" id="pvThumbs"></div>
        </div>
        <div class="stage3d" id="stage3d"><div class="stage-floor"></div><div class="stage-hint"><i class="bi bi-hand-index-thumb"></i> Тяните мышью или пальцем — обзор 360°</div></div>
        <div class="side-view d-none" id="sideView"></div>
        <div class="viewer-ctrl">
          <button class="v-btn active" id="vAuto" title="Автовращение"><i class="bi bi-arrow-repeat"></i></button>
          <input type="range" class="form-range flex-grow-1" id="vAngle" min="0" max="359" value="0" aria-label="Угол обзора">
          <span class="v-angle" id="vAngleVal">0°</span>
          <button class="v-btn" id="vZoomOut" title="Отдалить"><i class="bi bi-zoom-out"></i></button>
          <button class="v-btn" id="vZoomIn" title="Приблизить"><i class="bi bi-zoom-in"></i></button>
          <button class="v-btn" id="vLights" title="Фары"><i class="bi bi-lightbulb"></i></button>
        </div>
      </div>
      <div class="d-flex justify-content-between align-items-center mt-3 flex-wrap gap-2">
        <div><span class="text-secondary small">Цвет кузова:</span> <b id="colorName"></b> <small class="text-secondary d-block" id="colorHint">Выбранный цвет показывается на 3D-модели 360°</small></div>
        <span class="price-chip" id="colorPrice"></span>
      </div>
      <div class="swatches mt-2" id="swatches">${c.colors.map((col, i) => `<button class="swatch" data-color="${i}" title="${esc(col.n)}" style="--c:${col.h}"></button>`).join('')}</div>

      <div class="engine-panel mt-4">
        <div class="tacho"><div class="tacho-dial"></div><div class="tacho-ticks"></div><div class="needle" id="needle"></div><div class="tacho-center"></div>
          <div class="tacho-read"><b id="tachoVal">0</b><small id="tachoUnit">${c.fuel === 'electric' ? 'кВт' : 'об/мин'}</small></div></div>
        <div class="flex-grow-1">
          <div class="label-up">Звук двигателя</div>
          <h6 class="mb-1">${esc(c.engine)}</h6>
          <div class="eq" id="eq">${'<span></span>'.repeat(22)}</div>
          <div class="d-flex gap-2 flex-wrap mt-2">
            <button class="btn btn-accent" id="btnEngine"><i class="bi bi-power"></i> ${c.fuel === 'electric' || c.sound === 'hybrid' ? 'Разгон 0–100' : 'Завести двигатель'}</button>
            <button class="btn btn-glass d-none" id="btnRec"><i class="bi bi-mic-fill text-danger"></i> Реальная запись</button>
          </div>
          <a class="small text-secondary d-none rec-credit" id="recCredit" target="_blank" rel="noopener"></a>
        </div>
      </div>
      <div class="perf-bars mt-3">
        <div><span>Мощность</span>${bar(c.hp, 1300)}<b>${c.hp} л.с.</b></div>
        <div><span>Динамика</span>${bar(14 - c.acc, 12)}<b>${c.acc} с</b></div>
        <div><span>Скорость</span>${bar(c.top, 360)}<b>${c.top} км/ч</b></div>
      </div>
    </div>

    <div class="col-lg-5">
      <div class="d-flex gap-2 flex-wrap mb-2">
        <span class="brand-chip static" style="--brand:${b.color}">${b.title}</span>
        <span class="fuel-chip" style="--c:${f.c}"><i class="bi ${f.i}"></i> ${f.n}</span>
        <span class="stock-chip ${c.stock === 'В наличии' ? 'ok' : ''}"><i class="bi bi-circle-fill"></i> ${c.stock}</span>
      </div>
      <p class="text-secondary small">${esc(c.desc)}</p>

      <ul class="nav cfg-tabs" role="tablist">
        <li class="nav-item"><button class="nav-link active" data-bs-toggle="tab" data-bs-target="#tSpecs" type="button">Характеристики</button></li>
        <li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tTrims" type="button">Комплектации</button></li>
        <li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tOpts" type="button">Опции</button></li>
        <li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tInt" type="button">Салон</button></li>
      </ul>
      <div class="tab-content pt-3 cfg-content">
        <div class="tab-pane fade show active" id="tSpecs">${specsTable(c)}</div>
        <div class="tab-pane fade" id="tTrims">${c.trims.map((t, i) => `
          <label class="opt-card">
            <input type="radio" name="trim" value="${i}" ${i === cfg.trim ? 'checked' : ''}>
            <div class="flex-grow-1"><b>${t.n}</b><small>${esc(t.f)}</small></div>
            <span class="opt-price">${i ? '+' + fmt(round100(c.price * t.k)) : 'база'}</span>
          </label>`).join('')}</div>
        <div class="tab-pane fade" id="tOpts">${OPTIONS.map(o => `
          <label class="opt-card">
            <input type="checkbox" value="${o.id}" ${cfg.opts.has(o.id) ? 'checked' : ''}>
            <i class="bi ${o.i} opt-ico"></i>
            <div class="flex-grow-1"><b>${o.n}</b></div>
            <span class="opt-price">+${fmt(optPrice(o, c))}</span>
          </label>`).join('')}</div>
        <div class="tab-pane fade" id="tInt">
          <div class="interior-preview" id="intPreview"><div class="seat"></div><div class="seat"></div><div class="dash"></div></div>
          <div class="d-flex gap-2 flex-wrap mt-3" id="intList">${INTERIORS.map((it, i) => `
            <button class="int-btn ${i === cfg.interior ? 'active' : ''}" data-int="${i}"><span style="--c:${it.h}"></span>${it.n}<small>${it.p ? '+' + fmt(round100(it.p * lux(c))) : 'база'}</small></button>`).join('')}</div>
        </div>
      </div>

      <div class="total-box mt-3">
        <div class="d-flex justify-content-between align-items-end">
          <div><div class="label-up">Итоговая цена</div><div class="total" id="cfgTotal"></div></div>
          <div class="text-end small text-secondary">в кредит от<br><b class="text-light" id="cfgMonthly"></b>/мес</div>
        </div>
        <div class="breakdown" id="cfgBreak"></div>
      </div>
      <div class="d-grid gap-2 mt-3">
        <button class="btn btn-accent btn-lg" id="btnBook"><i class="bi bi-bookmark-star"></i> Забронировать</button>
        <div class="d-flex gap-2">
          <button class="btn btn-glass flex-fill" id="btnTd"><i class="bi bi-car-front"></i> Тест-драйв</button>
          <button class="btn btn-glass flex-fill ${state.compare.includes(c.id) ? 'on' : ''}" id="btnCmp" data-compare="${c.id}"><i class="bi bi-arrow-left-right"></i> Сравнить</button>
          <button class="btn btn-glass ${state.favs.includes(c.id) ? 'on' : ''}" data-fav="${c.id}" title="Избранное"><i class="bi ${state.favs.includes(c.id) ? 'bi-heart-fill' : 'bi-heart'}"></i></button>
        </div>
      </div>
    </div>
  </div>`;
}
function openCar(id, keepCfg = false) {
  const c = carById(id);
  if (!c) return;
  if (!keepCfg || !state.cfg || state.cfg.car.id !== c.id)
    state.cfg = { car: c, color: c.defColor, trim: 0, interior: 0, opts: new Set() };
  $('#carModalTitle').innerHTML = `${esc(c.name)} <small>${c.year}</small>`;
  $('#carModalBody').innerHTML = carModalHTML(state.cfg);
  bindCfg();
  updateCfg();
  if (!$('#carModal').classList.contains('show')) carModal.show();
  else mount3D();
}
function mount3D() {
  const cfg = state.cfg; if (!cfg) return;
  Car3D.setAuto(true);
  Car3D.mount($('#stage3d'), cfg.car, cfg.car.colors[cfg.color].h, a => {
    const r = $('#vAngle'); if (r && document.activeElement !== r) r.value = a;
    const v = $('#vAngleVal'); if (v) v.textContent = a + '°';
  });
}
function bindCfg() {
  const cfg = state.cfg, body = $('#carModalBody');
  $('#swatches').addEventListener('click', e => {
    const s = e.target.closest('[data-color]'); if (!s) return;
    cfg.color = +s.dataset.color;
    if (cfg.view === 'photo') setView('3d');
    Car3D.setColor(cfg.car.colors[cfg.color].h);
    updateCfg();
  });
  $$('input[name="trim"]', body).forEach(r => r.addEventListener('change', () => { cfg.trim = +r.value; updateCfg(); }));
  $$('#tOpts input', body).forEach(ch => ch.addEventListener('change', () => { ch.checked ? cfg.opts.add(ch.value) : cfg.opts.delete(ch.value); updateCfg(); }));
  $('#intList').addEventListener('click', e => {
    const b = e.target.closest('[data-int]'); if (!b) return;
    cfg.interior = +b.dataset.int;
    $$('.int-btn', body).forEach(x => x.classList.toggle('active', x === b));
    updateCfg();
  });
  $$('.view-switch button', body).forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  $('#pvPrev').addEventListener('click', () => showPhoto(cfg.pIndex - 1));
  $('#pvNext').addEventListener('click', () => showPhoto(cfg.pIndex + 1));
  $('#pvThumbs').addEventListener('click', e => { const t = e.target.closest('[data-pi]'); if (t) showPhoto(+t.dataset.pi); });
  let sx = null;
  $('#pvMain').addEventListener('pointerdown', e => { sx = e.clientX; });
  $('#pvMain').addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 40) showPhoto(cfg.pIndex + (e.clientX < sx ? 1 : -1)); sx = null; });
  setView(Photos.status === 'error' && !Photos.get(cfg.car) ? '3d' : 'photo');
  loadGallery(cfg);
  $('#vAuto').addEventListener('click', e => e.currentTarget.classList.toggle('active', Car3D.toggleAuto()));
  $('#vAngle').addEventListener('input', e => { Car3D.setAuto(false); $('#vAuto').classList.remove('active'); Car3D.setAngle(+e.target.value); });
  $('#vZoomIn').addEventListener('click', () => Car3D.zoomBy(.12));
  $('#vZoomOut').addEventListener('click', () => Car3D.zoomBy(-.12));
  $('#vLights').addEventListener('click', e => e.currentTarget.classList.toggle('active', Car3D.toggleLights()));
  $('#btnEngine').addEventListener('click', () => toggleEngine(false));
  $('#btnRec').addEventListener('click', () => toggleEngine(true));
  setTimeout(() => { if (state.cfg === cfg) EngineSound.render(cfg.car); }, 700);   // заранее готовим звук
  EngineSound.findRecording(cfg.car).then(rec => {
    if (!rec || state.cfg !== cfg || !$('#btnRec')) return;
    cfg.rec = rec;
    $('#btnRec').classList.remove('d-none');
    const cr = $('#recCredit');
    cr.textContent = `Запись: ${rec.file} · ${rec.credit}`;
    if (rec.page) cr.href = rec.page;
    cr.classList.remove('d-none');
  });
  $('#btnBook').addEventListener('click', openBooking);
  $('#btnTd').addEventListener('click', () => { carModal.hide(); goTestDrive(cfg.car.id); });
}
function setView(v) {
  const cfg = state.cfg, body = $('#carModalBody');
  cfg.view = v;
  $$('.view-switch button', body).forEach(x => x.classList.toggle('active', x.dataset.view === v));
  $('#photoView').classList.toggle('d-none', v !== 'photo');
  $('#stage3d').classList.toggle('d-none', v !== '3d');
  $('#sideView').classList.toggle('d-none', v !== 'side');
  $('.viewer-ctrl', body).classList.toggle('d-none', v !== '3d');
  if (v === '3d') requestAnimationFrame(() => Car3D.refresh());
}
async function loadGallery(cfg) {
  cfg.photos = Photos.get(cfg.car) ? [Photos.get(cfg.car)] : [];
  cfg.pIndex = 0;
  cfg.pDone = false;
  renderGallery(cfg);
  // главное фото — сразу, как только найдётся
  if (!cfg.photos.length) {
    const main = await Photos.ensure(cfg.car);
    if (state.cfg !== cfg || !$('#pvThumbs')) return;
    if (main && !cfg.photos.length) { cfg.photos = [main]; renderGallery(cfg); }
  }
  const list = await Photos.gallery(cfg.car);
  if (state.cfg !== cfg || !$('#pvThumbs')) return;
  cfg.pDone = true;
  if (list.length) cfg.photos = list;
  renderGallery(cfg);
  if (!cfg.photos.length && cfg.view === 'photo') setTimeout(() => { if (state.cfg === cfg && cfg.view === 'photo' && !cfg.photos.length) setView('3d'); }, 1500);
}
function renderGallery(cfg) {
  const has = cfg.photos.length > 0;
  const failed = navigator.onLine === false || Photos.status === 'error' || cfg.pDone;
  $('#pvEmpty').innerHTML = has ? '' : (failed
    ? '<i class="bi bi-wifi-off fs-2"></i><div>Не удалось загрузить фото: нет доступа к Wikipedia / Wikimedia.<br>Проверьте интернет или VPN. Пока покажем 3D-модель 360°.</div>'
    : '<div class="spinner-border text-warning mb-2"></div><div>Загружаем реальные фото…</div>');
  $('#pvEmpty').classList.toggle('d-none', has);
  $('#pvThumbs').innerHTML = cfg.photos.length > 1 ? cfg.photos.map((p, i) => `<button class="pv-thumb" data-pi="${i}"><img src="${esc(Photos.small(p.src))}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></button>`).join('') : '';
  if (has) showPhoto(cfg.pIndex || 0);
}
function showPhoto(i) {
  const cfg = state.cfg, n = cfg.photos.length;
  if (!n) return;
  i = (i + n) % n;
  cfg.pIndex = i;
  const p = cfg.photos[i], img = $('#pvImg');
  img.classList.remove('show');
  img.onload = () => img.classList.add('show');
  img.onerror = () => { cfg.photos.splice(i, 1); renderGallery(cfg); };
  img.src = p.src;
  $('#pvCredit').textContent = 'Фото: ' + (p.credit || 'Wikimedia Commons');
  if (p.page) $('#pvCredit').href = p.page; else $('#pvCredit').removeAttribute('href');
  $('#pvCount').textContent = n > 1 ? `${i + 1} / ${n}` : '';
  $('#pvPrev').classList.toggle('d-none', n < 2);
  $('#pvNext').classList.toggle('d-none', n < 2);
  $$('.pv-thumb').forEach(t => t.classList.toggle('active', +t.dataset.pi === i));
}
function toggleEngine(real) {
  const btn = $('#btnEngine'), rbtn = $('#btnRec'), eq = $('#eq'), c = state.cfg.car;
  const active = real ? rbtn : btn;
  if (active.classList.contains('running')) { EngineSound.stop(); return; }
  const label = { btn: btn.innerHTML, rbtn: rbtn.innerHTML };
  const reset = () => {
    btn.classList.remove('running'); rbtn.classList.remove('running');
    btn.innerHTML = label.btn; rbtn.innerHTML = label.rbtn;
    eq.classList.remove('playing');
  };
  const onTick = ({ value, frac, unit, stopped }) => {
    const nd = $('#needle'); if (!nd) return;
    nd.style.transform = `translateX(-50%) rotate(${-120 + Math.min(1, frac) * 240}deg)`;
    $('#tachoVal').textContent = typeof value === 'number' ? value.toLocaleString('ru-RU') : value;
    $('#tachoUnit').textContent = unit;
    if (stopped) reset();
  };
  EngineSound.stop();
  active.classList.add('running');
  active.innerHTML = '<i class="bi bi-stop-circle"></i> Стоп';
  eq.classList.add('playing');
  // генерация звука занимает доли секунды — даём кнопке перерисоваться
  setTimeout(() => {
    if (!active.classList.contains('running')) return;
    if (real && state.cfg.rec) EngineSound.playRecording(state.cfg.rec, onTick, reset);
    else EngineSound.play(c, onTick, reset);
  }, 30);
}
function updateCfg() {
  const cfg = state.cfg; if (!cfg) return;
  const c = cfg.car, p = cfgPrice(cfg), col = c.colors[cfg.color], it = INTERIORS[cfg.interior];
  $('#colorName').textContent = col.n;
  $('#colorPrice').textContent = p.colorAdd ? '+' + fmt(p.colorAdd) : 'Без доплаты';
  $$('#swatches .swatch').forEach((s, i) => s.classList.toggle('active', i === cfg.color));
  $('#sideView').innerHTML = Car3D.svg(c.type, col.h);
  $('#cfgTotal').textContent = fmt(p.total);
  $('#cfgMonthly').textContent = fmt(monthlyPay(p.total));
  const ip = $('#intPreview'); if (ip) ip.style.setProperty('--int', it.h);
  const line = (n, v) => `<div><span>${n}</span><b>${v}</b></div>`;
  $('#cfgBreak').innerHTML =
    line('Базовая цена', fmt(p.base)) +
    line('Комплектация «' + c.trims[cfg.trim].n + '»', p.trimAdd ? '+' + fmt(p.trimAdd) : '—') +
    line('Цвет «' + col.n + '»', p.colorAdd ? '+' + fmt(p.colorAdd) : '—') +
    line('Салон: ' + it.n.toLowerCase(), p.intAdd ? '+' + fmt(p.intAdd) : '—') +
    line(`Опции (${cfg.opts.size})`, p.opts ? '+' + fmt(p.opts) : '—');
}

/* ---------- Переключение модальных окон ---------- */
function switchModal(fromEl, toModal) {
  if (fromEl.classList.contains('show')) {
    fromEl.addEventListener('hidden.bs.modal', () => toModal.show(), { once: true });
    bootstrap.Modal.getInstance(fromEl).hide();
  } else toModal.show();
}

/* ---------- Бронирование ---------- */
function openBooking() {
  const cfg = state.cfg, c = cfg.car, p = cfgPrice(cfg), col = c.colors[cfg.color];
  const deposit = Math.max(300, round100(p.total * .01));
  const opts = [...cfg.opts].map(id => OPTIONS.find(o => o.id === id).n);
  $('#bkSummary').innerHTML = `
    <div class="bk-car">${pic(c, col.h, '', true)}</div>
    <h5 class="mb-1">${esc(c.name)}</h5>
    <div class="small text-secondary mb-3">${c.year} · ${esc(c.engine)}</div>
    <div class="breakdown">
      <div><span>Цвет</span><b><i class="dot" style="--c:${col.h}"></i>${esc(col.n)}</b></div>
      <div><span>Комплектация</span><b>${esc(c.trims[cfg.trim].n)}</b></div>
      <div><span>Салон</span><b>${esc(INTERIORS[cfg.interior].n)}</b></div>
      <div><span>Опции</span><b>${opts.length ? opts.map(esc).join(', ') : 'нет'}</b></div>
      <div class="sum"><span>Итого</span><b>${fmt(p.total)}</b></div>
      <div><span>Сумма брони (возвратная)</span><b class="text-warning">${fmt(deposit)}</b></div>
    </div>
    <div class="small text-secondary mt-2"><i class="bi bi-shield-lock"></i> Бронь действует 72 часа. Цена фиксируется.</div>`;
  applyPics($('#bkSummary'));
  $('#bkDate').min = todayISO();
  $('#bkDate').defaultValue = todayISO();
  $('#bkDate').value ||= todayISO();
  $('#bookingForm').classList.remove('was-validated');
  switchModal($('#carModal'), bookingModal);
}
function initBooking() {
  $('#bkBranch').innerHTML = BRANCHES.map(b => `<option>${b}</option>`).join('');
  $('#bkBack').addEventListener('click', () => {
    $('#bookingModal').addEventListener('hidden.bs.modal', () => openCar(state.cfg.car.id, true), { once: true });
    bookingModal.hide();
  });
  $('#bookingForm').addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!validate(form)) { toast('Проверьте заполнение формы', 'warning'); return; }
    const cfg = state.cfg, c = cfg.car, p = cfgPrice(cfg), col = c.colors[cfg.color];
    const opts = [...cfg.opts].map(id => OPTIONS.find(o => o.id === id).n);
    const rec = {
      id: uid('AFS'), type: 'Бронь', status: 'Новая', createdAt: new Date().toISOString(),
      customer: { name: $('#bkName').value.trim(), phone: $('#bkPhone').value, email: $('#bkEmail').value.trim() },
      car: { id: c.id, brand: c.brand, name: c.name, year: c.year },
      details: {
        'Цвет кузова': col.n, 'Комплектация': c.trims[cfg.trim].n, 'Салон': INTERIORS[cfg.interior].n,
        'Опции': opts.join(', ') || 'нет', 'Способ оплаты': $('#bkPayment').value, 'Салон выдачи': $('#bkBranch').value,
        'Дата визита': $('#bkDate').value, 'Сумма брони': fmtUSD(Math.max(300, round100(p.total * .01))),
        'Комментарий': $('#bkComment').value.trim() || '—'
      },
      config: { colorHex: col.h, trimIndex: cfg.trim, interiorIndex: cfg.interior, options: [...cfg.opts] },
      price: { base: p.base, trim: p.trimAdd, color: p.colorAdd, interior: p.intAdd, options: p.opts, currency: 'USD' },
      total: p.total
    };
    const where = await saveRecord(rec);
    bookingModal.hide();
    form.reset();
    showSuccess(rec, where);
  });
}

/* ---------- Сохранение данных в файл ---------- */
function download(name, content, mime = 'application/json') {
  const blob = new Blob([content], { type: mime + ';charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const slug = t => ({ 'Бронь': 'booking', 'Тест-драйв': 'testdrive', 'Кредит': 'credit', 'Trade-in': 'tradein', 'Сервис': 'service', 'Обращение': 'message' }[t] || 'record');
function allJSON() { return JSON.stringify({ company: CONFIG.company, exportedAt: new Date().toISOString(), count: state.records.length, records: state.records }, null, 2); }
async function writeAllToFile() {
  const w = await state.fileHandle.createWritable();
  await w.write(allJSON());
  await w.close();
}
async function saveRecord(rec) {
  state.records.unshift(rec);
  store.set('afs_records', state.records);
  updateBadges();
  let where = 'в браузере (раздел «Мои заказы»)';
  if (state.fileHandle) {
    try { await writeAllToFile(); where = `в файл «${state.fileHandle.name}»`; }
    catch (err) { console.warn(err); toast('Не удалось записать в подключённый файл — скачиваю отдельный файл', 'warning'); download(`AFS_${slug(rec.type)}_${rec.id}.json`, JSON.stringify(rec, null, 2)); where = 'в скачанный JSON-файл'; }
  } else if (state.autoDownload) {
    download(`AFS_${slug(rec.type)}_${rec.id}.json`, JSON.stringify(rec, null, 2));
    where = `в файл AFS_${slug(rec.type)}_${rec.id}.json (папка «Загрузки»)`;
  }
  state.lastRecord = rec;
  return where;
}
function recordToText(r) {
  const L = [];
  L.push('==============================================');
  L.push(`  ${CONFIG.company} — ${r.type.toUpperCase()} № ${r.id}`);
  L.push('==============================================');
  L.push(`Дата оформления: ${dateStr(r.createdAt)}`);
  L.push(`Статус: ${r.status}`);
  L.push('');
  L.push(`Клиент: ${r.customer?.name || '—'}`);
  L.push(`Телефон: ${r.customer?.phone || '—'}`);
  if (r.customer?.email) L.push(`E-mail: ${r.customer.email}`);
  if (r.car) L.push('', `Автомобиль: ${r.car.name} (${r.car.year})`);
  L.push('');
  Object.entries(r.details || {}).forEach(([k, v]) => L.push(`${k}: ${v}`));
  if (r.price) {
    L.push('', '--- Расчёт стоимости ---');
    L.push(`Базовая цена: ${fmtUSD(r.price.base)}`);
    L.push(`Комплектация: +${fmtUSD(r.price.trim)}`);
    L.push(`Цвет: +${fmtUSD(r.price.color)}`);
    L.push(`Салон: +${fmtUSD(r.price.interior)}`);
    L.push(`Опции: +${fmtUSD(r.price.options)}`);
  }
  if (r.total) L.push(`ИТОГО: ${fmtUSD(r.total)} (≈ ${Math.round(r.total * CONFIG.usdToUzs).toLocaleString('ru-RU')} сум)`);
  L.push('', `${CONFIG.address}`, `${CONFIG.phone} · ${CONFIG.email}`);
  return L.join('\r\n');
}
function toCSV(list) {
  const cell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = ['ID', 'Тип', 'Дата', 'Статус', 'Клиент', 'Телефон', 'E-mail', 'Автомобиль', 'Детали', 'Сумма USD'];
  const rows = list.map(r => [r.id, r.type, dateStr(r.createdAt), r.status, r.customer?.name, r.customer?.phone, r.customer?.email,
    r.car?.name || '', Object.entries(r.details || {}).map(([k, v]) => `${k}: ${v}`).join(' | '), r.total || '']);
  return '﻿' + [head, ...rows].map(r => r.map(cell).join(';')).join('\r\n');
}
function showSuccess(rec, where) {
  $('#scTitle').textContent = rec.type === 'Бронь' ? 'Автомобиль забронирован!' : 'Заявка отправлена!';
  $('#scId').textContent = rec.id;
  $('#scText').innerHTML = rec.car ? `<b>${esc(rec.car.name)}</b>${rec.total ? ' · ' + fmt(rec.total) : ''}` : esc(rec.type);
  $('#scWhere').textContent = 'Данные сохранены ' + where + '.';
  successModal.show();
  confetti();
}
function confetti() {
  const cv = $('#confetti'), ctx = cv.getContext('2d');
  cv.width = innerWidth; cv.height = innerHeight;
  const colors = ['#ff3b1f', '#ff9a1f', '#facc15', '#22d3ee', '#a78bfa', '#ffffff'];
  const P = Array.from({ length: 160 }, () => ({ x: innerWidth / 2, y: innerHeight / 2.4, vx: (Math.random() - .5) * 16, vy: Math.random() * -14 - 4, r: Math.random() * 6 + 3, c: colors[Math.random() * colors.length | 0], a: Math.random() * 6, va: (Math.random() - .5) * .3 }));
  let f = 0;
  (function step() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    P.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += .35; p.vx *= .99; p.a += p.va;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore();
    });
    if (++f < 170) requestAnimationFrame(step); else ctx.clearRect(0, 0, cv.width, cv.height);
  })();
}

/* ---------- Формы: валидация, маска телефона ---------- */
function maskPhone(input) {
  input.addEventListener('focus', () => { if (!input.value) input.value = '+998 '; });
  input.addEventListener('input', () => {
    let d = input.value.replace(/\D/g, '');
    if (d.startsWith('998')) d = d.slice(3);
    d = d.slice(0, 9);
    input.setCustomValidity('');
    let out = '+998 ' + d.slice(0, 2);
    if (d.length > 2) out += ' ' + d.slice(2, 5);
    if (d.length > 5) out += '-' + d.slice(5, 7);
    if (d.length > 7) out += '-' + d.slice(7, 9);
    input.value = out;
  });
}
function validate(form) {
  $$('input[type=tel]', form).forEach(i => i.setCustomValidity(/^\+998 \d{2} \d{3}-\d{2}-\d{2}$/.test(i.value) ? '' : 'Введите номер полностью'));
  form.classList.add('was-validated');
  return form.checkValidity();
}
function carOptions(selected) {
  return BRANDS.map(b => `<optgroup label="${b.title}">${CARS.filter(c => c.brand === b.key).map(c => `<option value="${c.id}" ${c.id === selected ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</optgroup>`).join('');
}
async function submitSimple(form, build) {
  if (!validate(form)) { toast('Заполните обязательные поля', 'warning'); return; }
  const rec = Object.assign({ id: uid('AFS'), status: 'Новая', createdAt: new Date().toISOString() }, build());
  const where = await saveRecord(rec);
  form.reset();
  form.classList.remove('was-validated');
  showSuccess(rec, where);
}

/* ---------- Тест-драйв ---------- */
const SLOTS = ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
function goTestDrive(id) {
  go('testdrive');
  if (id) { $('#tdCar').value = id; updateTdPreview(); }
}
function updateTdPreview() {
  const c = carById($('#tdCar')?.value);
  if (!c) return;
  $('#tdPreview').innerHTML = `${pic(c, null, 'td-pic', true)}
    <h5 class="mt-2 mb-1">${esc(c.name)}</h5>
    <div class="small text-secondary">${c.hp} л.с. · 0–100 за ${c.acc} с · ${FUELS[c.fuel].n}</div>
    <div class="price mt-2">${fmt(c.price)}</div>`;
  applyPics($('#tdPreview'));
}
function initTestDrive() {
  $('#tdCar').innerHTML = carOptions(CARS.find(c => c.model === 'Model Y').id);
  $('#tdBranch').innerHTML = BRANCHES.map(b => `<option>${b}</option>`).join('');
  $('#tdDate').min = todayISO();
  $('#tdDate').defaultValue = todayISO();
  $('#tdForm').addEventListener('reset', () => setTimeout(updateTdPreview));
  $('#tdSlots').innerHTML = SLOTS.map((s, i) => `<button type="button" class="slot ${i === 2 ? 'active' : ''}" data-slot="${s}">${s}</button>`).join('');
  $('#tdTime').value = SLOTS[2];
  $('#tdSlots').addEventListener('click', e => {
    const b = e.target.closest('[data-slot]'); if (!b) return;
    $$('#tdSlots .slot').forEach(x => x.classList.toggle('active', x === b));
    $('#tdTime').value = b.dataset.slot;
  });
  $('#tdCar').addEventListener('change', updateTdPreview);
  updateTdPreview();
  $('#tdForm').addEventListener('submit', e => {
    e.preventDefault();
    const c = carById($('#tdCar').value);
    submitSimple(e.currentTarget, () => ({
      type: 'Тест-драйв',
      customer: { name: $('#tdName').value.trim(), phone: $('#tdPhone').value },
      car: { id: c.id, brand: c.brand, name: c.name, year: c.year },
      details: { 'Дата': $('#tdDate').value, 'Время': $('#tdTime').value, 'Салон': $('#tdBranch').value, 'Комментарий': $('#tdComment').value.trim() || '—' }
    }));
  });
}

/* ---------- Кредит ---------- */
function calcCredit() {
  if (!$('#crPrice')) return;
  const P = Math.max(0, +$('#crPrice').value || 0), dp = +$('#crDown').value, n = +$('#crTerm').value, rate = Math.max(0, +$('#crRate').value || 0);
  const down = P * dp / 100, loan = P - down, r = rate / 1200;
  const m = loan <= 0 ? 0 : r ? loan * r / (1 - Math.pow(1 + r, -n)) : loan / n;
  const total = m * n, over = total - loan;
  $('#crDownVal').textContent = dp + '%';
  $('#crDownSum').textContent = fmt(down);
  $('#crMonthly').textContent = fmt(m);
  $('#crLoan').textContent = fmt(loan);
  $('#crOver').textContent = fmt(Math.max(0, over));
  $('#crTotal').textContent = fmt(down + total);
  const sum = loan + Math.max(0, over) || 1;
  $('#crBarP').style.width = (loan / sum * 100) + '%';
  $('#crBarI').style.width = (Math.max(0, over) / sum * 100) + '%';
}
function initCredit() {
  $('#crCar').innerHTML = '<option value="">— Ввести цену вручную —</option>' + carOptions(CARS.find(c => c.model === 'Chevrolet Tracker').id);
  $('#crRate').value = CONFIG.creditRate;
  const setFromCar = () => { const c = carById($('#crCar').value); if (c) $('#crPrice').value = c.price; calcCredit(); };
  $('#crCar').addEventListener('change', setFromCar);
  ['#crPrice', '#crDown', '#crTerm', '#crRate'].forEach(id => $(id).addEventListener('input', calcCredit));
  setFromCar();
  $('#crForm').addEventListener('submit', e => {
    e.preventDefault();
    const c = carById($('#crCar').value);
    submitSimple(e.currentTarget, () => ({
      type: 'Кредит',
      customer: { name: $('#crName').value.trim(), phone: $('#crPhone').value },
      car: c ? { id: c.id, brand: c.brand, name: c.name, year: c.year } : null,
      details: {
        'Цена авто': fmtUSD(+$('#crPrice').value), 'Первый взнос': $('#crDown').value + '%', 'Срок': $('#crTerm').value + ' мес.',
        'Ставка': $('#crRate').value + '%', 'Платёж в месяц': $('#crMonthly').textContent
      },
      total: +$('#crPrice').value
    }));
  });
}

/* ---------- Trade-in ---------- */
function tradeEstimate() {
  const base = { econ: 12000, mid: 24000, prem: 45000, lux: 95000 }[$('#tiClass').value];
  const age = Math.max(0, new Date().getFullYear() - (+$('#tiYear').value || new Date().getFullYear()));
  const km = Math.max(0, +$('#tiMileage').value || 0);
  const cond = { '1': 1, '.9': .9, '.78': .78, '.6': .6 }[$('#tiCond').value] || .9;
  const v = base * Math.pow(.88, age) * (1 - Math.min(km / 400000, .5)) * cond;
  return { lo: round100(v * .93), hi: round100(v * 1.07) };
}
function initTradeIn() {
  const y = new Date().getFullYear();
  $('#tiYear').innerHTML = Array.from({ length: 25 }, (_, i) => `<option>${y - i}</option>`).join('');
  $('#tiYear').value = y - 4;
  $('#tiTarget').innerHTML = '<option value="">Пока не выбрал</option>' + carOptions();
  const show = () => {
    const e = tradeEstimate();
    $('#tiResult').innerHTML = `<div class="label-up">Предварительная оценка</div><div class="ti-sum">${fmt(e.lo)} — ${fmt(e.hi)}</div><div class="small text-secondary">Точная цена — после осмотра в салоне (30 минут).</div>`;
    $('#tiResult').classList.add('show');
  };
  ['#tiClass', '#tiYear', '#tiMileage', '#tiCond'].forEach(id => $(id).addEventListener('input', show));
  $('#tiYear').querySelectorAll('option')[4].defaultSelected = true;
  $('#tiForm').addEventListener('reset', () => setTimeout(show));
  show();
  $('#tiForm').addEventListener('submit', e => {
    e.preventDefault();
    const est = tradeEstimate(), t = carById($('#tiTarget').value);
    submitSimple(e.currentTarget, () => ({
      type: 'Trade-in',
      customer: { name: $('#tiName').value.trim(), phone: $('#tiPhone').value },
      car: t ? { id: t.id, brand: t.brand, name: t.name, year: t.year } : null,
      details: {
        'Автомобиль клиента': `${$('#tiBrand').value.trim()} ${$('#tiModel').value.trim()}`, 'Год': $('#tiYear').value,
        'Пробег': (+$('#tiMileage').value).toLocaleString('ru-RU') + ' км', 'Класс': $('#tiClass').selectedOptions[0].text,
        'Состояние': $('#tiCond').selectedOptions[0].text, 'Оценка': `${fmtUSD(est.lo)} — ${fmtUSD(est.hi)}`,
        'Хочет приобрести': t ? t.name : 'не выбрано'
      }
    }));
  });
}

/* ---------- Сервис и контакты ---------- */
function initService() {
  $('#serviceCards').innerHTML = SERVICES.map((s, i) => `
    <div class="col-md-6 col-lg-4 reveal" style="--d:${i * 70}ms"><div class="service-card">
      <div class="sv-ico"><i class="bi ${s.i}"></i></div><h5>${s.n}</h5><p class="text-secondary small mb-2">${s.d}</p>
      <div class="d-flex justify-content-between align-items-center"><b class="text-accent">${s.p}</b>
      <button class="btn btn-sm btn-glass" data-svc="${i}">Записаться</button></div></div></div>`).join('');
  $('#svService').innerHTML = SERVICES.map(s => `<option>${s.n}</option>`).join('');
  $('#svDate').min = todayISO(); $('#svDate').defaultValue = todayISO();
  $('#serviceCards').addEventListener('click', e => {
    const b = e.target.closest('[data-svc]'); if (!b) return;
    $('#svService').selectedIndex = +b.dataset.svc;
    $('#svForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  $('#svForm').addEventListener('submit', e => {
    e.preventDefault();
    submitSimple(e.currentTarget, () => ({
      type: 'Сервис',
      customer: { name: $('#svName').value.trim(), phone: $('#svPhone').value },
      details: { 'Услуга': $('#svService').value, 'Автомобиль': $('#svCar').value.trim(), 'Дата': $('#svDate').value }
    }));
  });
  $('#ctForm').addEventListener('submit', e => {
    e.preventDefault();
    submitSimple(e.currentTarget, () => ({
      type: 'Обращение',
      customer: { name: $('#ctName').value.trim(), phone: $('#ctPhone').value, email: $('#ctEmail').value.trim() },
      details: { 'Тема': $('#ctTopic').value, 'Сообщение': $('#ctMsg').value.trim() }
    }));
  });
}

/* ---------- Сравнение ---------- */
function renderCompare() {
  const list = state.compare.map(carById).filter(Boolean);
  if (!list.length) {
    $('#compareWrap').innerHTML = `<div class="empty-state reveal"><i class="bi bi-layout-three-columns"></i><h4>Список сравнения пуст</h4>
      <p class="text-secondary">Нажмите <i class="bi bi-arrow-left-right"></i> на карточках автомобилей (до 3 моделей).</p>
      <a href="#catalog" class="btn btn-accent" data-page="catalog">Перейти в каталог</a></div>`;
    observeReveal($('#compareWrap'));
    return;
  }
  const best = (key, dir) => { const vals = list.map(c => c[key]); return dir > 0 ? Math.max(...vals) : Math.min(...vals); };
  const rows = [
    ['Цена', c => fmt(c.price), 'price', -1], ['Год', c => c.year], ['Кузов', c => TYPES[c.type]], ['Двигатель', c => c.engine],
    ['Топливо', c => FUELS[c.fuel].n], ['Мощность, л.с.', c => c.hp, 'hp', 1], ['Момент, Нм', c => c.nm, 'nm', 1],
    ['0–100 км/ч, с', c => c.acc, 'acc', -1], ['Макс. скорость', c => c.top + ' км/ч', 'top', 1], ['Привод', c => c.drive],
    ['КПП', c => c.gear], ['Мест', c => c.seats, 'seats', 1], ['Расход / запас хода', c => c.range]
  ];
  $('#compareWrap').innerHTML = `<div class="table-responsive reveal"><table class="table cmp-table align-middle">
    <thead><tr><th></th>${list.map(c => `<th><div class="cmp-head">
      <button class="cmp-x" data-compare="${c.id}" title="Убрать"><i class="bi bi-x-lg"></i></button>
      <div data-open="${c.id}" class="cmp-img">${pic(c)}</div>
      <div class="fw-bold">${esc(c.name)}</div>
      <button class="btn btn-sm btn-accent mt-2" data-open="${c.id}">Конфигуратор</button></div></th>`).join('')}</tr></thead>
    <tbody>${rows.map(([n, fn, key, dir]) => {
      const b = key && list.length > 1 ? best(key, dir) : null;
      return `<tr><th>${n}</th>${list.map(c => `<td class="${b !== null && c[key] === b ? 'best' : ''}">${esc(fn(c))}${b !== null && c[key] === b ? ' <i class="bi bi-trophy-fill"></i>' : ''}</td>`).join('')}</tr>`;
    }).join('')}</tbody></table></div>`;
  applyPics($('#compareWrap'));
  observeReveal($('#compareWrap'));
}

/* ---------- Мои заказы ---------- */
const REC_META = {
  'Бронь': { i: 'bi-bookmark-star-fill', c: '#ff5a1f' }, 'Тест-драйв': { i: 'bi-car-front-fill', c: '#22d3ee' },
  'Кредит': { i: 'bi-credit-card-fill', c: '#a78bfa' }, 'Trade-in': { i: 'bi-arrow-left-right', c: '#4ade80' },
  'Сервис': { i: 'bi-tools', c: '#facc15' }, 'Обращение': { i: 'bi-chat-dots-fill', c: '#f472b6' }
};
function renderOrders() {
  const types = ['all', ...Object.keys(REC_META)];
  $('#ordersFilter').innerHTML = types.map(t => {
    const n = t === 'all' ? state.records.length : state.records.filter(r => r.type === t).length;
    return `<button class="brand-tab ${state.ordersFilter === t ? 'active' : ''}" data-of="${t}">${t === 'all' ? 'Все записи' : t}<span>${n}</span></button>`;
  }).join('');
  const list = state.records.filter(r => state.ordersFilter === 'all' || r.type === state.ordersFilter);
  const bookings = state.records.filter(r => r.type === 'Бронь');
  $('#ordStats').innerHTML = `
    <div class="col-6 col-md-3"><div class="stat-box"><b>${state.records.length}</b><span>всего записей</span></div></div>
    <div class="col-6 col-md-3"><div class="stat-box"><b>${bookings.length}</b><span>бронирований</span></div></div>
    <div class="col-6 col-md-3"><div class="stat-box"><b>${fmt(bookings.reduce((s, r) => s + (r.total || 0), 0))}</b><span>сумма броней</span></div></div>
    <div class="col-6 col-md-3"><div class="stat-box"><b>${state.records.filter(r => r.type === 'Тест-драйв').length}</b><span>тест-драйвов</span></div></div>`;
  if (!list.length) {
    $('#ordersList').innerHTML = `<div class="empty-state"><i class="bi bi-receipt"></i><h5>Записей пока нет</h5>
      <p class="text-secondary">Забронируйте автомобиль или запишитесь на тест-драйв — данные появятся здесь и сохранятся в файл.</p>
      <a href="#catalog" class="btn btn-accent" data-page="catalog">Выбрать автомобиль</a></div>`;
    return;
  }
  $('#ordersList').innerHTML = list.map((r, i) => {
    const m = REC_META[r.type] || { i: 'bi-file-earmark', c: '#999' };
    const det = Object.entries(r.details || {}).map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');
    return `<div class="order-card reveal" style="--d:${Math.min(i, 8) * 50}ms;--c:${m.c}">
      <div class="d-flex justify-content-between flex-wrap gap-2 align-items-center">
        <div class="d-flex align-items-center gap-2 flex-wrap"><span class="rec-type"><i class="bi ${m.i}"></i> ${r.type}</span><b>№ ${r.id}</b><span class="small text-secondary">${dateStr(r.createdAt)}</span></div>
        <select class="form-select form-select-sm status-sel" data-status="${r.id}">${['Новая', 'В обработке', 'Подтверждена', 'Выполнена', 'Отменена'].map(s => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
      </div>
      <div class="row g-3 mt-1">
        <div class="col-md-8">
          ${r.car ? `<div class="fw-bold mb-1"><i class="bi bi-car-front"></i> ${esc(r.car.name)} ${r.car.year ? '(' + r.car.year + ')' : ''}</div>` : ''}
          <div class="small mb-2"><i class="bi bi-person"></i> ${esc(r.customer?.name)} · ${esc(r.customer?.phone)} ${r.customer?.email ? '· ' + esc(r.customer.email) : ''}</div>
          <div class="rec-details">${det}</div>
        </div>
        <div class="col-md-4 text-md-end">
          ${r.total ? `<div class="price">${fmt(r.total)}</div>` : ''}
          <div class="d-flex gap-2 justify-content-md-end mt-2 flex-wrap">
            <button class="btn btn-sm btn-glass" data-dl-json="${r.id}" title="Скачать JSON"><i class="bi bi-filetype-json"></i></button>
            <button class="btn btn-sm btn-glass" data-dl-txt="${r.id}" title="Скачать чек TXT"><i class="bi bi-file-earmark-text"></i></button>
            <button class="btn btn-sm btn-glass text-danger" data-del="${r.id}" title="Удалить"><i class="bi bi-trash"></i></button>
          </div>
        </div>
      </div></div>`;
  }).join('');
  observeReveal($('#ordersList'));
}
function updateFileStatus() {
  const el = $('#fileStatus');
  if (state.fileHandle) el.innerHTML = `<i class="bi bi-check-circle-fill text-success"></i> Подключён файл <b>${esc(state.fileHandle.name)}</b> — каждая новая запись сохраняется в него автоматически.`;
  else el.innerHTML = window.showSaveFilePicker
    ? '<i class="bi bi-info-circle"></i> Файл не подключён. Подключите файл (Chrome / Edge), чтобы все заказы автоматически записывались в один JSON-файл.'
    : '<i class="bi bi-info-circle"></i> Ваш браузер не поддерживает прямую запись в файл — используйте автоскачивание и экспорт.';
}
async function persistAndSync() {
  store.set('afs_records', state.records);
  updateBadges();
  renderOrders();
  if (state.fileHandle) { try { await writeAllToFile(); } catch (e) { console.warn(e); } }
}
function mergeRecords(arr) {
  const ids = new Set(state.records.map(r => r.id));
  let added = 0;
  arr.forEach(r => { if (r && r.id && r.type && !ids.has(r.id)) { state.records.push(r); ids.add(r.id); added++; } });
  state.records.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return added;
}
function initOrdersPage() {
  $('#autoDl').checked = state.autoDownload;
  $('#autoDl').addEventListener('change', e => { state.autoDownload = e.target.checked; store.set('afs_autodl', state.autoDownload); });
  updateFileStatus();
  $('#ordersFilter').addEventListener('click', e => { const b = e.target.closest('[data-of]'); if (b) { state.ordersFilter = b.dataset.of; renderOrders(); } });
  $('#ordersList').addEventListener('click', async e => {
    const j = e.target.closest('[data-dl-json]'), t = e.target.closest('[data-dl-txt]'), d = e.target.closest('[data-del]');
    const find = id => state.records.find(r => r.id === id);
    if (j) { const r = find(j.dataset.dlJson); download(`AFS_${slug(r.type)}_${r.id}.json`, JSON.stringify(r, null, 2)); }
    if (t) { const r = find(t.dataset.dlTxt); download(`AFS_${slug(r.type)}_${r.id}.txt`, '﻿' + recordToText(r), 'text/plain'); }
    if (d && confirmBox('Удалить эту запись?')) {
      state.records = state.records.filter(r => r.id !== d.dataset.del);
      await persistAndSync();
      toast('Запись удалена', 'info');
    }
  });
  $('#ordersList').addEventListener('change', async e => {
    const s = e.target.closest('[data-status]'); if (!s) return;
    const r = state.records.find(x => x.id === s.dataset.status);
    r.status = s.value;
    await persistAndSync();
    toast(`Статус № ${r.id}: ${r.status}`, 'info');
  });
  $('#btnConnectFile').addEventListener('click', async () => {
    if (!window.showSaveFilePicker) { toast('Прямая запись в файл работает в Chrome и Edge. Используйте экспорт.', 'warning'); return; }
    try {
      state.fileHandle = await showSaveFilePicker({ suggestedName: 'afs_orders.json', types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }] });
      await writeAllToFile();
      updateFileStatus();
      toast('Файл подключён. Все заказы сохранены в него.');
    } catch (err) { if (err.name !== 'AbortError') toast('Не удалось подключить файл: ' + err.message, 'danger'); }
  });
  $('#btnOpenFile').addEventListener('click', async () => {
    if (!window.showOpenFilePicker) { $('#importFile').click(); return; }
    try {
      const [h] = await showOpenFilePicker({ types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }] });
      const data = JSON.parse(await (await h.getFile()).text() || '{}');
      const added = mergeRecords(Array.isArray(data) ? data : (data.records || []));
      if ((await h.requestPermission({ mode: 'readwrite' })) === 'granted') { state.fileHandle = h; await writeAllToFile(); }
      await persistAndSync();
      updateFileStatus();
      toast(`Файл открыт, добавлено записей: ${added}`);
    } catch (err) { if (err.name !== 'AbortError') toast('Ошибка чтения файла: ' + err.message, 'danger'); }
  });
  $('#btnExportJSON').addEventListener('click', () => download(`afs_orders_${todayISO()}.json`, allJSON()));
  $('#btnExportCSV').addEventListener('click', () => download(`afs_orders_${todayISO()}.csv`, toCSV(state.records), 'text/csv'));
  $('#btnExportTXT').addEventListener('click', () => download(`afs_orders_${todayISO()}.txt`, '﻿' + (state.records.map(recordToText).join('\r\n\r\n') || 'Записей нет'), 'text/plain'));
  $('#importFile').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      const added = mergeRecords(Array.isArray(data) ? data : (data.records || [data]));
      await persistAndSync();
      toast(`Импортировано записей: ${added}`);
    } catch (err) { toast('Файл не похож на JSON заказов AFS', 'danger'); }
    e.target.value = '';
  });
  $('#btnClearAll').addEventListener('click', async () => {
    if (!state.records.length || !confirmBox('Удалить все записи из браузера? Файлы на диске не будут затронуты.')) return;
    state.records = [];
    await persistAndSync();
    toast('Все записи удалены', 'info');
  });
  $('#scTxt').addEventListener('click', () => { const r = state.lastRecord; if (r) download(`AFS_${slug(r.type)}_${r.id}.txt`, '﻿' + recordToText(r), 'text/plain'); });
  $('#scJson').addEventListener('click', () => { const r = state.lastRecord; if (r) download(`AFS_${slug(r.type)}_${r.id}.json`, JSON.stringify(r, null, 2)); });
}
function confirmBox(msg) { return window.confirm(msg); }

/* ---------- Прелоадер ---------- */
function initPreloader() {
  const pre = $('#preloader');
  const hide = () => { pre.classList.add('hide'); setTimeout(() => pre.remove(), 800); };
  const t0 = performance.now();
  const done = () => setTimeout(hide, Math.max(0, 1300 - (performance.now() - t0)));
  if (document.readyState === 'complete') done(); else addEventListener('load', done, { once: true });
  setTimeout(() => pre.isConnected && hide(), 4500);
}

/* ---------- Старт ---------- */
document.addEventListener('DOMContentLoaded', () => {
  carModal = new bootstrap.Modal('#carModal');
  bookingModal = new bootstrap.Modal('#bookingModal');
  successModal = new bootstrap.Modal('#successModal');
  $('#carModal').addEventListener('shown.bs.modal', mount3D);
  $('#carModal').addEventListener('hidden.bs.modal', () => { Car3D.destroy(); EngineSound.stop(); });
  $$('input[type=tel]').forEach(maskPhone);

  initPreloader();
  initReveal();
  initNav();
  initCurrency();
  initCardActions();
  initHome();
  initCatalogFilters();
  initBooking();
  initTestDrive();
  initCredit();
  initTradeIn();
  initService();
  initOrdersPage();
  Chat.init();
  Photos.onUpdate(c => $$(`[data-pic="${c.id}"]`).forEach(upgradePic));
  Photos.onError(() => toast('Фото не загрузились: нет доступа к Wikipedia / Wikimedia. Проверьте интернет или VPN — пока показываем 3D-модели.', 'warning'));
  setTimeout(() => Photos.load($$('[data-pic]').map(el => el.dataset.pic)), 300);
  updateBadges();
  $('#year').textContent = new Date().getFullYear();
  go(location.hash.slice(1) || 'home', false);
});
