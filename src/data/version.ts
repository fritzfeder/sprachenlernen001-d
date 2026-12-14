export interface VersionEntry {
  build: number;
  version: string;
  date: string;
  summary: string;
}

/**
 * Chronologisches Änderungsprotokoll (neuester Eintrag ganz oben).
 * Bei jeder neuen App-Änderung wird `build` hochgezählt und ein neuer Eintrag oben ergänzt.
 */
export const APP_CHANGELOG: VersionEntry[] = [
  {
    build: 15,
    version: '1.13.0',
    date: '2026-12-14',
    summary:
      'Swahili-Labor um einen Spickzettel (Nominalklassen-Erklärung, Personen-Vorsilben & Besitzstämme zum Anhören), einen interaktiven Satz-Grundbaukasten und ein eigenes Notizfeld erweitert.',
  },
  {
    build: 14,
    version: '1.12.0',
    date: '2026-12-14',
    summary:
      'Direkter Lesegeschwindigkeits-Regler (Tempo) sowie neuer „Dauerschleife (∞)“-Button direkt neben „Alles vorlesen“ für endlos wiederholtes Anhören des Textes.',
  },
  {
    build: 13,
    version: '1.11.0',
    date: '2026-12-14',
    summary:
      'Grammatik-Fenster „Deklination / Konjugation“ um Pronomen (inkl. Kurz-/Langformen), Präpositionen (Fälle, Bedeutung & Formwechsel), Zahlwörter (inkl. Substantiv-Fall) und Adverbien (Bildung, Steigerung & Abgrenzung) erweitert.',
  },
  {
    build: 12,
    version: '1.10.1',
    date: '2026-12-14',
    summary:
      'Einstellungen für Apple Passwörter / iPad-Schlüsselbund optimiert: Worker-URL, APP_TOKEN und die lokalen API-Keys unterstützen jetzt das direkte Ausfüllen über den Passwortmanager.',
  },
  {
    build: 11,
    version: '1.10.0',
    date: '2026-12-14',
    summary:
      'Neues Grammatik-Fenster „Deklination / Konjugation“ direkt neben DeepL und dict.cc im Wort-Kontextmenü (inkl. Fälle, Geschlecht/Plural, Aspektpartner, Steigerung, Lautwechsel und Beispielsätzen mit Vorlesen).',
  },
  {
    build: 10,
    version: '1.9.0',
    date: '2026-12-13',
    summary:
      'Interaktiven Lückentext mit Antipp-Wortbank (inkl. Schlüsselvokabel-Modus, Ablenkern und deutschem Tipp) unter Üben → Lückentext ergänzt.',
  },
  {
    build: 9,
    version: '1.8.1',
    date: '2026-12-13',
    summary:
      'Sprach-Auswahlmenü im Spaced-Repetition Trainer öffnet jetzt mittig als responsives Fenster (kein Abschneiden am iPad-Rand mehr).',
  },
  {
    build: 8,
    version: '1.8.0',
    date: '2026-12-13',
    summary:
      'Direktlink zu Reverso Context (inkl. erkannter Ausgangssprache und angetipptem Wort) im Wort-Kontextmenü ergänzt.',
  },
  {
    build: 7,
    version: '1.7.0',
    date: '2026-12-13',
    summary:
      'KI-Wörterbuch im Wort-Kontextmenü zeigt jetzt zusätzlich deutsche Laienlautschrift (Aussprachehilfe) und IPA-Lautschrift an.',
  },
  {
    build: 6,
    version: '1.6.0',
    date: '2026-12-13',
    summary:
      'Cloudflare-Worker-Modus unter Einstellungen ergänzt (sichere Proxy-Anbindung für Gemini, Azure TTS & Google TTS mit Freunde-Passwort).',
  },
  {
    build: 5,
    version: '1.5.0',
    date: '2026-12-11',
    summary:
      'Versionsverwaltung mit fortlaufendem Zähler, Build-Zeitpunkt und Änderungsprotokoll unter Einstellungen ergänzt.',
  },
  {
    build: 4,
    version: '1.4.0',
    date: '2026-12-11',
    summary:
      'Arabisch, Türkisch und Chinesisch hinzugefügt, mehrstufiges Sprach-Auswahlmenü für Karteikarten sowie neues Swahili-Labor.',
  },
  {
    build: 3,
    version: '1.3.0',
    date: '2026-12-11',
    summary:
      'Wort-Kontextmenü zum Nachschlagen im Web, Kopieren, Teilen und Weiterleiten an eigene Ziel-Webapps integriert.',
  },
  {
    build: 2,
    version: '1.2.0',
    date: '2026-12-11',
    summary:
      'Schriftgrößen-Auswahl (Normal / Groß / Sehr groß) sowie schnelle Stimmenwahl direkt neben „Alles vorlesen“ eingebaut.',
  },
  {
    build: 1,
    version: '1.1.0',
    date: '2026-12-11',
    summary:
      'GitHub-Pages-Deployment und iPad-PWA-Installation mit Offline-Zwischenspeicher eingerichtet.',
  },
];

const rawDeployNumber = import.meta.env.VITE_DEPLOY_NUMBER as string | undefined;
const parsedDeployNumber =
  rawDeployNumber && /^\d+$/.test(rawDeployNumber.trim())
    ? Number(rawDeployNumber.trim())
    : null;

const rawCommitMessage = (
  (import.meta.env.VITE_COMMIT_MESSAGE as string | undefined) || ''
).trim();

const rawBuildTimestamp = (
  (import.meta.env.VITE_BUILD_TIMESTAMP as string | undefined) || ''
).trim();

export function formatBuildDateTime(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}

export const APP_VERSION_INFO = {
  latest: APP_CHANGELOG[0],
  deployNumber: parsedDeployNumber,
  commitMessage: rawCommitMessage,
  buildTimestamp: rawBuildTimestamp,
};
