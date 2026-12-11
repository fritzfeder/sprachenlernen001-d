import type { NumberTrainerResult } from '../types';

export function numToPolish(n: number): string {
  if (n === 0) return 'zero';
  const units = ['', 'jeden', 'dwa', 'trzy', 'cztery', 'pięć', 'sześć', 'siedem', 'osiem', 'dziewięć'];
  const teens = [
    'dziesięć', 'jedenaście', 'dwanaście', 'trzynaście', 'czternaście',
    'piętnaście', 'szesnaście', 'siedemnaście', 'osiemnaście', 'dziewiętnaście',
  ];
  const tens = [
    '', '', 'dwadzieścia', 'trzydzieści', 'czterdzieści', 'pięćdziesiąt',
    'sześćdziesiąt', 'siedemdziesiąt', 'osiemdziesiąt', 'dziewięćdziesiąt',
  ];
  const hundreds = [
    '', 'sto', 'dwieście', 'trzysta', 'czterysta', 'pięćset',
    'sześćset', 'siedemset', 'osiemset', 'dziewięćset',
  ];

  const parts: string[] = [];
  const th = Math.floor(n / 1000);
  const rem = n % 1000;
  if (th > 0) {
    if (th === 1) parts.push('tysiąc');
    else if (th >= 2 && th <= 4) parts.push(`${units.at(th)} tysiące`);
    else parts.push(`${units.at(th)} tysięcy`);
  }
  const h = Math.floor(rem / 100);
  const t = Math.floor((rem % 100) / 10);
  const u = rem % 10;
  if (h > 0) parts.push(hundreds.at(h) || '');
  if (t === 1) {
    parts.push(teens.at(u) || '');
  } else {
    if (t > 1) parts.push(tens.at(t) || '');
    if (u > 0) parts.push(units.at(u) || '');
  }
  return parts.join(' ');
}

function numToEnglish(n: number): string {
  if (n === 0) return 'zero';
  const u = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const t10 = [
    'ten', 'eleven', 'twelve', 'thirteen', 'fourteen',
    'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
  ];
  const t = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const below1000 = (x: number) => {
    const out: string[] = [];
    const h = Math.floor(x / 100);
    const r = x % 100;
    if (h > 0) out.push(`${u.at(h)} hundred`);
    if (r >= 10 && r < 20) out.push(t10.at(r - 10) || '');
    else {
      const ten = Math.floor(r / 10);
      const one = r % 10;
      if (ten > 1 && one > 0) out.push(`${t.at(ten)}-${u.at(one)}`);
      else if (ten > 1) out.push(t.at(ten) || '');
      else if (one > 0) out.push(u.at(one) || '');
    }
    return out.join(' ');
  };
  const th = Math.floor(n / 1000);
  const rem = n % 1000;
  const parts: string[] = [];
  if (th > 0) parts.push(`${u.at(th)} thousand`);
  if (rem > 0) parts.push(below1000(rem));
  return parts.join(' ');
}

function numToSwahili(n: number): string {
  if (n === 0) return 'sifuri';
  const u = ['', 'moja', 'mbili', 'tatu', 'nne', 'tano', 'sita', 'saba', 'nane', 'tisa'];
  const t = ['', 'kumi', 'ishirini', 'thelathini', 'arobaini', 'hamsini', 'sitini', 'sabini', 'themanini', 'tisini'];
  const parts: string[] = [];
  const th = Math.floor(n / 1000);
  const h = Math.floor((n % 1000) / 100);
  const ten = Math.floor((n % 100) / 10);
  const one = n % 10;
  if (th > 0) parts.push(`elfu ${u.at(th)}`);
  if (h > 0) parts.push(`mia ${u.at(h)}`);
  if (ten > 0 && one > 0) parts.push(`${t.at(ten)} na ${u.at(one)}`);
  else if (ten > 0) parts.push(t.at(ten) || '');
  else if (one > 0) parts.push(u.at(one) || '');
  return parts.join(' ');
}

