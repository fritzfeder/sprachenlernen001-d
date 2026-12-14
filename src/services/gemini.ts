import { parseLangEntry } from '../data/languages';
import type {
  AppSettings,
  ConnectionState,
  InflectionKind,
  Lesson,
  VerbConjugator,
  WordInflectionResult,
  WordLookupResult,
} from '../types';

export const AUTO_FALLBACK_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-4-hydrogen',
];

const MODEL_PRICING_PER_1M: Record<string, { in: number; out: number }> = {
  'gemini-2.5-flash': { in: 0.15, out: 0.6 },
  'gemini-2.5-flash-lite': { in: 0.075, out: 0.3 },
  'gemini-2.5-pro': { in: 1.25, out: 10.0 },
  'gemini-3-flash-preview': { in: 0.15, out: 0.6 },
  'gemini-4-hydrogen': { in: 0.15, out: 0.6 },
};

function parseGeminiJson<T>(rawText: string): T {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

export function computeUsageCost(
  modelId: string,
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number }
): { promptTokens: number; outputTokens: number; callCost: number } {
  const promptTokens = usageMetadata?.promptTokenCount || 0;
  const outputTokens = usageMetadata?.candidatesTokenCount || 0;
  const rates = MODEL_PRICING_PER_1M[modelId] || { in: 0.15, out: 0.6 };
  const callCost = (promptTokens / 1e6) * rates.in + (outputTokens / 1e6) * rates.out;
  return { promptTokens, outputTokens, callCost };
}

export function normalizeWorkerUrl(url?: string): string {
  let clean = (url || '').trim().replace(/\/+$/, '');
  if (!clean) return '';
  if (!/^https?:\/\//i.test(clean)) {
    clean = `https://${clean}`;
  }
  return clean.replace(/\/(health|gemini\/.*|tts\/.*)$/i, '').replace(/\/+$/, '');
}

export async function fetchAvailableGeminiModels(settings: AppSettings): Promise<string[]> {
  const isWorker = settings.connectionMode === 'worker';
  let resp: Response;
  if (isWorker) {
    const baseUrl = normalizeWorkerUrl(settings.workerUrl);
    const token = (settings.workerToken || '').trim();
    if (!baseUrl || !token) {
      throw new Error('Bitte Worker-URL und Freunde-Passwort (APP_TOKEN) eintragen.');
    }
    resp = await fetch(`${baseUrl}/gemini/models`, {
      headers: { 'X-App-Token': token },
    });
  } else {
    resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
        settings.geminiKey.trim()
      )}`
    );
  }
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status}`);
  }
  const data = await resp.json();
  const models: string[] = (data.models || [])
    .filter(
      (m: { supportedGenerationMethods?: string[]; name?: string }) =>
        Array.isArray(m.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes('generateContent')
    )
    .map((m: { name: string }) => m.name.replace('models/', ''))
    .filter((name: string) => name.includes('gemini'));

  if (models.length === 0) {
    throw new Error('Keine Gemini-Modelle gefunden');
  }
  return models;
}

