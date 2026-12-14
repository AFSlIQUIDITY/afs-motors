/* =========================================================
   AFS MOTORS — ИИ-консультант (чат поддержки)
   Работает прямо в браузере: понимает русский текст, ищет
   модели по каталогу, подбирает авто по бюджету/кузову/топливу,
   считает кредит, отвечает на частые вопросы.
   ========================================================= */

const Chat = (() => {
  let box, msgs, input, opened = false, greeted = false, lastCar = null;

  const ALIAS = {
    'модель': 'model', 'кобальт': 'cobalt', 'оникс': 'onix', 'трекер': 'tracker', 'эквинокс': 'equinox',
    'малибу': 'malibu', 'тахо': 'tahoe', 'камаро': 'camaro', 'корвет': 'corvette', 'сильверадо': 'silverado',
    'эскалейд': 'escalade', 'гелик': 'g 63', 'гелендваген': 'g 63', 'гелентваген': 'g 63', 'гелек': 'g 63',
    'майбах': 'maybach', 'урус': 'urus', 'уракан': 'huracan', 'хуракан': 'huracan', 'ревуэльто': 'revuelto',
    'авентадор': 'aventador', 'каунтач': 'countach', 'темерарио': 'temerario', 'кибертрак': 'cybertruck',
    'сайбертрак': 'cybertruck', 'плейд': 'plaid', 'плед': 'plaid', 'сил': 'seal', 'хан': 'han', 'танг': 'tang',
    'дельфин': 'dolphin', 'долфин': 'dolphin', 'сигал': 'seagull', 'чайка': 'seagull', 'сонг': 'song',
    'силайон': 'sealion', 'янван': 'yangwang', 'кайен': 'cayenne', 'каен': 'cayenne', 'макан': 'macan',
    'тайкан': 'taycan', 'панамера': 'panamera', 'каррера': 'carrera', 'кайман': 'cayman', 'мега': 'mega',
    'перформанс': 'performance', 'турбо': 'turbo'
  };
  const BRANDW = {
    gm: 'GM', chevrolet: 'GM', шевроле: 'GM', шевролет: 'GM', шеви: 'GM', кадиллак: 'GM', cadillac: 'GM',
    mercedes: 'Mercedes-Benz', мерс: 'Mercedes-Benz', мерседес: 'Mercedes-Benz', benz: 'Mercedes-Benz', mercedesbenz: 'Mercedes-Benz',
    bmw: 'BMW', бмв: 'BMW', бэха: 'BMW', беха: 'BMW', lamborghini: 'Lamborghini', ламбо: 'Lamborghini',
    ламборгини: 'Lamborghini', ламборджини: 'Lamborghini', lambo: 'Lamborghini', tesla: 'Tesla', тесла: 'Tesla',
    теслу: 'Tesla', byd: 'BYD', бид: 'BYD', бяд: 'BYD', бвд: 'BYD', zeekr: 'ZEEKR', зикр: 'ZEEKR', зекр: 'ZEEKR',
    li: 'Li Auto', лисян: 'Li Auto', lixiang: 'Li Auto', лиауто: 'Li Auto', leapmotor: 'Leapmotor',
    липмотор: 'Leapmotor', лип: 'Leapmotor', deepal: 'Deepal', дипал: 'Deepal', porsche: 'Porsche', порше: 'Porsche', порш: 'Porsche'
  };
  const HOMO = { 'х': 'x', 'м': 'm', 'с': 'c', 'е': 'e', 'а': 'a', 'т': 't', 'к': 'k', 'л': 'l', 'и': 'i', 'з': 'z', 'у': 'u', 'в': 'v', 'о': 'o', 'р': 'p', 'г': 'g' };

  const n = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[áàâ]/g, 'a').replace(/[éè]/g, 'e').replace(/-/g, '');
  function tokens(s) {
    return n(s).split(/[^a-zа-я0-9]+/).filter(Boolean)
      .map(t => (/\d/.test(t) && /[а-я]/.test(t)) ? t.replace(/[а-я]/g, ch => HOMO[ch] || ch) : t)
      .flatMap(t => (ALIAS[t] || t).split(' '));
  }

  let KEYS = null;
  function keys() {
    if (KEYS) return KEYS;
    KEYS = CARS.map(c => {
      const kt = tokens(c.model).filter(t => !['chevrolet', 'cadillac', 'amg'].includes(t));
      const t0 = kt[0];
      const short = (kt.length > 1 && (t0 === 'model' || (t0.length <= 2 && !/\d/.test(t0)))) ? t0 + ' ' + kt[1] : t0;
      return { c, full: kt.join(' '), short };
    });
    return KEYS;
  }
  function findCars(text) {
    const pad = ' ' + tokens(text).join(' ') + ' ';
    let best = 0, res = [];
    keys().forEach(k => {
      let sc = 0;
      if (pad.includes(' ' + k.full + ' ')) sc = 100 + k.full.length;
      else if (pad.includes(' ' + k.short + ' ')) sc = 50 + k.short.length;
      if (sc > best) { best = sc; res = [k.c]; } else if (sc && sc === best) res.push(k.c);
    });
    return res;
  }

  function parse(text) {
    const raw = n(text), tk = tokens(text);
    const q = { brands: new Set(), fuel: null, type: null, max: null, min: null, seats: null, sup: null };
    tk.forEach(t => BRANDW[t] && q.brands.add(BRANDW[t]));
    if (/li\s*auto|ли\s*авто/.test(raw)) q.brands.add('Li Auto');
    if (/mercedes|мерседес/.test(raw)) q.brands.add('Mercedes-Benz');

    const num = (str, unit) => {
      let v = parseFloat(str.replace(/\s/g, '').replace(',', '.'));
      if (isNaN(v)) return null;
      if (/^(k|к|тыс)/.test(unit || '')) v *= 1000;
      else if (/^(млн|миллион)/.test(unit || '')) v *= 1e6;
      else if (v < 1000) v *= 1000;
      if (/сум/.test(raw) || v >= 1e7) v = v / CONFIG.usdToUzs;
      return Math.round(v);
    };
    const mMax = raw.match(/(?:^|\s)(?:до|дешевле|не дороже|бюджет\S*|в пределах|максимум|за)\s*\$?\s*(\d[\d\s.,]*)\s*(k|к(?![а-я])|тыс\S*|млн|миллион\S*)?/);
    if (mMax) q.max = num(mMax[1], mMax[2]);
    const mMin = raw.match(/(?:^|\s)(?:от|дороже)\s*\$?\s*(\d[\d\s.,]*)\s*(k|к(?![а-я])|тыс\S*|млн|миллион\S*)?/);
    if (mMin) q.min = num(mMin[1], mMin[2]);

    if (/электр|electr|\bev\b|электрокар/.test(raw)) q.fuel = 'electric';
    else if (/гибрид|hybrid|phev|erev/.test(raw)) q.fuel = 'hybrid';
    else if (/бензин|двс|v8|v12|v10/.test(raw)) q.fuel = 'petrol';

    if (/кроссовер|внедорожник|джип|suv|паркетник/.test(raw)) q.type = 'suv';
    else if (/седан/.test(raw)) q.type = 'sedan';
    else if (/купе|спорткар|суперкар|спортивн/.test(raw)) q.type = 'coupe';
    else if (/пикап/.test(raw)) q.type = 'pickup';
    else if (/хэтч|хетч|малолитраж|городск/.test(raw)) q.type = 'hatch';
    else if (/минив[эе]н/.test(raw)) q.type = 'van';

    const ms = raw.match(/(\d)\s*мест/);
    if (ms) q.seats = +ms[1];
    else if (/больш\w* семь|многодет|семь мест|7 мест|третий ряд|3 ряд/.test(raw)) q.seats = 6;
    else if (/семейн/.test(raw) && !q.type) q.seats = 5;

    if (/быстр/.test(raw) || (/разгон/.test(raw) && /сам|лучш|минимальн|динамичн/.test(raw))) q.sup = 'fast';
    else if (/мощн/.test(raw)) q.sup = 'power';
    else if (/запас хода|дальн/.test(raw)) q.sup = 'range';
    else if (/максимальн\w* скорост|скоростн/.test(raw)) q.sup = 'top';
    else if (/(сам\w*|очень) дорог|роскош|люкс|элитн/.test(raw)) q.sup = 'expensive';
    else if (/дешев|бюджетн|недорог|эконом/.test(raw) && !q.max) q.sup = 'cheap';
    return q;
  }
  const hasQ = q => q.fuel || q.type || q.max || q.min || q.seats || q.sup;

  function rangeKm(c) { const m = String(c.range).match(/(\d+)\s*км/); return m ? +m[1] : 0; }
  function select(q) {
    let list = CARS.filter(c =>
      (!q.brands.size || q.brands.has(c.brand)) &&
      (!q.fuel || (q.fuel === 'hybrid' ? ['hybrid', 'erev'].includes(c.fuel) : c.fuel === q.fuel)) &&
      (!q.type || c.type === q.type) && (!q.max || c.price <= q.max) && (!q.min || c.price >= q.min) &&
      (!q.seats || c.seats >= q.seats));
    const sorters = {
      fast: (a, b) => a.acc - b.acc, power: (a, b) => b.hp - a.hp, top: (a, b) => b.top - a.top,
      range: (a, b) => rangeKm(b) - rangeKm(a), expensive: (a, b) => b.price - a.price, cheap: (a, b) => a.price - b.price
    };
    if (q.sup) list.sort(sorters[q.sup]);
    else if (q.max) list.sort((a, b) => b.price - a.price);
    else list.sort((a, b) => a.price - b.price);
    return list;
  }

  /* ---------- Вёрстка ответов ---------- */
  const monthly = (price, dp = .3, n = 60, rate = CONFIG.creditRate) => {
    const loan = price * (1 - dp), r = rate / 1200;
    return loan * r / (1 - Math.pow(1 + r, -n));
  };
  function carRow(c) {
    return `<div class="chat-car" data-chat-open="${c.id}">
      <div class="cc-img pic" data-pic="${c.id}">${Car3D.svg(c.type, c.colors[c.defColor].h)}</div>
      <div class="cc-info"><b>${c.name}</b><small>${c.hp} л.с. · 0–100 за ${c.acc} с · ${FUELS[c.fuel].n}</small><span class="cc-price">${fmt(c.price)}</span></div>
    </div>`;
  }
  const btn = (label, attr, icon = 'bi-arrow-right') => `<button class="chat-act" ${attr}><i class="bi ${icon}"></i> ${label}</button>`;
  const chips = arr => `<div class="chat-chips-inline">${arr.map(t => `<button class="chip-q" data-chat-q="${t}">${t}</button>`).join('')}</div>`;

  function carAnswer(c, raw) {
    lastCar = c;
    let extra = '';
    if (/кредит|рассроч|в месяц|ежемесяч/.test(raw))
      extra += `<p class="mb-1">💳 В кредит: взнос 30%, 60 мес. под ${CONFIG.creditRate}% — около <b>${fmt(monthly(c.price))}/мес</b>.</p>`;
    if (/звук|послушать|рев|выхлоп|завести/.test(raw)) setTimeout(() => quickSound(c.id), 300);
    return `<p class="mb-2">Вот информация по <b>${c.name}</b>:</p>${carRow(c)}
      <ul class="chat-specs">
        <li><span>Двигатель</span><b>${c.engine}</b></li>
        <li><span>Мощность</span><b>${c.hp} л.с. / ${c.nm} Нм</b></li>
        <li><span>Разгон 0–100</span><b>${c.acc} с</b></li>
        <li><span>Макс. скорость</span><b>${c.top} км/ч</b></li>
        <li><span>${c.fuel === 'electric' ? 'Запас хода' : 'Расход'}</span><b>${c.range}</b></li>
        <li><span>Наличие</span><b>${c.stock}</b></li>
      </ul>${extra}
      <div class="chat-acts">${btn('Конфигуратор и 360°', `data-chat-open="${c.id}"`, 'bi-box')}${btn('Звук мотора', `data-chat-sound="${c.id}"`, 'bi-volume-up')}${btn('Тест-драйв', `data-chat-td="${c.id}"`, 'bi-car-front')}</div>`;
  }
  function listAnswer(list, title, topOnly) {
    if (!list.length) return `К сожалению, по таким параметрам ничего не нашлось 😔 Попробуйте увеличить бюджет или убрать часть условий.` +
      chips(['Электромобили до $40 000', 'Кроссоверы до $35 000', 'Самый быстрый']);
    const top = list.slice(0, 5);
    const head = topOnly ? `<p class="mb-2">${title} — топ-${top.length} из ${list.length} моделей:</p>` : `<p class="mb-2">${title} — нашёл <b>${list.length}</b>. Лучшие варианты:</p>`;
    return `${head}${top.map(carRow).join('')}
      ${list.length > 5 && !topOnly ? `<div class="small text-secondary mt-1">…и ещё ${list.length - 5} в каталоге.</div>` : ''}
      <div class="chat-acts">${btn('Открыть каталог', 'data-chat-go="catalog"', 'bi-grid')}</div>`;
  }
  function brandAnswer(bk) {
    const b = BRANDS.find(x => x.key === bk), list = CARS.filter(c => c.brand === bk).sort((a, c) => a.price - c.price);
    const min = list[0].price, max = list[list.length - 1].price;
    return `<p class="mb-2"><b>${b.title}</b> (${b.full}, ${b.country}): у нас <b>${list.length}</b> моделей — от <b>${fmt(min)}</b> до <b>${fmt(max)}</b>.</p>
      ${list.slice(0, 4).map(carRow).join('')}
      <div class="chat-acts">${btn('Все модели ' + b.title, `data-chat-brand="${bk}"`, 'bi-grid-3x3-gap')}</div>`;
  }

  const INFO = [
    { re: /кредит|рассроч|лизинг|ипотек|в долг/, a: () => `💳 <b>Кредит и рассрочка</b><br>• первый взнос от 20%<br>• срок до 84 месяцев<br>• ставка от ${CONFIG.creditRate}% годовых, решение за 30 минут<br>• рассрочка 0% на 12 мес. для части моделей Chevrolet.<br>Посчитать платёж можно в калькуляторе.` + `<div class="chat-acts">${btn('Кредитный калькулятор', 'data-chat-go="credit"', 'bi-calculator')}</div>` },
    { re: /тест.?драйв|прокатит|попробовать|покатат/, a: () => `🚗 Тест-драйв бесплатный, около 30–40 минут. Нужны паспорт и водительское удостоверение. Выберите машину, дату и время в форме:` + `<div class="chat-acts">${btn('Записаться на тест-драйв', 'data-chat-go="testdrive"', 'bi-calendar-check')}</div>` },
    { re: /брон|забронир|заказ|купить|покупк|оформ/, a: () => `📝 <b>Как забронировать:</b><br>1) откройте модель в каталоге;<br>2) выберите цвет, комплектацию, опции и салон;<br>3) нажмите «Забронировать» и заполните форму.<br>Бронь держится 72 часа, данные заказа сохраняются в файл (JSON) и в разделе «Мои заказы».` + `<div class="chat-acts">${btn('Перейти в каталог', 'data-chat-go="catalog"', 'bi-grid')}${btn('Мои заказы', 'data-chat-go="orders"', 'bi-receipt')}</div>` },
    { re: /адрес|где вы|где наход|как доехать|контакт|телефон|номер|график|время работ|часы работ|режим|открыт/, a: () => `📍 ${CONFIG.address}<br>📞 ${CONFIG.phone}<br>✉️ ${CONFIG.email}<br>🕘 ${CONFIG.hours}<br>Филиалы: ${BRANCHES.join(', ')}.` + `<div class="chat-acts">${btn('Контакты и карта', 'data-chat-go="contacts"', 'bi-geo-alt')}</div>` },
    { re: /доставк|привез|под заказ|сроки|сколько ждать/, a: () => `🚚 Автомобили «в наличии» выдаём за 1–3 дня. Модели под заказ — 30–45 дней. Доставка по Узбекистану автовозом, по Ташкенту — бесплатно.` },
    { re: /гарант/, a: () => `🛡 Гарантия на новые авто: 3 года или 100 000 км. На батарею электромобилей — 8 лет или 160 000 км. Обслуживание — в нашем сервисе.` },
    { re: /trade|трейд|обмен|сдать свою|продать свою|старую машин/, a: () => `🔁 Trade-in: оцениваем ваш автомобиль за 30 минут и засчитываем его стоимость как первый взнос. Предварительная онлайн-оценка:` + `<div class="chat-acts">${btn('Онлайн-оценка Trade-in', 'data-chat-go="tradein"', 'bi-arrow-left-right')}</div>` },
    { re: /сервис|(?:^|\s)то(?![а-я])|техобслуж|ремонт|диагност|шиномонтаж|детейл/, a: () => `🔧 Сервис AFS: ТО, диагностика, обслуживание электромобилей, шиномонтаж, детейлинг и кузовной ремонт.` + `<div class="chat-acts">${btn('Записаться в сервис', 'data-chat-go="service"', 'bi-tools')}</div>` },
    { re: /сравн/, a: () => `⚖️ Нажмите значок <i class="bi bi-arrow-left-right"></i> на карточках (до 3 машин), потом откройте раздел «Сравнение».` + `<div class="chat-acts">${btn('Сравнение', 'data-chat-go="compare"', 'bi-layout-three-columns')}</div>` },
    { re: /цвет|комплектац|опци|салон|кож/, a: () => `🎨 В карточке модели доступен конфигуратор: цвета кузова (меняются прямо на 3D-модели), комплектации, опции и цвет салона. Итоговая цена пересчитывается сразу.` },
    { re: /360|3d|вращ|обзор|звук|мотор|двигател/, a: () => `🔄 В карточке модели есть обзор 360° (тяните мышью или пальцем, колёсиком — зум, кнопка фар) и кнопка «Завести двигатель»: звучат V8, V10, V12, оппозитный мотор Porsche и электромоторы.` },
    { re: /оплат|налич|карт|перевод|uzcard|humo|visa/, a: () => `💵 Оплата: наличные, банковский перевод, карты UzCard / Humo / Visa, кредит и лизинг для юрлиц.` },
    { re: /скидк|акци|подар|распродаж|бонус/, a: () => `🎁 Сейчас идёт акция месяца: зимний пакет или КАСКО в подарок при бронировании, а также выгода до 5% при Trade-in. Таймер акции — на главной странице.` },
    { re: /кто ты|ты бот|ты робот|ты ии|как тебя зовут|что умеешь|помощ|help/, a: () => `🤖 Я ИИ-консультант AFS MOTORS. Могу:<br>• рассказать про любую из ${CARS.length} моделей;<br>• подобрать авто по бюджету, кузову и типу топлива;<br>• посчитать кредит;<br>• записать на тест-драйв и подсказать, как забронировать.` + chips(['Подбери SUV до $50 000', 'Самый мощный электромобиль', 'Сколько стоит Tracker?']) },
    { re: /оператор|менеджер|человек|живой|позвонит|перезвон/, a: () => `👨‍💼 Оставьте номер в форме «Контакты» — менеджер перезвонит в течение 15 минут в рабочее время. Или звоните: <b>${CONFIG.phone}</b>.` + `<div class="chat-acts">${btn('Оставить заявку', 'data-chat-go="contacts"', 'bi-telephone')}</div>` }
  ];

  function reply(text) {
    const raw = n(text);
    if (/^(привет|здравств|добр\w* (день|утро|вечер)|салам|ассалом|assalom|salom|hello|hi|хай)(?![а-яa-z])/.test(raw) && raw.split(/\s+/).length <= 3)
      return `Здравствуйте! 👋 Рад помочь с выбором автомобиля. Расскажите, что ищете: бюджет, кузов, электро или бензин?` + chips(['Подбери до $30 000', 'Электромобили', 'Самый быстрый', 'Адрес салона']);
    if (/спасиб|рахмат|rahmat|благодар|thanks/.test(raw)) return `Пожалуйста! 😊 Если появятся вопросы — пишите, я на связи.`;
    if (/^(пока|до свидан|хайр)/.test(raw)) return `Всего доброго! Ждём вас в AFS MOTORS 🚘`;

    const found = findCars(text);
    if (found.length === 1) return carAnswer(found[0], raw);
    if (found.length > 1) return listAnswer(found, 'Похожие модели');

    const q = parse(text);
    const infoHit = INFO.find(i => i.re.test(raw));

    // Уточнение по последней обсуждаемой машине
    if (lastCar && !q.brands.size && !hasQ(q) && /цен|стоит|сколько|разгон|мощн|звук|расход|запас|кредит|брон|цвет|е[её]|эту|этот|она|(?:^|\s)он(?![а-я])/.test(raw)) {
      if (/брон|заказ/.test(raw)) { setTimeout(() => openCar(lastCar.id), 400); return `Открываю конфигуратор <b>${lastCar.name}</b> — выберите цвет и комплектацию, затем нажмите «Забронировать».`; }
      return carAnswer(lastCar, raw);
    }
    if (hasQ(q)) {
      const parts = [];
      if (q.brands.size) parts.push([...q.brands].join(', '));
      if (q.type) parts.push(TYPES[q.type].toLowerCase());
      if (q.fuel) parts.push(q.fuel === 'electric' ? 'электро' : q.fuel === 'hybrid' ? 'гибриды' : 'бензин');
      if (q.min) parts.push('от ' + fmt(q.min));
      if (q.max) parts.push('до ' + fmt(q.max));
      if (q.seats) parts.push(`от ${q.seats} мест`);
      const supT = { fast: 'Самые быстрые', power: 'Самые мощные', top: 'Максимальная скорость', range: 'Наибольший запас хода', expensive: 'Самые премиальные', cheap: 'Самые доступные' };
      const list = select(q);
      if (q.sup && list.length && !q.max && !q.min) lastCar = list[0];
      return listAnswer(list, (q.sup ? supT[q.sup] : 'Подбор') + (parts.length ? ` (${parts.join(', ')})` : ''), !!q.sup);
    }
    if (q.brands.size === 1 && !infoHit) return brandAnswer([...q.brands][0]);
    if (infoHit) return infoHit.a();
    if (q.brands.size > 1) return listAnswer(select(q), 'Модели ' + [...q.brands].join(' и '));

    return `Хм, не совсем понял вопрос 🤔 Попробуйте так:` +
      chips(['Сколько стоит BMW X5?', 'Электро кроссовер до $45 000', 'Самый быстрый', 'Как оформить кредит?', 'Где вы находитесь?']);
  }

  /* ---------- UI ---------- */
  function time() { return new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); }
  function add(html, who) {
    const el = document.createElement('div');
    el.className = 'msg ' + who;
    el.innerHTML = `<div class="bubble">${html}</div><div class="msg-time">${time()}</div>`;
    msgs.appendChild(el);
    if (typeof applyPics === 'function') applyPics(el);
    msgs.scrollTop = msgs.scrollHeight;
  }
  function botSay(html, delay) {
    const t = document.createElement('div');
    t.className = 'msg bot typing-msg';
    t.innerHTML = '<div class="bubble"><span class="typing"><i></i><i></i><i></i></span></div>';
    msgs.appendChild(t);
    msgs.scrollTop = msgs.scrollHeight;
    setTimeout(() => { t.remove(); add(html, 'bot'); }, delay ?? (450 + Math.random() * 650));
  }
  function send(text) {
    text = text.trim();
    if (!text) return;
    add(text.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m])), 'user');
    input.value = '';
    let answer;
    try { answer = reply(text); } catch (e) { console.error(e); answer = 'Произошла ошибка, попробуйте переформулировать вопрос.'; }
    botSay(answer);
  }
  function open() {
    opened = true;
    box.classList.add('open');
    document.getElementById('chatBadge').classList.add('d-none');
    document.getElementById('chatTeaser')?.remove();
    if (!greeted) {
      greeted = true;
      botSay(`Здравствуйте! 👋 Я <b>ИИ-консультант AFS MOTORS</b>.<br>Помогу выбрать автомобиль из ${CARS.length} моделей, посчитать кредит или записать на тест-драйв.` +
        chips(['Подбери авто до $40 000', 'Электромобили', 'Самый быстрый', 'Кредит', 'Тест-драйв', 'Адрес и график']), 600);
    }
    setTimeout(() => input.focus(), 300);
  }
  function close() { opened = false; box.classList.remove('open'); }

  function init() {
    box = document.getElementById('chatBox');
    msgs = document.getElementById('chatMsgs');
    input = document.getElementById('chatInput');
    document.getElementById('chatBtn').addEventListener('click', () => opened ? close() : open());
    document.getElementById('chatClose').addEventListener('click', close);
    document.getElementById('chatForm').addEventListener('submit', e => { e.preventDefault(); send(input.value); });
    box.addEventListener('click', e => {
      const q = e.target.closest('[data-chat-q]'); if (q) { send(q.dataset.chatQ); return; }
      const o = e.target.closest('[data-chat-open]'); if (o) { openCar(+o.dataset.chatOpen); return; }
      const s = e.target.closest('[data-chat-sound]'); if (s) { quickSound(+s.dataset.chatSound); return; }
      const t = e.target.closest('[data-chat-td]'); if (t) { goTestDrive(+t.dataset.chatTd); if (innerWidth < 768) close(); return; }
      const b = e.target.closest('[data-chat-brand]'); if (b) { resetFilters(); state.filters.brand = b.dataset.chatBrand; go('catalog'); if (innerWidth < 768) close(); return; }
      const g = e.target.closest('[data-chat-go]'); if (g) { go(g.dataset.chatGo); if (innerWidth < 768) close(); }
    });
    setTimeout(() => {
      if (opened) return;
      document.getElementById('chatBadge').classList.remove('d-none');
      const tz = document.createElement('div');
      tz.id = 'chatTeaser';
      tz.className = 'chat-teaser';
      tz.innerHTML = 'Нужна помощь с выбором? Я на связи 🤖<button aria-label="Закрыть">&times;</button>';
      tz.addEventListener('click', e => { if (e.target.tagName === 'BUTTON') tz.remove(); else open(); });
      document.body.appendChild(tz);
    }, 7000);
  }

  return { init, open, send, reply };
})();