function numToItalian(n: number): string {
  if (n === 0) return 'zero';
  const u = ['', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove'];
  const t10 = [
    'dieci', 'undici', 'dodici', 'tredici', 'quattordici',
    'quindici', 'sedici', 'diciassette', 'diciotto', 'diciannove',
  ];
  const t = ['', '', 'venti', 'trenta', 'quaranta', 'cinquanta', 'sessanta', 'settanta', 'ottanta', 'novanta'];
  const parts: string[] = [];
  const th = Math.floor(n / 1000);
  const h = Math.floor((n % 1000) / 100);
  const r = n % 100;
  if (th === 1) parts.push('mille');
  else if (th > 1) parts.push(`${u.at(th)}mila`);
  if (h === 1) parts.push('cento');
  else if (h > 1) parts.push(`${u.at(h)}cento`);
  if (r >= 10 && r < 20) parts.push(t10.at(r - 10) || '');
  else {
    const ten = Math.floor(r / 10);
    const one = r % 10;
    if (ten > 1) {
      let base = t.at(ten) || '';
      if (one === 1 || one === 8) base = base.slice(0, -1);
      parts.push(`${base}${u.at(one)}`);
    } else if (one > 0) {
      parts.push(u.at(one) || '');
    }
  }
  return parts.join('');
}

function numToSpanish(n: number): string {
  if (n === 0) return 'cero';
  const u = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];
  const t10 = [
    'diez', 'once', 'doce', 'trece', 'catorce',
    'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve',
  ];
  const t20 = [
    'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro',
    'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve',
  ];
  const t = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
  const h = [
    '', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos',
    'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos',
  ];
  const parts: string[] = [];
  const th = Math.floor(n / 1000);
  const rem = n % 1000;
  if (th === 1) parts.push('mil');
  else if (th > 1) parts.push(`${u.at(th)} mil`);
  if (rem === 100) {
    parts.push('cien');
  } else {
    const hun = Math.floor(rem / 100);
    const r = rem % 100;
    if (hun > 0) parts.push(h.at(hun) || '');
    if (r >= 10 && r < 20) parts.push(t10.at(r - 10) || '');
    else if (r >= 20 && r < 30) parts.push(t20.at(r - 20) || '');
    else {
      const ten = Math.floor(r / 10);
      const one = r % 10;
      if (ten >= 3 && one > 0) parts.push(`${t.at(ten)} y ${u.at(one)}`);
      else if (ten >= 3) parts.push(t.at(ten) || '');
      else if (one > 0) parts.push(u.at(one) || '');
    }
  }
  return parts.join(' ');
}

function numToFrench(n: number): string {
  if (n === 0) return 'zéro';
  const u = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
  const t10 = [
    'dix', 'onze', 'douze', 'treize', 'quatorze',
    'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf',
  ];
  const below100 = (x: number): string => {
    if (x < 10) return u.at(x) || '';
    if (x < 20) return t10.at(x - 10) || '';
    const t = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];
    if (x < 70) {
      const ten = Math.floor(x / 10);
      const one = x % 10;
      if (one === 0) return t.at(ten) || '';
      if (one === 1) return `${t.at(ten)} et un`;
      return `${t.at(ten)}-${u.at(one)}`;
    }
    if (x < 80) {
      return x === 71 ? 'soixante et onze' : `soixante-${t10.at(x - 70)}`;
    }
    if (x === 80) return 'quatre-vingts';
    if (x < 90) return `quatre-vingt-${u.at(x - 80)}`;
    return `quatre-vingt-${t10.at(x - 90)}`;
  };
  const parts: string[] = [];
  const th = Math.floor(n / 1000);
  const rem = n % 1000;
  if (th === 1) parts.push('mille');
  else if (th > 1) parts.push(`${u.at(th)} mille`);
  const hun = Math.floor(rem / 100);
  const r = rem % 100;
  if (hun === 1) parts.push('cent');
  else if (hun > 1) parts.push(`${u.at(hun)} cent${r === 0 ? 's' : ''}`);
  if (r > 0) parts.push(below100(r));
  return parts.join(' ');
}

function numToRomanian(n: number): string {
  if (n === 0) return 'zero';
  const u = ['', 'unu', 'doi', 'trei', 'patru', 'cinci', 'șase', 'șapte', 'opt', 'nouă'];
  const uFem = ['', 'o', 'două', 'trei', 'patru', 'cinci', 'șase', 'șapte', 'opt', 'nouă'];
  const t10 = [
    'zece', 'unsprezece', 'doisprezece', 'treisprezece', 'paisprezece',
    'cincisprezece', 'șaisprezece', 'șaptesprezece', 'optsprezece', 'nouăsprezece',
  ];
  const parts: string[] = [];
  const th = Math.floor(n / 1000);
  const h = Math.floor((n % 1000) / 100);
  const r = n % 100;
  if (th === 1) parts.push('o mie');
  else if (th > 1) parts.push(`${uFem.at(th)} mii`);
  if (h === 1) parts.push('o sută');
  else if (h > 1) parts.push(`${uFem.at(h)} sute`);
  if (r >= 10 && r < 20) parts.push(t10.at(r - 10) || '');
  else {
    const ten = Math.floor(r / 10);
    const one = r % 10;
    if (ten >= 2) {
      const tenWord = ten === 2 ? 'douăzeci' : `${uFem.at(ten)}zeci`;
      parts.push(one > 0 ? `${tenWord} și ${u.at(one)}` : tenWord);
    } else if (one > 0) {
      parts.push(u.at(one) || '');
    }
  }
  return parts.join(' ');
}

