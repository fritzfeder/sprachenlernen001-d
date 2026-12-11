import React, { useState } from 'react';
import { FolderOpen, Trash2 } from 'lucide-react';
import { SUPPORTED_LANGUAGES, parseLangEntry } from '../data/languages';
import type { ArchiveEntry } from '../types';

interface ArchiveViewProps {
  archive: ArchiveEntry[];
  onLoadLesson: (entry: ArchiveEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
}

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  archive,
  onLoadLesson,
  onDeleteEntry,
  onClearAll,
}) => {
  const [filterLang, setFilterLang] = useState('ALL');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = archive.filter(
    (a) => filterLang === 'ALL' || a.lesson.langEntry === filterLang
  );

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Lektions-Archiv &amp; Verlauf (0 Tokens)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {archive.length} von max. 50 gespeicherten Lektionen · Lokal auf diesem Gerät
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterLang}
            onChange={(e) => setFilterLang(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-medium"
          >
            <option value="ALL">Alle Sprachen</option>
            {SUPPORTED_LANGUAGES.map((entry) => (
              <option key={entry} value={entry}>
                {parseLangEntry(entry).name}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={archive.length === 0}
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 px-3 py-2 text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Archiv leeren
          </button>
        </div>
      </div>

      {confirmClear && (
        <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-rose-900 dark:text-rose-200">
            Wirklich alle gespeicherten Lektionen unwiderruflich entfernen?
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onClearAll();
                setConfirmClear(false);
              }}
              className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Ja, alles löschen
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Abbrechen
            </button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Noch keine Lektionen in dieser Auswahl gespeichert.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const { name: langName } = parseLangEntry(item.lesson.langEntry);
            const dt = new Date(item.savedAt).toLocaleString('de-DE', {
              dateStyle: 'short',
              timeStyle: 'short',
            });
            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="text-base font-bold text-slate-900 dark:text-white">
                    {item.lesson.title || item.lesson.topic}
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                    {langName} · Niveau {item.lesson.level} · {item.lesson.mode} · {dt}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onLoadLesson(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    Laden (0 Tokens)
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(item.id)}
                    className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 px-3 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Löschen
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
