import { parseLangEntry } from '../data/languages';
import type {
  AppSettings,
  ArchiveEntry,
  CostStats,
  Sm2Rating,
  VocabCard,
} from '../types';

export const STORAGE_KEYS = {
  settings: 'sprachtrainer_settings_v1',
  vocab: 'sprachtrainer_vocab_v1',
  archive: 'sprachtrainer_lesson_archive_v1',
  costs: 'sprachtrainer_costs_v1',
  theme: 'sprachtrainer_theme_v1',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  connectionMode: 'local',
  workerUrl: '',
  workerToken: '',
  geminiKey: '',
  gcTtsKey: '',
  azureTtsKey: '',
  azureRegion: 'germanywestcentral',
  azureRegionMigrated: true,
  model: 'auto',
  audioProvider: 'browser',
  voiceURI: '',
  browserVoices: {},
  azureVoices: {},
  gcGender: 'NEUTRAL',
  rate: 1.0,
  pitch: 1.0,
  fontScale: 'large',
  customWordUrl: '',
};

export const DEFAULT_COSTS: CostStats = {
  lastModel: '—',
  promptTokens: 0,
  outputTokens: 0,
  lastCost: 0,
  totalCost: 0,
};

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or private mode fallback
  }
}

export function loadSettings(): AppSettings {
  const saved = loadJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {});
  const merged: AppSettings = {
    ...DEFAULT_SETTINGS,
    ...saved,
    connectionMode: saved.connectionMode === 'worker' ? 'worker' : 'local',
    workerUrl: saved.workerUrl || '',
    workerToken: saved.workerToken || '',
    browserVoices: saved.browserVoices || {},
    azureVoices: saved.azureVoices || {},
    gcGender: saved.gcGender || 'NEUTRAL',
    fontScale: saved.fontScale || 'large',
  };
  if (
    !saved.azureRegionMigrated &&
    (!saved.azureRegion ||
      saved.azureRegion === 'westeurope' ||
      saved.azureRegion === 'westeuropa')
  ) {
    merged.azureRegion = 'germanywestcentral';
    merged.azureRegionMigrated = true;
    saveJson(STORAGE_KEYS.settings, merged);
  }
  return merged;
}

export function normalizeVocabCard(raw: Partial<VocabCard>): VocabCard {
  const now = Date.now();
  return {
    id: raw.id || `v_${now}_${Math.random().toString(36).slice(2, 6)}`,
    target: String(raw.target || '').trim(),
    de: String(raw.de || '').trim(),
    langEntry: raw.langEntry || 'Polnisch|pl-PL',
    note: String(raw.note || '').trim(),
    mastery: Number(raw.mastery || 0),
    repetitions: Number(raw.repetitions || 0),
    intervalDays: Number(raw.intervalDays || 0),
    easeFactor: Number(raw.easeFactor || 2.5),
    nextReviewAt: Number(raw.nextReviewAt || now),
  };
}

export function loadInitialVocab(): VocabCard[] {
  const saved = loadJson<Partial<VocabCard>[]>(STORAGE_KEYS.vocab, []);
  if (Array.isArray(saved) && saved.length > 0) {
    return saved.map(normalizeVocabCard);
  }
  const starter: VocabCard[] = [
    normalizeVocabCard({
      id: 'v1',
      target: 'zamówienie',
      de: 'die Bestellung',
      langEntry: 'Polnisch|pl-PL',
      note: 'Biernik',
    }),
    normalizeVocabCard({
      id: 'v2',
      target: 'bez cukru',
      de: 'ohne Zucker',
      langEntry: 'Polnisch|pl-PL',
      note: 'Dopełniacz',
    }),
    normalizeVocabCard({
      id: 'v3',
      target: 'Asante sana',
      de: 'Vielen Dank',
      langEntry: 'Swahili|sw-TZ',
      note: 'Höflichkeit',
    }),
  ];
  saveJson(STORAGE_KEYS.vocab, starter);
  return starter;
}

/* === SM-2 Spaced Repetition Algorithm (Anki-kompatibel) === */
const DAY_MS = 24 * 60 * 60 * 1000;

