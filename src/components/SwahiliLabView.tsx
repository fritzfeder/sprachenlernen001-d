import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Layers, NotebookPen, Volume2 } from 'lucide-react';
import {
  BASE_SWAHILI_VERBS,
  DEMO_SWAHILI_ANALYSIS,
  SWAHILI_GRAMMAR_DRILLS,
  SWAHILI_NOUN_CLASSES,
} from '../data/languages';
import type { Lesson } from '../types';

const SWAHILI_NOTES_KEY = 'sprachtrainer_swahili_notes_v1';

const SENTENCE_PERSONS = [
  { id: 'ni', pronoun: 'Mimi', prefix: 'ni', negPrefix: 'si', labelDe: 'ich' },
  { id: 'u', pronoun: 'Wewe', prefix: 'u', negPrefix: 'hu', labelDe: 'du' },
  { id: 'a', pronoun: 'Yeye', prefix: 'a', negPrefix: 'ha', labelDe: 'er/sie' },
  { id: 'tu', pronoun: 'Sisi', prefix: 'tu', negPrefix: 'hatu', labelDe: 'wir' },
  { id: 'm', pronoun: 'Ninyi', prefix: 'm', negPrefix: 'ham', labelDe: 'ihr' },
  { id: 'wa', pronoun: 'Wao', prefix: 'wa', negPrefix: 'hawa', labelDe: 'sie (Pl.)' },
] as const;

const SENTENCE_TENSES = [
  { id: 'present', marker: 'na', label: 'Gegenwart (-na-)', deVerbSuffix: 'präsens' },
  { id: 'past', marker: 'li', label: 'Vergangenheit (-li-)', deVerbSuffix: 'past' },
  { id: 'future', marker: 'ta', label: 'Zukunft (-ta-)', deVerbSuffix: 'future' },
  { id: 'neg', marker: '', label: 'Verneinung (Präsens)', deVerbSuffix: 'neg' },
] as const;

const SENTENCE_VERBS = [
  {
    stem: 'soma',
    dePresent: ['lese', 'liest', 'liest', 'lesen', 'lest', 'lesen'],
    dePast: ['las', 'last', 'las', 'lasen', 'last', 'lasen'],
    deFuture: ['werde … lesen', 'wirst … lesen', 'wird … lesen', 'werden … lesen', 'werdet … lesen', 'werden … lesen'],
  },
  {
    stem: 'penda',
    dePresent: ['mag', 'magst', 'mag', 'mögen', 'mögt', 'mögen'],
    dePast: ['mochte', 'mochtest', 'mochte', 'mochten', 'mochtet', 'mochten'],
    deFuture: ['werde … mögen', 'wirst … mögen', 'wird … mögen', 'werden … mögen', 'werdet … mögen', 'werden … mögen'],
  },
  {
    stem: 'taka',
    dePresent: ['will', 'willst', 'will', 'wollen', 'wollt', 'wollen'],
    dePast: ['wollte', 'wolltest', 'wollte', 'wollten', 'wolltet', 'wollten'],
    deFuture: ['werde … wollen', 'wirst … wollen', 'wird … wollen', 'werden … wollen', 'werdet … wollen', 'werden … wollen'],
  },
  {
    stem: 'nunua',
    dePresent: ['kaufe', 'kaufst', 'kauft', 'kaufen', 'kauft', 'kaufen'],
    dePast: ['kaufte', 'kauftest', 'kaufte', 'kauften', 'kauftet', 'kauften'],
    deFuture: ['werde … kaufen', 'wirst … kaufen', 'wird … kaufen', 'werden … kaufen', 'werdet … kaufen', 'werden … kaufen'],
  },
] as const;

const SENTENCE_OBJECTS = [
  { sw: 'kitabu changu', de: 'mein Buch', classHint: 'KI-Klasse (ki- → ch-)' },
  { sw: 'vitabu vyetu', de: 'unsere Bücher', classHint: 'VI-Klasse (vi- → vy-)' },
  { sw: 'mtoto wako', de: 'dein Kind', classHint: 'M-Klasse (m- → w-)' },
  { sw: 'kahawa nzuri', de: 'guten Kaffee', classHint: 'N-Klasse (n- → n-)' },
  { sw: 'nyumba yetu', de: 'unser Haus', classHint: 'N-Klasse (ny- → y-)' },
] as const;

