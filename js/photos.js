/* =========================================================
   AFS MOTORS — реальные фотографии автомобилей
   Фото берутся из Wikipedia / Wikimedia Commons (свободные
   лицензии CC) прямо в браузере и кэшируются в localStorage.
   Если интернета нет — показывается нарисованная модель.

   Свои фото: положите файл в папку images/ и пропишите
   в PHOTO_OVERRIDE, например:
   'Chevrolet Cobalt': 'images/cobalt.jpg'
   ========================================================= */

const PHOTO_OVERRIDE = {
  // 'Chevrolet Cobalt': 'images/cobalt.jpg',
};

/* Подсказки, где искать фото: 'Статья Википедии', '#поиск на Commons', '?поиск по Википедии'.
   Для каждой модели в конце автоматически добавляются '#<название>' и '?<название>'. */
const WIKI = {
  'Chevrolet Cobalt': ['#Chevrolet Cobalt 2020 sedan', 'Chevrolet Cobalt (2011)', 'Ravon R4'],
  'Chevrolet Onix': ['Chevrolet Onix'],
  'Chevrolet Tracker': ['#Chevrolet Tracker 2020', 'Chevrolet Tracker (2019)', 'Chevrolet Trax'],
  'Chevrolet Malibu': ['Chevrolet Malibu (ninth generation)', 'Chevrolet Malibu'],
  'Chevrolet Equinox': ['Chevrolet Equinox'],
  'Chevrolet Tahoe': ['Chevrolet Tahoe'],
  'Chevrolet Silverado': ['Chevrolet Silverado'],
  'Chevrolet Camaro ZL1': ['#Chevrolet Camaro ZL1 2019', 'Chevrolet Camaro (sixth generation)'],
  'Chevrolet Corvette Stingray': ['Chevrolet Corvette (C8)'],
  'Cadillac Escalade': ['Cadillac Escalade'],
  'A 200': ['Mercedes-Benz A-Class (W177)', 'Mercedes-Benz A-Class'],
  'C 300 4MATIC': ['Mercedes-Benz C-Class (W206)'],
  'E 300 4MATIC': ['Mercedes-Benz E-Class (W214)'],
  'S 580 4MATIC': ['Mercedes-Benz S-Class (W223)'],
  'Maybach S 680': ['#Mercedes-Maybach S 680', 'Mercedes-Maybach S-Class'],
  'AMG G 63': ['#Mercedes-AMG G 63 2024', 'Mercedes-Benz G-Class (W465)', 'Mercedes-Benz G-Class'],
  'GLC 300 4MATIC': ['Mercedes-Benz GLC (X254)', 'Mercedes-Benz GLC'],
  'GLE 450 4MATIC': ['Mercedes-Benz GLE (V167)', 'Mercedes-Benz GLE'],
  'Maybach GLS 600': ['#Mercedes-Maybach GLS 600', 'Mercedes-Maybach GLS'],
  'AMG GT 63 Coupé': ['#Mercedes-AMG GT 63 C192', 'Mercedes-AMG GT (C192)', 'Mercedes-AMG GT'],
  'CLE 450 Coupé': ['Mercedes-Benz CLE'],
  'EQS 580 4MATIC': ['Mercedes-Benz EQS'],
  'EQE SUV 500': ['Mercedes-Benz EQE SUV', 'Mercedes-Benz EQE'],
  '116i': ['BMW 1 Series (F70)', 'BMW 1 Series'],
  '320i': ['BMW 3 Series (G20)'],
  '530i xDrive': ['BMW 5 Series (G60)'],
  'M3 Competition': ['#BMW M3 Competition G80', 'BMW M3'],
  'M5': ['#BMW M5 G90', 'BMW M5'],
  'M8 Competition Coupé': ['#BMW M8 Competition Coupe', 'BMW 8 Series (G15)'],
  'X3 xDrive30': ['BMW X3 (G45)', 'BMW X3'],
  'X5 xDrive40i': ['BMW X5 (G05)'],
  'X6 M Competition': ['#BMW X6 M Competition F96', 'BMW X6 (G06)'],
  'X7 M60i': ['BMW X7'],
  'XM Label': ['BMW XM'],
  'i4 M50': ['BMW i4'],
  'i7 xDrive60': ['BMW i7', 'BMW 7 Series (G70)'],
  'iX xDrive50': ['BMW iX'],
  'Z4 M40i': ['BMW Z4 (G29)'],
  'Revuelto': ['Lamborghini Revuelto'],
  'Temerario': ['Lamborghini Temerario'],
  'Huracán EVO': ['#Lamborghini Huracán EVO', 'Lamborghini Huracán'],
  'Huracán Tecnica': ['#Lamborghini Huracán Tecnica', 'Lamborghini Huracán'],
  'Huracán STO': ['#Lamborghini Huracán STO', 'Lamborghini Huracán'],
  'Aventador SVJ': ['#Lamborghini Aventador SVJ', 'Lamborghini Aventador'],
  'Countach LPI 800-4': ['Lamborghini Countach LPI 800-4'],
  'Urus S': ['#Lamborghini Urus S', 'Lamborghini Urus'],
  'Urus Performante': ['#Lamborghini Urus Performante', 'Lamborghini Urus'],
  'Urus SE': ['#Lamborghini Urus SE', 'Lamborghini Urus'],
  'Model 3': ['Tesla Model 3'],
  'Model 3 Performance': ['#Tesla Model 3 Performance 2024', 'Tesla Model 3'],
  'Model Y': ['Tesla Model Y'],
  'Model Y Long Range': ['#Tesla Model Y Long Range', 'Tesla Model Y'],
  'Model S': ['Tesla Model S'],
  'Model S Plaid': ['#Tesla Model S Plaid', 'Tesla Model S'],
  'Model X': ['Tesla Model X'],
  'Model X Plaid': ['#Tesla Model X Plaid', 'Tesla Model X'],
  'Cybertruck AWD': ['Tesla Cybertruck'],
  'Cybertruck Cyberbeast': ['#Tesla Cybertruck Cyberbeast', 'Tesla Cybertruck'],
  'Seagull': ['BYD Seagull'],
  'Dolphin': ['BYD Dolphin'],
  'Seal AWD': ['BYD Seal'],
  'Han EV': ['BYD Han'],
  'Song Plus DM-i': ['BYD Song Plus', 'BYD Song'],
  'Sealion 07': ['BYD Sealion 07'],
  'Tang EV': ['BYD Tang'],
  'Yangwang U8': ['Yangwang U8'],
  '001': ['Zeekr 001'],
  '001 FR': ['#Zeekr 001 FR', 'Zeekr 001'],
  '007': ['Zeekr 007'],
  '7X': ['Zeekr 7X'],
  'X': ['Zeekr X'],
  '009': ['Zeekr 009'],
  'L6': ['Li Auto L6'],
  'L7': ['Li Auto L7'],
  'L8': ['Li Auto L8'],
  'L9': ['Li Auto L9'],
  'MEGA': ['Li Auto Mega', 'Li Mega'],
  'T03': ['Leapmotor T03'],
  'B10': ['Leapmotor B10'],
  'C01': ['Leapmotor C01'],
  'C10': ['Leapmotor C10'],
  'C11': ['Leapmotor C11'],
  'C16': ['Leapmotor C16'],
  'S07': ['Deepal S07', 'Changan Deepal S7'],
  'S05': ['Deepal S05'],
  'SL03': ['Deepal SL03', 'Changan Deepal SL03'],
  'L07': ['Deepal L07'],
  'G318': ['Deepal G318'],
  '911 Carrera': ['Porsche 911 (992)'],
  '911 Turbo S': ['#Porsche 911 Turbo S 992', 'Porsche 911 (992)'],
  '911 GT3 RS': ['#Porsche 911 GT3 RS 992', 'Porsche 911 GT3'],
  '718 Cayman GTS 4.0': ['#Porsche 718 Cayman GTS 4.0', 'Porsche 982'],
  'Taycan 4S': ['Porsche Taycan'],
  'Taycan Turbo S': ['#Porsche Taycan Turbo S', 'Porsche Taycan'],
  'Panamera 4': ['Porsche Panamera'],
  'Cayenne': ['Porsche Cayenne'],
  'Cayenne Turbo E-Hybrid': ['#Porsche Cayenne Turbo E-Hybrid', 'Porsche Cayenne'],
  'Macan 4 Electric': ['#Porsche Macan 4 Electric', 'Porsche Macan Electric', 'Porsche Macan']
};

