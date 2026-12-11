import type {
  Lesson,
  PolishAspectPair,
  SwahiliClassItem,
  SwahiliTensePair,
} from '../types';

export const SUPPORTED_LANGUAGES = [
  'Polnisch|pl-PL',
  'Britisches Englisch|en-GB',
  'US-Englisch|en-US',
  'Swahili|sw-TZ',
  'Italienisch|it-IT',
  'Rumänisch|ro-RO',
  'Spanisch|es-ES',
  'Französisch|fr-FR',
  'Arabisch|ar-SA',
  'Türkisch|tr-TR',
  'Chinesisch|zh-CN',
] as const;

export interface LanguageTheme {
  accentHex: string;
  badgeBg: string;
  badgeText: string;
  borderClass: string;
  tag: string;
}

export const LANGUAGE_META: Record<string, LanguageTheme> = {
  'pl-PL': {
    accentHex: '#e11d48',
    badgeBg: 'bg-rose-50 dark:bg-rose-950/50',
    badgeText: 'text-rose-700 dark:text-rose-300',
    borderClass: 'border-rose-200 dark:border-rose-800/60',
    tag: 'PL',
  },
  'en-GB': {
    accentHex: '#2563eb',
    badgeBg: 'bg-blue-50 dark:bg-blue-950/50',
    badgeText: 'text-blue-700 dark:text-blue-300',
    borderClass: 'border-blue-200 dark:border-blue-800/60',
    tag: 'UK',
  },
  'en-US': {
    accentHex: '#4f46e5',
    badgeBg: 'bg-indigo-50 dark:bg-indigo-950/50',
    badgeText: 'text-indigo-700 dark:text-indigo-300',
    borderClass: 'border-indigo-200 dark:border-indigo-800/60',
    tag: 'US',
  },
  'sw-TZ': {
    accentHex: '#059669',
    badgeBg: 'bg-emerald-50 dark:bg-emerald-950/50',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
    borderClass: 'border-emerald-200 dark:border-emerald-800/60',
    tag: 'SW',
  },
  'it-IT': {
    accentHex: '#16a34a',
    badgeBg: 'bg-green-50 dark:bg-green-950/50',
    badgeText: 'text-green-700 dark:text-green-300',
    borderClass: 'border-green-200 dark:border-green-800/60',
    tag: 'IT',
  },
  'ro-RO': {
    accentHex: '#d97706',
    badgeBg: 'bg-amber-50 dark:bg-amber-950/50',
    badgeText: 'text-amber-700 dark:text-amber-300',
    borderClass: 'border-amber-200 dark:border-amber-800/60',
    tag: 'RO',
  },
  'es-ES': {
    accentHex: '#ea580c',
    badgeBg: 'bg-orange-50 dark:bg-orange-950/50',
    badgeText: 'text-orange-700 dark:text-orange-300',
    borderClass: 'border-orange-200 dark:border-orange-800/60',
    tag: 'ES',
  },
  'fr-FR': {
    accentHex: '#0284c7',
    badgeBg: 'bg-sky-50 dark:bg-sky-950/50',
    badgeText: 'text-sky-700 dark:text-sky-300',
    borderClass: 'border-sky-200 dark:border-sky-800/60',
    tag: 'FR',
  },
  'ar-SA': {
    accentHex: '#0d9488',
    badgeBg: 'bg-teal-50 dark:bg-teal-950/50',
    badgeText: 'text-teal-700 dark:text-teal-300',
    borderClass: 'border-teal-200 dark:border-teal-800/60',
    tag: 'AR',
  },
  'tr-TR': {
    accentHex: '#dc2626',
    badgeBg: 'bg-red-50 dark:bg-red-950/50',
    badgeText: 'text-red-700 dark:text-red-300',
    borderClass: 'border-red-200 dark:border-red-800/60',
    tag: 'TR',
  },
  'zh-CN': {
    accentHex: '#9333ea',
    badgeBg: 'bg-purple-50 dark:bg-purple-950/50',
    badgeText: 'text-purple-700 dark:text-purple-300',
    borderClass: 'border-purple-200 dark:border-purple-800/60',
    tag: 'ZH',
  },
};