function numToTurkish(n: number): string {
  if (n === 0) return 'sıfır';
  const u = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
  const t = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
  const parts: string[] = [];
  const th = Math.floor(n / 1000);
  const h = Math.floor((n % 1000) / 100);
  const ten = Math.floor((n % 100) / 10);
  const one = n % 10;
  if (th === 1) parts.push('bin');
  else if (th > 1) parts.push(`${u.at(th)} bin`);
  if (h === 1) parts.push('yüz');
  else if (h > 1) parts.push(`${u.at(h)} yüz`);
  if (ten > 0) parts.push(t.at(ten) || '');
  if (one > 0) parts.push(u.at(one) || '');
  return parts.join(' ');
}

function numToArabic(n: number): string {
  if (n === 0) return 'صفر';
  const u = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
  const t10 = [
    'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر',
    'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر',
  ];
  const t = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  const h = [
    '', 'مئة', 'مئتان', 'ثلاثمئة', 'أربعمئة',
    'خمسمئة', 'ستمئة', 'سبعمئة', 'ثمانمئة', 'تسعمئة',
  ];
  const parts: string[] = [];
  const th = Math.floor(n / 1000);
  const hun = Math.floor((n % 1000) / 100);
  const rem = n % 100;
  if (th === 1) parts.push('ألف');
  else if (th === 2) parts.push('ألفان');
  else if (th > 2) parts.push(`${u.at(th)} آلاف`);
  if (hun > 0) parts.push(h.at(hun) || '');
  if (rem >= 10 && rem < 20) {
    parts.push(t10.at(rem - 10) || '');
  } else {
    const ten = Math.floor(rem / 10);
    const one = rem % 10;
    if (one > 0 && ten > 1) parts.push(`${u.at(one)} و${t.at(ten)}`);
    else if (ten > 1) parts.push(t.at(ten) || '');
    else if (one > 0) parts.push(u.at(one) || '');
  }
  return parts.join(' و');
}

function numToChinese(n: number): string {
  if (n === 0) return '零';
  const d = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  const th = Math.floor(n / 1000);
  const h = Math.floor((n % 1000) / 100);
  const ten = Math.floor((n % 100) / 10);
  const one = n % 10;
  let out = '';
  let needZero = false;

  if (th > 0) {
    out += `${th === 2 ? '两' : d.at(th)}千`;
  }
  if (h > 0) {
    out += `${h === 2 && th > 0 ? '两' : d.at(h)}百`;
  } else if (th > 0 && (ten > 0 || one > 0)) {
    needZero = true;
  }
  if (ten > 0) {
    if (needZero) {
      out += '零';
      needZero = false;
    }
    if (ten === 1 && th === 0 && h === 0) {
      out += '十';
    } else {
      out += `${d.at(ten)}十`;
    }
  } else if (h > 0 && one > 0) {
    needZero = true;
  }
  if (one > 0) {
    if (needZero) out += '零';
    out += d.at(one) || '';
  }
  return out;
}

export function convertNumberByLang(n: number, langCode: string): string {
  const clamped = Math.max(0, Math.min(9999, Math.floor(Number(n) || 0)));
  switch (langCode) {
    case 'pl-PL':
      return numToPolish(clamped);
    case 'en-GB':
    case 'en-US':
      return numToEnglish(clamped);
    case 'sw-TZ':
      return numToSwahili(clamped);
    case 'it-IT':
      return numToItalian(clamped);
    case 'ro-RO':
      return numToRomanian(clamped);
    case 'es-ES':
      return numToSpanish(clamped);
    case 'fr-FR':
      return numToFrench(clamped);
    case 'tr-TR':
      return numToTurkish(clamped);
    case 'ar-SA':
      return numToArabic(clamped);
    case 'zh-CN':
      return numToChinese(clamped);
    default:
      return String(clamped);
  }
}

