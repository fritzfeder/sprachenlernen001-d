import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Check,
  ChevronDown,
  Download,
  FileText,
  Filter,
  Layers,
  Plus,
  RefreshCw,
  RotateCw,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  isRtlLang,
  parseLangEntry,
  tokenizeSentence,
} from '../data/languages';
import {
  convertNumberByLang,
  formatDateByLang,
  formatPriceByLang,
  formatTimeByLang,
} from '../services/numbers';
import {
  exportAnkiTabCsvContent,
  formatIntervalLabel,
  formatNextDueDe,
  isCardDue,
  parseAnkiImport,
} from '../services/storage';
import type {
  Lesson,
  NumberMode,
  PracticeSubTab,
  Sm2Rating,
  VocabCard,
} from '../types';

interface PracticeViewProps {
  langEntry: string;
  lesson: Lesson;
  vocab: VocabCard[];
  onAddVocab: (target: string, de: string, langEntry: string, note?: string) => void;
  onRateCard: (cardId: string, rating: Sm2Rating) => void;
  onDeleteVocab: (cardId: string) => void;
  onImportAnkiCards: (cards: VocabCard[]) => number;
  onSpeakText: (text: string, langCode?: string) => void;
  onToast: (msg: string) => void;
}

export const PracticeView: React.FC<PracticeViewProps> = ({
  langEntry,
  lesson,
  vocab,
  onAddVocab,
  onRateCard,
  onDeleteVocab,
  onImportAnkiCards,
  onSpeakText,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<PracticeSubTab>('flashcards');

  // Flashcards + SM-2 state
  const [onlyDue, setOnlyDue] = useState(false);
  const [fcIdx, setFcIdx] = useState(0);
  const [fcFlipped, setFcFlipped] = useState(false);
  // Empty array = "Alle Sprachen"
  const [selectedLangs, setSelectedLangs] = useState<string[]>([]);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [newTarget, setNewTarget] = useState('');
  const [newDe, setNewDe] = useState('');
  const [newNote, setNewNote] = useState('');
  const [ankiPaste, setAnkiPaste] = useState('');

  useEffect(() => {
    if (!langMenuOpen) return undefined;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangMenuOpen(false);
    };
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('keydown', handleEsc);
    };
  }, [langMenuOpen]);

  // Cloze state (classic input)
  const [clozeSeed, setClozeSeed] = useState(1);
  const [clozeAnswers, setClozeAnswers] = useState<Record<number, string>>({});
  const [clozeChecked, setClozeChecked] = useState(false);

  // Interactive Word-Bank Cloze state (tap-to-fill)
  const [wbSeed, setWbSeed] = useState(1);
  const [wbGapStrategy, setWbGapStrategy] = useState<'vocab' | 'random'>('vocab');
  const [wbWithDistractors, setWbWithDistractors] = useState(true);
  const [wbShowDeHints, setWbShowDeHints] = useState(false);
  const [wbPlacements, setWbPlacements] = useState<
    Record<number, { chipId: number; word: string }>
  >({});
  const [wbActiveGap, setWbActiveGap] = useState<number | null>(0);
  const [wbChecked, setWbChecked] = useState(false);

  useEffect(() => {
    setWbPlacements({});
    setWbChecked(false);
    setWbActiveGap(0);
  }, [lesson]);

  // Number trainer state
  const [numMode, setNumMode] = useState<NumberMode>('number');
  const [numVal, setNumVal] = useState(247);
  const [hourVal, setHourVal] = useState(14);
  const [minVal, setMinVal] = useState(45);
  const [dayVal, setDayVal] = useState(12);
  const [monthVal, setMonthVal] = useState(5);
  const [priceMaj, setPriceMaj] = useState(14);
  const [priceMin, setPriceMin] = useState(50);
  const [listenMode, setListenMode] = useState(false);
  const [listenInput, setListenInput] = useState('');
  const [listenFeedback, setListenFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const { code: activeLangCode } = parseLangEntry(langEntry);
  const { code: lessonLangCode } = parseLangEntry(lesson.langEntry);

  const isAllLangs = selectedLangs.length === 0;

  const toggleLanguageSelection = (entry: string) => {
    setSelectedLangs((prev) => {
      const exists = prev.includes(entry);
      const next = exists ? prev.filter((item) => item !== entry) : [...prev, entry];
      if (next.length === SUPPORTED_LANGUAGES.length) return [];
      return next;
    });
    setFcIdx(0);
    setFcFlipped(false);
  };

  const selectAllLanguages = () => {
    setSelectedLangs([]);
    setFcIdx(0);
    setFcFlipped(false);
  };

  const selectSingleLanguage = (entry: string) => {
    setSelectedLangs([entry]);
    setFcIdx(0);
    setFcFlipped(false);
  };

  const langCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const v of vocab) {
      counts[v.langEntry] = (counts[v.langEntry] || 0) + 1;
    }
    return counts;
  }, [vocab]);

  const langSelectionLabel = useMemo(() => {
    if (selectedLangs.length === 0) return 'Alle Sprachen';
    if (selectedLangs.length === 1) return parseLangEntry(selectedLangs[0]).name;
    return `${selectedLangs.length} Sprachen`;
  }, [selectedLangs]);

  const langFilteredVocab = useMemo(() => {
    if (selectedLangs.length === 0) return vocab;
    return vocab.filter((v) => selectedLangs.includes(v.langEntry));
  }, [vocab, selectedLangs]);

  const dueCount = useMemo(
    () => langFilteredVocab.filter((c) => isCardDue(c)).length,
    [langFilteredVocab]
  );

  const filteredVocab = useMemo(() => {
    const q = search.trim().toLowerCase();
    return langFilteredVocab.filter((v) => {
      if (onlyDue && !isCardDue(v)) return false;
      if (
        q &&
        !v.target.toLowerCase().includes(q) &&
        !v.de.toLowerCase().includes(q) &&
        !(v.note || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [langFilteredVocab, onlyDue, search]);

  const currentCard =
    filteredVocab.length > 0 ? filteredVocab.at(fcIdx % filteredVocab.length) : undefined;

  // Cloze generation (0 Tokens)
  const clozeData = useMemo(() => {
    void clozeSeed;
    const maskedWords: string[] = [];
    const minLen = lessonLangCode.toLowerCase().startsWith('zh') ? 1 : 4;
    const items = (lesson.sentences || []).map((s) => {
      const tokens = tokenizeSentence(s.plTxt, lessonLangCode).filter((tok) => !/^\s+$/.test(tok));
      const eligible = tokens
        .map((tok, i) => ({ tok, clean: tok.replace(/[.,!?;:„"()，。！？、]/g, ''), i }))
        .filter((x) => x.clean.length >= minLen);
      if (eligible.length === 0) {
        return { tokens, targetIdx: -1, solution: '', fullText: s.plTxt };
      }
      const pick = eligible.at(Math.floor(Math.random() * eligible.length))!;
      maskedWords.push(pick.clean);
      return { tokens, targetIdx: pick.i, solution: pick.clean, fullText: s.plTxt };
    });
    const wordBank = [...maskedWords].sort(() => Math.random() - 0.5);
    return { items, wordBank };
  }, [lesson, clozeSeed, lessonLangCode]);

  // Interactive Word-Bank Cloze generation (0 Tokens)
  const wbData = useMemo(() => {
    void wbSeed;
    const minLen = lessonLangCode.toLowerCase().startsWith('zh') ? 1 : 3;
    const allLessonVocabWords = (lesson.sentences || [])
      .flatMap((s) => (s.vocab || []).map((v) => v.word.trim()))
      .filter(Boolean);

    const maskedWords: string[] = [];
    const poolCandidates: string[] = [];

    const items = (lesson.sentences || []).map((s) => {
      const tokens = tokenizeSentence(s.plTxt, lessonLangCode).filter((tok) => !/^\s+$/.test(tok));
      const cleanTokens = tokens.map((tok, i) => ({
        tok,
        clean: tok.replace(/[.,!?;:„"()«»‚‘’“”–—，。！？、]/g, ''),
        i,
      }));
      const eligible = cleanTokens.filter((x) => x.clean.length >= minLen);
      eligible.forEach((x) => poolCandidates.push(x.clean));

      if (eligible.length === 0) {
        return {
          tokens,
          targetIdx: -1,
          solution: '',
          deTxt: s.deTxt || '',
          fullText: s.plTxt,
        };
      }

      let pick = eligible.at(Math.floor(Math.random() * eligible.length))!;
      if (wbGapStrategy === 'vocab') {
        const sentenceVocab = [
          ...(s.vocab || []).map((v) => v.word.trim()),
          ...allLessonVocabWords,
        ].filter(Boolean);

        const vocabMatches = eligible.filter((cand) => {
          const cLow = cand.clean.toLowerCase();
          return sentenceVocab.some((vw) => {
            const vLow = vw.replace(/[.,!?;:„"()«»，。！？、]/g, '').toLowerCase();
            if (!vLow) return false;
            if (cLow === vLow) return true;
            const stemLen = Math.max(3, Math.floor(vLow.length * 0.7));
            return (
              vLow.length >= 4 &&
              cLow.length >= 4 &&
              (cLow.startsWith(vLow.slice(0, stemLen)) ||
                vLow.startsWith(cLow.slice(0, stemLen)))
            );
          });
        });

        if (vocabMatches.length > 0) {
          pick = vocabMatches.at(Math.floor(Math.random() * vocabMatches.length))!;
        }
      }

      maskedWords.push(pick.clean);
      return {
        tokens,
        targetIdx: pick.i,
        solution: pick.clean,
        deTxt: s.deTxt || '',
        fullText: s.plTxt,
      };
    });

    const bankWords = [...maskedWords];
    if (wbWithDistractors && maskedWords.length > 0) {
      const usedLower = new Set(maskedWords.map((w) => w.toLowerCase()));
      const distractorPool = Array.from(
        new Set(
          [...allLessonVocabWords, ...poolCandidates]
            .map((w) => w.replace(/[.,!?;:„"()«»‚‘’“”–—，。！？、]/g, '').trim())
            .filter((w) => w.length >= minLen && !usedLower.has(w.toLowerCase()))
        )
      ).sort(() => Math.random() - 0.5);

      bankWords.push(...distractorPool.slice(0, Math.min(3, distractorPool.length)));
    }

    const chips = bankWords
      .map((word, idx) => ({ chipId: idx, word }))
      .sort(() => Math.random() - 0.5);

    return { items, chips };
  }, [lesson, wbSeed, wbGapStrategy, wbWithDistractors, lessonLangCode]);

  const wbUsedChipIds = useMemo(
    () => new Set(Object.values(wbPlacements).map((p) => p.chipId)),
    [wbPlacements]
  );

  const findNextEmptyGap = (
    currentPlacements: Record<number, { chipId: number; word: string }>,
    afterGapIdx?: number
  ): number | null => {
    const gapIndices = wbData.items
      .map((it, idx) => (it.targetIdx !== -1 ? idx : -1))
      .filter((idx) => idx !== -1);
    if (gapIndices.length === 0) return null;
    if (afterGapIdx !== undefined) {
      const nextAfter = gapIndices.find((idx) => idx > afterGapIdx && !currentPlacements[idx]);
      if (nextAfter !== undefined) return nextAfter;
    }
    const firstEmpty = gapIndices.find((idx) => !currentPlacements[idx]);
    return firstEmpty ?? null;
  };

  const handleSelectWbChip = (chip: { chipId: number; word: string }) => {
    if (wbUsedChipIds.has(chip.chipId)) return;
    let targetGap = wbActiveGap;
    if (
      targetGap === null ||
      wbData.items.at(targetGap)?.targetIdx === -1 ||
      wbPlacements[targetGap]
    ) {
      targetGap = findNextEmptyGap(wbPlacements);
    }
    if (targetGap === null) return;

    const nextPlacements = {
      ...wbPlacements,
      [targetGap]: chip,
    };
    setWbPlacements(nextPlacements);
    setWbChecked(false);
    setWbActiveGap(findNextEmptyGap(nextPlacements, targetGap));
  };

  const handleClickWbGap = (gapIdx: number) => {
    if (wbPlacements[gapIdx]) {
      const next = { ...wbPlacements };
      delete next[gapIdx];
      setWbPlacements(next);
      setWbChecked(false);
      setWbActiveGap(gapIdx);
      return;
    }
    setWbActiveGap((prev) => (prev === gapIdx ? null : gapIdx));
  };

  const resetWordBankCloze = (bumpSeed = false) => {
    if (bumpSeed) setWbSeed((s) => s + 1);
    setWbPlacements({});
    setWbChecked(false);
    setWbActiveGap(0);
  };

  // Number trainer output
  const numResult = useMemo(() => {
    if (numMode === 'number') {
      const clamped = Math.max(0, Math.min(9999, Number(numVal) || 0));
      return {
        de: String(clamped),
        target: convertNumberByLang(clamped, activeLangCode),
        extra: `Zahl (${activeLangCode})`,
        answerKey: String(clamped),
      };
    }
    if (numMode === 'time') {
      return formatTimeByLang(
        Math.max(0, Math.min(23, Number(hourVal) || 0)),
        Math.max(0, Math.min(59, Number(minVal) || 0)),
        activeLangCode
      );
    }
    if (numMode === 'date') {
      return formatDateByLang(
        Math.max(1, Math.min(31, Number(dayVal) || 1)),
        Math.max(1, Math.min(12, Number(monthVal) || 1)),
        activeLangCode
      );
    }
    return formatPriceByLang(
      Math.max(0, Math.min(999, Number(priceMaj) || 0)),
      Math.max(0, Math.min(99, Number(priceMin) || 0)),
      activeLangCode
    );
  }, [numMode, numVal, hourVal, minVal, dayVal, monthVal, priceMaj, priceMin, activeLangCode]);

  const randomizeNumber = () => {
    if (numMode === 'number') {
      const next = Math.floor(Math.random() * 9999);
      setNumVal(next);
      return convertNumberByLang(next, activeLangCode);
    }
    if (numMode === 'time') {
      const h = Math.floor(Math.random() * 24);
      const m = [0, 5, 10, 15, 20, 30, 40, 45, 50, 55].at(Math.floor(Math.random() * 10)) || 0;
      setHourVal(h);
      setMinVal(m);
      return formatTimeByLang(h, m, activeLangCode).target;
    }
    if (numMode === 'date') {
      const d = 1 + Math.floor(Math.random() * 28);
      const m = 1 + Math.floor(Math.random() * 12);
      setDayVal(d);
      setMonthVal(m);
      return formatDateByLang(d, m, activeLangCode).target;
    }
    const maj = 1 + Math.floor(Math.random() * 180);
    const min = [0, 10, 25, 50, 75, 90, 99].at(Math.floor(Math.random() * 7)) || 0;
    setPriceMaj(maj);
    setPriceMin(min);
    return formatPriceByLang(maj, min, activeLangCode).target;
  };

  const handleExportAnki = () => {
    if (vocab.length === 0) {
      onToast('Merkliste ist leer.');
      return;
    }
    const content = exportAnkiTabCsvContent(vocab);
    const blob = new Blob([content], { type: 'text/tab-separated-values;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'polyglot_anki_export.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onToast('Anki Tab-CSV exportiert.');
  };

  const handleImportAnki = (text: string) => {
    const parsed = parseAnkiImport(text, langEntry);
    if (parsed.length === 0) {
      onToast('Keine neuen Vokabeln erkannt (Format: Vorderseite [TAB] Rückseite).');
      return;
    }
    const added = onImportAnkiCards(parsed);
    onToast(`${added} neue Vokabeln importiert.`);
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation for Practice Tools */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-xs">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['flashcards', 'Karteikarten & SM-2', Layers],
              ['cloze', 'Lückentext (0 Tokens)', FileText],
              ['numbers', 'Zahlen, Zeit & Preise (0 Tokens)', Calculator],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                subTab === id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        <div className="text-sm font-medium text-slate-600 dark:text-slate-300 px-2">
          Heute fällig: <strong className="text-indigo-600 dark:text-indigo-400">{dueCount}</strong> / {langFilteredVocab.length} Karten
        </div>
      </div>

      {/* Sub-tab 1: SM-2 Flashcards + Vocab + Anki */}
      {subTab === 'flashcards' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Flashcard Stage */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Spaced-Repetition Trainer (SM-2)
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  {/* Multi-Language Selector Trigger */}
                  <button
                    type="button"
                    onClick={() => setLangMenuOpen(true)}
                    aria-expanded={langMenuOpen}
                    aria-haspopup="dialog"
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      !isAllLangs
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Filter className="w-3.5 h-3.5" />
                    <span>{langSelectionLabel}</span>
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${langMenuOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {langMenuOpen && (
                    <div
                      role="dialog"
                      aria-modal="true"
                      aria-label="Sprachen für Karteikarten auswählen"
                      onClick={() => setLangMenuOpen(false)}
                      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[1px] p-4"
                    >
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-md max-h-[85dvh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            Sprachen für Karteikarten
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={selectAllLanguages}
                              className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                                isAllLangs
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              Alle ({vocab.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setLangMenuOpen(false)}
                              aria-label="Sprachauswahl schließen"
                              className="rounded-lg border border-slate-200 dark:border-slate-700 p-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="overflow-y-auto space-y-1 pr-1 flex-1 min-h-0">
                          {SUPPORTED_LANGUAGES.map((entry) => {
                            const parsed = parseLangEntry(entry);
                            const checked = selectedLangs.includes(entry);
                            const count = langCounts[entry] || 0;
                            return (
                              <div
                                key={entry}
                                className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                              >
                                <label className="flex items-center gap-3 flex-1 cursor-pointer text-sm text-slate-800 dark:text-slate-200">
                                  <span
                                    className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                      checked || isAllLangs
                                        ? checked
                                          ? 'border-indigo-600 bg-indigo-600 text-white'
                                          : 'border-indigo-300 dark:border-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
                                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950'
                                    }`}
                                  >
                                    {(checked || isAllLangs) && <Check className="w-3.5 h-3.5" />}
                                  </span>
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleLanguageSelection(entry)}
                                    className="sr-only"
                                  />
                                  <span className="truncate">{parsed.name}</span>
                                </label>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                                    {count}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => selectSingleLanguage(entry)}
                                    className="rounded-md bg-indigo-50 dark:bg-indigo-950/50 px-2 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 cursor-pointer"
                                  >
                                    Nur
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-200 dark:border-slate-800">
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {isAllLangs
                              ? 'Alle Sprachen aktiv'
                              : `${selectedLangs.length} ausgewählt`}
                          </span>
                          <button
                            type="button"
                            onClick={() => setLangMenuOpen(false)}
                            className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
                          >
                            Fertig
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setOnlyDue((v) => !v);
                      setFcIdx(0);
                      setFcFlipped(false);
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 ${
                      onlyDue
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {onlyDue ? `Nur Fällige (${dueCount})` : 'Alle Karten'}
                  </button>
                  <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                    {filteredVocab.length > 0 ? `${(fcIdx % filteredVocab.length) + 1} / ${filteredVocab.length}` : '0 / 0'}
                  </span>
                </div>
              </div>

              {!isAllLangs && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <span>Aktive Auswahl:</span>
                  <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                    {selectedLangs.map((e) => parseLangEntry(e).name).join(' · ')}
                  </span>
                  <button
                    type="button"
                    onClick={selectAllLanguages}
                    className="ml-1 text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
                  >
                    (Alle wählen)
                  </button>
                </div>
              )}

              <div
                role="button"
                tabIndex={0}
                onClick={() => setFcFlipped((f) => !f)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setFcFlipped((f) => !f);
                  }
                }}
                className="min-h-[200px] rounded-2xl border-2 border-dashed border-indigo-200 dark:border-indigo-800/70 bg-gradient-to-br from-indigo-50/60 via-white to-teal-50/50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/30 p-6 flex flex-col items-center justify-center text-center gap-2.5 cursor-pointer hover:border-indigo-400 transition-colors"
              >
                {currentCard ? (
                  <>
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {parseLangEntry(currentCard.langEntry).name}
                      {currentCard.note ? ` · ${currentCard.note}` : ''} · {formatNextDueDe(currentCard)}
                    </div>
                    <div
                      dir={!fcFlipped && isRtlLang(parseLangEntry(currentCard.langEntry).code) ? 'rtl' : 'ltr'}
                      className="font-display text-2xl md:text-3xl font-bold text-slate-900 dark:text-white"
                    >
                      {fcFlipped ? currentCard.de : currentCard.target}
                    </div>
                    <div className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                      {fcFlipped ? 'Rückseite (Deutsch) · Tippen zum Umdrehen' : 'Vorderseite · Tippen für Übersetzung'}
                    </div>
                  </>
                ) : (
                  <div className="text-sm text-slate-500 dark:text-slate-400">
                    {onlyDue
                      ? 'Alle fälligen Karten in dieser Sprachauswahl geschafft!'
                      : 'Keine Karten in dieser Sprachauswahl.'}
                  </div>
                )}
              </div>

              {currentCard && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setFcIdx((i) => (i - 1 + filteredVocab.length) % filteredVocab.length);
                          setFcFlipped(false);
                        }}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium cursor-pointer"
                      >
                        Zurück
                      </button>
                      <button
                        type="button"
                        onClick={() => setFcFlipped((f) => !f)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium cursor-pointer"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                        Umdrehen
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void onSpeakText(currentCard.target, parseLangEntry(currentCard.langEntry).code)
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3 py-2 text-xs font-semibold cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Vorlesen
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFcIdx((i) => (i + 1) % filteredVocab.length);
                        setFcFlipped(false);
                      }}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium cursor-pointer"
                    >
                      Weiter
                    </button>
                  </div>

                  {/* SM-2 4-Button Rating Bar */}
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {(
                      [
                        ['again', 'Nochmal', 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'],
                        ['hard', 'Schwer', 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'],
                        ['good', 'Gut', 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'],
                        ['easy', 'Leicht', 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'],
                      ] as const
                    ).map(([rating, label, cls]) => (
                      <button
                        key={rating}
                        type="button"
                        onClick={() => {
                          onRateCard(currentCard.id, rating);
                          setFcFlipped(false);
                          setFcIdx((i) => (filteredVocab.length > 1 ? i + 1 : 0));
                        }}
                        className={`rounded-xl border py-2 px-2 text-center transition-transform active:scale-95 cursor-pointer ${cls}`}
                      >
                        <div className="text-xs font-bold">{label}</div>
                        <div className="text-[11px] opacity-80">
                          {formatIntervalLabel(currentCard, rating)}
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </section>

            {/* Add Vocab & Anki Sync */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Neue Vokabel &amp; Anki Tab-CSV Sync
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Fremdsprache
                  </label>
                  <input
                    type="text"
                    value={newTarget}
                    onChange={(e) => setNewTarget(e.target.value)}
                    placeholder="z. B. rachunek"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Deutsche Übersetzung
                  </label>
                  <input
                    type="text"
                    value={newDe}
                    onChange={(e) => setNewDe(e.target.value)}
                    placeholder="z. B. die Rechnung"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Optionale Notiz (z. B. Mianownik / Beispiel)"
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    onAddVocab(newTarget, newDe, langEntry, newNote);
                    setNewTarget('');
                    setNewDe('');
                    setNewNote('');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Speichern
                </button>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleExportAnki}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Anki Tab-CSV exportieren
                  </button>
                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Anki Datei importieren
                    <input
                      type="file"
                      accept=".txt,.csv,.tsv"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        handleImportAnki(await file.text());
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                <textarea
                  rows={2}
                  value={ankiPaste}
                  onChange={(e) => setAnkiPaste(e.target.value)}
                  placeholder="Oder Anki-Zeilen hier einfügen (#separator:tab) und importieren..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    handleImportAnki(ankiPaste);
                    setAnkiPaste('');
                  }}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Text importieren
                </button>
              </div>
            </section>
          </div>

          {/* Vocabulary Table */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setFcIdx(0);
                  }}
                  placeholder="Merkliste durchsuchen..."
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-sm w-60"
                />
                {!isAllLangs && (
                  <button
                    type="button"
                    onClick={selectAllLanguages}
                    className="rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 cursor-pointer"
                  >
                    Filter: {langSelectionLabel} ×
                  </button>
                )}
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {filteredVocab.length} Einträge
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200">
                  <tr>
                    <th className="py-3 px-3.5 font-semibold">Fremdsprache (klickbar)</th>
                    <th className="py-3 px-3.5 font-semibold">Deutsch</th>
                    <th className="py-3 px-3.5 font-semibold">Sprache &amp; Fälligkeit</th>
                    <th className="py-3 px-3.5 font-semibold">Aktion</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredVocab.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-4 px-3.5 text-slate-500">
                        Keine passenden Vokabeln gefunden.
                      </td>
                    </tr>
                  ) : (
                    filteredVocab.map((v) => {
                      const p = parseLangEntry(v.langEntry);
                      return (
                        <tr key={v.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td
                            onClick={() => void onSpeakText(v.target, p.code)}
                            className="py-3 px-3.5 font-semibold text-indigo-700 dark:text-indigo-300 cursor-pointer"
                          >
                            {v.target}
                          </td>
                          <td className="py-3 px-3.5 text-slate-800 dark:text-slate-200">{v.de}</td>
                          <td className="py-3 px-3.5 text-slate-600 dark:text-slate-400">
                            {p.name}
                            {v.note ? ` · ${v.note}` : ''} · {formatNextDueDe(v)}
                          </td>
                          <td className="py-3 px-3.5">
                            <button
                              type="button"
                              onClick={() => onDeleteVocab(v.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 px-2.5 py-1 text-xs font-medium cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Löschen
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Sub-tab 2: Offline Cloze Trainers */}
      {subTab === 'cloze' && (
        <div className="space-y-6">
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Lokaler Lückentext-Trainer (0 Tokens)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Basis: aktuelle Lektion „{lesson.title}“
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setClozeChecked(true)}
                className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                Antworten prüfen
              </button>
              <button
                type="button"
                onClick={() => {
                  const revealed: Record<number, string> = {};
                  clozeData.items.forEach((it, idx) => {
                    if (it.solution) revealed[idx] = it.solution;
                  });
                  setClozeAnswers(revealed);
                  setClozeChecked(true);
                }}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold cursor-pointer"
              >
                Lösung zeigen
              </button>
              <button
                type="button"
                onClick={() => {
                  setClozeSeed((s) => s + 1);
                  setClozeAnswers({});
                  setClozeChecked(false);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Neue Lücken
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 p-3.5 text-sm text-indigo-900 dark:text-indigo-200">
            <strong>Wortbank:</strong> {clozeData.wordBank.join(' · ')}
          </div>

          <div className="space-y-3">
            {clozeData.items.map((item, sIdx) => {
              const userVal = (clozeAnswers[sIdx] || '').trim().toLowerCase();
              const expected = item.solution.toLowerCase();
              const isCorrect = clozeChecked && expected && userVal === expected;
              const isWrong = clozeChecked && expected && userVal !== expected;

              return (
                <div
                  key={sIdx}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 p-4"
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-base">
                    {item.tokens.map((tok, tIdx) => {
                      if (tIdx !== item.targetIdx) {
                        return <span key={tIdx}>{tok}</span>;
                      }
                      const punct = tok.match(/[.,!?;:]+$/)?.at(0) || '';
                      return (
                        <span key={tIdx} className="inline-flex items-center">
                          <input
                            type="text"
                            value={clozeAnswers[sIdx] || ''}
                            onChange={(e) => {
                              setClozeChecked(false);
                              setClozeAnswers((prev) => ({ ...prev, [sIdx]: e.target.value }));
                            }}
                            aria-label={`Lücke ${sIdx + 1}`}
                            className={`w-32 rounded-lg border px-2.5 py-1 text-sm font-medium ${
                              isCorrect
                                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                                : isWrong
                                ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
                            }`}
                          />
                          {punct && <span>{punct}</span>}
                        </span>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => void onSpeakText(item.fullText, lessonLangCode)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-teal-700 dark:text-teal-300 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Hören
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* New Interactive Tap-to-Fill Word-Bank Cloze Trainer */}
        <section className="rounded-2xl border border-indigo-200 dark:border-indigo-800/60 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Interaktiver Lückentext mit Antipp-Wortbank (0 Tokens)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Tippe ein Wort aus der Wortbank an, um die markierte Lücke zu füllen – oder tippe eine gefüllte Lücke an, um das Wort wieder herauszunehmen.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setWbChecked(true)}
                className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                Antworten prüfen
              </button>
              <button
                type="button"
                onClick={() => {
                  const next: Record<number, { chipId: number; word: string }> = {};
                  const claimed = new Set<number>();
                  wbData.items.forEach((it, idx) => {
                    if (!it.solution) return;
                    const match = wbData.chips.find(
                      (c) =>
                        !claimed.has(c.chipId) &&
                        c.word.toLowerCase() === it.solution.toLowerCase()
                    );
                    if (match) {
                      claimed.add(match.chipId);
                      next[idx] = match;
                    } else {
                      next[idx] = { chipId: -1 - idx, word: it.solution };
                    }
                  });
                  setWbPlacements(next);
                  setWbActiveGap(null);
                  setWbChecked(true);
                }}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold cursor-pointer"
              >
                Lösung zeigen
              </button>
              <button
                type="button"
                onClick={() => resetWordBankCloze(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Neue Lücken
              </button>
            </div>
          </div>

          {/* Options Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg bg-slate-200/70 dark:bg-slate-800 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setWbGapStrategy('vocab');
                    resetWordBankCloze(true);
                  }}
                  className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                    wbGapStrategy === 'vocab'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Schlüsselvokabeln
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWbGapStrategy('random');
                    resetWordBankCloze(true);
                  }}
                  className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                    wbGapStrategy === 'random'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Zufällige Wörter
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setWbWithDistractors((prev) => !prev);
                  resetWordBankCloze(true);
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  wbWithDistractors
                    ? 'border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                }`}
              >
                {wbWithDistractors ? 'Mit Ablenkern (aktiv)' : 'Ohne Ablenker'}
              </button>

              <button
                type="button"
                onClick={() => setWbShowDeHints((prev) => !prev)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  wbShowDeHints
                    ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                }`}
              >
                {wbShowDeHints ? 'Deutscher Tipp: An' : 'Deutscher Tipp: Aus'}
              </button>
            </div>

            {wbChecked && (
              <div className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                Auswertung:{' '}
                {
                  wbData.items.filter(
                    (it, idx) =>
                      it.solution &&
                      (wbPlacements[idx]?.word || '').trim().toLowerCase() ===
                        it.solution.toLowerCase()
                  ).length
                }{' '}
                von {wbData.items.filter((it) => Boolean(it.solution)).length} richtig
              </div>
            )}
          </div>

          {/* Interactive Word Bank Chips */}
          <div className="rounded-xl border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/60 dark:bg-indigo-950/25 p-3.5 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
              Wortbank zum Antippen ({wbData.chips.length - wbUsedChipIds.size} übrig)
            </div>
            <div className="flex flex-wrap gap-2">
              {wbData.chips.map((chip) => {
                const used = wbUsedChipIds.has(chip.chipId);
                return (
                  <button
                    key={chip.chipId}
                    type="button"
                    disabled={used}
                    onClick={() => handleSelectWbChip(chip)}
                    className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition-all ${
                      used
                        ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/40 text-slate-400 dark:text-slate-600 line-through cursor-default'
                        : 'border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 shadow-2xs cursor-pointer'
                    }`}
                  >
                    {chip.word}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Sentences */}
          <div className="space-y-3">
            {wbData.items.map((item, sIdx) => {
              const placed = wbPlacements[sIdx];
              const expected = item.solution.toLowerCase();
              const isCorrect =
                wbChecked &&
                Boolean(expected) &&
                (placed?.word || '').trim().toLowerCase() === expected;
              const isWrong =
                wbChecked &&
                Boolean(expected) &&
                (placed?.word || '').trim().toLowerCase() !== expected;
              const isActive = wbActiveGap === sIdx;
              const rtl = isRtlLang(lessonLangCode);

              return (
                <div
                  key={sIdx}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                      dir={rtl ? 'rtl' : 'ltr'}
                      className={`flex-1 flex flex-wrap items-center gap-1.5 text-base leading-relaxed ${
                        rtl ? 'text-right' : 'text-left'
                      }`}
                    >
                      {item.tokens.map((tok, tIdx) => {
                        if (tIdx !== item.targetIdx) {
                          return <span key={tIdx}>{tok}</span>;
                        }
                        const punct = tok.match(/[.,!?;:،。！？]+$/)?.at(0) || '';
                        return (
                          <span key={tIdx} className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleClickWbGap(sIdx)}
                              aria-label={`Wortbank-Lücke ${sIdx + 1}`}
                              className={`min-w-[96px] rounded-lg border-2 px-3 py-1 text-sm font-semibold transition-colors cursor-pointer ${
                                isCorrect
                                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                                  : isWrong
                                  ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                                  : placed
                                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200'
                                  : isActive
                                  ? 'border-indigo-600 bg-white dark:bg-slate-900 text-indigo-500 ring-2 ring-indigo-300 dark:ring-indigo-800'
                                  : 'border-dashed border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-400'
                              }`}
                            >
                              {placed ? placed.word : '_____'}
                            </button>
                            {isWrong && item.solution && (
                              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                ({item.solution})
                              </span>
                            )}
                            {punct && <span>{punct}</span>}
                          </span>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => void onSpeakText(item.fullText, lessonLangCode)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-teal-700 dark:text-teal-300 cursor-pointer shrink-0"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Hören
                    </button>
                  </div>
                  {wbShowDeHints && item.deTxt && (
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Hinweis: {item.deTxt}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
        </div>
      )}

      {/* Sub-tab 3: Offline Number, Time & Price Trainer */}
      {subTab === 'numbers' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              {(
                [
                  ['number', 'Zahlen (0–9.999)'],
                  ['time', 'Uhrzeiten'],
                  ['date', 'Datum (Genitiv)'],
                  ['price', 'Preise & Währung'],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setNumMode(m);
                    setListenMode(false);
                    setListenFeedback(null);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    numMode === m
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const spoken = randomizeNumber();
                  void onSpeakText(spoken, activeLangCode);
                }}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold cursor-pointer"
              >
                Zufall &amp; Hören
              </button>
              <button
                type="button"
                onClick={() => {
                  setListenMode(true);
                  setListenInput('');
                  setListenFeedback(null);
                  const spoken = randomizeNumber();
                  void onSpeakText(spoken, activeLangCode);
                }}
                className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                Hör-Test starten
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            {numMode === 'number' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Zahl eingeben (0–9999)
                </label>
                <input
                  type="number"
                  min={0}
                  max={9999}
                  value={numVal}
                  onChange={(e) => setNumVal(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
            )}

            {numMode === 'time' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Stunde &amp; Minute
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={hourVal}
                    onChange={(e) => setHourVal(Number(e.target.value))}
                    className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono-tabular"
                  />
                  <span>:</span>
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={minVal}
                    onChange={(e) => setMinVal(Number(e.target.value))}
                    className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
              </div>
            )}

            {numMode === 'date' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Tag &amp; Monat
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={dayVal}
                    onChange={(e) => setDayVal(Number(e.target.value))}
                    className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono-tabular"
                  />
                  <select
                    value={monthVal}
                    onChange={(e) => setMonthVal(Number(e.target.value))}
                    className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  >
                    {[
                      'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
                      'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember',
                    ].map((m, i) => (
                      <option key={m} value={i + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {numMode === 'price' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Betrag (Einheit &amp; Cent/Groszy)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={priceMaj}
                    onChange={(e) => setPriceMaj(Number(e.target.value))}
                    className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono-tabular"
                  />
                  <span>,</span>
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={priceMin}
                    onChange={(e) => setPriceMin(Number(e.target.value))}
                    className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2 md:col-span-2">
              <button
                type="button"
                onClick={() => void onSpeakText(numResult.target, activeLangCode)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                Vorlesen
              </button>
              <button
                type="button"
                onClick={() =>
                  onAddVocab(numResult.target, numResult.de, langEntry, numResult.extra)
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                In Merkliste übernehmen
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800/60 bg-gradient-to-r from-indigo-50/60 to-teal-50/50 dark:from-indigo-950/30 dark:to-teal-950/20 p-5">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {listenMode ? 'Hör-Test läuft...' : numResult.de}
            </div>
            <div className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {listenMode ? '???' : numResult.target}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              {listenMode ? 'Gehörtes unten eingeben' : numResult.extra}
            </div>
          </div>

          {listenMode && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-xs text-amber-900 dark:text-amber-200">
                  Ziffern / Uhrzeit / Betrag eingeben:
                </strong>
                <button
                  type="button"
                  onClick={() => void onSpeakText(numResult.target, activeLangCode)}
                  className="rounded-lg border border-amber-300 dark:border-amber-700 px-2.5 py-1 text-xs font-semibold cursor-pointer"
                >
                  Nochmal anhören
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={listenInput}
                  onChange={(e) => setListenInput(e.target.value)}
                  placeholder="z. B. 247 oder 14:45 oder 12.05 oder 14,50"
                  className="flex-1 min-w-[200px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    const cleanIn = listenInput.trim().toLowerCase().replace(/\s+/g, '');
                    const key = numResult.answerKey.toLowerCase().replace(/\s+/g, '');
                    setListenFeedback(
                      cleanIn === key
                        ? { ok: true, msg: `Richtig! ${numResult.de} = ${numResult.target}` }
                        : { ok: false, msg: `Erwartet: ${numResult.answerKey} (${numResult.target})` }
                    );
                  }}
                  className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Prüfen
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setListenMode(false);
                    setListenFeedback(null);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold cursor-pointer"
                >
                  Beenden
                </button>
              </div>
              {listenFeedback && (
                <div
                  className={`text-xs font-semibold ${
                    listenFeedback.ok
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {listenFeedback.msg}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
