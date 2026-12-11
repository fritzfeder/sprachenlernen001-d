import React, { useState } from 'react';
import { Volume2 } from 'lucide-react';
import {
  BASE_SWAHILI_VERBS,
  DEMO_SWAHILI_ANALYSIS,
  SWAHILI_GRAMMAR_DRILLS,
  SWAHILI_NOUN_CLASSES,
} from '../data/languages';
import type { Lesson } from '../types';

interface SwahiliLabViewProps {
  lesson: Lesson;
  onSpeakText: (text: string, langCode?: string) => void;
}

export const SwahiliLabView: React.FC<SwahiliLabViewProps> = ({ lesson, onSpeakText }) => {
  const [drillIdx, setDrillIdx] = useState(0);
  const [drillInput, setDrillInput] = useState('');
  const [drillFeedback, setDrillFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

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
