import React, { useState } from 'react';
import { Volume2 } from 'lucide-react';
import {
  BASE_POLISH_ASPECTS,
  DEMO_LESSON,
  POLISH_CASES,
  POLISH_CASE_DRILLS,
} from '../data/languages';
import type { Lesson } from '../types';

interface PolishLabViewProps {
  lesson: Lesson;
  onSpeakText: (text: string, langCode?: string) => void;
}

export const PolishLabView: React.FC<PolishLabViewProps> = ({ lesson, onSpeakText }) => {
  const [drillIdx, setDrillIdx] = useState(0);
  const [drillInput, setDrillInput] = useState('');
  const [drillFeedback, setDrillFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const currentDrill = POLISH_CASE_DRILLS.at(drillIdx % POLISH_CASE_DRILLS.length)!;
  const caseAnalysis =
    lesson.polishSpecial?.caseAnalysis || DEMO_LESSON.polishSpecial?.caseAnalysis || [];
  const mergedAspects = [
    ...(lesson.polishSpecial?.aspectPairs || []),
    ...BASE_POLISH_ASPECTS,
  ];

  return (
    <div className="space-y-6">
      {/* 7 Polish Cases Color Legend */}
      <section className="rounded-2xl border border-rose-200 dark:border-rose-800/60 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Polnisch-Labor: 7 Fälle, Kasus-Trainer &amp; Verbaspekt
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Farbkodierte Kasus-Übersicht, Satzanalyse und Offline-Endungstraining (0 Tokens).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {POLISH_CASES.map((c) => (
            <div
              key={c.num}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4"
            >
              <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <span className={`inline-block w-2.5 h-2.5 rounded-full ${c.dotClass}`} />
                {c.num}. {c.name} ({c.de})
              </div>
              <div className="text-sm font-medium text-indigo-700 dark:text-indigo-300 mt-1">
                {c.questions}
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400 mt-1">{c.triggers}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Case Analysis from Text */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-3">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Kasus-Analyse aus dem Text
          </h3>
          <div className="space-y-2.5">
            {caseAnalysis.map((item, idx) => {
              const meta =
                POLISH_CASES.find((c) => c.num === item.caseIndex) || POLISH_CASES.at(0)!;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => void onSpeakText(item.phrase, 'pl-PL')}
                  className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 hover:border-teal-400 p-3.5 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-sm">
                    <span className={`inline-block w-2.5 h-2.5 rounded-full shrink-0 ${meta.dotClass}`} />
                    <strong className="text-slate-900 dark:text-white text-base">
                      {item.phrase}
                    </strong>
                    <span className="text-slate-600 dark:text-slate-400">· {item.caseName}</span>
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

        {/* Offline Case Endings Drill */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Kasus-Endungs-Trainer (0 Tokens)
            </h3>
            <button
              type="button"
              onClick={() => {
                setDrillIdx((i) => i + 1);
                setDrillInput('');
                setDrillFeedback(null);
              }}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Nächste Aufgabe
            </button>
          </div>

          <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 p-4 space-y-3">
            <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              {currentDrill.caseLabel}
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
                className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Prüfen
              </button>
              <button
                type="button"
                onClick={() => {
                  const full = currentDrill.prompt.replace(/\.\.\.\s*\([^)]+\)/, currentDrill.answer);
                  void onSpeakText(full, 'pl-PL');
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3 py-2 text-xs font-semibold cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Anhören
              </button>
            </div>
            <div
              className={`text-xs font-medium ${
                drillFeedback
                  ? drillFeedback.ok
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-rose-700 dark:text-rose-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {drillFeedback ? drillFeedback.msg : `Tipp: ${currentDrill.hint}`}
            </div>
          </div>
        </section>
      </div>

      {/* Aspect Pairs Table */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Verbaspekt-Vergleich: Niedokonany (Unvollendet) vs. Dokonany (Vollendet)
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Jede Zelle zum Vorlesen antippen
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200">
              <tr>
                <th className="py-3 px-3.5 font-semibold">Bedeutung</th>
                <th className="py-3 px-3.5 font-semibold">Niedokonany (Verlauf)</th>
                <th className="py-3 px-3.5 font-semibold">Dokonany (Resultat)</th>
                <th className="py-3 px-3.5 font-semibold">Beispiel (klickbar)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {mergedAspects.map((pair, idx) => (
                <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-3.5 text-slate-700 dark:text-slate-300">
                    {pair.meaningDe}
                  </td>
                  <td
                    onClick={() => void onSpeakText(pair.imperfective, 'pl-PL')}
                    className="py-3 px-3.5 font-bold text-indigo-700 dark:text-indigo-300 cursor-pointer"
                  >
                    {pair.imperfective}
                  </td>
                  <td
                    onClick={() => void onSpeakText(pair.perfective, 'pl-PL')}
                    className="py-3 px-3.5 font-bold text-teal-700 dark:text-teal-300 cursor-pointer"
                  >
                    {pair.perfective}
                  </td>
                  <td
                    onClick={() => void onSpeakText(`${pair.exampleImp} ${pair.examplePerf}`, 'pl-PL')}
                    className="py-3 px-3.5 text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    {pair.exampleImp} / {pair.examplePerf}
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
