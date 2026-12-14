/* =========================================================
   AFS MOTORS — база автомобилей, цвета, комплектации, опции
   Цены ориентировочные (USD), для учебного проекта.
   ========================================================= */

const CONFIG = {
  company: 'AFS MOTORS',
  usdToUzs: 12850,            // курс для переключателя валют
  phone: '+998 00 000-00-00 (демо)',
  email: 'demo@afs-motors.example',
  address: 'г. Ташкент (демо-адрес учебного проекта)',
  hours: 'Пн–Сб 9:00–20:00, Вс 10:00–18:00',
  creditRate: 22               // % годовых по умолчанию
};

const BRANDS = [
  { key: 'GM',            title: 'GM',          full: 'Chevrolet · Cadillac',        country: 'США',      color: '#3b82f6' },
  { key: 'Mercedes-Benz', title: 'Mercedes',    full: 'Mercedes-Benz · AMG · Maybach', country: 'Германия', color: '#cbd5e1' },
  { key: 'BMW',           title: 'BMW',         full: 'BMW · M · i',                 country: 'Германия', color: '#60a5fa' },
  { key: 'Lamborghini',   title: 'Lamborghini', full: 'Automobili Lamborghini',      country: 'Италия',   color: '#facc15' },
  { key: 'Tesla',         title: 'Tesla',       full: 'Tesla Motors',                country: 'США',      color: '#ef4444' },
  { key: 'BYD',           title: 'BYD',         full: 'BYD · Yangwang',              country: 'Китай',    color: '#22c55e' },
  { key: 'ZEEKR',         title: 'ZEEKR',       full: 'ZEEKR (Geely Group)',         country: 'Китай',    color: '#a78bfa' },
  { key: 'Li Auto',       title: 'Li Auto',     full: 'Li Auto (Lixiang)',           country: 'Китай',    color: '#34d399' },
  { key: 'Leapmotor',     title: 'Leapmotor',   full: 'Leapmotor',                   country: 'Китай',    color: '#38bdf8' },
  { key: 'Deepal',        title: 'Deepal',      full: 'Deepal (Changan)',            country: 'Китай',    color: '#f472b6' },
  { key: 'Porsche',       title: 'Porsche',     full: 'Dr. Ing. h.c. F. Porsche',    country: 'Германия', color: '#f59e0b' }
];

const TYPES = {
  sedan: 'Седан', suv: 'Кроссовер / SUV', coupe: 'Купе / Суперкар',
  pickup: 'Пикап', hatch: 'Хэтчбек / Лифтбек', van: 'Минивэн'
};

const FUELS = {
  petrol:   { n: 'Бензин',      i: 'bi-fuel-pump-fill',        c: '#f59e0b' },
  diesel:   { n: 'Дизель',      i: 'bi-fuel-pump',             c: '#a3a3a3' },
  electric: { n: 'Электро',     i: 'bi-lightning-charge-fill', c: '#22d3ee' },
  hybrid:   { n: 'Гибрид PHEV', i: 'bi-recycle',               c: '#4ade80' },
  erev:     { n: 'Гибрид EREV', i: 'bi-battery-charging',      c: '#86efac' }
};

/* Поля: бренд, модель, кузов, год, цена $, л.с., Нм, 0-100 (с), макс км/ч,
         двигатель, топливо, привод, КПП, мест, расход/запас хода, звук */