export function calculateSm2(card: VocabCard, rating: Sm2Rating, now = Date.now()): VocabCard {
  const qualityMap: Record<Sm2Rating, number> = {
    again: 1,
    hard: 3,
    good: 4,
    easy: 5,
  };
  const q = qualityMap[rating];
  let repetitions = card.repetitions || 0;
  let intervalDays = card.intervalDays || 0;
  let easeFactor = card.easeFactor || 2.5;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 0;
  } else {
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = rating === 'hard' ? 3 : 6;
    } else {
      const mult = rating === 'hard' ? 1.2 : rating === 'easy' ? easeFactor * 1.3 : easeFactor;
      intervalDays = Math.max(1, Math.round(intervalDays * mult));
    }
    repetitions += 1;
  }

  easeFactor = Math.max(
    1.3,
    easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  );

  const nextReviewAt =
    rating === 'again'
      ? now + 60 * 1000 // Wieder in 1 Minute
      : now + intervalDays * DAY_MS;

  return {
    ...card,
    mastery: rating === 'again' ? card.mastery : (card.mastery || 0) + 1,
    repetitions,
    intervalDays,
    easeFactor: Number(easeFactor.toFixed(2)),
    nextReviewAt,
  };
}

export function formatIntervalLabel(card: VocabCard, rating: Sm2Rating): string {
  if (rating === 'again') return '1 Min.';
  const simulated = calculateSm2(card, rating, 0);
  if (simulated.intervalDays <= 1) return '1 Tag';
  return `${simulated.intervalDays} Tage`;
}

export function isCardDue(card: VocabCard, now = Date.now()): boolean {
  return (card.nextReviewAt || 0) <= now;
}

export function formatNextDueDe(card: VocabCard, now = Date.now()): string {
  const diff = (card.nextReviewAt || 0) - now;
  if (diff <= 0) return 'Jetzt fällig';
  const hours = Math.round(diff / (60 * 60 * 1000));
  if (hours < 24) return `in ${Math.max(1, hours)} Std.`;
  const days = Math.round(diff / DAY_MS);
  return days === 1 ? 'in 1 Tag' : `in ${days} Tagen`;
}

export function exportAnkiTabCsvContent(cards: VocabCard[]): string {
  const lines = ['#separator:tab', '#html:true'];
  for (const v of cards) {
    const { name: langName } = parseLangEntry(v.langEntry);
    const cleanFront = v.target.replace(/\t|\n/g, ' ');
    const cleanBack = v.de.replace(/\t|\n/g, ' ');
    const extra = v.note ? `${langName} — ${v.note}` : langName;
    lines.push(`${cleanFront}\t${cleanBack}<br><small>${extra.replace(/\t|\n/g, ' ')}</small>`);
  }
  return lines.join('\n');
}

export function parseAnkiImport(rawText: string, defaultLangEntry: string): VocabCard[] {
  const lines = String(rawText || '').split(/\r?\n/);
  let sep = '\t';
  const imported: VocabCard[] = [];

  const stripHtml = (input: string) => {
    const div = document.createElement('div');
    div.innerHTML = input;
    return (div.textContent || '').trim();
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('#separator:')) {
      const val = trimmed.split(':').at(1)?.trim().toLowerCase();
      if (val === 'semicolon' || val === ';') sep = ';';
      else if (val === 'comma' || val === ',') sep = ',';
      else sep = '\t';
      continue;
    }
    if (trimmed.startsWith('#')) continue;

    const cols = trimmed.split(sep);
    if (cols.length < 2) continue;

    const front = stripHtml(cols.at(0) || '');
    const back = stripHtml(cols.at(1) || '');
    const note = cols.at(2) ? stripHtml(cols.at(2) || '') : 'Anki-Import';

    if (front && back) {
      imported.push(
        normalizeVocabCard({
          target: front,
          de: back,
          langEntry: defaultLangEntry,
          note,
        })
      );
    }
  }
  return imported;
}

export function loadArchive(): ArchiveEntry[] {
  const saved = loadJson<ArchiveEntry[]>(STORAGE_KEYS.archive, []);
  return Array.isArray(saved) ? saved : [];
}