export function parseLangEntry(entry: string): { name: string; code: string } {
  const parts = String(entry || 'Polnisch|pl-PL').split('|');
  return {
    name: parts.at(0) || 'Polnisch',
    code: parts.at(1) || 'pl-PL',
  };
}

export function isRtlLang(langCode: string): boolean {
  return langCode.toLowerCase().startsWith('ar');
}

export function tokenizeSentence(text: string, langCode: string): string[] {
  const raw = String(text || '');
  if (!raw) return [];
  if (langCode.toLowerCase().startsWith('zh') && !/\s/.test(raw)) {
    const SegmenterCtor = (Intl as unknown as {
      Segmenter?: new (
        locale: string,
        opts: { granularity: 'word' | 'grapheme' }
      ) => { segment: (input: string) => Iterable<{ segment: string }> };
    }).Segmenter;
    if (typeof SegmenterCtor === 'function') {
      const seg = new SegmenterCtor('zh-CN', { granularity: 'word' });
      return Array.from(seg.segment(raw), (s) => s.segment);
    }
    return Array.from(raw);
  }
  return raw.split(/(\s+)/);
}

export const SCENARIO_CHIPS = [
  'Im Café bestellen',
  'Am Bahnhof ein Ticket kaufen',
  'Beim Arzt Symptome erklären',
  'Wohnungsbesichtigung',
  'Auf dem Wochenmarkt',
  'Hotel Check-in',
  'Vorstellungsgespräch',
  'Smalltalk mit Nachbarn',
] as const;

export const POLISH_CASES = [
  {
    num: 1,
    name: 'Mianownik',
    de: 'Nominativ',
    questions: 'Kto? Co? (Wer? Was?)',
    triggers: "Subjekt im Satz, nach 'to jest'",
    dotClass: 'bg-indigo-600',
  },
  {
    num: 2,
    name: 'Dopełniacz',
    de: 'Genitiv',
    questions: 'Kogo? Czego? (Wessen?)',
    triggers: 'Verneinung (nie ma), do, z, od, bez, dla, obok',
    dotClass: 'bg-emerald-600',
  },
  {
    num: 3,
    name: 'Celownik',
    de: 'Dativ',
    questions: 'Komu? Czemu? (Wem?)',
    triggers: 'dziękuję, pomagam, podoba się, dzięki, przeciwko',
    dotClass: 'bg-violet-600',
  },
  {
    num: 4,
    name: 'Biernik',
    de: 'Akkusativ',
    questions: 'Kogo? Co? (Wen? Was?)',
    triggers: 'Direktes Objekt (mam, widzę, zamawiam, lubię), przez, na (wohin)',
    dotClass: 'bg-amber-600',
  },
  {
    num: 5,
    name: 'Narzędnik',
    de: 'Instrumental',
    questions: 'Kim? Czym? (Mit wem? Womit?)',
    triggers: 'z (mit), jestem (Berufe), przed, nad, pod, między',
    dotClass: 'bg-rose-600',
  },
  {
    num: 6,
    name: 'Miejscownik',
    de: 'Lokativ',
    questions: 'O kim? O czym? (Über wen? Wo?)',
    triggers: 'Immer mit Präposition: w, na (wo), o, przy, po',
    dotClass: 'bg-teal-600',
  },
  {
    num: 7,
    name: 'Wołacz',
    de: 'Vokativ',
    questions: 'O! (Anrede)',
    triggers: 'Direkte Anrede von Personen (Cześć Kasiu! Panie Marku!)',
    dotClass: 'bg-sky-600',
  },
] as const;