const PERSON_CHEATSHEET = [
  { prefix: 'ni-', who: 'ich', example: 'ninasoma', meaning: 'ich lese' },
  { prefix: 'u-', who: 'du', example: 'unasoma', meaning: 'du liest' },
  { prefix: 'a-', who: 'er / sie', example: 'anasoma', meaning: 'er/sie liest' },
  { prefix: 'tu-', who: 'wir', example: 'tunasoma', meaning: 'wir lesen' },
  { prefix: 'm-', who: 'ihr', example: 'mnasoma', meaning: 'ihr lest' },
  { prefix: 'wa-', who: 'sie (Plural)', example: 'wanasoma', meaning: 'sie lesen' },
] as const;

const POSSESSIVE_CHEATSHEET = [
  {
    stem: '-angu',
    meaning: 'mein',
    examples: [
      { sw: 'mtoto wangu', de: 'mein Kind' },
      { sw: 'kiti changu', de: 'mein Stuhl' },
    ],
  },
  {
    stem: '-ako',
    meaning: 'dein',
    examples: [
      { sw: 'mtoto wako', de: 'dein Kind' },
      { sw: 'kiti chako', de: 'dein Stuhl' },
    ],
  },
  {
    stem: '-ake',
    meaning: 'sein / ihr',
    examples: [
      { sw: 'mtoto wake', de: 'sein/ihr Kind' },
      { sw: 'kiti chake', de: 'sein/ihr Stuhl' },
    ],
  },
  {
    stem: '-etu',
    meaning: 'unser',
    examples: [
      { sw: 'mtoto wetu', de: 'unser Kind' },
      { sw: 'kiti chetu', de: 'unser Stuhl' },
    ],
  },
  {
    stem: '-enu',
    meaning: 'euer',
    examples: [
      { sw: 'mtoto wenu', de: 'euer Kind' },
      { sw: 'kiti chenu', de: 'euer Stuhl' },
    ],
  },
  {
    stem: '-ao',
    meaning: 'ihr (Plural)',
    examples: [
      { sw: 'mtoto wao', de: 'ihr Kind' },
      { sw: 'kiti chao', de: 'ihr Stuhl' },
    ],
  },
] as const;

interface SwahiliLabViewProps {
  lesson: Lesson;
  onSpeakText: (text: string, langCode?: string) => void;
}