export async function callGeminiJson<T>(
  settings: AppSettings,
  liveModels: string[],
  promptText: string,
  systemInstruction: string
): Promise<{
  parsed: T;
  usedModel: string;
  usage: { promptTokens: number; outputTokens: number; callCost: number };
}> {
  const isWorker = settings.connectionMode === 'worker';
  const workerBase = normalizeWorkerUrl(settings.workerUrl);
  const workerToken = (settings.workerToken || '').trim();
  const apiKey = settings.geminiKey.trim();

  if (isWorker) {
    if (!workerBase || !workerToken) {
      throw new Error(
        'Bitte zuerst Worker-URL und Freunde-Passwort (APP_TOKEN) in den Einstellungen hinterlegen.'
      );
    }
  } else if (!apiKey) {
    throw new Error('Bitte zuerst einen Google Gemini API-Key in den Einstellungen hinterlegen.');
  }

  const selectedModel = settings.model || 'auto';
  const candidates =
    selectedModel === 'auto'
      ? Array.from(
          new Set([
            ...AUTO_FALLBACK_MODELS,
            ...liveModels.filter((m) => m.includes('flash') || m.includes('lite')),
          ])
        )
      : [selectedModel];

  let lastError: Error | null = null;
  for (const modelId of candidates) {
    const payload = {
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: 'user', parts: [{ text: promptText }] }],
      generationConfig: {
        responseMimeType: 'application/json',
      },
    };

    const resp = isWorker
      ? await fetch(`${workerBase}/gemini/generate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-App-Token': workerToken,
          },
          body: JSON.stringify({ model: modelId, payload }),
        })
      : await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            modelId
          )}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          }
        );

    if (resp.status === 401 && isWorker) {
      throw new Error('Freunde-Passwort (APP_TOKEN) wurde vom Cloudflare Worker abgelehnt (401).');
    }

    if (resp.status === 429 || resp.status === 404) {
      lastError = new Error(`Modell ${modelId}: HTTP ${resp.status}`);
      continue;
    }

    if (!resp.ok) {
      const errBody = await resp.text();
      throw new Error(`HTTP ${resp.status}: ${errBody.slice(0, 160)}`);
    }

    const data = await resp.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Leere Antwort vom Gemini-Modell erhalten.');
    }

    return {
      parsed: parseGeminiJson<T>(rawText),
      usedModel: modelId,
      usage: computeUsageCost(modelId, data.usageMetadata),
    };
  }

  throw lastError || new Error('Alle Modelle sind aktuell ausgelastet (HTTP 429).');
}

export async function generateLessonWithGemini(
  settings: AppSettings,
  liveModels: string[],
  params: {
    langEntry: string;
    level: string;
    mode: string;
    length: string;
    topic: string;
  }
) {
  const { name: langName, code: langCode } = parseLangEntry(params.langEntry);
  const isPolish = langCode === 'pl-PL';
  const isSwahili = langCode === 'sw-TZ';
  const scriptHint =
    langCode === 'zh-CN'
      ? ' Schreibe alle chinesischen Sätze in vereinfachten chinesischen Schriftzeichen (Hanzi) und ergänze in den Vokabel-Notizen bei Bedarf die Pinyin-Aussprache.'
      : langCode === 'ar-SA'
      ? ' Schreibe alle arabischen Sätze in modernem Hocharabisch (Fusha) mit gut lesbarer Schrift und ergänze in den Vokabel-Notizen bei Bedarf die Umschrift.'
      : '';

  const systemInstruction = `Du bist ein erfahrener Sprachdidaktik-Experte. Antworte strikt mit gültigem JSON ohne Markdown-Codeblöcke. Alle Erklärungen und Übersetzungen sind auf Deutsch. Alle Zielsprachen-Texte sind authentisch auf ${langName} (${langCode}).${scriptHint}`;

  const promptText = `Erstelle eine komplette Sprachlektion als JSON:
- Sprache: ${langName} (${langCode})
- Niveau: ${params.level}
- Format: ${params.mode}
- Länge: exakt ${params.length} Sätze
- Thema: ${params.topic}

Gib exakt dieses JSON-Schema zurück:
{
  "title": "Lektionstitel in der Zielsprache",
  "sentences": [
    {
      "speaker": "Optionaler Sprechername bei Dialog, sonst leer",
      "plTxt": "Satz in der Zielsprache",
      "deTxt": "Natürliche deutsche Übersetzung",
      "vocab": [
        { "word": "Schlüsselwort aus dem Satz", "translation": "Deutsche Bedeutung", "note": "Grammatikhinweis" }
      ]
    }
  ],
  "grammarCoach": {
    "topic": "Zentrales Grammatikthema dieser Lektion",
    "explanation": "Prägnante Erklärung auf Deutsch",
    "tableRows": [
      { "form": "Form/Struktur", "usage": "Verwendung", "example": "Kurzes Beispiel in Zielsprache" }
    ],
    "pitfalls": ["Stolperfalle 1", "Stolperfalle 2"],
    "examples": [
      { "target": "Beispielsatz in Zielsprache", "de": "Deutsche Übersetzung" }
    ],
    "drills": [
      { "prompt": "Umformungs-Drill 1 mit Lücke ___", "hint": "Kurzer Tipp", "solution": "Exaktes Lösungswort" },
      { "prompt": "Umformungs-Drill 2 mit Lücke ___", "hint": "Kurzer Tipp", "solution": "Exaktes Lösungswort" }
    ]
  },
  "verbConjugator": {
    "infinitive": "Ein wichtiges Verb aus der Lektion",
    "translation": "Deutsche Bedeutung",
    "present": [{ "person": "1. Sg.", "form": "konjugierte Form", "de": "Übersetzung" }],
    "past": [{ "person": "1. Sg.", "form": "Vergangenheitsform", "de": "Übersetzung" }],
    "future": [{ "person": "1. Sg.", "form": "Zukunftsform", "de": "Übersetzung" }]
  }${
    isPolish
      ? `,
  "polishSpecial": {
    "caseAnalysis": [
      { "phrase": "Wortgruppe aus dem Text", "caseName": "Mianownik|Dopełniacz|Celownik|Biernik|Narzędnik|Miejscownik|Wołacz", "caseIndex": 2, "explanation": "Warum dieser Fall?" }
    ],
    "aspectPairs": [
      { "imperfective": "Unvollendetes Verb", "perfective": "Vollendetes Verb", "meaningDe": "Bedeutung", "exampleImp": "Beispielsatz", "examplePerf": "Beispielsatz" }
    ]
  }`
      : isSwahili
      ? `,
  "swahiliSpecial": {
    "nounClassAnalysis": [
      { "phrase": "Wortgruppe aus dem Text", "className": "M- / WA- (Kl. 1/2)|M- / MI- (Kl. 3/4)|JI- / MA- (Kl. 5/6)|KI- / VI- (Kl. 7/8)|N- / N- (Kl. 9/10)|U- / N- (Kl. 11/14)|PA- / KU- / MU- (Kl. 16–18)", "classIndex": 1, "explanation": "Warum diese Nominalklasse / Konkordanz?" }
    ],
    "verbForms": [
      { "verb": "ku-Infinitiv", "meaningDe": "Deutsche Bedeutung", "present": "Gegenwart (-na-)", "past": "Vergangenheit (-li-)", "future": "Zukunft (-ta-)", "negative": "Verneinung (si-/ha-...-i)" }
    ]
  }`
      : ''
  }
}
Stelle sicher, dass verbConjugator in jeder Zeit 6 Personen enthält (1. Sg. bis 3. Pl.).`;

  return callGeminiJson<Omit<Lesson, 'langEntry' | 'level' | 'mode' | 'topic'>>(
    settings,
    liveModels,
    promptText,
    systemInstruction
  );
}

export async function conjugateVerbWithGemini(
  settings: AppSettings,
  liveModels: string[],
  verb: string,
  langEntry: string
) {
  const { name: langName, code: langCode } = parseLangEntry(langEntry);
  const sys = 'Du bist ein Sprachlehrer. Gib ausschließlich valides JSON ohne Markdown zurück.';
  const prompt = `Konjugiere das Verb "${verb}" in ${langName} (${langCode}) in den drei Zeiten Gegenwart (present), Vergangenheit (past) und Zukunft (future) mit jeweils 6 Personen.
Schema:
{
  "infinitive": "Infinitiv in Zielsprache",
  "translation": "Deutsche Bedeutung",
  "present": [{ "person": "Person", "form": "Form", "de": "Deutsch" }],
  "past": [{ "person": "Person", "form": "Form", "de": "Deutsch" }],
  "future": [{ "person": "Person", "form": "Form", "de": "Deutsch" }]
}`;

  return callGeminiJson<VerbConjugator>(settings, liveModels, prompt, sys);
}

export async function lookupWordInSentence(
  settings: AppSettings,
  liveModels: string[],
  word: string,
  sentence: string,
  langEntry: string
) {
  const { name: langName, code: langCode } = parseLangEntry(langEntry);
  const sys = 'Du bist ein kompaktes Wörterbuch. Gib ausschließlich valides JSON ohne Markdown zurück.';
  const prompt = `Erkläre das Wort "${word}" im Kontext dieses ${langName}-Satzes (${langCode}): "${sentence}".
Gib außerdem sowohl die exakte Lautschrift nach IPA als auch eine leicht lesbare deutsche Laienlautschrift (Aussprachehilfe für deutschsprachige Lernende, mit betonter Silbe in GROSSBUCHSTABEN) an.
Schema:
{
  "word": "${word}",
  "baseForm": "Grundform/Infinitiv",
  "translation": "Kontextpassende deutsche Übersetzung",
  "partOfSpeech": "Wortart auf Deutsch",
  "ipa": "Lautschrift nach IPA, z. B. /.../",
  "pronunciationDe": "Deutsche Laienlautschrift (Aussprachehilfe)",
  "grammarNote": "Kurzer Grammatikhinweis (z. B. Fall/Zeit/Aspekt)"
}`;
  return callGeminiJson<WordLookupResult>(settings, liveModels, prompt, sys);
}

export async function analyzeWordInflectionWithGemini(
  settings: AppSettings,
  liveModels: string[],
  params: {
    word: string;
    sentence: string;
    langEntry: string;
    kind: InflectionKind;
  }
) {
  const { name: langName, code: langCode } = parseLangEntry(params.langEntry);
  const sys =
    'Du bist ein präziser Grammatik- und Sprachlehrer. Gib ausschließlich valides JSON ohne Markdown-Codeblöcke zurück. Alle Erklärungen, Spaltenüberschriften und Übersetzungen sind auf Deutsch, alle Wortformen und Beispielsätze authentisch in der Zielsprache.';

  const modeInstruction =
    params.kind === 'noun'
      ? 'Behandle das Wort als NOMEN / SUBSTANTIV (Grundform ermitteln): Dekliniere es in allen Fällen der Sprache – jeweils in der männlichen Form (falls zutreffend bzw. maskulines Gegenstück), der weiblichen Form (falls zutreffend bzw. feminines Gegenstück) und in der Mehrzahl (Plural). Nenne Lautwechsel und Deklinationsbesonderheiten.'
      : params.kind === 'verb'
      ? 'Behandle das Wort als VERB (Infinitiv ermitteln): Konjugiere das Verb (inklusive vollendetem und unvollendetem Aspektpartner, sofern in der Sprache vorhanden) in Gegenwart, Vergangenheit (getrennt nach männlich und weiblich, sofern in der Sprache unterschieden) und Zukunft. Erstelle dafür übersichtliche Tabellen mit allen Personen sowie wichtige Besonderheiten (Lautwechsel, Stammänderungen, Rektion).'
      : params.kind === 'adjective'
      ? 'Behandle das Wort als ADJEKTIV (Grundform ermitteln): Dekliniere das Adjektiv in allen 7 Fällen (bzw. allen Fällen/Formen der Sprache) – jeweils für männlich, weiblich, sächlich und Mehrzahl – und gib unbedingt die Steigerungsformen (Positiv, Komparativ, Superlativ) sowie Lautwechsel und Besonderheiten an.'
      : params.kind === 'pronoun'
      ? 'Behandle das Wort als PRONOMEN (Grundform ermitteln, z. B. Personal-, Possessiv-, Demonstrativ-, Reflexiv- oder Relativpronomen): Dekliniere das Pronomen in allen Fällen der Sprache – inklusive eventueller Kurz- und Langformen (betont vs. unbetont, nach Präposition vs. ohne Präposition) sowie Geschlecht/Plural, falls zutreffend. Gib anschauliche Beispielsätze und Besonderheiten an.'
      : params.kind === 'preposition'
      ? 'Behandle das Wort als PRÄPOSITION: Erkläre die Präposition ausführlich. Welche Fälle verlangt sie? Wie ändert sich je nach Fall die Bedeutung (z. B. Ort vs. Richtung, Zeit, Mittel)? Und wann oder wie verändert sich das Wort selbst (z. B. eingeschobenes -e wie w/we oder z/ze, Elision, Verschmelzung mit Artikeln)? Erstelle eine übersichtliche Tabelle (Fall, Frage/Bedeutung, Formvariante, Beispiel) sowie Beispielsätze.'
      : params.kind === 'numeral'
      ? 'Behandle das Wort als ZAHLWORT (Kardinal-, Ordinal- oder Sammelzahlwort): Dekliniere das Zahlwort für alle Geschlechter (inkl. männlich belebt/unbelebt/Personalform sofern in der Sprache vorhanden) und alle Fälle der Sprache. Erkläre außerdem präzise in einer eigenen Tabelle bzw. Übersicht, in welchem Fall (und Numerus) das nachfolgende Substantiv stehen muss (mit konkreten Beispielen und Ausnahmen).'
      : params.kind === 'adverb'
      ? 'Behandle das Wort als ADVERB: Erkläre das Adverb ausführlich. Wie wird es aus dem zugehörigen Adjektiv gebildet (inkl. Bildungsregeln und Unregelmäßigkeiten), wie lauten die Steigerungsformen (Positiv, Komparativ, Superlativ), und wie grenzt es sich im Gebrauch klar vom Adjektiv ab? Erstelle dazu strukturierte Tabellen (Bildung, Steigerung, Vergleich Adverb vs. Adjektiv mit Kontrastbeispielen) sowie Beispielsätze.'
      : `Bestimme anhand des Satzes selbst die genaue Wortart von "${params.word}" (Nomen, Verb, Adjektiv, Pronomen, Präposition, Zahlwort, Adverb oder sonstige) und wende exakt die passende Regel an:
- Falls NOMEN: Dekliniere in allen Fällen der Sprache (z. B. im Polnischen alle 7 Fälle) – jeweils männliche Form, weibliche Form (sofern vorhanden/Gegenstück) und Mehrzahl, inkl. Lautwechsel und Besonderheiten.
- Falls VERB: Konjugiere (inkl. vollendetem/unvollendetem Partner, sofern in der Sprache vorhanden) in Gegenwart, Vergangenheit (inkl. männlich/weiblich, sofern unterschieden) und Zukunft als Tabellen mit allen Personen plus Besonderheiten.
- Falls ADJEKTIV: Dekliniere in allen 7 Fällen (bzw. allen Fällen der Sprache) für männlich, weiblich, sächlich und Mehrzahl plus alle Steigerungsformen (Positiv, Komparativ, Superlativ) und Besonderheiten.
- Falls PRONOMEN: Dekliniere das Pronomen in allen Fällen – inklusive eventueller Kurz- und Langformen (betont/unbetont, nach Präposition) und Geschlecht/Plural, plus Beispielsätze.
- Falls PRÄPOSITION: Erkläre, welche Fälle sie verlangt, wie sich dadurch die Bedeutung ändert, und wann/wie sich die Präposition selbst verändert (z. B. w/we, z/ze, Verschmelzung), inkl. Übersichtstabelle und Beispielen.
- Falls ZAHLWORT: Dekliniere das Zahlwort für alle Geschlechter und Fälle und erkläre genau, in welchem Fall das nachfolgende Substantiv stehen muss (mit Beispielen).
- Falls ADVERB: Erkläre Bildung aus dem Adjektiv, alle Steigerungsformen (Positiv, Komparativ, Superlativ) und die klare Abgrenzung zum Adjektiv (mit Kontrastbeispielen).
- Falls sonstige Wortart (z. B. Konjunktion/Partikel): Erstelle eine hilfreiche Übersichtstabelle zu Gebrauch/Funktion, Beispielsätzen und Besonderheiten.`;

  const prompt = `Analysiere das Wort "${params.word}" in der Sprache ${langName} (${langCode}).
Kontextsatz: "${params.sentence}"

Aufgabe:
${modeInstruction}

Gib exakt dieses JSON-Schema zurück:
{
  "word": "${params.word}",
  "baseForm": "Grundform / Infinitiv / Nominativ Singular",
  "detectedKind": "noun | verb | adjective | pronoun | preposition | numeral | adverb | other",
  "partOfSpeechLabel": "z. B. Nomen (Maskulinum), Verb (imperfektiv), Adjektiv, Pronomen, Präposition, Zahlwort oder Adverb",
  "translation": "Treffende deutsche Übersetzung",
  "aspectOrComparison": "Bei Verben: Aspektpartner · Bei Adjektiven/Adverbien: Steigerungsformen (Positiv – Komparativ – Superlativ) & Ursprungsadjektiv · Bei Pronomen: Typ & Kurz-/Langformen · Bei Präpositionen: Verlangte Fälle & Formvarianten · Bei Zahlwörtern: Fall des nachfolgenden Substantivs · Bei Nomen: Genus/Stamm-Hinweis",
  "tables": [
    {
      "title": "Tabellentitel",
      "columns": ["Spalte 1", "Spalte 2", "..."],
      "rows": [
        ["Wert 1", "Wert 2", "..."]
      ]
    }
  ],
  "examples": [
    {
      "target": "Authentischer Beispielsatz in der Zielsprache",
      "de": "Deutsche Übersetzung",
      "note": "Kurzer Grammatik-Hinweis zum Beispiel"
    }
  ],
  "peculiarities": [
    "Wichtige Grammatik-Besonderheit, Formwechsel oder Lautwechsel 1",
    "Wichtige Grammatik-Besonderheit, Formwechsel oder Lautwechsel 2"
  ]
}
Achte darauf, dass jede Zeile in "rows" exakt so viele Elemente hat wie "columns", und liefere mindestens 3 Beispielsätze.`;

  return callGeminiJson<WordInflectionResult>(settings, liveModels, prompt, sys);
}

export async function testAllConnections(settings: AppSettings): Promise<{
  gemini: ConnectionState;
  google: ConnectionState;
  azure: ConnectionState;
}> {
  if (settings.connectionMode === 'worker') {
    const workerBase = normalizeWorkerUrl(settings.workerUrl);
    const workerToken = (settings.workerToken || '').trim();
    if (!workerBase || !workerToken) {
      const missing: ConnectionState = {
        level: 'warn',
        title: 'Cloudflare Worker · Nicht konfiguriert',
        detail: 'Worker-URL und Freunde-Passwort (APP_TOKEN) eintragen',
      };
      return { gemini: missing, google: missing, azure: missing };
    }

    try {
      const r = await fetch(`${workerBase}/health`, {
        headers: { 'X-App-Token': workerToken },
      });
      if (r.status === 401) {
        const errAuth: ConnectionState = {
          level: 'err',
          title: 'Cloudflare Worker · Zugriff verweigert (401)',
          detail: 'Freunde-Passwort (APP_TOKEN) stimmt nicht überein',
        };
        return { gemini: errAuth, google: errAuth, azure: errAuth };
      }
      if (!r.ok) {
        const errHttp: ConnectionState = {
          level: 'err',
          title: `Cloudflare Worker · Fehler (${r.status})`,
          detail: 'Worker-URL und Deployment prüfen',
        };
        return { gemini: errHttp, google: errHttp, azure: errHttp };
      }
      const health = (await r.json()) as {
        gemini?: boolean;
        googleTts?: boolean;
        azureTts?: boolean;
        azureRegion?: string;
      };
      return {
        gemini: health.gemini
          ? {
              level: 'ok',
              title: 'Gemini API · Über Worker aktiv',
              detail: 'Secret GEMINI_API_KEY im Worker hinterlegt',
            }
          : {
              level: 'warn',
              title: 'Gemini API · Fehlt im Worker',
              detail: 'Secret GEMINI_API_KEY bei Cloudflare ergänzen',
            },
        google: health.googleTts
          ? {
              level: 'ok',
              title: 'Google Cloud TTS · Über Worker aktiv',
              detail: 'Secret GC_TTS_KEY im Worker hinterlegt',
            }
          : {
              level: 'warn',
              title: 'Google Cloud TTS · Optional',
              detail: 'Kein GC_TTS_KEY im Worker hinterlegt',
            },
        azure: health.azureTts
          ? {
              level: 'ok',
              title: 'Microsoft Azure TTS · Über Worker aktiv',
              detail: `Region ${health.azureRegion || 'germanywestcentral'} aktiv`,
            }
          : {
              level: 'warn',
              title: 'Microsoft Azure TTS · Fehlt im Worker',
              detail: 'Secret AZURE_TTS_KEY bei Cloudflare ergänzen',
            },
      };
    } catch (e) {
      const netErr: ConnectionState = {
        level: 'err',
        title: 'Cloudflare Worker · Netzwerkfehler',
        detail: `${e instanceof Error ? e.message : 'Worker nicht erreichbar'} → ${workerBase}/health`,
      };
      return { gemini: netErr, google: netErr, azure: netErr };
    }
  }

  const gKey = settings.geminiKey.trim();
  const gcKey = settings.gcTtsKey.trim();
  const azKey = settings.azureTtsKey.trim();
  const azReg = (settings.azureRegion || 'germanywestcentral').trim().toLowerCase();

  let gemini: ConnectionState;
  if (!gKey) {
    gemini = { level: 'warn', title: 'Gemini API · Offline / Kein Key', detail: 'Kein API-Key eingetragen' };
  } else {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(gKey)}`
      );
      if (r.ok) {
        const d = await r.json();
        gemini = {
          level: 'ok',
          title: 'Gemini API · Verbunden',
          detail: `${(d.models || []).length} Modelle erreichbar`,
        };
      } else {
        gemini = {
          level: 'err',
          title: `Gemini API · Fehler (${r.status})`,
          detail: 'API-Key oder Berechtigung prüfen',
        };
      }
    } catch (e) {
      gemini = {
        level: 'err',
        title: 'Gemini API · Netzwerkfehler',
        detail: e instanceof Error ? e.message : 'Unbekannter Fehler',
      };
    }
  }

  let google: ConnectionState;
  if (!gcKey) {
    google = { level: 'warn', title: 'Google Cloud TTS · Offline / Kein Key', detail: 'Optional für HD-Stimmen' };
  } else {
    try {
      const r = await fetch(
        `https://texttospeech.googleapis.com/v1/voices?key=${encodeURIComponent(gcKey)}`
      );
      if (r.ok) {
        const d = await r.json();
        google = {
          level: 'ok',
          title: 'Google Cloud TTS · Verbunden',
          detail: `${(d.voices || []).length} Stimmen aktiv`,
        };
      } else {
        google = {
          level: 'err',
          title: `Google Cloud TTS · Fehler (${r.status})`,
          detail: 'Cloud TTS API-Freigabe prüfen',
        };
      }
    } catch (e) {
      google = {
        level: 'err',
        title: 'Google Cloud TTS · Netzwerkfehler',
        detail: e instanceof Error ? e.message : 'Unbekannter Fehler',
      };
    }
  }

  let azure: ConnectionState;
  if (!azKey) {
    azure = {
      level: 'warn',
      title: 'Microsoft Azure TTS · Offline / Kein Key',
      detail: 'Optional inkl. Swahili Neural',
    };
  } else {
    try {
      const r = await fetch(
        `https://${encodeURIComponent(azReg)}.tts.speech.microsoft.com/cognitiveservices/voices/list`,
        { headers: { 'Ocp-Apim-Subscription-Key': azKey } }
      );
      if (r.ok) {
        const d = await r.json();
        azure = {
          level: 'ok',
          title: 'Microsoft Azure TTS · Verbunden',
          detail: `${d.length} Neural-Stimmen (${azReg})`,
        };
      } else {
        azure = {
          level: 'err',
          title: `Microsoft Azure TTS · Fehler (${r.status})`,
          detail: `Region (${azReg}) oder Key prüfen`,
        };
      }
    } catch (e) {
      azure = {
        level: 'err',
        title: 'Microsoft Azure TTS · Netzwerkfehler',
        detail: e instanceof Error ? e.message : 'Unbekannter Fehler',
      };
    }
  }

  return { gemini, google, azure };
}