export const POLISH_CASE_DRILLS = [
  {
    caseLabel: "2. Fall · Dopełniacz (Genitiv) nach 'bez'",
    prompt: 'Poproszę czarną kawę bez ... (cukier).',
    answer: 'cukru',
    hint: 'Maskulines Nomen auf -er -> Endung -u',
    explanation: "Nach 'bez' (ohne) steht immer der Dopełniacz: cukier -> cukru.",
  },
  {
    caseLabel: "4. Fall · Biernik (Akkusativ) nach 'zamawiam'",
    prompt: 'Zamawiam ciepłą ... (herbata) z cytryną.',
    answer: 'herbatę',
    hint: 'Feminines Nomen auf -a -> Endung -ę',
    explanation: 'Im Biernik wird -a bei femininen Nomen zu -ę: herbata -> herbatę.',
  },
  {
    caseLabel: "5. Fall · Narzędnik (Instrumental) nach 'z'",
    prompt: 'Idę na spacer z moim ... (brat).',
    answer: 'bratem',
    hint: "Maskulines Nomen mit 'z' -> Endung -em",
    explanation: "Nach 'z' (mit) steht der Narzędnik: brat -> bratem.",
  },
  {
    caseLabel: "6. Fall · Miejscownik (Lokativ) nach 'w'",
    prompt: 'Spotykamy się w małej ... (kawiarnia) w centrum.',
    answer: 'kawiarni',
    hint: 'Feminines Nomen auf -ia -> Endung -i',
    explanation: "Nach 'w' (wo?) steht der Miejscownik: kawiarnia -> kawiarni.",
  },
  {
    caseLabel: "3. Fall · Celownik (Dativ) nach 'dziękuję'",
    prompt: 'Bardzo dziękuję ... (kolega) za pomoc.',
    answer: 'koledze',
    hint: 'Maskulin auf -a mit g -> dz + e',
    explanation: "Nach 'dziękuję' steht der Celownik: kolega -> koledze.",
  },
  {
    caseLabel: '7. Fall · Wołacz (Vokativ) als Anrede',
    prompt: 'Dzień dobry, ... (pani) profesor!',
    answer: 'pani',
    hint: "Unverändert bei 'pani'",
    explanation: "Bei 'pani' bleibt die Anredeform im Wołacz identisch: pani.",
  },
] as const;

export const BASE_POLISH_ASPECTS: PolishAspectPair[] = [
  {
    meaningDe: 'machen / tun',
    imperfective: 'robić',
    perfective: 'zrobić',
    exampleImp: 'Codziennie robię kawę rano.',
    examplePerf: 'Już zrobiłem zakupy.',
  },
  {
    meaningDe: 'schreiben',
    imperfective: 'pisać',
    perfective: 'napisać',
    exampleImp: 'Piszę długi list do przyjaciela.',
    examplePerf: 'Napisałem ważną wiadomość.',
  },
  {
    meaningDe: 'lesen',
    imperfective: 'czytać',
    perfective: 'przeczytać',
    exampleImp: 'Wieczorem lubię czytać książki.',
    examplePerf: 'Przeczytałem cały artykuł w dziesięć minut.',
  },
  {
    meaningDe: 'kaufen',
    imperfective: 'kupować',
    perfective: 'kupić',
    exampleImp: 'Zawsze kupuję świeży chleb w piekarni.',
    examplePerf: 'Kupiłem bilety na pociąg.',
  },
  {
    meaningDe: 'nehmen',
    imperfective: 'brać',
    perfective: 'wziąć',
    exampleImp: 'Biorę parasol, kiedy pada deszcz.',
    examplePerf: 'Wziąłem taksówkę na dworzec.',
  },
  {
    meaningDe: 'bestellen',
    imperfective: 'zamawiać',
    perfective: 'zamówić',
    exampleImp: 'Często zamawiam herbatę z miodem.',
    examplePerf: 'Zamówiliśmy stolik przy oknie.',
  },
];