const RAW = [
  /* ---------- GM: 10 ---------- */
  ['GM','Chevrolet Cobalt','sedan',2025,13900,106,134,11.7,170,'1.5 л R4','petrol','FWD','6АКПП',5,'7.2 л/100 км','i4'],
  ['GM','Chevrolet Onix','sedan',2025,16900,115,160,10.6,185,'1.0 л Turbo R3','petrol','FWD','6АКПП',5,'6.1 л/100 км','i4'],
  ['GM','Chevrolet Tracker','suv',2025,21900,132,220,10.5,185,'1.2 л Turbo R3','petrol','FWD','6АКПП',5,'6.8 л/100 км','i4'],
  ['GM','Chevrolet Malibu','sedan',2024,29900,160,250,8.4,210,'1.5 л Turbo R4','petrol','FWD','CVT',5,'7.4 л/100 км','i4'],
  ['GM','Chevrolet Equinox','suv',2025,32900,175,275,8.9,200,'1.5 л Turbo R4','petrol','AWD','8АКПП',5,'8.1 л/100 км','i4'],
  ['GM','Chevrolet Tahoe','suv',2025,72900,420,624,6.2,180,'6.2 л V8','petrol','4WD','10АКПП',8,'15.5 л/100 км','v8'],
  ['GM','Chevrolet Silverado','pickup',2025,58900,420,624,6.4,180,'6.2 л V8','petrol','4WD','10АКПП',5,'14.7 л/100 км','v8'],
  ['GM','Chevrolet Camaro ZL1','coupe',2024,74900,650,881,3.5,318,'6.2 л V8 Supercharged','petrol','RWD','10АКПП',4,'15.0 л/100 км','v8'],
  ['GM','Chevrolet Corvette Stingray','coupe',2025,89900,495,637,2.9,312,'6.2 л V8','petrol','RWD','8DCT',2,'12.4 л/100 км','v8'],
  ['GM','Cadillac Escalade','suv',2025,109900,420,624,6.1,190,'6.2 л V8','petrol','4WD','10АКПП',7,'15.7 л/100 км','v8'],

  /* ---------- Mercedes-Benz: 13 ---------- */
  ['Mercedes-Benz','A 200','hatch',2025,38900,163,270,8.2,230,'1.3 л Turbo R4','petrol','FWD','7G-DCT',5,'6.0 л/100 км','i4'],
  ['Mercedes-Benz','C 300 4MATIC','sedan',2025,54900,258,400,6.0,250,'2.0 л Turbo R4 + EQ Boost','petrol','AWD','9G-Tronic',5,'7.3 л/100 км','i4'],
  ['Mercedes-Benz','E 300 4MATIC','sedan',2025,68900,258,400,6.2,250,'2.0 л Turbo R4 + EQ Boost','petrol','AWD','9G-Tronic',5,'7.6 л/100 км','i4'],
  ['Mercedes-Benz','S 580 4MATIC','sedan',2025,128900,503,700,4.4,250,'4.0 л V8 Biturbo','petrol','AWD','9G-Tronic',5,'10.5 л/100 км','v8'],
  ['Mercedes-Benz','Maybach S 680','sedan',2025,245000,612,900,4.5,250,'6.0 л V12 Biturbo','petrol','AWD','9G-Tronic',4,'14.0 л/100 км','v12'],
  ['Mercedes-Benz','AMG G 63','suv',2025,189900,585,850,4.4,220,'4.0 л V8 Biturbo','petrol','4WD','AMG 9G',5,'15.0 л/100 км','v8'],
  ['Mercedes-Benz','GLC 300 4MATIC','suv',2025,56900,258,400,6.2,240,'2.0 л Turbo R4','petrol','AWD','9G-Tronic',5,'8.0 л/100 км','i4'],
  ['Mercedes-Benz','GLE 450 4MATIC','suv',2025,78900,381,500,5.6,250,'3.0 л R6 Turbo + EQ Boost','petrol','AWD','9G-Tronic',5,'9.6 л/100 км','i6'],
  ['Mercedes-Benz','Maybach GLS 600','suv',2025,185000,557,730,4.9,250,'4.0 л V8 Biturbo','petrol','AWD','9G-Tronic',4,'13.4 л/100 км','v8'],
  ['Mercedes-Benz','AMG GT 63 Coupé','coupe',2025,179900,585,800,3.2,315,'4.0 л V8 Biturbo','petrol','AWD','AMG MCT 9G',4,'13.9 л/100 км','v8'],
  ['Mercedes-Benz','CLE 450 Coupé','coupe',2025,69900,381,500,4.4,250,'3.0 л R6 Turbo','petrol','AWD','9G-Tronic',4,'8.5 л/100 км','i6'],
  ['Mercedes-Benz','EQS 580 4MATIC','sedan',2025,125900,536,858,4.1,210,'2 электромотора, 108 кВт·ч','electric','AWD','1-ступ.',5,'до 640 км','ev'],
  ['Mercedes-Benz','EQE SUV 500','suv',2025,99900,402,858,4.9,210,'2 электромотора, 90 кВт·ч','electric','AWD','1-ступ.',5,'до 490 км','ev'],

  /* ---------- BMW: 15 ---------- */
  ['BMW','116i','hatch',2025,32900,109,190,10.3,200,'1.5 л Turbo R3','petrol','FWD','7DCT',5,'6.0 л/100 км','i4'],
  ['BMW','320i','sedan',2025,46900,184,300,7.1,235,'2.0 л Turbo R4','petrol','RWD','8АКПП',5,'6.4 л/100 км','i4'],
  ['BMW','530i xDrive','sedan',2025,64900,258,400,6.2,250,'2.0 л Turbo R4','petrol','AWD','8АКПП',5,'7.0 л/100 км','i4'],
  ['BMW','M3 Competition','sedan',2025,84900,510,650,3.5,290,'3.0 л R6 Twin-Turbo','petrol','AWD','8АКПП M',5,'10.2 л/100 км','i6'],
  ['BMW','M5','sedan',2025,129900,727,1000,3.5,305,'4.4 л V8 + электромотор','hybrid','AWD','8АКПП M',5,'1.7 л/100 км (PHEV)','v8'],
  ['BMW','M8 Competition Coupé','coupe',2025,139900,625,750,3.2,305,'4.4 л V8 Twin-Turbo','petrol','AWD','8АКПП M',4,'11.0 л/100 км','v8'],
  ['BMW','X3 xDrive30','suv',2025,55900,258,400,6.3,240,'2.0 л Turbo R4','petrol','AWD','8АКПП',5,'7.8 л/100 км','i4'],
  ['BMW','X5 xDrive40i','suv',2025,76900,381,540,5.4,250,'3.0 л R6 Turbo','petrol','AWD','8АКПП',5,'9.0 л/100 км','i6'],
  ['BMW','X6 M Competition','suv',2025,129900,625,750,3.8,290,'4.4 л V8 Twin-Turbo','petrol','AWD','8АКПП M',5,'12.9 л/100 км','v8'],
  ['BMW','X7 M60i','suv',2025,112900,530,750,4.7,250,'4.4 л V8 Twin-Turbo','petrol','AWD','8АКПП',7,'12.1 л/100 км','v8'],
  ['BMW','XM Label','suv',2025,185000,748,1000,3.8,290,'4.4 л V8 + электромотор','hybrid','AWD','8АКПП M',5,'1.6 л/100 км (PHEV)','v8'],
  ['BMW','i4 M50','sedan',2025,69900,544,795,3.9,225,'2 электромотора, 84 кВт·ч','electric','AWD','1-ступ.',5,'до 520 км','ev'],
  ['BMW','i7 xDrive60','sedan',2025,125900,544,745,4.7,240,'2 электромотора, 105 кВт·ч','electric','AWD','1-ступ.',5,'до 625 км','ev'],
  ['BMW','iX xDrive50','suv',2025,89900,523,765,4.6,200,'2 электромотора, 112 кВт·ч','electric','AWD','1-ступ.',5,'до 630 км','ev'],
  ['BMW','Z4 M40i','coupe',2025,69900,340,500,4.5,250,'3.0 л R6 Turbo','petrol','RWD','8АКПП',2,'8.2 л/100 км','i6'],

  /* ---------- Lamborghini: 10 ---------- */
  ['Lamborghini','Revuelto','coupe',2025,608000,1015,725,2.5,350,'6.5 л V12 + 3 электромотора','hybrid','AWD','8DCT',2,'11.9 л/100 км','v12'],
  ['Lamborghini','Temerario','coupe',2026,345000,920,730,2.7,343,'4.0 л V8 Twin-Turbo + 3 эл.мотора','hybrid','AWD','8DCT',2,'11.2 л/100 км','v8hi'],
  ['Lamborghini','Huracán EVO','coupe',2024,265000,640,600,2.9,325,'5.2 л V10','petrol','AWD','7DCT',2,'13.7 л/100 км','v10'],
  ['Lamborghini','Huracán Tecnica','coupe',2024,285000,640,565,3.2,325,'5.2 л V10','petrol','RWD','7DCT',2,'14.5 л/100 км','v10'],
  ['Lamborghini','Huracán STO','coupe',2024,335000,640,565,3.0,310,'5.2 л V10','petrol','RWD','7DCT',2,'13.9 л/100 км','v10'],
  ['Lamborghini','Aventador SVJ','coupe',2022,520000,770,720,2.8,350,'6.5 л V12','petrol','AWD','7ISR',2,'19.6 л/100 км','v12'],
  ['Lamborghini','Countach LPI 800-4','coupe',2022,2640000,814,720,2.8,355,'6.5 л V12 + суперконденсатор','hybrid','AWD','7ISR',2,'19.9 л/100 км','v12'],
  ['Lamborghini','Urus S','suv',2025,235000,666,850,3.5,305,'4.0 л V8 Twin-Turbo','petrol','AWD','8АКПП',5,'14.1 л/100 км','v8'],
  ['Lamborghini','Urus Performante','suv',2025,265000,666,850,3.3,306,'4.0 л V8 Twin-Turbo','petrol','AWD','8АКПП',5,'14.5 л/100 км','v8'],
  ['Lamborghini','Urus SE','suv',2025,258000,800,950,3.4,312,'4.0 л V8 + электромотор','hybrid','AWD','8АКПП',5,'3.6 л/100 км (PHEV)','v8'],

  /* ---------- Tesla: 10 ---------- */
  ['Tesla','Model 3','sedan',2025,39900,283,420,6.1,201,'1 электромотор, 60 кВт·ч','electric','RWD','1-ступ.',5,'до 513 км','ev'],
  ['Tesla','Model 3 Performance','sedan',2025,54900,510,741,3.1,262,'2 электромотора, 79 кВт·ч','electric','AWD','1-ступ.',5,'до 528 км','ev'],
  ['Tesla','Model Y','suv',2025,44900,299,420,5.9,201,'1 электромотор, 62 кВт·ч','electric','RWD','1-ступ.',5,'до 500 км','ev'],
  ['Tesla','Model Y Long Range','suv',2025,49900,384,493,4.8,201,'2 электромотора, 79 кВт·ч','electric','AWD','1-ступ.',7,'до 586 км','ev'],
  ['Tesla','Model S','sedan',2025,79900,670,830,3.2,250,'2 электромотора, 100 кВт·ч','electric','AWD','1-ступ.',5,'до 634 км','ev'],
  ['Tesla','Model S Plaid','sedan',2025,94900,1020,1420,2.1,322,'3 электромотора, 100 кВт·ч','electric','AWD','1-ступ.',5,'до 600 км','ev'],
  ['Tesla','Model X','suv',2025,84900,670,830,3.9,250,'2 электромотора, 100 кВт·ч','electric','AWD','1-ступ.',7,'до 576 км','ev'],
  ['Tesla','Model X Plaid','suv',2025,99900,1020,1420,2.6,262,'3 электромотора, 100 кВт·ч','electric','AWD','1-ступ.',6,'до 543 км','ev'],
  ['Tesla','Cybertruck AWD','pickup',2025,79900,600,1000,4.3,180,'2 электромотора, 123 кВт·ч','electric','AWD','1-ступ.',5,'до 523 км','ev'],
  ['Tesla','Cybertruck Cyberbeast','pickup',2025,99900,845,1400,2.7,209,'3 электромотора, 123 кВт·ч','electric','AWD','1-ступ.',5,'до 483 км','ev'],

  /* ---------- BYD: 8 ---------- */
  ['BYD','Seagull','hatch',2025,12900,75,135,13.0,130,'1 электромотор, 38.9 кВт·ч','electric','FWD','1-ступ.',4,'до 405 км','ev'],
  ['BYD','Dolphin','hatch',2025,21900,204,310,7.0,160,'1 электромотор, 60.4 кВт·ч','electric','FWD','1-ступ.',5,'до 427 км','ev'],
  ['BYD','Seal AWD','sedan',2025,38900,530,670,3.8,180,'2 электромотора, 82.5 кВт·ч','electric','AWD','1-ступ.',5,'до 520 км','ev'],
  ['BYD','Han EV','sedan',2025,41900,517,700,3.9,185,'2 электромотора, 85.4 кВт·ч','electric','AWD','1-ступ.',5,'до 610 км','ev'],
  ['BYD','Song Plus DM-i','suv',2025,29900,218,315,7.9,180,'1.5 л + электромотор','hybrid','FWD','E-CVT',5,'до 1100 км (общий)','hybrid'],
  ['BYD','Sealion 07','suv',2025,39900,530,690,4.5,215,'2 электромотора, 91.3 кВт·ч','electric','AWD','1-ступ.',5,'до 550 км','ev'],
  ['BYD','Tang EV','suv',2025,46900,517,700,4.4,180,'2 электромотора, 108.8 кВт·ч','electric','AWD','1-ступ.',7,'до 600 км','ev'],
  ['BYD','Yangwang U8','suv',2025,150000,1197,1280,3.6,200,'4 электромотора + 2.0 л генератор','erev','4WD','1-ступ.',5,'до 1000 км (общий)','hybrid'],

  /* ---------- ZEEKR: 6 ---------- */
  ['ZEEKR','001','hatch',2025,49900,544,686,3.8,240,'2 электромотора, 100 кВт·ч','electric','AWD','1-ступ.',5,'до 705 км','ev'],
  ['ZEEKR','001 FR','hatch',2025,109900,1265,1280,2.0,280,'4 электромотора, 100 кВт·ч','electric','AWD','1-ступ.',5,'до 550 км','ev'],
  ['ZEEKR','007','sedan',2025,41900,646,710,2.9,210,'2 электромотора, 100 кВт·ч','electric','AWD','1-ступ.',5,'до 770 км','ev'],
  ['ZEEKR','7X','suv',2025,45900,646,710,3.8,210,'2 электромотора, 100 кВт·ч','electric','AWD','1-ступ.',5,'до 705 км','ev'],
  ['ZEEKR','X','suv',2025,33900,428,543,3.7,190,'2 электромотора, 66 кВт·ч','electric','AWD','1-ступ.',5,'до 440 км','ev'],
  ['ZEEKR','009','van',2025,69900,544,686,4.5,190,'2 электромотора, 140 кВт·ч','electric','AWD','1-ступ.',6,'до 822 км','ev'],

  /* ---------- Li Auto: 5 ---------- */
  ['Li Auto','L6','suv',2025,36900,408,529,5.4,180,'1.5 л Turbo генератор + 2 эл.мотора','erev','AWD','1-ступ.',5,'до 1390 км (общий)','hybrid'],
  ['Li Auto','L7','suv',2025,44900,449,620,5.3,180,'1.5 л Turbo генератор + 2 эл.мотора','erev','AWD','1-ступ.',5,'до 1315 км (общий)','hybrid'],
  ['Li Auto','L8','suv',2025,49900,449,620,5.5,180,'1.5 л Turbo генератор + 2 эл.мотора','erev','AWD','1-ступ.',6,'до 1280 км (общий)','hybrid'],
  ['Li Auto','L9','suv',2025,59900,449,620,5.3,180,'1.5 л Turbo генератор + 2 эл.мотора','erev','AWD','1-ступ.',6,'до 1412 км (общий)','hybrid'],
  ['Li Auto','MEGA','van',2025,79900,544,542,5.5,180,'2 электромотора, 102.7 кВт·ч','electric','AWD','1-ступ.',7,'до 710 км','ev'],

  /* ---------- Leapmotor: 6 ---------- */
  ['Leapmotor','T03','hatch',2025,11900,109,158,12.7,130,'1 электромотор, 37.3 кВт·ч','electric','FWD','1-ступ.',4,'до 265 км','ev'],
  ['Leapmotor','B10','suv',2025,22900,218,240,7.3,170,'1 электромотор, 67.1 кВт·ч','electric','RWD','1-ступ.',5,'до 434 км','ev'],
  ['Leapmotor','C01','sedan',2025,27900,544,720,3.9,200,'2 электромотора, 90 кВт·ч','electric','AWD','1-ступ.',5,'до 630 км','ev'],
  ['Leapmotor','C10','suv',2025,26900,218,320,7.5,170,'1 электромотор, 69.9 кВт·ч','electric','RWD','1-ступ.',5,'до 420 км','ev'],
  ['Leapmotor','C11','suv',2025,29900,272,360,6.9,170,'1 электромотор, 78.5 кВт·ч','electric','RWD','1-ступ.',5,'до 515 км','ev'],
  ['Leapmotor','C16','suv',2025,32900,231,320,7.9,170,'1.5 л генератор + электромотор','erev','RWD','1-ступ.',6,'до 1200 км (общий)','hybrid'],

  /* ---------- Deepal: 5 ---------- */
  ['Deepal','S07','suv',2025,31900,218,320,6.7,180,'1 электромотор, 80 кВт·ч','electric','RWD','1-ступ.',5,'до 485 км','ev'],
  ['Deepal','S05','suv',2025,24900,218,320,7.4,170,'1 электромотор, 68 кВт·ч','electric','RWD','1-ступ.',5,'до 500 км','ev'],
  ['Deepal','SL03','sedan',2025,29900,258,320,5.9,170,'1 электромотор, 79 кВт·ч','electric','RWD','1-ступ.',5,'до 515 км','ev'],
  ['Deepal','L07','sedan',2025,27900,258,320,5.9,180,'1 электромотор, 80 кВт·ч','electric','RWD','1-ступ.',5,'до 610 км','ev'],
  ['Deepal','G318','suv',2025,39900,443,700,6.3,180,'1.5 л генератор + 2 эл.мотора','erev','4WD','1-ступ.',5,'до 1000 км (общий)','hybrid'],

  /* ---------- Porsche: 10 ---------- */
  ['Porsche','911 Carrera','coupe',2025,124900,394,450,4.1,294,'3.0 л B6 Twin-Turbo','petrol','RWD','8PDK',4,'10.7 л/100 км','b6'],
  ['Porsche','911 Turbo S','coupe',2025,239900,650,800,2.7,330,'3.8 л B6 Twin-Turbo','petrol','AWD','8PDK',4,'12.3 л/100 км','b6'],
  ['Porsche','911 GT3 RS','coupe',2025,249900,525,465,3.2,296,'4.0 л B6 атмосферный','petrol','RWD','7PDK',2,'13.4 л/100 км','b6hi'],
  ['Porsche','718 Cayman GTS 4.0','coupe',2025,99900,400,430,4.5,293,'4.0 л B6 атмосферный','petrol','RWD','7PDK',2,'11.0 л/100 км','b6'],
  ['Porsche','Taycan 4S','sedan',2025,119900,598,710,3.7,250,'2 электромотора, 105 кВт·ч','electric','AWD','2-ступ.',4,'до 640 км','ev'],
  ['Porsche','Taycan Turbo S','sedan',2025,209900,952,1110,2.4,260,'2 электромотора, 105 кВт·ч','electric','AWD','2-ступ.',4,'до 630 км','ev'],
  ['Porsche','Panamera 4','sedan',2025,109900,353,500,5.1,272,'2.9 л V6 Twin-Turbo','petrol','AWD','8PDK',4,'10.7 л/100 км','v6'],
  ['Porsche','Cayenne','suv',2025,89900,353,500,6.0,248,'3.0 л V6 Turbo','petrol','AWD','8 Tiptronic',5,'11.8 л/100 км','v6'],
  ['Porsche','Cayenne Turbo E-Hybrid','suv',2025,159900,739,950,3.7,295,'4.0 л V8 + электромотор','hybrid','AWD','8 Tiptronic',5,'1.9 л/100 км (PHEV)','v8'],
  ['Porsche','Macan 4 Electric','suv',2025,79900,408,650,5.2,220,'2 электромотора, 100 кВт·ч','electric','AWD','1-ступ.',5,'до 613 км','ev']
];