const Photos = (() => {
  const WP = 'https://en.wikipedia.org/w/api.php';
  const CM = 'https://commons.wikimedia.org/w/api.php';
  const KEY = 'afs_photos_v1';
  const BAD_MAIN = /logo|emblem|badge|interior|innenraum|innen|cockpit|dashboard|armaturen|engine|motorraum|steering|seat|wheel|rim\b|felge|detail|trunk|kofferraum|charging|charger|plug|tail ?light|headlight|scheinwerfer|\.svg|\.tif/i;
  const BAD_GALLERY = /logo|emblem|badge|\.svg|\.tif|diagram|map/i;
  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const subs = [];
  const gcache = {};
  let loading = null;

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) {} };
  const qs = o => Object.entries(o).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
  /* Запрос с тайм-аутом 10 с и повтором при перегрузке (429/5xx) */
  async function j(url, tries = 3) {
    for (let a = 1; a <= tries; a++) {
      const ac = new AbortController(), t = setTimeout(() => ac.abort(), 10000);
      try {
        const r = await fetch(url, { signal: ac.signal });
        clearTimeout(t);
        if (r.ok) return r.json();
        if (r.status !== 429 && r.status < 500) throw new Error('HTTP ' + r.status);
      } catch (e) {
        clearTimeout(t);
        if (e.name === 'AbortError') throw new TypeError('timeout');
        throw e;   // сеть недоступна — без повторов
      }
      await new Promise(res => setTimeout(res, 800 * a));
    }
    throw new TypeError('network');
  }
  let status = 'idle';                 // idle | loading | ok | error
  const errSubs = [];
  function fail(e) {
    if (status === 'error') return;
    status = 'error';
    console.warn('AFS: нет доступа к Wikipedia / Wikimedia — фото не загружаются', e);
    errSubs.forEach(fn => fn(e));
  }
  const pending = {};
  const plain = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  /* Совпадает ли имя файла с моделью (доля слов модели в названии файла) */
  function match(c, file, need = .67) {
    const f = ' ' + plain(file) + ' ';
    const words = plain(c.brand === 'GM' ? c.model : c.brand.split('-')[0] + ' ' + c.model).split(' ')
      .filter(w => w && !['4matic', 'coupe', 'xdrive', 'awd', 'ev', 'dm', 'i', 'auto', 'benz'].includes(w));
    if (!words.length) return true;
    const hit = words.filter(w => f.includes(' ' + w + ' ')).length;
    return hit / words.length >= need;
  }
  function candidates(c) { return [...(WIKI[c.model] || []), '#' + c.name, '?' + c.name]; }

  async function articles(titles) {
    const out = {};
    for (let i = 0; i < titles.length; i += 40) {
      const chunk = titles.slice(i, i + 40);
      const d = await j(WP + '?' + qs({ action: 'query', format: 'json', origin: '*', redirects: 1, prop: 'pageimages', piprop: 'thumbnail', pithumbsize: 960, titles: chunk.join('|') }));
      const map = {};
      chunk.forEach(t => { map[t] = t; });
      const follow = arr => (arr || []).forEach(n => { for (const k in map) if (map[k] === n.from) map[k] = n.to; });
      follow(d.query?.normalized); follow(d.query?.redirects);
      const pages = Object.values(d.query?.pages || {});
      for (const k in map) {
        const p = pages.find(x => x.title === map[k]);
        if (p && p.thumbnail) out[k] = { src: p.thumbnail.source, w: p.thumbnail.width, h: p.thumbnail.height, page: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(p.title.replace(/ /g, '_')), credit: 'Wikipedia' };
      }
    }
    return out;
  }
  async function commons(q, limit = 15) {
    const d = await j(CM + '?' + qs({ action: 'query', format: 'json', origin: '*', generator: 'search', gsrnamespace: 6, gsrlimit: limit, gsrsearch: 'filetype:bitmap ' + q, prop: 'imageinfo', iiprop: 'url|size', iiurlwidth: 960 }));
    return Object.values(d.query?.pages || {}).sort((a, b) => a.index - b.index)
      .filter(p => p.imageinfo && p.imageinfo[0])
      .map(p => { const ii = p.imageinfo[0]; return { src: ii.thumburl || ii.url, w: ii.width, h: ii.height, file: p.title, page: ii.descriptionurl, credit: 'Wikimedia Commons' }; });
  }
  async function wsearch(q) {
    const d = await j(WP + '?' + qs({ action: 'query', format: 'json', origin: '*', generator: 'search', gsrsearch: q, gsrlimit: 3, gsrnamespace: 0, prop: 'pageimages', piprop: 'thumbnail', pithumbsize: 960 }));
    const p = Object.values(d.query?.pages || {}).sort((a, b) => a.index - b.index).find(x => x.thumbnail);
    return p ? { src: p.thumbnail.source, page: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(p.title.replace(/ /g, '_')), credit: 'Wikipedia' } : null;
  }
  const goodMain = (c, im) => !BAD_MAIN.test(im.file) && im.w >= im.h * 1.2 && im.w >= 700 && match(c, im.file);

  async function resolve(c, art) {
    for (const cand of candidates(c)) {
      try {
        if (cand[0] === '#') { const im = (await commons(cand.slice(1))).find(x => goodMain(c, x)); if (im) return im; }
        else if (cand[0] === '?') { const r = await wsearch(cand.slice(1)); if (r) return r; }
        else if (art[cand]) return art[cand];
      } catch (e) { if (e instanceof TypeError) throw e; }   // сеть недоступна
    }
    return null;
  }

  function store(c, r) {
    cache[c.name] = { src: r.src, page: r.page, credit: r.credit };
    save();
    subs.forEach(fn => fn(c));
  }
  /* Срочно найти фото одной машины (при открытии карточки) */
  function ensure(c) {
    if (get(c)) return Promise.resolve(get(c));
    if (status === 'error') return Promise.resolve(null);
    if (pending[c.name]) return pending[c.name];
    pending[c.name] = (async () => {
      try {
        const art = await articles(candidates(c).filter(t => !/^[#?]/.test(t)));
        const r = await resolve(c, art);
        if (r) { store(c, r); if (status !== 'error') status = 'ok'; }
        return r;
      } catch (e) { fail(e); return null; }
      finally { delete pending[c.name]; }
    })();
    return pending[c.name];
  }
  /* Фоновая загрузка фото для всех машин (сначала — те, что на экране) */
  function load(firstIds = []) {
    if (loading) return loading;
    status = 'loading';
    loading = (async () => {
      const order = [...new Set([...firstIds.map(Number), ...CARS.map(c => c.id)])].map(id => CARS.find(c => c.id === id)).filter(Boolean);
      const need = order.filter(c => !get(c));
      if (!need.length) { status = 'ok'; return; }
      const titles = [...new Set(need.flatMap(c => candidates(c).filter(t => !/^[#?]/.test(t))))];
      let art;
      try { art = await articles(titles); } catch (e) { fail(e); loading = null; return; }
      status = 'ok';
      // Сначала всё, что нашлось в статьях Википедии, — сразу
      need.forEach(c => { const cand = candidates(c); if (cand[0][0] !== '#' && art[cand[0]] && !get(c)) store(c, art[cand[0]]); });
      const rest = need.filter(c => !get(c));
      let i = 0;
      const worker = async () => {
        while (i < rest.length) {
          const c = rest[i++];
          if (get(c)) continue;
          try { const r = await resolve(c, art); if (r) store(c, r); }
          catch (e) { await new Promise(res => setTimeout(res, 1500)); }
        }
      };
      await Promise.all([worker(), worker(), worker()]);
    })();
    return loading;
  }

  function get(c) {
    const own = PHOTO_OVERRIDE[c.name] || PHOTO_OVERRIDE[c.model];
    if (own) return { src: own, page: null, credit: 'AFS MOTORS' };
    return cache[c.name] || null;
  }
  /* Маленькая версия для карточек (стандартный размер миниатюр Wikimedia) */
  const small = src => src.replace(/\/960px-/, '/500px-');

  async function gallery(c) {
    if (gcache[c.name]) return gcache[c.name];
    const out = [], seen = new Set();
    const add = im => { if (im && im.src && !seen.has(im.src)) { seen.add(im.src); out.push(im); } };
    add(get(c) || await ensure(c));
    if (status === 'error') return out;
    try {
      const list = await commons(c.name, 30);
      list.filter(im => !BAD_GALLERY.test(im.file) && im.w >= 600 && match(c, im.file, .6)).forEach(add);
      if (out.length < 4) {
        const art = (WIKI[c.model] || []).find(t => !/^[#?]/.test(t));
        if (art) (await commons(art, 20)).filter(im => !BAD_GALLERY.test(im.file) && im.w >= 600).forEach(add);
      }
    } catch (e) { if (!out.length) { fail(e); return out; } }
    return (gcache[c.name] = out.slice(0, 10));
  }

  const onUpdate = fn => subs.push(fn);
  const onError = fn => errSubs.push(fn);
  const clear = () => { cache = {}; save(); loading = null; status = 'idle'; };

  return { load, ensure, get, small, gallery, onUpdate, onError, clear, get status() { return status; } };
})();
