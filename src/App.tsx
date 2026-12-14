import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Archive,
  BookOpenCheck,
  GraduationCap,
  Languages,
  Moon,
  Settings,
  Sparkles,
  Sun,
} from 'lucide-react';
import { ArchiveView } from './components/ArchiveView';
import { LearnView } from './components/LearnView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { PolishLabView } from './components/PolishLabView';
import { PracticeView } from './components/PracticeView';
import { SettingsView } from './components/SettingsView';
import { SwahiliLabView } from './components/SwahiliLabView';
import { DEMO_LESSON, parseLangEntry } from './data/languages';
import { audioEngine, filterBrowserVoicesForLang } from './services/audio';
import {
  analyzeWordInflectionWithGemini,
  conjugateVerbWithGemini,
  fetchAvailableGeminiModels,
  generateLessonWithGemini,
  lookupWordInSentence,
  testAllConnections,
} from './services/gemini';
import {
  DEFAULT_COSTS,
  STORAGE_KEYS,
  calculateSm2,
  loadArchive,
  loadInitialVocab,
  loadJson,
  loadSettings,
  normalizeVocabCard,
  saveJson,
} from './services/storage';
import type {
  AppSettings,
  AppTab,
  ArchiveEntry,
  ConnectionState,
  CostStats,
  FontScale,
  InflectionKind,
  Lesson,
  Sm2Rating,
  VocabCard,
} from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('learn');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = loadJson<string>(STORAGE_KEYS.theme, 'light');
    return saved === 'dark';
  });

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [costs, setCosts] = useState<CostStats>(() =>
    loadJson<CostStats>(STORAGE_KEYS.costs, DEFAULT_COSTS)
  );
  const [vocab, setVocab] = useState<VocabCard[]>(() => loadInitialVocab());
  const [archive, setArchive] = useState<ArchiveEntry[]>(() => loadArchive());

  // Lesson Studio Controls
  const [langEntry, setLangEntry] = useState<string>('Polnisch|pl-PL');
  const [level, setLevel] = useState<string>('B1');
  const [mode, setMode] = useState<string>('Dialog');
  const [length, setLength] = useState<string>('5-8');
  const [topic, setTopic] = useState<string>('Im Café bestellen und bezahlen');
  const [lesson, setLesson] = useState<Lesson>(() => structuredClone(DEMO_LESSON));

  const [showTranslation, setShowTranslation] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isConjugating, setIsConjugating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'err' | 'info';
    text: string;
  } | null>(null);

  // Audio UI states
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [loopRound, setLoopRound] = useState(0);
  const [allVoices, setAllVoices] = useState<SpeechSynthesisVoice[]>([]);
  const settingsRef = useRef(settings);
  const lessonRef = useRef(lesson);
  const loopActiveRef = useRef(false);
  const playRunIdRef = useRef(0);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    lessonRef.current = lesson;
  }, [lesson]);

  // Models & Connections
  const [liveModels, setLiveModels] = useState<string[]>([]);
  const [isFetchingModels, setIsFetchingModels] = useState(false);
  const [isTestingConn, setIsTestingConn] = useState(false);
  const [connections, setConnections] = useState<{
    gemini: ConnectionState;
    google: ConnectionState;
    azure: ConnectionState;
  }>({
    gemini: {
      level: 'warn',
      title: 'Gemini API · Nicht geprüft',
      detail: 'Key hinterlegen und testen',
    },
    google: {
      level: 'warn',
      title: 'Google Cloud TTS · Offline / Kein Key',
      detail: 'Optional für HD-Stimmen',
    },
    azure: {
      level: 'warn',
      title: 'Microsoft Azure TTS · Offline / Kein Key',
      detail: 'Optional inkl. Swahili Neural',
    },
  });

  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Sync Dark Mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    saveJson(STORAGE_KEYS.theme, darkMode ? 'dark' : 'light');
  }, [darkMode]);

  // Sync Font Scale on <html>
  useEffect(() => {
    document.documentElement.dataset.fontScale = settings.fontScale || 'large';
  }, [settings.fontScale]);

  // Load all browser voices
  const refreshVoices = useCallback(() => {
    if (!('speechSynthesis' in window)) return;
    setAllVoices(window.speechSynthesis.getVoices());
  }, []);

  useEffect(() => {
    refreshVoices();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
      return () => window.speechSynthesis.removeEventListener('voiceschanged', refreshVoices);
    }
    return undefined;
  }, [refreshVoices]);

  const { code: activeLangCode } = parseLangEntry(langEntry);
  const voices = filterBrowserVoicesForLang(allVoices, activeLangCode);
  const isPolish = activeLangCode === 'pl-PL';
  const isSwahili = activeLangCode === 'sw-TZ';

  // Auto-switch away from language-specific labs when switching languages
  useEffect(() => {
    if (!isPolish && activeTab === 'polish') {
      setActiveTab('learn');
    }
    if (!isSwahili && activeTab === 'swahili') {
      setActiveTab('learn');
    }
  }, [isPolish, isSwahili, activeTab]);

  const handleUpdateSettings = (next: AppSettings) => {
    setSettings(next);
    settingsRef.current = next;
    if (next.rate !== settings.rate) {
      audioEngine.setLivePlaybackRate(next.rate);
    }
    saveJson(STORAGE_KEYS.settings, next);
  };

  const handleClearKeys = () => {
    const cleared: AppSettings = {
      ...settings,
      geminiKey: '',
      gcTtsKey: '',
      azureTtsKey: '',
      workerToken: '',
    };
    handleUpdateSettings(cleared);
    setConnections({
      gemini: { level: 'warn', title: 'Gemini API · Offline / Kein Key', detail: 'Zugangsdaten lokal entfernt' },
      google: { level: 'warn', title: 'Google Cloud TTS · Offline / Kein Key', detail: 'Zugangsdaten lokal entfernt' },
      azure: { level: 'warn', title: 'Microsoft Azure TTS · Offline / Kein Key', detail: 'Zugangsdaten lokal entfernt' },
    });
    showToast('Alle Keys und Passwörter von diesem Gerät gelöscht.');
  };

  const recordUsage = (
    modelId: string,
    usage: { promptTokens: number; outputTokens: number; callCost: number }
  ) => {
    setCosts((prev) => {
      const next: CostStats = {
        lastModel: modelId,
        promptTokens: usage.promptTokens,
        outputTokens: usage.outputTokens,
        lastCost: usage.callCost,
        totalCost: prev.totalCost + usage.callCost,
      };
      saveJson(STORAGE_KEYS.costs, next);
      return next;
    });
  };

  const saveLessonToArchive = (targetLesson: Lesson, silent = false) => {
    const entry: ArchiveEntry = {
      id: `les_${Date.now()}`,
      savedAt: new Date().toISOString(),
      lesson: structuredClone(targetLesson),
    };
    setArchive((prev) => {
      const next = [entry, ...prev].slice(0, 50);
      saveJson(STORAGE_KEYS.archive, next);
      return next;
    });
    if (!silent) showToast('Lektion im Archiv gespeichert (0 Tokens).');
  };

  const stopAllAudio = useCallback(() => {
    playRunIdRef.current += 1;
    loopActiveRef.current = false;
    audioEngine.stop();
    setSpeakingIdx(null);
    setIsPaused(false);
    setIsLooping(false);
    setLoopRound(0);
  }, []);

  const handleGenerateLesson = async () => {
    stopAllAudio();
    setActiveTab('learn');
    setIsGenerating(true);
    setStatusMessage({
      type: 'info',
      text: `Generiere ${mode} auf ${parseLangEntry(langEntry).name} (${level})...`,
    });

    try {
      const { parsed, usedModel, usage } = await generateLessonWithGemini(settings, liveModels, {
        langEntry,
        level,
        mode,
        length,
        topic: topic.trim() || 'Alltagssituation',
      });
      recordUsage(usedModel, usage);

      const newLesson: Lesson = {
        langEntry,
        level,
        mode,
        topic: topic.trim() || 'Alltagssituation',
        title: parsed.title || topic,
        sentences: Array.isArray(parsed.sentences) ? parsed.sentences : [],
        grammarCoach: parsed.grammarCoach || DEMO_LESSON.grammarCoach,
        verbConjugator: parsed.verbConjugator || DEMO_LESSON.verbConjugator,
        polishSpecial: parsed.polishSpecial || null,
        swahiliSpecial: parsed.swahiliSpecial || null,
      };
      setLesson(newLesson);
      saveLessonToArchive(newLesson, true);
      setStatusMessage({
        type: 'ok',
        text: `Lektion erstellt mit ${usedModel} und im Archiv gespeichert.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: `Fehler: ${err instanceof Error ? err.message : 'Unbekannter Fehler'}`,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleConjugateCustomVerb = async (verb: string) => {
    setIsConjugating(true);
    try {
      const { parsed, usedModel, usage } = await conjugateVerbWithGemini(
        settings,
        liveModels,
        verb,
        lesson.langEntry
      );
      recordUsage(usedModel, usage);
      setLesson((prev) => ({ ...prev, verbConjugator: parsed }));
      showToast(`Verb „${parsed.infinitive}“ konjugiert.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Konjugation fehlgeschlagen.');
    } finally {
      setIsConjugating(false);
    }
  };

  const handleLookupWord = async (word: string, sentence: string) => {
    try {
      const { parsed, usedModel, usage } = await lookupWordInSentence(
        settings,
        liveModels,
        word,
        sentence,
        lesson.langEntry
      );
      recordUsage(usedModel, usage);
      return parsed;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Wörterbuch-Abruf fehlgeschlagen.');
      return null;
    }
  };

  const handleAnalyzeWordInflection = async (
    word: string,
    sentence: string,
    kind: InflectionKind
  ) => {
    const { parsed, usedModel, usage } = await analyzeWordInflectionWithGemini(
      settings,
      liveModels,
      {
        word,
        sentence,
        langEntry: lesson.langEntry,
        kind,
      }
    );
    recordUsage(usedModel, usage);
    return parsed;
  };

  const handleSpeakText = async (
    text: string,
    langCode?: string,
    sentenceIndex?: number
  ) => {
    const code = langCode || parseLangEntry(lessonRef.current.langEntry).code;
    if (sentenceIndex !== undefined) setSpeakingIdx(sentenceIndex);
    setIsPaused(false);
    await audioEngine.speak(text, code, settingsRef.current, showToast);
    if (sentenceIndex !== undefined) setSpeakingIdx(null);
  };

  const runPlayAll = async (loop: boolean) => {
    const sentences = lessonRef.current.sentences || [];
    if (sentences.length === 0) return;

    playRunIdRef.current += 1;
    const runId = playRunIdRef.current;

    audioEngine.stop();
    audioEngine.queueActive = true;
    loopActiveRef.current = loop;
    setIsPaused(false);
    setIsLooping(loop);
    setLoopRound(loop ? 1 : 0);

    let round = 1;
    do {
      if (loopActiveRef.current) {
        setLoopRound(round);
      }
      const currentSentences = lessonRef.current.sentences || [];
      const code = parseLangEntry(lessonRef.current.langEntry).code;

      for (let i = 0; i < currentSentences.length; i += 1) {
        if (!audioEngine.queueActive || playRunIdRef.current !== runId) break;
        setSpeakingIdx(i);
        await audioEngine.speak(
          currentSentences.at(i)?.plTxt || '',
          code,
          settingsRef.current,
          showToast
        );
      }

      if (
        !loopActiveRef.current ||
        !audioEngine.queueActive ||
        playRunIdRef.current !== runId
      ) {
        break;
      }

      round += 1;
      await new Promise((r) => setTimeout(r, 650));
    } while (
      loopActiveRef.current &&
      audioEngine.queueActive &&
      playRunIdRef.current === runId
    );

    if (playRunIdRef.current === runId) {
      audioEngine.queueActive = false;
      loopActiveRef.current = false;
      setSpeakingIdx(null);
      setIsPaused(false);
      setIsLooping(false);
      setLoopRound(0);
    }
  };

  const handleToggleLoopAll = () => {
    if (audioEngine.queueActive) {
      const nextLoop = !loopActiveRef.current;
      loopActiveRef.current = nextLoop;
      setIsLooping(nextLoop);
      if (nextLoop) {
        setLoopRound((r) => (r > 0 ? r : 1));
        showToast('Dauerschleife aktiviert – Text wird fortlaufend wiederholt.');
      } else {
        showToast('Dauerschleife beendet nach diesem Durchgang.');
      }
      return;
    }
    void runPlayAll(true);
  };

  const handleAddVocab = (
    target: string,
    de: string,
    vLangEntry: string,
    note = ''
  ) => {
    const cleanTarget = target.trim();
    const cleanDe = de.trim();
    if (!cleanTarget || !cleanDe) {
      showToast('Bitte Fremdsprache und deutsche Übersetzung ausfüllen.');
      return;
    }
    const exists = vocab.some(
      (v) => v.target.toLowerCase() === cleanTarget.toLowerCase() && v.langEntry === vLangEntry
    );
    if (exists) {
      showToast(`„${cleanTarget}“ ist bereits in der Merkliste.`);
      return;
    }
    const card = normalizeVocabCard({
      target: cleanTarget,
      de: cleanDe,
      langEntry: vLangEntry,
      note,
    });
    const next = [card, ...vocab];
    setVocab(next);
    saveJson(STORAGE_KEYS.vocab, next);
    showToast(`„${cleanTarget}“ zur Merkliste hinzugefügt.`);
  };

  const handleRateCard = (cardId: string, rating: Sm2Rating) => {
    const next = vocab.map((c) => (c.id === cardId ? calculateSm2(c, rating) : c));
    setVocab(next);
    saveJson(STORAGE_KEYS.vocab, next);
  };

  const handleDeleteVocab = (cardId: string) => {
    const next = vocab.filter((c) => c.id !== cardId);
    setVocab(next);
    saveJson(STORAGE_KEYS.vocab, next);
  };

  const handleImportAnkiCards = (cards: VocabCard[]): number => {
    const fresh = cards.filter(
      (c) => !vocab.some((v) => v.target.toLowerCase() === c.target.toLowerCase())
    );
    if (fresh.length === 0) return 0;
    const next = [...fresh, ...vocab];
    setVocab(next);
    saveJson(STORAGE_KEYS.vocab, next);
    return fresh.length;
  };

  const navItems: Array<{ id: AppTab; label: string; icon: typeof GraduationCap }> = [
    { id: 'learn', label: 'Lernen', icon: GraduationCap },
    { id: 'practice', label: 'Üben', icon: BookOpenCheck },
    ...(isPolish ? [{ id: 'polish' as const, label: 'Polnisch-Labor', icon: Languages }] : []),
    ...(isSwahili ? [{ id: 'swahili' as const, label: 'Swahili-Labor', icon: Languages }] : []),
    { id: 'archive', label: 'Archiv', icon: Archive },
    { id: 'settings', label: 'Einstellungen', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: 3 zones, 1 row */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-3 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('learn')}
            className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            PolyGlot Studio
          </button>

          <nav className="hidden md:flex items-center gap-4 lg:gap-6" aria-label="Hauptnavigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                      : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            disabled={isGenerating}
            onClick={() => void handleGenerateLesson()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white px-4 py-2 text-xs font-semibold shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Neue Lektion
          </button>
        </div>
      </header>

      {/* Workspace Bar (Mobile Nav + PWA Install + Quick Font Scale + Quick Theme) */}
      <div className="border-b border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/50">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex md:hidden items-center gap-1.5 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>{parseLangEntry(langEntry).name}</span>
            <span aria-hidden="true">·</span>
            <span>
              {settings.connectionMode === 'worker'
                ? settings.workerUrl?.trim() && settings.workerToken?.trim()
                  ? 'Cloudflare Worker aktiv'
                  : 'Worker einrichten'
                : settings.geminiKey
                ? 'Gemini-Key aktiv'
                : 'Offline-Demo-Modus'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{vocab.length} Vokabeln</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <div
              role="group"
              aria-label="Schriftgröße"
              className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5"
            >
              {(
                [
                  ['normal', 'A', 'Schriftgröße Normal'],
                  ['large', 'A+', 'Schriftgröße Groß'],
                  ['xlarge', 'A++', 'Schriftgröße Sehr groß'],
                ] as Array<[FontScale, string, string]>
              ).map(([scale, label, title]) => {
                const active = (settings.fontScale || 'large') === scale;
                return (
                  <button
                    key={scale}
                    type="button"
                    title={title}
                    aria-label={title}
                    aria-pressed={active}
                    onClick={() => handleUpdateSettings({ ...settings, fontScale: scale })}
                    className={`rounded-md px-2 py-1 text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Designmodus wechseln"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {darkMode ? 'Hell' : 'Dunkel'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 md:px-6 py-6 md:py-8">
        {activeTab === 'learn' && (
          <LearnView
            langEntry={langEntry}
            onChangeLang={setLangEntry}
            level={level}
            onChangeLevel={setLevel}
            mode={mode}
            onChangeMode={setMode}
            length={length}
            onChangeLength={setLength}
            topic={topic}
            onChangeTopic={setTopic}
            isGenerating={isGenerating}
            statusMessage={statusMessage}
            onGenerateLesson={() => void handleGenerateLesson()}
            onLoadDemo={() => {
              stopAllAudio();
              setLesson(structuredClone(DEMO_LESSON));
              setLangEntry(DEMO_LESSON.langEntry);
              setLevel(DEMO_LESSON.level);
              setMode(DEMO_LESSON.mode);
              setTopic(DEMO_LESSON.topic);
              showToast('Demo-Lektion geladen (0 Tokens).');
            }}
            lesson={lesson}
            showTranslation={showTranslation}
            onToggleTranslation={() => setShowTranslation((s) => !s)}
            speakingIdx={speakingIdx}
            isPaused={isPaused}
            isLooping={isLooping}
            loopRound={loopRound}
            onPlayAll={() => void runPlayAll(false)}
            onToggleLoopAll={handleToggleLoopAll}
            onPauseToggle={() => setIsPaused(audioEngine.togglePause(settings.audioProvider))}
            onStopAudio={stopAllAudio}
            onSpeakText={handleSpeakText}
            onSaveArchiveManual={() => saveLessonToArchive(lesson, false)}
            onAddVocab={handleAddVocab}
            onConjugateCustomVerb={handleConjugateCustomVerb}
            isConjugating={isConjugating}
            onLookupWord={handleLookupWord}
            onAnalyzeInflection={handleAnalyzeWordInflection}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            allVoices={allVoices}
            onToast={showToast}
          />
        )}

        {activeTab === 'practice' && (
          <PracticeView
            langEntry={langEntry}
            lesson={lesson}
            vocab={vocab}
            onAddVocab={handleAddVocab}
            onRateCard={handleRateCard}
            onDeleteVocab={handleDeleteVocab}
            onImportAnkiCards={handleImportAnkiCards}
            onSpeakText={(t, c) => void handleSpeakText(t, c)}
            onToast={showToast}
          />
        )}

        {activeTab === 'polish' && isPolish && (
          <PolishLabView
            lesson={lesson}
            onSpeakText={(t, c) => void handleSpeakText(t, c)}
          />
        )}

        {activeTab === 'swahili' && isSwahili && (
          <SwahiliLabView
            lesson={lesson}
            onSpeakText={(t, c) => void handleSpeakText(t, c)}
          />
        )}

        {activeTab === 'archive' && (
          <ArchiveView
            archive={archive}
            onLoadLesson={(entry) => {
              stopAllAudio();
              setLesson(structuredClone(entry.lesson));
              setLangEntry(entry.lesson.langEntry);
              setLevel(entry.lesson.level || 'B1');
              setMode(entry.lesson.mode || 'Lesetext');
              setTopic(entry.lesson.topic || '');
              setActiveTab('learn');
              showToast(`Lektion „${entry.lesson.title}“ wiederhergestellt.`);
            }}
            onDeleteEntry={(id) => {
              const next = archive.filter((a) => a.id !== id);
              setArchive(next);
              saveJson(STORAGE_KEYS.archive, next);
            }}
            onClearAll={() => {
              setArchive([]);
              saveJson(STORAGE_KEYS.archive, []);
              showToast('Lektions-Archiv vollständig geleert.');
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onClearKeys={handleClearKeys}
            voices={voices}
            activeLangCode={activeLangCode}
            liveModels={liveModels}
            onFetchModels={async () => {
              const isWorker = settings.connectionMode === 'worker';
              if (isWorker && (!settings.workerUrl?.trim() || !settings.workerToken?.trim())) {
                showToast('Bitte zuerst Worker-URL und Freunde-Passwort (APP_TOKEN) eingeben.');
                return;
              }
              if (!isWorker && !settings.geminiKey.trim()) {
                showToast('Bitte zuerst einen Gemini API-Key eingeben.');
                return;
              }
              setIsFetchingModels(true);
              try {
                const models = await fetchAvailableGeminiModels(settings);
                setLiveModels(models);
                showToast(`${models.length} Gemini-Modelle geladen.`);
              } catch (err) {
                showToast(
                  `Modelle nicht geladen: ${err instanceof Error ? err.message : 'Fehler'}`
                );
              } finally {
                setIsFetchingModels(false);
              }
            }}
            isFetchingModels={isFetchingModels}
            connections={connections}
            onTestConnections={async () => {
              setIsTestingConn(true);
              try {
                const res = await testAllConnections(settings);
                setConnections(res);
              } finally {
                setIsTestingConn(false);
              }
            }}
            isTestingConn={isTestingConn}
            costs={costs}
            onResetCosts={() => {
              setCosts(DEFAULT_COSTS);
              saveJson(STORAGE_KEYS.costs, DEFAULT_COSTS);
            }}
            audioCacheSize={audioEngine.cacheSize}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode((d) => !d)}
          />
        )}
      </main>

      <OfflineIndicator />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-4 py-2.5 text-xs font-semibold shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