/* ---------- Цвета ---------- */
const COLORS_STD = [
  { n: 'Белый',               h: '#f3f4f6', k: 0 },
  { n: 'Чёрный металлик',     h: '#15171c', k: .008 },
  { n: 'Серебристый металлик',h: '#b8bec7', k: .008 },
  { n: 'Графитовый',          h: '#4b5058', k: .008 },
  { n: 'Красный',             h: '#c1121f', k: .012 },
  { n: 'Синий металлик',      h: '#1e4fd8', k: .01 },
  { n: 'Тёмно-зелёный',       h: '#1f5f45', k: .01 },
  { n: 'Песочный',            h: '#c8b28a', k: .01 },
  { n: 'Матовый серый',       h: '#6b7078', k: .03 }
];
const COLORS_BRAND = {
  'Lamborghini': [
    { n: 'Giallo Orion', h: '#f5c400', k: 0 }, { n: 'Verde Mantis', h: '#58b51c', k: .01 },
    { n: 'Arancio Borealis', h: '#ff6a00', k: .01 }, { n: 'Rosso Mars', h: '#c4061c', k: .01 },
    { n: 'Blu Cepheus', h: '#1f3b8f', k: .012 }, { n: 'Viola Pasifae', h: '#5a2a87', k: .015 },
    { n: 'Nero Noctis', h: '#0d0d0f', k: 0 }, { n: 'Bianco Monocerus', h: '#f2f2f2', k: 0 },
    { n: 'Grigio Telesto (матовый)', h: '#767a80', k: .025 }
  ],
  'Porsche': [
    { n: 'Guards Red', h: '#c8102e', k: .004 }, { n: 'Shark Blue', h: '#2b7fd4', k: .01 },
    { n: 'Python Green', h: '#5fae3a', k: .012 }, { n: 'Chalk', h: '#cfccc4', k: .01 },
    { n: 'GT Silver', h: '#a8abb0', k: .008 }, { n: 'Gentian Blue', h: '#1c3d6e', k: .008 },
    { n: 'Jet Black', h: '#101114', k: .006 }, { n: 'White', h: '#f4f4f4', k: 0 },
    { n: 'Lava Orange', h: '#ff5a1f', k: .012 }
  ],
  'Tesla': [
    { n: 'Pearl White', h: '#f1f1ef', k: 0 }, { n: 'Solid Black', h: '#121315', k: .01 },
    { n: 'Stealth Grey', h: '#4a4d52', k: 0 }, { n: 'Quicksilver', h: '#a9adb3', k: .02 },
    { n: 'Ultra Red', h: '#a8121a', k: .025 }, { n: 'Deep Blue', h: '#1f3a93', k: .015 }
  ],
  'Mercedes-Benz': [
    { n: 'Polar White', h: '#f2f3f5', k: 0 }, { n: 'Obsidian Black', h: '#121418', k: .008 },
    { n: 'Selenite Grey', h: '#5b6068', k: .008 }, { n: 'Mojave Silver', h: '#aeb3ba', k: .008 },
    { n: 'Spectral Blue', h: '#1d3f8a', k: .01 }, { n: 'Hyacinth Red', h: '#7d0f1d', k: .012 },
    { n: 'Emerald Green', h: '#1d4d3a', k: .012 }, { n: 'MANUFAKTUR Night Black (мат)', h: '#24262a', k: .03 }
  ],
  'BMW': [
    { n: 'Alpine White', h: '#f4f4f2', k: 0 }, { n: 'Black Sapphire', h: '#111318', k: .008 },
    { n: 'Brooklyn Grey', h: '#8d939a', k: .008 }, { n: 'Portimao Blue', h: '#1b55c9', k: .01 },
    { n: 'Isle of Man Green', h: '#1f6a4a', k: .012 }, { n: 'Toronto Red', h: '#b0171f', k: .012 },
    { n: 'Sao Paulo Yellow', h: '#f2c200', k: .015 }, { n: 'Frozen Deep Grey (мат)', h: '#5d6168', k: .03 }
  ]
};
const COLORS_CYBER = [
  { n: 'Нержавеющая сталь', h: '#b9bcc0', k: 0 },
  { n: 'Плёнка Satin Black', h: '#1b1c1f', k: .07 },
  { n: 'Плёнка Stealth Red', h: '#8a1a1f', k: .07 },
  { n: 'Плёнка Arctic White', h: '#eceff1', k: .07 }
];

