# PolyGlot Studio Pro

**Eigenständige Sprachlern-Webapp & PWA für 11 Sprachen** – mit KI-gestützten Lektionen, interaktivem Wort-Kontextmenü samt Grammatik-Analyse (Deklination & Konjugation), hybrider Sprachausgabe, Spaced-Repetition-Karteikarten (SM-2), Lückentext-Trainern, Offline-Zahlen-Trainer sowie Spezial-Laboren für Polnisch und Swahili.

> Aktuelle Version: **v1.13.0** (Build #15) · Läuft vollständig im Browser (`localStorage`) – wahlweise direkt mit eigenen API-Keys oder abgesichert über einen eigenen Cloudflare-Worker-Proxy.

---

## Inhaltsverzeichnis

- [Unterstützte Sprachen](#unterstützte-sprachen)
- [Funktionen im Überblick](#funktionen-im-überblick)
- [Technologie-Stack](#technologie-stack)
- [Lokale Entwicklung](#lokale-entwicklung)
- [GitHub Pages Deployment](#github-pages-deployment)
- [Sicherheits- & Proxy-Betrieb (Cloudflare Worker)](#sicherheits---proxy-betrieb-cloudflare-worker)
- [PWA & iPad-Installation](#pwa--ipad-installation)
- [Projektstruktur](#projektstruktur)

---

## Unterstützte Sprachen

| Sprache | Sprachcode | Besonderheiten in der App |
| :--- | :---: | :--- |
| **Polnisch** | `pl-PL` | Eigenes Polnisch-Kasus- & Aspekt-Labor (7 Fälle, vollendet/unvollendet) |
| **Britisches Englisch** | `en-GB` | KI-Lektionen, Karteikarten, Zahlen-/Zeit-/Preistrainer |
| **US-Englisch** | `en-US` | KI-Lektionen, Karteikarten, Zahlen-/Zeit-/Preistrainer |
| **Swahili** | `sw-TZ` | Eigenes Swahili-Labor (Nominalklassen M-/WA-, KI-/VI- usw., Zeitmarker) |
| **Italienisch** | `it-IT` | Vollständiges Lern- & Übungsset inkl. Reverso Context & dict.cc |
| **Rumänisch** | `ro-RO` | Vollständiges Lern- & Übungsset inkl. Reverso Context & dict.cc |
| **Spanisch** | `es-ES` | Vollständiges Lern- & Übungsset inkl. Reverso Context & dict.cc |
| **Französisch** | `fr-FR` | Vollständiges Lern- & Übungsset inkl. Reverso Context & dict.cc |
| **Arabisch** | `ar-SA` | Automatische **RTL**-Ausrichtung (Rechts-nach-Links) in Texten & Übungen |
| **Türkisch** | `tr-TR` | Vollständiges Lern- & Übungsset inkl. Reverso Context & dict.cc |
| **Chinesisch** | `zh-CN` | Intelligente Wortsegmentierung (`Intl.Segmenter`) für antippbare Einzelwörter |

---

## Funktionen im Überblick

### 1. KI-Lektionsstudio (`Lernen`)
- **Flexible Lektionserstellung:** Generiert Dialoge, Artikel oder Kurztexte zu frei wählbaren Themen oder Schnellstart-Szenarien (z. B. *Im Café bestellen*, *Beim Arzt*, *Hotel Check-in*) für die Sprachniveaus **A1 bis C2**.
- **Interaktives Wort-Kontextmenü:** Jedes Wort im Text lässt sich antippen:
  - **KI-Wörterbuch:** Erklärt das Wort direkt im Satzkontext inklusive Grundform, Wortart, Übersetzung sowie **deutscher Laienlautschrift (Aussprachehilfe)** und **IPA-Lautschrift**.
  - **Deklination / Konjugation:** Öffnet direkt neben DeepL und dict.cc ein eigenes Grammatik-Fenster mit automatischer Wortart-Erkennung (oder manueller Umschaltung zwischen **Nomen**, **Verb**, **Adjektiv**, **Pronomen**, **Präposition**, **Zahlwort** und **Adverb**):
    - *Nomen:* Alle Fälle in männlich, weiblich und Mehrzahl inkl. Beispielsätzen und Lautwechseln.
    - *Verb:* Gegenwart, Vergangenheit (männlich/weiblich), Zukunft, alle Personen sowie vollendete/unvollendete Aspektpartner.
    - *Adjektiv:* Alle 7 Fälle (bzw. sprachspezifische Formen) für männlich, weiblich, sächlich und Mehrzahl plus Steigerungsformen.
    - *Pronomen:* Alle Fälle inklusive betonter/unbetonter Kurz- und Langformen mit Beispielsätzen.
    - *Präposition:* Verlangte Fälle, Bedeutungsunterschiede je nach Fall sowie Formvarianten (z. B. `w/we`, `z/ze`, Verschmelzungen).
    - *Zahlwort:* Deklination nach Geschlechtern und Fällen plus Regel, in welchem Fall das nachfolgende Substantiv steht.
    - *Adverb:* Bildung aus dem Adjektiv, Steigerungsformen und klare Abgrenzung zum Adjektiv.
    - Jede Form und jeder Beispielsatz im Fenster ist per Klick direkt anhörbar.
  - **Web-Recherche & Weiterleitung:** Direktlinks zu **DeepL**, **dict.cc**, **Reverso Context** (mit übergebener Zielsprache), **Google Übersetzer**, **Wiktionary**, Web-Suche sowie einer frei konfigurierbaren eigenen Webapp-URL (`{word}`-Platzhalter).
- **Lese- & Komfortfunktionen:** Ein-/ausblendbare deutsche Übersetzung, drei Schriftgrößen (*Normal*, *Groß*, *Sehr groß*), direkter **Geschwindigkeitsregler (`0.5x–1.3x`)**, **Satz-für-Satz- und Gesamt-Vorlesen** sowie **Dauerschleife (`∞`)** zum endlosen Wiederholen des Textes.

### 2. Hybride Sprachausgabe (TTS)
- **Browser-Stimmen (`Web Speech API`):** Kostenlos und offline nutzbar, mit schneller Stimmenwahl direkt in der Lektion.
- **Microsoft Azure Neural TTS:** Hochwertige neuronale Stimmen für alle 11 Sprachen (inkl. Swahili `sw-TZ-RehemaNeural` / `DaudiNeural`).
- **Google Cloud TTS:** Optionale HD-/Neural-Stimmen mit Geschlechtswahl und Sprechgeschwindigkeit.
- **Automatischer Cache & Fallback:** Bereits vorgelesene Sätze werden im Speicher gecacht; bei fehlender Verbindung greift automatisch ein Fallback auf die Browser-Stimme.

### 3. Übungsbereich (`Üben`)
- **Spaced-Repetition-Trainer (SM-2):** Karteikarten mit 4 Bewertungsstufen (*Nochmal*, *Schwer*, *Gut*, *Leicht*), fälligen Tageskarten, responsivem Mehrsprach-Filter (auch auf iPad/Tablet) sowie **Anki-CSV/TSV-Import & -Export**.
- **Zwei Lückentext-Trainer (0 Tokens):**
  1. *Klassischer Lückentext:* Lücken direkt per Tastatur ausfüllen und prüfen.
  2. *Interaktiver Lückentext mit Antipp-Wortbank:* Lücken und Wortchips antippen, wahlweise mit Fokus auf **Schlüsselvokabeln** oder **Zufallswörter**, optionalen **Ablenkern** und deutschem Tipp.
- **Offline-Zahlen-, Uhrzeit-, Preis- & Datums-Trainer:** Komplett offline für alle 11 Sprachen nutzbar – inklusive Anzeige der ausgeschriebenen Zielform und direkter Sprachausgabe.

### 4. Spezial-Labore & Archiv
- **Polnisch-Labor:** Übersicht der 7 polnischen Fälle (*Mianownik* bis *Wołacz*), Auslöser/Präpositionen, Aspektpaare (*Dokonany / Niedokonany*) und interaktive Kasus-Drills.
- **Swahili-Labor:** Nominalklassen-Referenz (`M-/WA-`, `M-/MI-`, `JI-/MA-`, `KI-/VI-`, `N-/N-`, `U-/N-`, `PA-/KU-/MU-`), Spickzettel zu Personen-Vorsilben & Besitz, interaktiver Satz-Grundbaukasten, Verben mit Zeitmarkern (`-na-`, `-li-`, `-ta-`), Verneinung sowie eigenes Notizfeld.
- **Lektions-Archiv & Kosten-Tracking:** Lokale Speicherung generierter Lektionen sowie Übersicht über verbrauchte Gemini-Tokens und geschätzte API-Kosten.

---

## Technologie-Stack

- **Frontend:** React 19, TypeScript 7, Vite 8
- **Styling & Icons:** Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`
- **KI-Anbindung:** Google Gemini REST API (automatische Modellauswahl & Live-Modellabfrage)
- **PWA & Offline:** `vite-plugin-pwa` (Workbox Caching, Web App Manifest, iOS-Touch-Icon)
- **Datenspeicherung:** Browser `localStorage` (kein Backend zwingend erforderlich)

---

## Lokale Entwicklung

Voraussetzung: **Node.js 20+** (empfohlen Node 22).

```bash
# 1. Repository klonen
git clone https://github.com/fritzfeder/sprachenlernen001-d.git
cd sprachenlernen001-d

# 2. Abhängigkeiten installieren
npm install

# 3. Entwicklungsserver starten (Port 3000)
npm run dev
```

Weitere verfügbare Skripte:

```bash
npm run lint    # TypeScript-Typprüfung (tsc --noEmit)
npm run build   # Produktions-Build inklusive PWA-Assets in ./dist
npm run preview # Lokale Vorschau des fertigen Builds
```

> **Hinweis zu API-Keys:** Die App speichert API-Keys nicht im Quellcode, sondern ausschließlich lokal in deinem Browser (`localStorage` unter *Einstellungen*) – oder verbindet sich über einen eigenen Cloudflare Worker.

---

## GitHub Pages Deployment

Im Repository ist bereits ein fertiger Workflow unter `.github/workflows/deploy.yml` enthalten:

1. Auf GitHub unter **Settings → Pages → Source** auf **GitHub Actions** umstellen.
2. Änderungen auf `main` oder `master` pushen (oder den Workflow manuell über *Actions → Workflow dispatch* starten).
3. Der Workflow setzt automatisch den passenden `VITE_BASE_PATH`, übergibt Build-Nummer (`VITE_DEPLOY_NUMBER`) sowie Commit-Nachricht an die Versionsanzeige unter *Einstellungen* und veröffentlicht `./dist` auf GitHub Pages.

---

## Sicherheits- & Proxy-Betrieb (Cloudflare Worker)

Um die App mit Freunden oder auf mehreren eigenen Geräten zu teilen, **ohne** eigene Gemini-, Azure- oder Google-API-Keys im Browser zu hinterlegen, unterstützt die App unter **Einstellungen → Verbindungsmodus** den **Cloudflare-Worker-Modus**:

- Die App sendet alle Anfragen mit dem Header `X-App-Token: <DEIN_APP_TOKEN>` an deine Worker-URL.
- Der Worker prüft das Passwort (`APP_TOKEN`) und fügt die geheimen Keys (`GEMINI_API_KEY`, `AZURE_TTS_KEY`, `AZURE_REGION`, optional `GC_TTS_KEY`) erst serverseitig hinzu.
- Unterstützte Worker-Routen:
  - `GET /gemini/models`
  - `POST /gemini/models/<model>:generateContent`
  - `POST /tts/azure` *(Hinweis: Azure erfordert einen expliziten `User-Agent`-Header sowie `xmlns="http://www.w3.org/2001/10/synthesis"` im SSML)*
  - `POST /tts/google`

---

## PWA & iPad-Installation

`PolyGlot Studio Pro` ist als installierbare **Progressive Web App** konfiguriert:

- **iPad / iPhone (Safari):** Teilen-Symbol antippen → **„Zum Home-Bildschirm“** wählen.
- **Desktop (Chrome / Edge):** Über das Installations-Symbol in der Adressleiste oder direkt über den Installieren-Button in der App-Kopfzeile installieren.

---

## Projektstruktur

```text
├── .github/workflows/deploy.yml   # Automatisches GitHub-Pages-Deployment
├── public/                        # PWA-Icons & statische Assets
├── src/
│   ├── components/
│   │   ├── LearnView.tsx          # Lektionsstudio, Wort-Kontextmenü & Grammatik-Modal
│   │   ├── PracticeView.tsx       # Karteikarten (SM-2), 2x Cloze & Zahlen-Trainer
│   │   ├── PolishLabView.tsx      # Polnisch-Kasus- & Aspekt-Labor
│   │   ├── SwahiliLabView.tsx     # Swahili-Klassen- & Verben-Labor
│   │   ├── ArchiveView.tsx        # Gespeicherte Lektionen
│   │   ├── SettingsView.tsx       # API/Worker-Konfiguration, Kosten & Changelog
│   │   └── PWAInstallButton.tsx   # PWA-Installations- & Offline-Anzeige
│   ├── data/
│   │   ├── languages.ts           # 11 Sprachen, Tokenisierung, Demo-Daten & Labore
│   │   └── version.ts             # Build-Nummer, Commit-Daten & Changelog
│   ├── services/
│   │   ├── gemini.ts              # Gemini-Client (Direkt & Worker) + Inflection-API
│   │   ├── audio.ts               # Hybride TTS-Engine (Browser / Azure / Google)
│   │   ├── numbers.ts             # Offline-Zahlen-, Zeit-, Preis- & Datumskonverter
│   │   ├── storage.ts             # localStorage-Persistenz, SM-2 & Anki-CSV
│   │   └── wordLinks.ts           # DeepL, dict.cc, Reverso Context, Google & Custom-Links
│   ├── types.ts                   # Zentrale TypeScript-Typen
│   ├── App.tsx                    # Hauptnavigation & App-State
│   └── main.tsx                   # Einstiegspunkt
├── metadata.json                  # App-Metadaten
├── package.json
└── vite.config.ts                 # Vite + Tailwind + VitePWA Konfiguration
```