export const SWAHILI_NOUN_CLASSES = [
  {
    num: 1,
    name: 'M- / WA-',
    classes: 'Kl. 1/2',
    category: 'Menschen & Lebewesen',
    prefixes: 'Nomen: m-, mw- / wa- · Verb: a- / wa-',
    example: 'mtu / watu · mtoto / watoto',
    dotClass: 'bg-emerald-600',
  },
  {
    num: 2,
    name: 'M- / MI-',
    classes: 'Kl. 3/4',
    category: 'Bäume, Pflanzen & Natur',
    prefixes: 'Nomen: m-, mw- / mi- · Verb: u- / i-',
    example: 'mti / miti · mji / miji',
    dotClass: 'bg-teal-600',
  },
  {
    num: 3,
    name: 'JI- / MA-',
    classes: 'Kl. 5/6',
    category: 'Früchte, Paare & Flüssigkeiten',
    prefixes: 'Nomen: ∅, ji- / ma- · Verb: li- / ya-',
    example: 'jina / majina · maji (Pl.)',
    dotClass: 'bg-amber-600',
  },
  {
    num: 4,
    name: 'KI- / VI-',
    classes: 'Kl. 7/8',
    category: 'Dinge, Werkzeuge & Sprachen',
    prefixes: 'Nomen: ki-, ch- / vi-, vy- · Verb: ki- / vi-',
    example: 'kitabu / vitabu · Kiswahili',
    dotClass: 'bg-indigo-600',
  },
  {
    num: 5,
    name: 'N- / N-',
    classes: 'Kl. 9/10',
    category: 'Tiere, Lehnwörter & Alltag',
    prefixes: 'Nomen: n-, ny-, ∅ (Sg.=Pl.) · Verb: i- / zi-',
    example: 'nyumba / nyumba · kahawa',
    dotClass: 'bg-rose-600',
  },
  {
    num: 6,
    name: 'U- / N-',
    classes: 'Kl. 11/14',
    category: 'Abstrakta & Langgezogenes',
    prefixes: 'Nomen: u-, w- · Verb: u-',
    example: 'uhuru (Freiheit) · usiku (Nacht)',
    dotClass: 'bg-violet-600',
  },
  {
    num: 7,
    name: 'PA- / KU- / MU-',
    classes: 'Kl. 16–18',
    category: 'Ortsklassen (Lokativ -ni)',
    prefixes: 'pa- (genau da), ku- (Richtung), m- (drinnen)',
    example: 'nyumbani (zu Hause) · hapa / huku',
    dotClass: 'bg-sky-600',
  },
] as const;

export const SWAHILI_GRAMMAR_DRILLS = [
  {
    classLabel: 'Kl. 1/2 · M-/WA- (Subjektpräfix im Präsens)',
    prompt: 'Mimi ... (soma, Gegenwart) kitabu cha Kiswahili.',
    answer: 'ninasoma',
    hint: 'ni- (ich) + -na- (Gegenwart) + soma',
    explanation: "Im Swahili verschmilzt das Subjektpräfix mit dem Zeitmarker: ni- + -na- + soma = ninasoma.",
  },
  {
    classLabel: 'Kl. 7/8 · KI-/VI- (Pluralbildung)',
    prompt: 'Hiki ni kitabu kizuri. Hivi ni ... (kitabu, Plural) vizuri.',
    answer: 'vitabu',
    hint: 'KI- im Singular wird im Plural zu VI-',
    explanation: 'In der KI-/VI-Klasse (Kl. 7/8) wechselt das Präfix im Plural von ki- zu vi-: kitabu -> vitabu.',
  },
  {
    classLabel: 'Zeitmarker · Vergangenheit (-li-)',
    prompt: 'Jana sisi ... (enda, Vergangenheit) sokoni.',
    answer: 'tulienda',
    hint: 'tu- (wir) + -li- (Vergangenheit) + enda',
    explanation: "Für die Vergangenheit steht der Zeitmarker -li-: tu- + -li- + enda = tulienda (wir gingen).",
  },
  {
    classLabel: 'Zeitmarker · Zukunft (-ta-)',
    prompt: 'Kesho yeye ... (fika, Zukunft) mapema.',
    answer: 'atafika',
    hint: 'a- (er/sie) + -ta- (Zukunft) + fika',
    explanation: "Für die Zukunft steht -ta- nach dem Subjektpräfix: a- + -ta- + fika = atafika.",
  },
  {
    classLabel: 'Verneinung · Präsens (1. Person Sg.)',
    prompt: 'Mimi ... (taka, verneint: ich will nicht) sukari.',
    answer: 'sitaki',
    hint: 'si- (ich nicht) + Stamm + Endung -a wird zu -i',
    explanation: "In der Präsens-Verneinung entfällt -na-, 'ni-' wird zu 'si-' und das Schluss-a wird zu -i: sitaki.",
  },
  {
    classLabel: 'Kl. 16–18 · Lokativ (-ni)',
    prompt: 'Ninakaa ... (nyumba -> zu Hause) leo.',
    answer: 'nyumbani',
    hint: 'Hänge die Orts-Endung -ni an das Nomen',
    explanation: "Durch das Suffix -ni entsteht eine Ortsangabe (in/bei/zu): nyumba -> nyumbani.",
  },
] as const;