export function formatTimeByLang(hour: number, minute: number, langCode: string): NumberTrainerResult {
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  const deLabel = `${hh}:${mm} Uhr`;

  if (langCode === 'pl-PL') {
    const ordFem = [
      'dwunasta', 'pierwsza', 'druga', 'trzecia', 'czwarta', 'piąta',
      'szósta', 'siódma', 'ósma', 'dziewiąta', 'dziesiąta', 'jedenasta', 'dwunasta',
    ];
    const ordGen = [
      'dwunastej', 'pierwszej', 'drugiej', 'trzeciej', 'czwartej', 'piątej',
      'szóstej', 'siódmej', 'ósmej', 'dziewiątej', 'dziesiątej', 'jedenastej', 'dwunastej',
    ];
    const h12 = hour % 12;
    const nextH12 = (h12 + 1) % 12;
    const formal = `Jest godzina ${ordFem.at(h12)} ${minute === 0 ? '' : numToPolish(minute)}`.trim();

    let colloquial = formal;
    if (minute === 0) colloquial = `${ordFem.at(h12)} równo`;
    else if (minute === 30) colloquial = `wpół do ${ordGen.at(nextH12)}`;
    else if (minute < 30) colloquial = `${numToPolish(minute)} po ${ordGen.at(h12)}`;
    else colloquial = `za ${numToPolish(60 - minute)} ${ordFem.at(nextH12)}`;

    return {
      de: deLabel,
      target: formal,
      extra: `Umgangssprache: ${colloquial}`,
      answerKey: `${hh}:${mm}`,
    };
  }

  if (langCode === 'en-GB' || langCode === 'en-US') {
    const h12 = hour % 12 === 0 ? 12 : hour % 12;
    const nextH = (h12 % 12) + 1;
    let spoken = `${numToEnglish(h12)} o'clock`;
    if (minute === 15) spoken = `quarter past ${numToEnglish(h12)}`;
    else if (minute === 30) spoken = `half past ${numToEnglish(h12)}`;
    else if (minute === 45) spoken = `quarter to ${numToEnglish(nextH)}`;
    else if (minute > 0) spoken = `${numToEnglish(hour)} ${minute < 10 ? 'oh ' : ''}${numToEnglish(minute)}`;
    return { de: deLabel, target: spoken, extra: `24h: ${hh}:${mm}`, answerKey: `${hh}:${mm}` };
  }

  if (langCode === 'zh-CN') {
    const hWord = hour === 2 ? '两' : numToChinese(hour);
    const spoken =
      minute === 0
        ? `${hWord}点整`
        : minute === 30
        ? `${hWord}点半`
        : `${hWord}点${minute < 10 ? '零' : ''}${numToChinese(minute)}分`;
    return { de: deLabel, target: spoken, extra: `Ziffern: ${hh}:${mm}`, answerKey: `${hh}:${mm}` };
  }

  if (langCode === 'tr-TR') {
    const spoken =
      minute === 0
        ? `Saat ${numToTurkish(hour)}`
        : minute === 30
        ? `Saat ${numToTurkish(hour)} buçuk`
        : `Saat ${numToTurkish(hour)} ${numToTurkish(minute)}`;
    return { de: deLabel, target: spoken, extra: `Ziffern: ${hh}:${mm}`, answerKey: `${hh}:${mm}` };
  }

  if (langCode === 'ar-SA') {
    const spoken =
      minute === 0
        ? `الساعة ${numToArabic(hour)}`
        : `الساعة ${numToArabic(hour)} و${numToArabic(minute)} دقيقة`;
    return { de: deLabel, target: spoken, extra: `Ziffern: ${hh}:${mm}`, answerKey: `${hh}:${mm}` };
  }

  const spoken = `${convertNumberByLang(hour, langCode)} : ${
    minute === 0 ? '00' : convertNumberByLang(minute, langCode)
  }`;
  return { de: deLabel, target: spoken, extra: `Ziffern: ${hh}:${mm}`, answerKey: `${hh}:${mm}` };
}