/* ---------- Салон ---------- */
const INTERIORS = [
  { n: 'Чёрная кожа',    h: '#1a1a1a', p: 0 },
  { n: 'Бежевая кожа',   h: '#d6c3a5', p: 600 },
  { n: 'Коньячная кожа', h: '#8a5a2b', p: 900 },
  { n: 'Красная кожа',   h: '#8b1a1a', p: 900 },
  { n: 'Белая кожа',     h: '#eeeeee', p: 1200 }
];

/* ---------- Комплектации (k — надбавка к базе) ---------- */
const TRIMS = {
  GM: [
    { n: 'LS', k: 0, f: 'Климат-контроль, мультимедиа 8", 6 подушек, камера заднего вида' },
    { n: 'LT', k: .07, f: '+ Литые диски, подогрев сидений, беспроводной CarPlay' },
    { n: 'Premier', k: .14, f: '+ Кожа, LED-оптика, Bose, датчики слепых зон' },
    { n: 'RS / Black Edition', k: .2, f: '+ Чёрный пакет, спорт-подвеска, 20" диски' }
  ],
  'Mercedes-Benz': [
    { n: 'Base', k: 0, f: 'MBUX, LED-фары, 2-зонный климат' },
    { n: 'Avantgarde', k: .06, f: '+ Ambient-подсветка 64 цвета, кожа Artico' },
    { n: 'AMG Line', k: .12, f: '+ Обвес AMG, спорт-руль, 19–20" диски' },
    { n: 'Exclusive / Night', k: .2, f: '+ Burmester 3D, Night Package, массаж' }
  ],
  BMW: [
    { n: 'Base', k: 0, f: 'iDrive 8.5, LED-фары, климат' },
    { n: 'Sport Line', k: .06, f: '+ Спорт-сиденья, чёрные вставки' },
    { n: 'Luxury Line', k: .1, f: '+ Кожа Merino, Harman Kardon' },
    { n: 'M Sport Pro', k: .17, f: '+ M-тормоза, адаптивная подвеска, Laserlight' }
  ],
  Lamborghini: [
    { n: 'Standard', k: 0, f: 'Карбон-керамические тормоза, ANIMA' },
    { n: 'Style Pack', k: .05, f: '+ Карбоновые вставки, цветные суппорты' },
    { n: 'Performance Pack', k: .1, f: '+ Аэропакет, облегчённые диски, гоночные ковши' },
    { n: 'Ad Personam', k: .18, f: '+ Индивидуальная отделка по заказу' }
  ],
  Tesla: [
    { n: 'Standard', k: 0, f: 'Autopilot, стеклянная крыша, экран 15"' },
    { n: 'Premium', k: .06, f: '+ Enhanced Autopilot, премиум-аудио' },
    { n: 'FSD Edition', k: .14, f: '+ Full Self-Driving, 21" диски' }
  ],
  China: [
    { n: 'Standard', k: 0, f: 'Цифровая приборка, ADAS L2, панорама' },
    { n: 'Pro', k: .08, f: '+ Вентиляция сидений, 360° камеры, HUD' },
    { n: 'Max', k: .15, f: '+ Лидар, пневмоподвеска, премиум-аудио' },
    { n: 'Ultra', k: .22, f: '+ Массаж, холодильник, экран для 2-го ряда' }
  ],
  Porsche: [
    { n: 'Base', k: 0, f: 'PCM, LED Matrix, спорт-сиденья' },
    { n: 'Sport Chrono', k: .05, f: '+ Sport Chrono, Launch Control' },
    { n: 'Premium Package', k: .1, f: '+ BOSE, вентиляция, панорама' },
    { n: 'Exclusive Manufaktur', k: .2, f: '+ Индивидуальная отделка Exclusive' }
  ]
};

