import type { Lesson, PolishAspectPair } from '../types';

export const SUPPORTED_LANGUAGES = [
  'Polnisch|pl-PL',
  'Britisches Englisch|en-GB',
  'US-Englisch|en-US',
  'Swahili|sw-TZ',
  'Italienisch|it-IT',
  'Rumänisch|ro-RO',
  'Spanisch|es-ES',
  'Französisch|fr-FR',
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
};

export function parseLangEntry(entry: string): { name: string; code: string } {
  const parts = String(entry || 'Polnisch|pl-PL').split('|');
  return {
    name: parts.at(0) || 'Polnisch',
    code: parts.at(1) || 'pl-PL',
  };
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