export const BASE_SWAHILI_VERBS: SwahiliTensePair[] = [
  {
    verb: 'kusoma',
    meaningDe: 'lesen / lernen',
    present: 'ninasoma (ich lese)',
    past: 'nilisoma (ich las)',
    future: 'nitasoma (ich werde lesen)',
    negative: 'sisomi (ich lese nicht)',
  },
  {
    verb: 'kunywa',
    meaningDe: 'trinken',
    present: 'ninakunywa (ich trinke)',
    past: 'nilikunywa (ich trank)',
    future: 'nitakunywa (ich werde trinken)',
    negative: 'sinywi (ich trinke nicht)',
  },
  {
    verb: 'kuenda',
    meaningDe: 'gehen / fahren',
    present: 'ninaenda (ich gehe)',
    past: 'nilienda (ich ging)',
    future: 'nitaenda (ich werde gehen)',
    negative: 'siendi (ich gehe nicht)',
  },
  {
    verb: 'kununua',
    meaningDe: 'kaufen',
    present: 'ninanunua (ich kaufe)',
    past: 'nilinunua (ich kaufte)',
    future: 'nitanunua (ich werde kaufen)',
    negative: 'sinunui (ich kaufe nicht)',
  },
  {
    verb: 'kuzungumza',
    meaningDe: 'sprechen',
    present: 'ninazungumza (ich spreche)',
    past: 'nilizungumza (ich sprach)',
    future: 'nitazungumza (ich werde sprechen)',
    negative: 'sizungumzi (ich spreche nicht)',
  },
  {
    verb: 'kupenda',
    meaningDe: 'mögen / lieben',
    present: 'ninapenda (ich mag)',
    past: 'nilipenda (ich mochte)',
    future: 'nitapenda (ich werde mögen)',
    negative: 'sipendi (ich mag nicht)',
  },
];

export const DEMO_SWAHILI_ANALYSIS: SwahiliClassItem[] = [
  {
    phrase: 'mtoto / watoto',
    className: 'M- / WA- (Kl. 1/2)',
    classIndex: 1,
    explanation: 'Personen-Klasse: Singular m-, Plural wa-',
  },
  {
    phrase: 'mji mzuri',
    className: 'M- / MI- (Kl. 3/4)',
    classIndex: 2,
    explanation: 'Adjektiv übernimmt das Klassenpräfix m- (mji mzuri)',
  },
  {
    phrase: 'maji baridi',
    className: 'JI- / MA- (Kl. 5/6)',
    classIndex: 3,
    explanation: 'Flüssigkeiten stehen im Swahili typischerweise in Klasse 6 (ma-)',
  },
  {
    phrase: 'kitabu changu',
    className: 'KI- / VI- (Kl. 7/8)',
    classIndex: 4,
    explanation: 'Possessivpronomen passt sich an KI- an: ki- + -angu -> changu',
  },
  {
    phrase: 'kahawa bila sukari',
    className: 'N- / N- (Kl. 9/10)',
    classIndex: 5,
    explanation: 'Lehn- und Alltagswörter bleiben in Singular und Plural gleich',
  },
  {
    phrase: 'sokoni',
    className: 'PA- / KU- / MU- (Kl. 16–18)',
    classIndex: 7,
    explanation: 'Ortsform mit Suffix -ni: soko (Markt) -> sokoni (auf dem Markt)',
  },
];