/* ---------- Дополнительные опции ---------- */
const OPTIONS = [
  { id: 'pano',    n: 'Панорамная крыша',                          i: 'bi-brightness-high', p: 1500 },
  { id: 'audio',   n: 'Премиальная аудиосистема',                  i: 'bi-speaker',         p: 2200 },
  { id: 'adas',    n: 'Пакет ассистентов (круиз, удержание полосы)', i: 'bi-shield-check',  p: 2500 },
  { id: 'winter',  n: 'Зимний пакет (подогрев руля и сидений)',    i: 'bi-snow',            p: 900 },
  { id: 'massage', n: 'Вентиляция и массаж сидений',               i: 'bi-wind',            p: 1800 },
  { id: 'wheels',  n: 'Диски увеличенного размера',                i: 'bi-circle',          p: 2000 },
  { id: 'hud',     n: 'Проекционный дисплей HUD',                  i: 'bi-display',         p: 1100 },
  { id: 'ceramic', n: 'Керамика + тонировка',                      i: 'bi-droplet-half',    p: 1200 }
];

const BRANCHES = ['Ташкент — Юнусабад (флагман)', 'Ташкент — Чиланзар', 'Самарканд', 'Бухара'];

const SERVICES = [
  { n: 'Плановое ТО',          i: 'bi-gear-wide-connected', p: 'от $120', d: 'Замена масла, фильтров и проверка по регламенту производителя.' },
  { n: 'Компьютерная диагностика', i: 'bi-cpu',            p: 'от $40',  d: 'Дилерские сканеры для всех брендов, отчёт за 30 минут.' },
  { n: 'Сервис электромобилей', i: 'bi-lightning-charge',   p: 'от $90',  d: 'Проверка батареи, охлаждения и обновление ПО.' },
  { n: 'Шиномонтаж и хранение', i: 'bi-vinyl',              p: 'от $35',  d: 'Сезонная смена шин, балансировка, хранение комплекта.' },
  { n: 'Детейлинг и керамика',  i: 'bi-stars',              p: 'от $250', d: 'Полировка, керамика, плёнка PPF и химчистка салона.' },
  { n: 'Кузовной ремонт',       i: 'bi-hammer',             p: 'по оценке', d: 'Покраска в камере, ремонт после ДТП, подбор цвета.' }
];

