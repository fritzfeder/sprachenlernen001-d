export type AudioProvider = 'browser' | 'google' | 'azure';
export type ConnectionMode = 'local' | 'worker';
export type FontScale = 'normal' | 'large' | 'xlarge';
export type GoogleVoiceGender = 'NEUTRAL' | 'FEMALE' | 'MALE';
export type AppTab = 'learn' | 'practice' | 'polish' | 'swahili' | 'archive' | 'settings';
export type PracticeSubTab = 'flashcards' | 'cloze' | 'numbers';
export type TenseKey = 'present' | 'past' | 'future';
export type NumberMode = 'number' | 'time' | 'date' | 'price';
export type Sm2Rating = 'again' | 'hard' | 'good' | 'easy';

export interface VocabHint {
  word: string;
  translation: string;
  note?: string;
}

export interface LessonSentence {
  speaker?: string;
  plTxt: string;
  deTxt: string;
  vocab?: VocabHint[];
}

export interface GrammarTableRow {
  form: string;
  usage: string;
  example: string;
}

export interface GrammarExample {
  target: string;
  de: string;
}

export interface GrammarDrill {
  prompt: string;
  hint: string;
  solution: string;
}

export interface GrammarCoach {
  topic: string;
  explanation: string;
  tableRows: GrammarTableRow[];
  pitfalls: string[];
  examples: GrammarExample[];
  drills: GrammarDrill[];
}

export interface VerbRow {
  person: string;
  form: string;
  de: string;
}

export interface VerbConjugator {
  infinitive: string;
  translation: string;
  present: VerbRow[];
  past: VerbRow[];
  future: VerbRow[];
}

export interface PolishCaseItem {
  phrase: string;
  caseName: string;
  caseIndex: number;
  explanation: string;
}

export interface PolishAspectPair {
  imperfective: string;
  perfective: string;
  meaningDe: string;
  exampleImp: string;
  examplePerf: string;
}

export interface PolishSpecialData {
  caseAnalysis: PolishCaseItem[];
  aspectPairs: PolishAspectPair[];
}

export interface SwahiliClassItem {
  phrase: string;
  className: string;
  classIndex: number;
  explanation: string;
}

export interface SwahiliTensePair {
  verb: string;
  meaningDe: string;
  present: string;
  past: string;
  future: string;
  negative: string;
}

export interface SwahiliSpecialData {
  nounClassAnalysis: SwahiliClassItem[];
  verbForms: SwahiliTensePair[];
}

export interface Lesson {
  langEntry: string;
  level: string;
  mode: string;
  topic: string;
  title: string;
  sentences: LessonSentence[];
  grammarCoach: GrammarCoach;
  verbConjugator: VerbConjugator;
  polishSpecial?: PolishSpecialData | null;
  swahiliSpecial?: SwahiliSpecialData | null;
}

export interface VocabCard {
  id: string;
  target: string;
  de: string;
  langEntry: string;
  note: string;
  mastery: number;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: number;
}

export interface ArchiveEntry {
  id: string;
  savedAt: string;
  lesson: Lesson;
}

export interface AppSettings {
  connectionMode?: ConnectionMode;
  workerUrl?: string;
  workerToken?: string;
  geminiKey: string;
  gcTtsKey: string;
  azureTtsKey: string;
  azureRegion: string;
  azureRegionMigrated?: boolean;
  model: string;
  audioProvider: AudioProvider;
  voiceURI: string;
  browserVoices?: Record<string, string>;
  azureVoices?: Record<string, string>;
  gcGender?: GoogleVoiceGender;
  rate: number;
  pitch: number;
  fontScale?: FontScale;
  customWordUrl?: string;
}

export interface CostStats {
  lastModel: string;
  promptTokens: number;
  outputTokens: number;
  lastCost: number;
  totalCost: number;
}

export interface ConnectionState {
  level: 'ok' | 'warn' | 'err';
  title: string;
  detail: string;
}

export interface WordLookupResult {
  word: string;
  baseForm: string;
  translation: string;
  partOfSpeech: string;
  ipa?: string;
  pronunciationDe?: string;
  grammarNote: string;
}

export type InflectionKind =
  | 'auto'
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'pronoun'
  | 'preposition'
  | 'numeral'
  | 'adverb';

export interface WordInflectionTable {
  title: string;
  columns: string[];
  rows: string[][];
}

export interface WordInflectionExample {
  target: string;
  de: string;
  note?: string;
}

export interface WordInflectionResult {
  word: string;
  baseForm: string;
  detectedKind:
    | 'noun'
    | 'verb'
    | 'adjective'
    | 'pronoun'
    | 'preposition'
    | 'numeral'
    | 'adverb'
    | 'other';
  partOfSpeechLabel: string;
  translation: string;
  aspectOrComparison?: string;
  tables: WordInflectionTable[];
  examples: WordInflectionExample[];
  peculiarities: string[];
}

export interface NumberTrainerResult {
  de: string;
  target: string;
  extra: string;
  answerKey: string;
}