export const SwahiliLabView: React.FC<SwahiliLabViewProps> = ({ lesson, onSpeakText }) => {
  const [drillIdx, setDrillIdx] = useState(0);
  const [drillInput, setDrillInput] = useState('');
  const [drillFeedback, setDrillFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [notesOpen, setNotesOpen] = useState(true);
  const [personIdx, setPersonIdx] = useState(0);
  const [tenseIdx, setTenseIdx] = useState(0);
  const [verbIdx, setVerbIdx] = useState(0);
  const [objectIdx, setObjectIdx] = useState(0);
  const [personalNotes, setPersonalNotes] = useState<string>(() => {
    try {
      return localStorage.getItem(SWAHILI_NOTES_KEY) || '';
    } catch {
      return '';
    }
  });

  const handleUpdateNotes = (next: string) => {
    setPersonalNotes(next);
    try {
      localStorage.setItem(SWAHILI_NOTES_KEY, next);
    } catch {
      // Ignore storage quota / private mode error
    }
  };

  const currentPerson = SENTENCE_PERSONS[personIdx]!;
  const currentTense = SENTENCE_TENSES[tenseIdx]!;
  const currentVerb = SENTENCE_VERBS[verbIdx]!;
  const currentObject = SENTENCE_OBJECTS[objectIdx]!;

  const builtVerb =
    currentTense.id === 'neg'
      ? `${currentPerson.negPrefix}${currentVerb.stem.slice(0, -1)}i`
      : `${currentPerson.prefix}${currentTense.marker}${currentVerb.stem}`;

  const builtSentenceSw = `${currentPerson.pronoun} ${builtVerb} ${currentObject.sw}.`;

  const capSubject =
    currentPerson.labelDe.charAt(0).toUpperCase() + currentPerson.labelDe.slice(1);

  const builtSentenceDe =
    currentTense.id === 'present'
      ? `${capSubject} ${currentVerb.dePresent[personIdx]!} ${currentObject.de}.`
      : currentTense.id === 'past'
      ? `${capSubject} ${currentVerb.dePast[personIdx]!} ${currentObject.de}.`
      : currentTense.id === 'future'
      ? `${capSubject} ${currentVerb.deFuture[personIdx]!.replace('…', currentObject.de)}.`
      : `${capSubject} ${currentVerb.dePresent[personIdx]!} ${currentObject.de} nicht.`;

  const currentDrill = SWAHILI_GRAMMAR_DRILLS.at(drillIdx % SWAHILI_GRAMMAR_DRILLS.length)!;
  const nounClassAnalysis =
    lesson.swahiliSpecial?.nounClassAnalysis && lesson.swahiliSpecial.nounClassAnalysis.length > 0
      ? lesson.swahiliSpecial.nounClassAnalysis
      : DEMO_SWAHILI_ANALYSIS;
  const mergedVerbs = [
    ...(lesson.swahiliSpecial?.verbForms || []),
    ...BASE_SWAHILI_VERBS,
  ];

  const extractSpokenPart = (text: string) => text.replace(/\s*\([^)]*\)\s*/g, '').trim();

  return (
    <div className="space-y-6">
      {/* 7 Swahili Noun Classes Overview */}
      <section className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Swahili-Labor: Nominalklassen, Präfix-Trainer &amp; Verb-Baukasten
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Farbkodierte Übersicht der wichtigsten Swahili-Klassen (Ngeli), Satzanalyse und Offline-Präfixtraining (0 Tokens).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SWAHILI_NOUN_CLASSES.map((c) => (
            <div
              key={c.num}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4"
            >
              <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <span className={`inline-block w-2.5 h-2.5 rounded-full shrink-0 ${c.dotClass}`} />
                {c.name} ({c.classes})
              </div>
              <div className="text-sm font-medium text-emerald-700 dark:text-emerald-300 mt-1">
                {c.category}
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400 mt-1">{c.prefixes}</div>
              <button
                type="button"
                onClick={() => void onSpeakText(extractSpokenPart(c.example.split('·').at(0) || c.example), 'sw-TZ')}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
                {c.example}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Swahili Spickzettel: Nominalklassen, Grund-Baukasten, Personen & Besitz + Notizfeld */}
      <section className="rounded-2xl border border-teal-200 dark:border-teal-800/60 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <BookOpen className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Spickzettel &amp; Satz-Grundbaukasten: Nominalklassen, Personen &amp; Besitz
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Kompakte Merkhilfe zum Nachlesen, interaktiver Satzbau-Konfigurator und dein persönliches Notizfeld (0 Tokens).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNotesOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {notesOpen ? (
              <>
                <ChevronUp className="w-4 h-4" />
                Einklappen
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" />
                Aufklappen
              </>
            )}
          </button>
        </div>

        {notesOpen && (
          <div className="space-y-5 pt-1">
            {/* 1. Nominalklassen einfach erklärt */}
            <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/50 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-900 dark:text-emerald-200">
                <Layers className="w-4 h-4 shrink-0" />
                Wie funktionieren Nominalklassen (Ngeli) im Swahili?
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                Im Swahili gibt es kein „der / die / das“. Stattdessen gehören alle Substantive nach ihrer Bedeutung zu festen <strong>Klassen</strong> (z. B. <strong>M-/WA-</strong> für Menschen, <strong>KI-/VI-</strong> für Dinge). Das Besondere: Die Vorsilbe des Hauptworts zieht sich wie ein Echo durch den ganzen Satz – Adjektive, Besitzwörter (<em>mein, dein…</em>) und sogar das Verb übernehmen die passende Klassenvorsilbe (<strong>Konkordanz</strong>).
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => void onSpeakText('Mtoto mdogo wangu anasoma.', 'sw-TZ')}
                  className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-slate-900 p-3 text-left hover:border-teal-500 cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      Mtoto mdogo wangu anasoma.
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      Singular (M-Klasse): Mein kleines Kind liest. (m- / w- / a-)
                    </div>
                  </div>
                  <Volume2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => void onSpeakText('Watoto wadogo wangu wanasoma.', 'sw-TZ')}
                  className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-slate-900 p-3 text-left hover:border-teal-500 cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      Watoto wadogo wangu wanasoma.
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      Plural (WA-Klasse): Meine kleinen Kinder lesen. (wa- / w- / wa-)
                    </div>
                  </div>
                  <Volume2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                </button>
              </div>
            </div>

            {/* 2. Interaktiver Grund-Baukasten für Sätze */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 space-y-3.5">
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  Grund-Baukasten für Sätze (klickbar &amp; anhörbar)
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Grundmuster: <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-300">[Subjekt] + [Person + Zeit (-na-/-li-/-ta-) + Verbstamm] + [Substantiv + Besitz/Eigenschaft]</span>
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    1. Person (Subjekt)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SENTENCE_PERSONS.map((p, idx) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPersonIdx(idx)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                          personIdx === idx
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {p.pronoun} ({p.labelDe})
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    2. Zeit / Verneinung
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SENTENCE_TENSES.map((t, idx) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTenseIdx(idx)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                          tenseIdx === idx
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    3. Verbstamm
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SENTENCE_VERBS.map((v, idx) => (
                      <button
                        key={v.stem}
                        type="button"
                        onClick={() => setVerbIdx(idx)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                          verbIdx === idx
                            ? 'bg-teal-600 text-white'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        -{v.stem} ({v.dePresent[3]})
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    4. Objekt + Besitz/Eigenschaft
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SENTENCE_OBJECTS.map((obj, idx) => (
                      <button
                        key={obj.sw}
                        type="button"
                        onClick={() => setObjectIdx(idx)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                          objectIdx === idx
                            ? 'bg-amber-600 text-white'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {obj.sw}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 dark:border-teal-800/60 bg-white dark:bg-slate-900 p-3.5">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Gebauter Satz ({currentObject.classHint}):
                  </div>
                  <div className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {builtSentenceSw}
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-300">
                    {builtSentenceDe}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onSpeakText(builtSentenceSw, 'sw-TZ')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3.5 py-2 text-xs font-semibold cursor-pointer shrink-0"
                >
                  <Volume2 className="w-4 h-4" />
                  Satz anhören
                </button>
              </div>
            </div>

            {/* 3. Dein Spickzettel: Personen & Besitz */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Verb-Vorsilben */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 space-y-3">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Dein Spickzettel: Verb-Vorsilben („Wer macht es?“)
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    Diese setzt du ganz vorne an das Verb:{' '}
                    <span className="font-mono-tabular font-semibold text-indigo-700 dark:text-indigo-300">
                      [Person] + [Zeit: -na- / -li- / -ta-] + [Verbstamm]
                    </span>
                  </p>
                </div>
                <ul className="space-y-1.5">
                  {PERSON_CHEATSHEET.map((item) => (
                    <li
                      key={item.prefix}
                      onClick={() => void onSpeakText(item.example, 'sw-TZ')}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm hover:border-teal-400 cursor-pointer"
                    >
                      <div>
                        <span className="font-mono-tabular font-bold text-emerald-700 dark:text-emerald-300">
                          {item.prefix}
                        </span>{' '}
                        <span className="text-slate-700 dark:text-slate-200">= {item.who}</span>
                      </div>
                      <div className="inline-flex items-center gap-1.5 text-xs">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {item.example}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          ({item.meaning})
                        </span>
                        <Volume2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Besitz */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 space-y-3">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Besitz („mein / dein / sein…“)
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    Die Grundstämme für Besitz sind immer gleich – sie stehen <strong>nach</strong> dem Substantiv und bekommen dessen Klassen-Vorsilbe davor (z. B. Mensch <span className="font-mono-tabular">w-</span>, Ding <span className="font-mono-tabular">ch-/vy-</span>, N-Klasse <span className="font-mono-tabular">y-/z-</span>):
                  </p>
                </div>
                <ul className="space-y-1.5">
                  {POSSESSIVE_CHEATSHEET.map((item) => (
                    <li
                      key={item.stem}
                      className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono-tabular font-bold text-indigo-700 dark:text-indigo-300">
                            {item.stem}
                          </span>{' '}
                          <span className="text-slate-700 dark:text-slate-200">
                            = {item.meaning}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {item.examples.map((ex) => (
                            <button
                              key={ex.sw}
                              type="button"
                              onClick={() => void onSpeakText(ex.sw, 'sw-TZ')}
                              className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/50 px-2 py-0.5 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                            >
                              <Volume2 className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                              <span>{ex.sw}</span>
                              <span className="text-slate-500 dark:text-slate-400">({ex.de})</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 4. Persönliches Notizfeld */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="swahili-personal-notes"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  <NotebookPen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Eigene Swahili-Notizen &amp; Eselsbrücken (lokal gespeichert)
                </label>
                {personalNotes && (
                  <button
                    type="button"
                    onClick={() => handleUpdateNotes('')}
                    className="text-xs font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 cursor-pointer"
                  >
                    Leeren
                  </button>
                )}
              </div>
              <textarea
                id="swahili-personal-notes"
                rows={3}
                value={personalNotes}
                onChange={(e) => handleUpdateNotes(e.target.value)}
                placeholder="Hier kannst du eigene Beispielsätze, Eselsbrücken zu Nominalklassen oder Vokabeln notieren..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Noun Class Analysis from Text */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-3">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Klassen- &amp; Konkordanz-Analyse aus dem Text
          </h3>
          <div className="space-y-2.5">
            {nounClassAnalysis.map((item, idx) => {
              const meta =
                SWAHILI_NOUN_CLASSES.find((c) => c.num === item.classIndex) ||
                SWAHILI_NOUN_CLASSES.at(0)!;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => void onSpeakText(item.phrase, 'sw-TZ')}
                  className="w-full flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 hover:border-teal-400 p-3.5 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-sm">
                    <span
                      className={`inline-block w-2.5 h-2.5 rounded-full shrink-0 ${meta.dotClass}`}
                    />
                    <strong className="text-slate-900 dark:text-white text-base">
                      {item.phrase}
                    </strong>
                    <span className="text-slate-600 dark:text-slate-400">· {item.className}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                    <span>{item.explanation}</span>
                    <Volume2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Offline Prefix, Tense & Negation Drill */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Präfix- &amp; Zeitformen-Trainer (0 Tokens)
            </h3>
            <button
              type="button"
              onClick={() => {
                setDrillIdx((i) => i + 1);
                setDrillInput('');
                setDrillFeedback(null);
              }}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              Nächste Aufgabe
            </button>
          </div>

          <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 p-4 space-y-3">
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              {currentDrill.classLabel}
            </div>
            <div className="text-base font-bold text-slate-900 dark:text-white">
              {currentDrill.prompt}
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={drillInput}
                onChange={(e) => setDrillInput(e.target.value)}
                placeholder="Korrekte Form eingeben..."
                className="flex-1 min-w-[160px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  const ok =
                    drillInput.trim().toLowerCase() === currentDrill.answer.toLowerCase();
                  setDrillFeedback({
                    ok,
                    msg: ok
                      ? `Richtig! ${currentDrill.explanation}`
                      : `Korrekt wäre "${currentDrill.answer}". ${currentDrill.explanation}`,
                  });
                }}
                className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Prüfen
              </button>
              <button
                type="button"
                onClick={() => {
                  const full = currentDrill.prompt.replace(
                    /\.\.\.\s*\([^)]+\)/,
                    currentDrill.answer
                  );
                  void onSpeakText(full, 'sw-TZ');
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3 py-2 text-xs font-semibold cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Anhören
              </button>
            </div>
            <div
              className={`text-sm font-medium ${
                drillFeedback
                  ? drillFeedback.ok
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-rose-700 dark:text-rose-300'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {drillFeedback ? drillFeedback.msg : `Tipp: ${currentDrill.hint}`}
            </div>
          </div>
        </section>
      </div>

      {/* Swahili Verb Builder Table (Tense Markers -na-, -li-, -ta- & Negation) */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Verb-Baukasten: Gegenwart (-na-), Vergangenheit (-li-), Zukunft (-ta-) &amp; Verneinung
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Jede Zelle zum Vorlesen antippen
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200">
              <tr>
                <th className="py-3 px-3.5 font-semibold">Infinitiv / Deutsch</th>
                <th className="py-3 px-3.5 font-semibold">Gegenwart (-na-)</th>
                <th className="py-3 px-3.5 font-semibold">Vergangenheit (-li-)</th>
                <th className="py-3 px-3.5 font-semibold">Zukunft (-ta-)</th>
                <th className="py-3 px-3.5 font-semibold">Verneinung (si-/ha-...-i)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {mergedVerbs.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td
                    onClick={() => void onSpeakText(row.verb, 'sw-TZ')}
                    className="py-3 px-3.5 cursor-pointer"
                  >
                    <div className="font-bold text-slate-900 dark:text-white">{row.verb}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{row.meaningDe}</div>
                  </td>
                  <td
                    onClick={() => void onSpeakText(extractSpokenPart(row.present), 'sw-TZ')}
                    className="py-3 px-3.5 font-semibold text-emerald-700 dark:text-emerald-300 cursor-pointer"
                  >
                    {row.present}
                  </td>
                  <td
                    onClick={() => void onSpeakText(extractSpokenPart(row.past), 'sw-TZ')}
                    className="py-3 px-3.5 font-semibold text-indigo-700 dark:text-indigo-300 cursor-pointer"
                  >
                    {row.past}
                  </td>
                  <td
                    onClick={() => void onSpeakText(extractSpokenPart(row.future), 'sw-TZ')}
                    className="py-3 px-3.5 font-semibold text-teal-700 dark:text-teal-300 cursor-pointer"
                  >
                    {row.future}
                  </td>
                  <td
                    onClick={() => void onSpeakText(extractSpokenPart(row.negative), 'sw-TZ')}
                    className="py-3 px-3.5 font-semibold text-rose-700 dark:text-rose-300 cursor-pointer"
                  >
                    {row.negative}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