export function formatDateByLang(day: number, month: number, langCode: string): NumberTrainerResult {
  const deMonths = [
    'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
    'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember',
  ];
  const deLabel = `${day}. ${deMonths.at(month - 1)}`;

  if (langCode === 'pl-PL') {
    const plDaysGen = [
      '', 'pierwszego', 'drugiego', 'trzeciego', 'czwartego', 'piątego', 'szóstego', 'siódmego',
      'ósmego', 'dziewiątego', 'dziesiątego', 'jedenastego', 'dwunastego', 'trzynastego',
      'czternastego', 'piętnastego', 'szesnastego', 'siedemnastego', 'osiemnastego',
      'dziewiętnastego', 'dwudziestego', 'dwudziestego pierwszego', 'dwudziestego drugiego',
      'dwudziestego trzeciego', 'dwudziestego czwartego', 'dwudziestego piątego',
      'dwudziestego szóstego', 'dwudziestego siódmego', 'dwudziestego ósmego',
      'dwudziestego dziewiątego', 'trzydziestego', 'trzydziestego pierwszego',
    ];
    const plMonthsGen = [
      'stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca',
      'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia',
    ];
    return {
      de: deLabel,
      target: `${plDaysGen.at(day)} ${plMonthsGen.at(month - 1)}`,
      extra: 'Polnischer Genitiv für Datumsangaben',
      answerKey: `${String(day).padStart(2, '0')}.${String(month).padStart(2, '0')}`,
    };
  }

  const monthsByLang: Record<string, string[]> = {
    'en-GB': ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    'en-US': ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    'sw-TZ': ['Januari', 'Februari', 'Machi', 'Aprili', 'Mei', 'Juni', 'Julai', 'Agosti', 'Septemba', 'Oktoba', 'Novemba', 'Desemba'],
    'it-IT': ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
    'ro-RO': ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'],
    'es-ES': ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
    'fr-FR': ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
    'tr-TR': ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'],
    'ar-SA': ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
    'zh-CN': ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'],
  };
  const mName = (monthsByLang[langCode] || deMonths).at(month - 1);
  const dayWord = convertNumberByLang(day, langCode);
  const target =
    langCode === 'es-ES'
      ? `${dayWord} de ${mName}`
      : langCode === 'zh-CN'
      ? `${mName}${dayWord}日`
      : `${dayWord} ${mName}`;
  return {
    de: deLabel,
    target,
    extra: `Kurzform: ${day}.${month}.`,
    answerKey: `${String(day).padStart(2, '0')}.${String(month).padStart(2, '0')}`,
  };
}

export function formatPriceByLang(major: number, minor: number, langCode: string): NumberTrainerResult {
  const mPad = String(minor).padStart(2, '0');
  if (langCode === 'pl-PL') {
    const zlotyForm = (x: number) => {
      if (x === 1) return 'złoty';
      const mod10 = x % 10;
      const mod100 = x % 100;
      if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'złote';
      return 'złotych';
    };
    const groszForm = (x: number) => {
      if (x === 1) return 'grosz';
      const mod10 = x % 10;
      const mod100 = x % 100;
      if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'grosze';
      return 'groszy';
    };
    const target =
      minor > 0
        ? `${numToPolish(major)} ${zlotyForm(major)} ${numToPolish(minor)} ${groszForm(minor)}`
        : `${numToPolish(major)} ${zlotyForm(major)}`;
    return {
      de: `${major},${mPad} PLN (Złoty)`,
      target,
      extra: 'Polnische Währungsdeklination',
      answerKey: `${major},${mPad}`,
    };
  }

  const currMap: Record<string, { maj: string; min: string; sym: string }> = {
    'en-GB': { maj: 'pounds', min: 'pence', sym: 'GBP' },
    'en-US': { maj: 'dollars', min: 'cents', sym: 'USD' },
    'sw-TZ': { maj: 'shilingi', min: 'senti', sym: 'TZS' },
    'it-IT': { maj: 'euro', min: 'centesimi', sym: 'EUR' },
    'ro-RO': { maj: 'lei', min: 'bani', sym: 'RON' },
    'es-ES': { maj: 'euros', min: 'céntimos', sym: 'EUR' },
    'fr-FR': { maj: 'euros', min: 'centimes', sym: 'EUR' },
    'tr-TR': { maj: 'lira', min: 'kuruş', sym: 'TRY' },
    'ar-SA': { maj: 'ريال', min: 'هللة', sym: 'SAR' },
    'zh-CN': { maj: '元', min: '分', sym: 'CNY' },
  };
  const c = currMap[langCode] || { maj: 'euro', min: 'cents', sym: 'EUR' };
  const target =
    minor > 0
      ? `${convertNumberByLang(major, langCode)} ${c.maj} ${convertNumberByLang(minor, langCode)} ${c.min}`
      : `${convertNumberByLang(major, langCode)} ${c.maj}`;
  return {
    de: `${major},${mPad} ${c.sym}`,
    target,
    extra: `Währung: ${c.sym}`,
    answerKey: `${major},${mPad}`,
  };
}
