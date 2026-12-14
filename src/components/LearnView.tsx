import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  BookmarkPlus,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Gauge,
  Pause,
  Play,
  Plus,
  Repeat,
  Search,
  Share2,
  Sparkles,
  Square,
  Table2,
  Volume2,
  X,
} from 'lucide-react';
import {
  LANGUAGE_META,
  SCENARIO_CHIPS,
  SUPPORTED_LANGUAGES,
  isRtlLang,
  parseLangEntry,
  tokenizeSentence,
} from '../data/languages';
import { AZURE_VOICES_BY_LANG, filterBrowserVoicesForLang } from '../services/audio';
import { buildWordResearchLinks } from '../services/wordLinks';
import type {
  AppSettings,
  GoogleVoiceGender,
  InflectionKind,
  Lesson,
  TenseKey,
  WordInflectionResult,
  WordLookupResult,
} from '../types';

interface LearnViewProps {
  langEntry: string;
  onChangeLang: (entry: string) => void;
  level: string;
  onChangeLevel: (lvl: string) => void;
  mode: string;
  onChangeMode: (m: string) => void;
  length: string;
  onChangeLength: (len: string) => void;
  topic: string;
  onChangeTopic: (t: string) => void;
  isGenerating: boolean;
  statusMessage: { type: 'ok' | 'err' | 'info'; text: string } | null;
  onGenerateLesson: () => void;
  onLoadDemo: () => void;
  lesson: Lesson;
  showTranslation: boolean;
  onToggleTranslation: () => void;
  speakingIdx: number | null;
  isPaused: boolean;
  isLooping: boolean;
  loopRound: number;
  onPlayAll: () => void;
  onToggleLoopAll: () => void;
  onPauseToggle: () => void;
  onStopAudio: () => void;
  onSpeakText: (text: string, langCode?: string, sentenceIndex?: number) => void;
  onSaveArchiveManual: () => void;
  onAddVocab: (target: string, de: string, langEntry: string, note?: string) => void;
  onConjugateCustomVerb: (verb: string) => Promise<void>;
  isConjugating: boolean;
  onLookupWord: (word: string, sentence: string) => Promise<WordLookupResult | null>;
  onAnalyzeInflection: (
    word: string,
    sentence: string,
    kind: InflectionKind
  ) => Promise<WordInflectionResult>;
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  allVoices: SpeechSynthesisVoice[];
  onToast: (msg: string) => void;
}