export const DEMO_LESSON: Lesson = {
  langEntry: 'Polnisch|pl-PL',
  level: 'B1',
  mode: 'Dialog',
  topic: 'Im Café bestellen und bezahlen',
  title: 'Kawa w centrum Krakowa',
  sentences: [
    {
      speaker: 'Kelner',
      plTxt: 'Dzień dobry, czy mogę przyjąć zamówienie?',
      deTxt: 'Guten Tag, darf ich Ihre Bestellung aufnehmen?',
      vocab: [
        { word: 'przyjąć', translation: 'annehmen / entgegennehmen', note: 'Dokonany (Infinitiv)' },
        { word: 'zamówienie', translation: 'die Bestellung', note: 'Biernik' },
      ],
    },
    {
      speaker: 'Anna',
      plTxt: 'Dzień dobry! Poproszę duże cappuccino bez cukru.',
      deTxt: 'Guten Tag! Ich hätte gern einen großen Cappuccino ohne Zucker.',
      vocab: [
        { word: 'poproszę', translation: 'ich hätte gern / ich bitte um', note: 'Höfliche Bestellung' },
        { word: 'cukru', translation: 'Zucker (Genitiv)', note: 'Dopełniacz nach bez' },
      ],
    },
    {
      speaker: 'Kelner',
      plTxt: 'Oczywiście. Czy życzy sobie pani coś słodkiego do kawy?',
      deTxt: 'Natürlich. Wünschen Sie etwas Süßes zum Kaffee?',
      vocab: [
        { word: 'słodkiego', translation: 'etwas Süßes', note: 'Genitiv nach coś' },
        { word: 'kawy', translation: 'Kaffee (Genitiv)', note: 'Dopełniacz nach do' },
      ],
    },
    {
      speaker: 'Anna',
      plTxt: 'Tak, wezmę kawałek sernika z rodzynkami.',
      deTxt: 'Ja, ich nehme ein Stück Käsekuchen mit Rosinen.',
      vocab: [
        { word: 'kawałek', translation: 'ein Stück', note: 'Biernik' },
        { word: 'sernika', translation: 'Käsekuchen (Genitiv)', note: 'Dopełniacz' },
        { word: 'rodzynkami', translation: 'mit Rosinen', note: 'Narzędnik Plural' },
      ],
    },
    {
      speaker: 'Anna',
      plTxt: 'Przepraszam, czy mogę zapłacić kartą przy stoliku?',
      deTxt: 'Entschuldigung, kann ich am Tisch mit Karte zahlen?',
      vocab: [
        { word: 'zapłacić', translation: 'bezahlen (einmalig)', note: 'Dokonany' },
        { word: 'kartą', translation: 'mit Karte', note: 'Narzędnik' },
        { word: 'stoliku', translation: 'am Tisch', note: 'Miejscownik nach przy' },
      ],
    },
  ],
  grammarCoach: {
    topic: 'Bestellen mit Genitiv (bez cukru) & Instrumental (kartą)',
    explanation:
      "Beim Bestellen im Polnischen treffen direkt mehrere wichtige Fälle aufeinander: 'bez' (ohne) verlangt stets den Genitiv (Dopełniacz), während das Zahlungsmittel ohne Präposition im Instrumental (Narzędnik) steht.",
    tableRows: [
      { form: 'bez + Dopełniacz', usage: 'ohne etwas', example: 'kawa bez cukru' },
      { form: 'z + Narzędnik', usage: 'mit Zutat/Begleitung', example: 'sernik z rodzynkami' },
      { form: 'płacić + Narzędnik', usage: 'Zahlungsmittel', example: 'zapłacić kartą' },
    ],
    pitfalls: [
      "Bei 'bez cukru' niemals den Nominativ 'cukier' verwenden.",
      "Bei Zahlungsmitteln wie 'kartą' oder 'gotówką' entfällt die Präposition 'z'.",
    ],
    examples: [
      { target: 'Poproszę herbatę bez cytryny.', de: 'Ich hätte gern Tee ohne Zitrone.' },
      { target: 'Zawsze płacę telefonem.', de: 'Ich zahle immer mit dem Telefon.' },
    ],
    drills: [
      {
        prompt: 'Forme um (ohne Milch): Poproszę kawę bez ___ (mleko).',
        hint: 'Neutrales -o wird im Dopełniacz zu -a.',
        solution: 'mleka',
      },
      {
        prompt: 'Forme um (mit Bargeld zahlen): Chcę zapłacić ___ (gotówka).',
        hint: 'Feminines -a wird im Narzędnik zu -ą.',
        solution: 'gotówką',
      },
    ],
  },
  verbConjugator: {
    infinitive: 'zamawiać',
    translation: 'bestellen (unvollendet)',
    present: [
      { person: 'ja', form: 'zamawiam', de: 'ich bestelle' },
      { person: 'ty', form: 'zamawiasz', de: 'du bestellst' },
      { person: 'on/ona', form: 'zamawia', de: 'er/sie bestellt' },
      { person: 'my', form: 'zamawiamy', de: 'wir bestellen' },
      { person: 'wy', form: 'zamawiacie', de: 'ihr bestellt' },
      { person: 'oni/one', form: 'zamawiają', de: 'sie bestellen' },
    ],
    past: [
      { person: 'ja (m/f)', form: 'zamawiałem / zamawiałam', de: 'ich bestellte' },
      { person: 'ty (m/f)', form: 'zamawiałeś / zamawiałaś', de: 'du bestelltest' },
      { person: 'on / ona', form: 'zamawiał / zamawiała', de: 'er / sie bestellte' },
      { person: 'my', form: 'zamawialiśmy / zamawiałyśmy', de: 'wir bestellten' },
      { person: 'wy', form: 'zamawialiście / zamawiałyście', de: 'ihr bestelltet' },
      { person: 'oni / one', form: 'zamawiali / zamawiały', de: 'sie bestellten' },
    ],
    future: [
      { person: 'ja', form: 'będę zamawiać', de: 'ich werde bestellen' },
      { person: 'ty', form: 'będziesz zamawiać', de: 'du wirst bestellen' },
      { person: 'on/ona', form: 'będzie zamawiać', de: 'er/sie wird bestellen' },
      { person: 'my', form: 'będziemy zamawiać', de: 'wir werden bestellen' },
      { person: 'wy', form: 'będziecie zamawiać', de: 'ihr werdet bestellen' },
      { person: 'oni/one', form: 'będą zamawiać', de: 'sie werden bestellen' },
    ],
  },
  polishSpecial: {
    caseAnalysis: [
      { phrase: 'zamówienie', caseName: 'Biernik', caseIndex: 4, explanation: 'Direktes Objekt nach przyjąć' },
      { phrase: 'bez cukru', caseName: 'Dopełniacz', caseIndex: 2, explanation: "Nach Präposition 'bez'" },
      { phrase: 'do kawy', caseName: 'Dopełniacz', caseIndex: 2, explanation: "Nach Präposition 'do'" },
      { phrase: 'z rodzynkami', caseName: 'Narzędnik', caseIndex: 5, explanation: "Plural-Instrumental nach 'z'" },
      { phrase: 'kartą', caseName: 'Narzędnik', caseIndex: 5, explanation: 'Werkzeug / Zahlungsmittel' },
      { phrase: 'przy stoliku', caseName: 'Miejscownik', caseIndex: 6, explanation: "Ortsangabe nach 'przy'" },
    ],
    aspectPairs: [
      {
        imperfective: 'zamawiać',
        perfective: 'zamówić',
        meaningDe: 'bestellen',
        exampleImp: 'Zamawiam tu codziennie.',
        examplePerf: 'Zamówiłem kawę.',
      },
      {
        imperfective: 'płacić',
        perfective: 'zapłacić',
        meaningDe: 'bezahlen',
        exampleImp: 'Płacę zwykle gotówką.',
        examplePerf: 'Zapłaciłem kartą.',
      },
    ],
  },
};