const HIT_MODELS = ['Chevrolet Cobalt', 'Chevrolet Tracker', 'Model Y', 'Seal AWD', '001', 'L9', 'X5 xDrive40i', 'AMG G 63', 'Urus S', '911 Carrera', 'Song Plus DM-i', 'C10'];

/* ---------- Сборка итогового массива CARS ---------- */
function trimsFor(brand) {
  if (TRIMS[brand]) return TRIMS[brand];
  if (brand === 'Mercedes-Benz') return TRIMS['Mercedes-Benz'];
  if (['BYD', 'ZEEKR', 'Li Auto', 'Leapmotor', 'Deepal'].includes(brand)) return TRIMS.China;
  return TRIMS.GM;
}
function colorsFor(brand, model) {
  if (/Cybertruck/.test(model)) return COLORS_CYBER;
  return COLORS_BRAND[brand] || COLORS_STD;
}
function makeDesc(c) {
  const t = { sedan: 'элегантный седан', suv: 'просторный кроссовер', coupe: 'эмоциональное спортивное купе',
              pickup: 'мощный пикап', hatch: 'практичный хэтчбек', van: 'роскошный семейный минивэн' }[c.type];
  const f = c.fuel === 'electric' ? `полностью электрический, запас хода ${c.range}`
          : c.fuel === 'petrol' ? `с двигателем ${c.engine}`
          : `гибридная установка: ${c.engine}`;
  return `${c.name} — ${t} ${c.year} года, ${f}. Мощность ${c.hp} л.с., разгон до 100 км/ч за ${c.acc} с, максимальная скорость ${c.top} км/ч. Привод ${c.drive}, ${c.seats} мест.`;
}

const CARS = RAW.map((r, i) => {
  const [brand, model, type, year, price, hp, nm, acc, top, engine, fuel, drive, gear, seats, range, sound] = r;
  const id = i + 1;
  const name = brand === 'GM' ? model : `${brand} ${model}`;
  const colors = colorsFor(brand, model);
  const c = {
    id, brand, model, name, type, year, price, hp, nm, acc, top, engine, fuel, drive, gear, seats, range, sound,
    kw: Math.round(hp * 0.7355),
    colors,
    trims: trimsFor(brand),
    defColor: ['Lamborghini', 'Porsche'].includes(brand) ? (id % 4) : (id * 3) % Math.min(colors.length, 6),
    stock: id % 3 === 0 ? 'Под заказ 30–45 дней' : 'В наличии',
    tag: price >= 250000 ? 'Эксклюзив' : HIT_MODELS.includes(model) ? 'Хит продаж' : year >= 2026 ? 'Новинка' : (fuel === 'electric' && id % 2 ? 'Электро' : '')
  };
  c.desc = makeDesc(c);
  return c;
});