export const LearnView: React.FC<LearnViewProps> = ({
  langEntry,
  onChangeLang,
  level,
  onChangeLevel,
  mode,
  onChangeMode,
  length,
  onChangeLength,
  topic,
  onChangeTopic,
  isGenerating,
  statusMessage,
  onGenerateLesson,
  onLoadDemo,
  lesson,
  showTranslation,
  onToggleTranslation,
  speakingIdx,
  isPaused,
  isLooping,
  loopRound,
  onPlayAll,
  onToggleLoopAll,
  onPauseToggle,
  onStopAudio,
  onSpeakText,
  onSaveArchiveManual,
  onAddVocab,
  onConjugateCustomVerb,
  isConjugating,
  onLookupWord,
  onAnalyzeInflection,
  settings,
  onUpdateSettings,
  allVoices,
  onToast,
}) => {
  const [sideTab, setSideTab] = useState<'grammar' | 'conjugator'>('grammar');
  const [activeTense, setActiveTense] = useState<TenseKey>('present');
  const [customVerb, setCustomVerb] = useState('');
  const [drillInputs, setDrillInputs] = useState<Record<number, string>>({});
  const [drillFeedback, setDrillFeedback] = useState<Record<number, { ok: boolean; msg: string }>>({});

  // Point 3: Word-by-word inspector state
  const [selectedWord, setSelectedWord] = useState<{
    sentenceIdx: number;
    word: string;
    cleanWord: string;
    sentenceText: string;
    localMatch?: { translation: string; note?: string };
    aiResult?: WordLookupResult;
    loadingAi?: boolean;
    manualDe: string;
  } | null>(null);

  // Dedicated Flexion (Declension / Conjugation) Modal state + cache
  const [inflectionCache, setInflectionCache] = useState<Record<string, WordInflectionResult>>({});
  const [inflectionModal, setInflectionModal] = useState<{
    open: boolean;
    word: string;
    sentence: string;
    kind: InflectionKind;
    loading: boolean;
    error: string | null;
    result: WordInflectionResult | null;
  }>({
    open: false,
    word: '',
    sentence: '',
    kind: 'auto',
    loading: false,
    error: null,
    result: null,
  });

  useEffect(() => {
    if (!inflectionModal.open) return undefined;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInflectionModal((prev) => ({ ...prev, open: false }));
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [inflectionModal.open]);

  const { name: selectedLangName, code: selectedLangCode } = parseLangEntry(langEntry);
  const langTheme = LANGUAGE_META[selectedLangCode] || LANGUAGE_META['pl-PL'];

  const { name: lessonLangName, code: lessonLangCode } = parseLangEntry(lesson.langEntry);
  const lessonTheme = LANGUAGE_META[lessonLangCode] || LANGUAGE_META['pl-PL'];

  const allLessonVocab = (lesson.sentences || []).flatMap((s) => s.vocab || []);
  const lessonBrowserVoices = filterBrowserVoicesForLang(allVoices, lessonLangCode);
  const activeBrowserVoiceUri =
    settings.browserVoices?.[lessonLangCode] ?? settings.voiceURI ?? '';
  const azureVoiceOptions = AZURE_VOICES_BY_LANG[lessonLangCode] || [];
  const activeAzureVoice =
    settings.azureVoices?.[lessonLangCode] || azureVoiceOptions.at(0)?.id || '';
  const isWorkerMode = settings.connectionMode === 'worker';
  const hasWorkerReady = Boolean(
    isWorkerMode && settings.workerUrl?.trim() && settings.workerToken?.trim()
  );
  const hasGoogleTts = isWorkerMode ? hasWorkerReady : Boolean(settings.gcTtsKey.trim());
  const hasAzureTts = isWorkerMode ? hasWorkerReady : Boolean(settings.azureTtsKey.trim());
  const hasCloudTts = hasGoogleTts || hasAzureTts;

  const handleWordClick = (sentenceIdx: number, rawToken: string, sentenceText: string) => {
    const clean = rawToken.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    if (!clean) return;
    void onSpeakText(clean, lessonLangCode);

    const sentenceVocab = lesson.sentences.at(sentenceIdx)?.vocab || [];
    const match =
      sentenceVocab.find((v) => v.word.toLowerCase() === clean.toLowerCase()) ||
      allLessonVocab.find((v) => v.word.toLowerCase() === clean.toLowerCase());

    setSelectedWord({
      sentenceIdx,
      word: rawToken,
      cleanWord: clean,
      sentenceText,
      localMatch: match ? { translation: match.translation, note: match.note } : undefined,
      manualDe: match?.translation || '',
    });
  };

  const handleAiLookup = async () => {
    if (!selectedWord) return;
    setSelectedWord((prev) => (prev ? { ...prev, loadingAi: true } : null));
    const res = await onLookupWord(selectedWord.cleanWord, selectedWord.sentenceText);
    setSelectedWord((prev) =>
      prev
        ? {
            ...prev,
            loadingAi: false,
            aiResult: res || undefined,
            manualDe: res?.translation || prev.manualDe,
          }
        : null
    );
  };

  const handleCopyWord = async (word: string) => {
    try {
      await navigator.clipboard.writeText(word);
      onToast(`„${word}“ in die Zwischenablage kopiert.`);
    } catch {
      onToast('Kopieren nicht möglich – bitte manuell markieren.');
    }
  };

  const handleShareWord = async (word: string) => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: word,
          text: word,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    await handleCopyWord(word);
  };

  const openInflectionModal = async (
    word: string,
    sentence: string,
    kind: InflectionKind = 'auto'
  ) => {
    const cacheKey = `${lessonLangCode}|${word.toLowerCase()}|${kind}`;
    const cached = inflectionCache[cacheKey];
    if (cached) {
      setInflectionModal({
        open: true,
        word,
        sentence,
        kind,
        loading: false,
        error: null,
        result: cached,
      });
      return;
    }

    setInflectionModal({
      open: true,
      word,
      sentence,
      kind,
      loading: true,
      error: null,
      result: null,
    });

    try {
      const res = await onAnalyzeInflection(word, sentence, kind);
      setInflectionCache((prev) => ({ ...prev, [cacheKey]: res }));
      setInflectionModal((prev) =>
        prev.open && prev.word === word && prev.kind === kind
          ? { ...prev, loading: false, error: null, result: res }
          : prev
      );
    } catch (err) {
      setInflectionModal((prev) =>
        prev.open && prev.word === word && prev.kind === kind
          ? {
              ...prev,
              loading: false,
              error: err instanceof Error ? err.message : 'Grammatik-Analyse fehlgeschlagen.',
            }
          : prev
      );
    }
  };

  const verbRows = lesson.verbConjugator?.[activeTense] || [];

  return (
    <div className="space-y-6">
      {/* Studio Configuration Card */}
      <section
        className={`rounded-2xl border ${langTheme.borderClass} bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs transition-colors`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className="inline-block w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: langTheme.accentHex }}
              />
              <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {selectedLangName} Studio
              </h1>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Wähle Sprache, Niveau und Thema oder tippe im Text direkt auf einzelne Wörter.
            </p>
          </div>
          <button
            type="button"
            onClick={onLoadDemo}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-3.5 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            Demo-Lektion laden (0 Tokens)
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
          <div>
            <label
              htmlFor="learn-lang"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Zielsprache
            </label>
            <select
              id="learn-lang"
              value={langEntry}
              onChange={(e) => onChangeLang(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-indigo-600"
            >
              {SUPPORTED_LANGUAGES.map((entry) => {
                const p = parseLangEntry(entry);
                return (
                  <option key={entry} value={entry}>
                    {p.name} ({p.code})
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label
              htmlFor="learn-level"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Sprachniveau
            </label>
            <select
              id="learn-level"
              value={level}
              onChange={(e) => onChangeLevel(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-indigo-600"
            >
              <option value="A1">A1 — Einstieg</option>
              <option value="A2">A2 — Grundlagen</option>
              <option value="B1">B1 — Mittelstufe</option>
              <option value="B2">B2 — Selbstständig</option>
              <option value="C1">C1 — Oberstufe</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="learn-mode"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Textformat
            </label>
            <select
              id="learn-mode"
              value={mode}
              onChange={(e) => onChangeMode(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-indigo-600"
            >
              <option value="Lesetext">Lesetext</option>
              <option value="Dialog">Alltagsdialog</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="learn-length"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Satzanzahl
            </label>
            <select
              id="learn-length"
              value={length}
              onChange={(e) => onChangeLength(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-indigo-600"
            >
              <option value="3-4">3–4 Sätze (Kurz)</option>
              <option value="5-8">5–8 Sätze (Standard)</option>
              <option value="10-15">10–15 Sätze (Intensiv)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 mb-3.5">
          <input
            type="text"
            value={topic}
            onChange={(e) => onChangeTopic(e.target.value)}
            placeholder="Eigenes Thema eingeben, z. B. Kaffee in Krakau bestellen..."
            className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-base text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-indigo-600"
          />
          <button
            type="button"
            disabled={isGenerating}
            onClick={onGenerateLesson}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white px-5 py-2.5 text-sm font-semibold shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {isGenerating ? 'Erstelle Lektion...' : 'Mit Gemini generieren'}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {SCENARIO_CHIPS.map((chip) => {
            const active = topic === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => onChangeTopic(chip)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:text-indigo-700 dark:hover:text-indigo-300'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>

        {statusMessage && (
          <div
            className={`mt-4 rounded-xl border px-4 py-3 text-sm font-medium ${
              statusMessage.type === 'ok'
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                : statusMessage.type === 'err'
                ? 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                : 'border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-200'
            }`}
          >
            {statusMessage.text}
          </div>
        )}
      </section>

      {/* Main 2-Column Learning Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Reader with Word-by-Word Tapping */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <span className={lessonTheme.badgeText}>{lessonLangName}</span>
                <span aria-hidden="true">·</span>
                <span>Niveau {lesson.level}</span>
                <span aria-hidden="true">·</span>
                <span>{lesson.mode}</span>
              </div>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
                {lesson.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onSaveArchiveManual}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-3.5 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <BookmarkPlus className="w-4 h-4" />
              Im Archiv speichern
            </button>
          </div>

          {/* Audio, Loop, Speed, Voice Switcher & Translation Controls */}
          <div className="rounded-xl bg-slate-100/80 dark:bg-slate-800/70 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onPlayAll}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  Alles vorlesen
                </button>
                <button
                  type="button"
                  onClick={onToggleLoopAll}
                  aria-pressed={isLooping}
                  title={
                    isLooping
                      ? 'Dauerschleife nach diesem Durchgang beenden'
                      : 'Ganzen Text immer wieder vorlesen (Endlosschleife)'
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                    isLooping
                      ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60'
                  }`}
                >
                  <Repeat
                    className={`w-4 h-4 ${isLooping ? 'animate-[spin_4s_linear_infinite]' : ''}`}
                  />
                  {isLooping ? `Schleife · #${loopRound || 1}` : 'Dauerschleife (∞)'}
                </button>
                <button
                  type="button"
                  onClick={onPauseToggle}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Pause className="w-4 h-4" />
                  {isPaused ? 'Weiter' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={onStopAudio}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Square className="w-4 h-4" />
                  Stopp
                </button>
              </div>

              <button
                type="button"
                onClick={onToggleTranslation}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {showTranslation ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                {showTranslation ? 'Deutsch ausblenden' : 'Deutsch einblenden'}
              </button>
            </div>

            {/* Inline Speed Slider + Quick Voice Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
              <div className="flex flex-wrap items-center gap-2.5 min-w-[230px]">
                <label
                  htmlFor="learn-speech-rate"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap"
                >
                  <Gauge className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  Tempo:
                  <span className="font-mono-tabular text-teal-700 dark:text-teal-300 w-11">
                    {settings.rate.toFixed(2)}x
                  </span>
                </label>
                <input
                  id="learn-speech-rate"
                  type="range"
                  min={0.5}
                  max={1.3}
                  step={0.05}
                  value={settings.rate}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      rate: Number(e.target.value),
                    })
                  }
                  aria-label="Lesegeschwindigkeit einstellen"
                  className="w-32 sm:w-40 accent-teal-600 cursor-pointer"
                />
                {Math.abs(settings.rate - 1.0) > 0.01 && (
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, rate: 1.0 })}
                    className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 cursor-pointer"
                  >
                    1.0x
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {hasCloudTts && (
                  <select
                    aria-label="Audio-Engine wählen"
                    value={settings.audioProvider}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        audioProvider: e.target.value as AppSettings['audioProvider'],
                      })
                    }
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 focus:outline-2 focus:outline-teal-600"
                  >
                    <option value="browser">Browser</option>
                    {hasGoogleTts && <option value="google">Google TTS</option>}
                    {hasAzureTts && <option value="azure">Azure TTS</option>}
                  </select>
                )}

                {settings.audioProvider === 'azure' && hasAzureTts ? (
                  <select
                    aria-label="Azure-Stimme wechseln"
                    value={activeAzureVoice}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        azureVoices: {
                          ...settings.azureVoices,
                          [lessonLangCode]: e.target.value,
                        },
                      })
                    }
                    className="max-w-[230px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 focus:outline-2 focus:outline-teal-600"
                  >
                    {azureVoiceOptions.map((v) => (
                      <option key={v.id} value={v.id}>
                        Stimme: {v.label}
                      </option>
                    ))}
                  </select>
                ) : settings.audioProvider === 'google' && hasGoogleTts ? (
                  <select
                    aria-label="Google-Stimme wechseln"
                    value={settings.gcGender || 'NEUTRAL'}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        gcGender: e.target.value as GoogleVoiceGender,
                      })
                    }
                    className="max-w-[220px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 focus:outline-2 focus:outline-teal-600"
                  >
                    <option value="NEUTRAL">Stimme: Standard</option>
                    <option value="FEMALE">Stimme: Weiblich</option>
                    <option value="MALE">Stimme: Männlich</option>
                  </select>
                ) : (
                  <select
                    aria-label="Vorlesestimme wechseln"
                    value={activeBrowserVoiceUri}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        voiceURI: e.target.value,
                        browserVoices: {
                          ...settings.browserVoices,
                          [lessonLangCode]: e.target.value,
                        },
                      })
                    }
                    className="max-w-[240px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 focus:outline-2 focus:outline-teal-600"
                  >
                    {lessonBrowserVoices.length === 0 ? (
                      <option value="">Stimme: System-Standard</option>
                    ) : (
                      <>
                        <option value="">Stimme: Automatisch</option>
                        {lessonBrowserVoices.map((v) => (
                          <option key={v.voiceURI} value={v.voiceURI}>
                            {v.name} ({v.lang})
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                )}
              </div>
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-400">
            Tipp: Tippe auf ein <strong>einzelnes Wort</strong> zum Nachschlagen &amp; Anhören, oder auf das Lautsprecher-Symbol für den ganzen Satz.
          </p>

          {/* Sentence List with Interactive Word Tokens */}
          <div className="space-y-3">
            {(lesson.sentences || []).map((s, sIdx) => {
              const isSpeaking = speakingIdx === sIdx;
              const tokens = tokenizeSentence(s.plTxt, lessonLangCode);
              const rtl = isRtlLang(lessonLangCode);
              return (
                <div
                  key={`${sIdx}-${s.plTxt.slice(0, 12)}`}
                  className={`rounded-xl border p-4 transition-colors ${
                    isSpeaking
                      ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/30'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      dir={rtl ? 'rtl' : 'ltr'}
                      className={`flex-1 text-lg md:text-xl leading-relaxed font-medium text-slate-900 dark:text-slate-100 ${
                        rtl ? 'text-right' : 'text-left'
                      }`}
                    >
                      {s.speaker && (
                        <span className="font-bold text-indigo-600 dark:text-indigo-400 mr-2">
                          {s.speaker}:
                        </span>
                      )}
                      {tokens.map((tok, tIdx) => {
                        if (/^\s+$/.test(tok)) {
                          return <span key={tIdx}>{tok}</span>;
                        }
                        const isSelected =
                          selectedWord?.sentenceIdx === sIdx && selectedWord.word === tok;
                        return (
                          <button
                            key={tIdx}
                            type="button"
                            onClick={() => handleWordClick(sIdx, tok, s.plTxt)}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              handleWordClick(sIdx, tok, s.plTxt);
                            }}
                            className={`inline rounded px-0.5 -mx-0.5 transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-600 text-white'
                                : 'hover:bg-indigo-100 dark:hover:bg-indigo-900/60 hover:text-indigo-800 dark:hover:text-indigo-200'
                            }`}
                          >
                            {tok}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => void onSpeakText(s.plTxt, lessonLangCode, sIdx)}
                      aria-label="Satz vorlesen"
                      className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-500 hover:text-teal-600 dark:hover:text-teal-400 px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                      Satz
                    </button>
                  </div>

                  {showTranslation && s.deTxt && (
                    <div className="mt-2 text-base leading-relaxed text-slate-600 dark:text-slate-400">
                      {s.deTxt}
                    </div>
                  )}

                  {/* Inline Word Inspector & Context Menu right inside the tapped sentence */}
                  {selectedWord && selectedWord.sentenceIdx === sIdx && (
                    <div className="mt-3 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 p-4 shadow-xs space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-lg font-bold text-indigo-700 dark:text-indigo-300">
                            {selectedWord.cleanWord}
                          </span>
                          {selectedWord.aiResult?.partOfSpeech && (
                            <span className="text-sm text-slate-500 dark:text-slate-400">
                              · {selectedWord.aiResult.partOfSpeech}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void onSpeakText(selectedWord.cleanWord, lessonLangCode)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 px-3 py-1.5 text-sm font-semibold cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4" />
                            Anhören
                          </button>
                          <button
                            type="button"
                            disabled={selectedWord.loadingAi}
                            onClick={() => void handleAiLookup()}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 px-3 py-1.5 text-sm font-semibold cursor-pointer disabled:opacity-60"
                          >
                            <Search className="w-4 h-4" />
                            {selectedWord.loadingAi ? 'Lade...' : 'KI-Wörterbuch'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedWord(null)}
                            aria-label="Wort-Menü schließen"
                            className="inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {selectedWord.localMatch && !selectedWord.aiResult && (
                        <div className="text-base text-slate-700 dark:text-slate-200">
                          <strong>{selectedWord.localMatch.translation}</strong>
                          {selectedWord.localMatch.note && (
                            <span className="text-slate-500 dark:text-slate-400">
                              {' '}
                              · {selectedWord.localMatch.note}
                            </span>
                          )}
                        </div>
                      )}

                      {selectedWord.aiResult && (
                        <div className="text-base text-slate-700 dark:text-slate-200 space-y-2">
                          <div>
                            <strong>{selectedWord.aiResult.translation}</strong>{' '}
                            <span className="text-sm text-slate-500 dark:text-slate-400">
                              (Grundform: {selectedWord.aiResult.baseForm})
                            </span>
                          </div>
                          {(selectedWord.aiResult.pronunciationDe || selectedWord.aiResult.ipa) && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2.5 text-sm">
                              {selectedWord.aiResult.pronunciationDe && (
                                <div>
                                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 block">
                                    Aussprachehilfe (Laienlautschrift)
                                  </span>
                                  <span className="font-semibold text-teal-700 dark:text-teal-300">
                                    {selectedWord.aiResult.pronunciationDe}
                                  </span>
                                </div>
                              )}
                              {selectedWord.aiResult.ipa && (
                                <div>
                                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 block">
                                    IPA-Lautschrift
                                  </span>
                                  <span className="font-mono text-indigo-700 dark:text-indigo-300">
                                    {selectedWord.aiResult.ipa}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}
                          <div className="text-sm text-slate-600 dark:text-slate-400">
                            {selectedWord.aiResult.grammarNote}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={selectedWord.manualDe}
                          onChange={(e) =>
                            setSelectedWord((prev) =>
                              prev ? { ...prev, manualDe: e.target.value } : null
                            )
                          }
                          placeholder="Deutsche Bedeutung für Merkliste..."
                          className="flex-1 min-w-[180px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onAddVocab(
                              selectedWord.aiResult?.baseForm || selectedWord.cleanWord,
                              selectedWord.manualDe || 'Bedeutung ergänzen',
                              lesson.langEntry,
                              selectedWord.aiResult?.grammarNote ||
                                selectedWord.localMatch?.note ||
                                ''
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 text-sm font-semibold cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          In Merkliste
                        </button>
                      </div>

                      {/* Web Research & Share Actions */}
                      <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-2">
                        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                          Im Web recherchieren &amp; weitergeben
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleCopyWord(selectedWord.cleanWord)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            Kopieren
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleShareWord(selectedWord.cleanWord)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            An App / Teilen
                          </button>

                          {buildWordResearchLinks(
                            selectedWord.cleanWord,
                            lessonLangCode,
                            lessonLangName,
                            settings.customWordUrl
                          ).map((link) => (
                            <React.Fragment key={link.id}>
                              <a
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                                  link.isCustom
                                    ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-teal-500 hover:text-teal-700 dark:hover:text-teal-300'
                                }`}
                              >
                                {link.label}
                                <ExternalLink className="w-3.5 h-3.5 opacity-75" />
                              </a>
                              {link.id === 'dictcc' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void openInflectionModal(
                                      selectedWord.cleanWord,
                                      selectedWord.sentenceText,
                                      'auto'
                                    )
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 px-3 py-1.5 text-sm font-semibold text-indigo-700 dark:text-indigo-200 transition-colors cursor-pointer"
                                >
                                  <Table2 className="w-3.5 h-3.5" />
                                  Deklination / Konjugation
                                </button>
                              )}
                            </React.Fragment>
                          ))}
                          {/* Fallback for languages without dict.cc (e.g. Arabic, Chinese, Swahili) */}
                          {!buildWordResearchLinks(
                            selectedWord.cleanWord,
                            lessonLangCode,
                            lessonLangName,
                            settings.customWordUrl
                          ).some((l) => l.id === 'dictcc') && (
                            <button
                              type="button"
                              onClick={() =>
                                void openInflectionModal(
                                  selectedWord.cleanWord,
                                  selectedWord.sentenceText,
                                  'auto'
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 px-3 py-1.5 text-sm font-semibold text-indigo-700 dark:text-indigo-200 transition-colors cursor-pointer"
                            >
                              <Table2 className="w-3.5 h-3.5" />
                              Deklination / Konjugation
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Lesson Key Vocabulary Quick Chips */}
          {allLessonVocab.length > 0 && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2.5">
                Schlüsselvokabeln dieser Lektion (Antippen übernimmt in Merkliste)
              </div>
              <div className="flex flex-wrap gap-2.5">
                {allLessonVocab.map((v, idx) => (
                  <button
                    key={`${v.word}-${idx}`}
                    type="button"
                    onClick={() => onAddVocab(v.word, v.translation, lesson.langEntry, v.note)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 px-3.5 py-2 text-sm md:text-[15px] font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span className="font-semibold text-slate-900 dark:text-white">{v.word}</span>
                    <span className="text-slate-600 dark:text-slate-300">({v.translation})</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right: Grammar Coach & 3-Tense Verb Conjugator */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setSideTab('grammar')}
              className={`rounded-lg py-2 px-3 text-sm font-semibold transition-colors cursor-pointer ${
                sideTab === 'grammar'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Grammatik-Coach
            </button>
            <button
              type="button"
              onClick={() => setSideTab('conjugator')}
              className={`rounded-lg py-2 px-3 text-sm font-semibold transition-colors cursor-pointer ${
                sideTab === 'conjugator'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Verb-Konjugator
            </button>
          </div>

          {sideTab === 'grammar' ? (
            <div className="space-y-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  {lesson.grammarCoach.topic}
                </h3>
                <p className="mt-2 text-base text-slate-700 dark:text-slate-200 leading-relaxed">
                  {lesson.grammarCoach.explanation}
                </p>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200">
                    <tr>
                      <th className="py-3 px-3.5 font-semibold">Struktur</th>
                      <th className="py-3 px-3.5 font-semibold">Funktion</th>
                      <th className="py-3 px-3.5 font-semibold">Beispiel</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {(lesson.grammarCoach.tableRows || []).map((r, i) => (
                      <tr
                        key={i}
                        onClick={() => void onSpeakText(r.example, lessonLangCode)}
                        className="hover:bg-indigo-50/70 dark:hover:bg-indigo-950/30 cursor-pointer"
                      >
                        <td className="py-3 px-3.5 font-semibold text-slate-900 dark:text-slate-100">
                          {r.form}
                        </td>
                        <td className="py-3 px-3.5 text-slate-600 dark:text-slate-300">{r.usage}</td>
                        <td className="py-3 px-3.5 text-teal-700 dark:text-teal-300 font-medium">
                          {r.example}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 p-4">
                <div className="text-sm font-bold text-amber-800 dark:text-amber-300 mb-2">
                  Typische Stolperfallen
                </div>
                <ul className="list-disc pl-5 space-y-1.5 text-sm leading-relaxed text-amber-900 dark:text-amber-200">
                  {(lesson.grammarCoach.pitfalls || []).map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2.5">
                <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  Hörbare Beispielsätze
                </div>
                {(lesson.grammarCoach.examples || []).map((ex, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => void onSpeakText(ex.target, lessonLangCode)}
                    className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 hover:border-teal-400 p-3.5 text-left transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {ex.target}
                      </div>
                      <div className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">{ex.de}</div>
                    </div>
                    <Volume2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  2 Umformungs-Drills
                </div>
                {(lesson.grammarCoach.drills || []).slice(0, 2).map((drill, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 p-3.5 space-y-2.5"
                  >
                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 leading-relaxed">
                      Drill {idx + 1}: {drill.prompt}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={drillInputs[idx] || ''}
                        onChange={(e) =>
                          setDrillInputs((prev) => ({ ...prev, [idx]: e.target.value }))
                        }
                        placeholder="Antwort..."
                        className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const val = (drillInputs[idx] || '').trim().toLowerCase();
                          const sol = drill.solution.trim().toLowerCase();
                          setDrillFeedback((prev) => ({
                            ...prev,
                            [idx]:
                              val === sol
                                ? { ok: true, msg: `Richtig! Lösung: ${drill.solution}` }
                                : { ok: false, msg: `Erwartet: ${drill.solution}` },
                          }));
                        }}
                        className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 text-sm font-semibold cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDrillFeedback((prev) => ({
                            ...prev,
                            [idx]: { ok: true, msg: `Tipp: ${drill.hint}` },
                          }))
                        }
                        className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        Tipp
                      </button>
                    </div>
                    {drillFeedback[idx] && (
                      <div
                        className={`text-sm font-medium ${
                          drillFeedback[idx].ok
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {drillFeedback[idx].msg}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="custom-verb-input"
                  className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Eigenes Verb in Zielsprache oder Deutsch konjugieren
                </label>
                <div className="flex gap-2">
                  <input
                    id="custom-verb-input"
                    type="text"
                    value={customVerb}
                    onChange={(e) => setCustomVerb(e.target.value)}
                    placeholder="z. B. pisać / sprechen"
                    className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    disabled={isConjugating}
                    onClick={() => {
                      if (customVerb.trim()) void onConjugateCustomVerb(customVerb.trim());
                    }}
                    className="rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white px-4 py-2 text-sm font-semibold cursor-pointer"
                  >
                    {isConjugating ? 'Lade...' : 'Konjugieren'}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {lesson.verbConjugator.infinitive}
                  </span>
                  <span className="text-sm text-slate-600 dark:text-slate-400">
                    {' '}
                    — {lesson.verbConjugator.translation}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void onSpeakText(lesson.verbConjugator.infinitive, lessonLangCode)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm font-medium text-teal-700 dark:text-teal-300 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  Hören
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                {(
                  [
                    ['present', 'Gegenwart'],
                    ['past', 'Vergangenheit'],
                    ['future', 'Zukunft'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTense(key)}
                    className={`rounded-lg py-2 px-2 text-sm font-semibold transition-colors cursor-pointer ${
                      activeTense === key
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200">
                    <tr>
                      <th className="py-3 px-3.5 font-semibold">Person</th>
                      <th className="py-3 px-3.5 font-semibold">Form (klickbar)</th>
                      <th className="py-3 px-3.5 font-semibold">Deutsch</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {verbRows.map((row, idx) => (
                      <tr
                        key={idx}
                        onClick={() => void onSpeakText(`${row.person} ${row.form}`, lessonLangCode)}
                        className="hover:bg-teal-50/70 dark:hover:bg-teal-950/30 cursor-pointer"
                      >
                        <td className="py-3 px-3.5 text-slate-600 dark:text-slate-400">{row.person}</td>
                        <td className="py-3 px-3.5 font-semibold text-slate-900 dark:text-slate-100">
                          {row.form}
                        </td>
                        <td className="py-3 px-3.5 text-slate-600 dark:text-slate-300">{row.de}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Dedicated Declension & Conjugation Modal Window */}
      {inflectionModal.open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Grammatik-Analyse für ${inflectionModal.word}`}
          onClick={() => setInflectionModal((prev) => ({ ...prev, open: false }))}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[90dvh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Table2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {inflectionModal.result?.baseForm || inflectionModal.word}
                  </h3>
                  {inflectionModal.result?.baseForm &&
                    inflectionModal.result.baseForm.toLowerCase() !==
                      inflectionModal.word.toLowerCase() && (
                      <span className="text-sm text-slate-500 dark:text-slate-400">
                        (im Text: „{inflectionModal.word}“)
                      </span>
                    )}
                  {inflectionModal.result?.partOfSpeechLabel && (
                    <span className="rounded-lg bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 px-2.5 py-0.5 text-xs font-semibold">
                      {inflectionModal.result.partOfSpeechLabel}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {lessonLangName}
                  {inflectionModal.result?.translation
                    ? ` · Bedeutung: ${inflectionModal.result.translation}`
                    : ''}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void onSpeakText(
                      inflectionModal.result?.baseForm || inflectionModal.word,
                      lessonLangCode
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Vorlesen
                </button>
                <button
                  type="button"
                  onClick={() => setInflectionModal((prev) => ({ ...prev, open: false }))}
                  aria-label="Grammatik-Fenster schließen"
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Word-Kind Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Wortart-Analyse:
              </span>
              <div className="inline-flex flex-wrap gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                {(
                  [
                    ['auto', 'Auto-Erkennung'],
                    ['noun', 'Nomen'],
                    ['verb', 'Verb'],
                    ['adjective', 'Adjektiv'],
                    ['pronoun', 'Pronomen'],
                    ['preposition', 'Präposition'],
                    ['numeral', 'Zahlwort'],
                    ['adverb', 'Adverb'],
                  ] as Array<[InflectionKind, string]>
                ).map(([kindKey, label]) => {
                  const active = inflectionModal.kind === kindKey;
                  return (
                    <button
                      key={kindKey}
                      type="button"
                      disabled={inflectionModal.loading}
                      onClick={() =>
                        void openInflectionModal(
                          inflectionModal.word,
                          inflectionModal.sentence,
                          kindKey
                        )
                      }
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                        active
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-900/60'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {inflectionModal.loading && (
                <div className="py-12 text-center space-y-2">
                  <Sparkles className="w-7 h-7 text-indigo-600 dark:text-indigo-400 mx-auto animate-pulse" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Erstelle Grammatik- &amp; Formenanalyse für „{inflectionModal.word}“...
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Inklusive Fällen, Zeiten, Kurz-/Langformen, Steigerung, Beispielsätzen und Besonderheiten
                  </p>
                </div>
              )}

              {!inflectionModal.loading && inflectionModal.error && (
                <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-800 dark:text-rose-200 space-y-2">
                  <div className="font-bold">Analyse konnte nicht geladen werden</div>
                  <div>{inflectionModal.error}</div>
                </div>
              )}

              {!inflectionModal.loading && inflectionModal.result && (
                <>
                  {inflectionModal.result.aspectOrComparison && (
                    <div className="rounded-xl border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/70 dark:bg-indigo-950/30 p-3.5 text-sm text-indigo-950 dark:text-indigo-200">
                      <span className="font-bold mr-1.5">
                        {inflectionModal.result.detectedKind === 'verb'
                          ? 'Aspektpartner / Verbinfo:'
                          : inflectionModal.result.detectedKind === 'adjective'
                          ? 'Steigerungsformen:'
                          : inflectionModal.result.detectedKind === 'adverb'
                          ? 'Bildung & Steigerung:'
                          : inflectionModal.result.detectedKind === 'pronoun'
                          ? 'Pronomen-Info (Kurz-/Langformen):'
                          : inflectionModal.result.detectedKind === 'preposition'
                          ? 'Fälle & Formvarianten:'
                          : inflectionModal.result.detectedKind === 'numeral'
                          ? 'Fall des Substantivs & Zahlwortinfo:'
                          : 'Grammatik-Info:'}
                      </span>
                      <span>{inflectionModal.result.aspectOrComparison}</span>
                    </div>
                  )}

                  {/* Inflection Tables */}
                  <div className="space-y-4">
                    {(inflectionModal.result.tables || []).map((tbl, tIdx) => (
                      <div key={tIdx} className="space-y-2">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {tbl.title}
                        </h4>
                        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                          <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200">
                              <tr>
                                {(tbl.columns || []).map((col, cIdx) => (
                                  <th key={cIdx} className="py-2.5 px-3 font-semibold whitespace-nowrap">
                                    {col}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                              {(tbl.rows || []).map((row, rIdx) => (
                                <tr
                                  key={rIdx}
                                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                                >
                                  {row.map((cell, cellIdx) => {
                                    const isFirstCol = cellIdx === 0;
                                    return (
                                      <td
                                        key={cellIdx}
                                        onClick={
                                          !isFirstCol && cell && cell !== '—' && cell !== '-'
                                            ? () => void onSpeakText(cell, lessonLangCode)
                                            : undefined
                                        }
                                        className={`py-2.5 px-3 ${
                                          isFirstCol
                                            ? 'font-semibold text-slate-600 dark:text-slate-400 whitespace-nowrap'
                                            : 'font-medium text-slate-900 dark:text-slate-100 hover:text-teal-700 dark:hover:text-teal-300 cursor-pointer'
                                        }`}
                                      >
                                        {cell}
                                      </td>
                                    );
                                  })}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Examples */}
                  {inflectionModal.result.examples?.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        Beispielsätze (Antippen zum Anhören)
                      </h4>
                      <div className="space-y-2">
                        {inflectionModal.result.examples.map((ex, eIdx) => (
                          <div
                            key={eIdx}
                            onClick={() => void onSpeakText(ex.target, lessonLangCode)}
                            className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3 hover:border-teal-400 cursor-pointer transition-colors"
                          >
                            <div className="space-y-0.5">
                              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {ex.target}
                              </div>
                              <div className="text-xs text-slate-600 dark:text-slate-300">
                                {ex.de}
                                {ex.note ? (
                                  <span className="text-slate-500 dark:text-slate-400">
                                    {' '}
                                    · {ex.note}
                                  </span>
                                ) : null}
                              </div>
                            </div>
                            <Volume2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Peculiarities & Sound Changes */}
                  {inflectionModal.result.peculiarities?.length > 0 && (
                    <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/25 p-4 space-y-1.5">
                      <h4 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                        Besonderheiten &amp; Lautwechsel
                      </h4>
                      <ul className="list-disc pl-5 text-sm text-amber-950 dark:text-amber-100 space-y-1">
                        {inflectionModal.result.peculiarities.map((p, pIdx) => (
                          <li key={pIdx}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Tipp: Einzelne Tabellen-Formen und Beispielsätze sind zum Vorlesen anklickbar.
              </span>
              <button
                type="button"
                onClick={() => setInflectionModal((prev) => ({ ...prev, open: false }))}
                className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Fenster schließen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
