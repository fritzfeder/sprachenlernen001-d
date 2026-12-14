import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Cloud,
  Eye,
  EyeOff,
  History,
  KeyRound,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
  Type,
} from 'lucide-react';
import {
  APP_CHANGELOG,
  APP_VERSION_INFO,
  formatBuildDateTime,
} from '../data/version';
import { AZURE_VOICES_BY_LANG } from '../services/audio';
import type {
  AppSettings,
  ConnectionMode,
  ConnectionState,
  CostStats,
  FontScale,
  GoogleVoiceGender,
} from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onClearKeys: () => void;
  voices: SpeechSynthesisVoice[];
  activeLangCode: string;
  liveModels: string[];
  onFetchModels: () => Promise<void>;
  isFetchingModels: boolean;
  connections: {
    gemini: ConnectionState;
    google: ConnectionState;
    azure: ConnectionState;
  };
  onTestConnections: () => Promise<void>;
  isTestingConn: boolean;
  costs: CostStats;
  onResetCosts: () => void;
  audioCacheSize: number;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onClearKeys,
  voices,
  activeLangCode,
  liveModels,
  onFetchModels,
  isFetchingModels,
  connections,
  onTestConnections,
  isTestingConn,
  costs,
  onResetCosts,
  audioCacheSize,
  darkMode,
  onToggleDarkMode,
}) => {
  const [showGemini, setShowGemini] = useState(false);
  const [showGc, setShowGc] = useState(false);
  const [showWorkerToken, setShowWorkerToken] = useState(false);
  const [showVersionHistory, setShowVersionHistory] = useState(false);

  const connectionMode: ConnectionMode =
    settings.connectionMode === 'worker' ? 'worker' : 'local';

  const { latest: latestVersion, deployNumber, commitMessage, buildTimestamp } =
    APP_VERSION_INFO;
  const formattedBuildTime = formatBuildDateTime(buildTimestamp);
  const previousVersions = APP_CHANGELOG.slice(1);

  const modelOptions = Array.from(
    new Set([
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
      'gemini-2.5-pro',
      'gemini-3-flash-preview',
      'gemini-4-hydrogen',
      ...liveModels,
    ])
  );

  const renderAmpelCard = (c: ConnectionState) => {
    const colorCls =
      c.level === 'ok'
        ? 'text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30'
        : c.level === 'err'
        ? 'text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800 bg-rose-50/60 dark:bg-rose-950/30'
        : 'text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/30';
    const icon = c.level === 'ok' ? '🟢' : c.level === 'err' ? '🔴' : '🟡';
    return (
      <div className={`rounded-xl border p-3.5 ${colorCls}`}>
        <div className="text-xs font-bold flex items-center gap-1.5">
          <span>{icon}</span>
          <span>{c.title}</span>
        </div>
        <div className="text-xs opacity-85 mt-1">{c.detail}</div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Privacy & PWA Card */}
      <section className="rounded-2xl border border-indigo-200 dark:border-indigo-800/60 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-400 mt-0.5 shrink-0" />
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Darstellung, Datenschutz &amp; App-Installation
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                Alle API-Keys, Vokabeln und Lektionen bleiben ausschließlich lokal auf diesem Gerät (im Browser- bzw. App-Speicher) und verlassen dein Gerät nur direkt an den gewählten KI-/Sprachdienst.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm font-semibold cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {darkMode ? 'Hellmodus' : 'Dunkelmodus'}
            </button>
          </div>
        </div>

        {/* Font Size Selector */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Type className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Schriftgröße in der App
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400">
                Passt Lesetexte, Schlüsselvokabeln, Grammatik-Coach und Tabellen sofort an.
              </div>
            </div>
          </div>
          <div className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1">
            {(
              [
                ['normal', 'Normal'],
                ['large', 'Groß (Standard)'],
                ['xlarge', 'Sehr groß'],
              ] as Array<[FontScale, string]>
            ).map(([scale, label]) => {
              const active = (settings.fontScale || 'large') === scale;
              return (
                <button
                  key={scale}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, fontScale: scale })}
                  className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${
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

        <PWAInstallButton variant="card" />
      </section>

      {/* API Keys & Audio Provider */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Verbindungsmodus, API-Keys &amp; Audio-Engine
            </h2>
          </div>

          {/* Mode Toggle: Local Keys vs. Cloudflare Worker */}
          <div
            role="group"
            aria-label="Verbindungsmodus wählen"
            className="inline-flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1"
          >
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ ...settings, connectionMode: 'local' })
              }
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                connectionMode === 'local'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-900/60'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              Eigene Keys lokal
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ ...settings, connectionMode: 'worker' })
              }
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                connectionMode === 'worker'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-900/60'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              Cloudflare Worker
            </button>
          </div>
        </div>

        {connectionMode === 'worker' ? (
          <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Im <strong>Cloudflare-Worker-Modus</strong> bleiben deine API-Keys für Gemini, Azure TTS und Google TTS sicher als Secrets auf deinem Worker. Freunde brauchen nur deine Worker-Adresse und dein gewähltes Freunde-Passwort.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void onTestConnections();
              }}
              autoComplete="on"
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <div>
                <label
                  htmlFor="set-worker-url"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
                >
                  Cloudflare Worker URL
                </label>
                <input
                  id="set-worker-url"
                  name="username"
                  type="text"
                  inputMode="url"
                  value={settings.workerUrl || ''}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, workerUrl: e.target.value })
                  }
                  placeholder="https://polyglot-proxy.deinname.workers.dev"
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="set-worker-token"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
                >
                  Freunde-Passwort (APP_TOKEN)
                </label>
                <div className="flex gap-2">
                  <input
                    id="set-worker-token"
                    name="password"
                    type={showWorkerToken ? 'text' : 'password'}
                    value={settings.workerToken || ''}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, workerToken: e.target.value })
                    }
                    placeholder="Dein geheimes APP_TOKEN"
                    autoComplete="current-password"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowWorkerToken((s) => !s)}
                    aria-label="Freunde-Passwort anzeigen"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 cursor-pointer"
                  >
                    {showWorkerToken ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <form
              onSubmit={(e) => e.preventDefault()}
              autoComplete="on"
            >
              <label
                htmlFor="set-gemini-key"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                Google Gemini API-Key (lokal)
              </label>
              <div className="flex gap-2">
                <input
                  id="set-gemini-key"
                  name="gemini-api-key"
                  type={showGemini ? 'text' : 'password'}
                  value={settings.geminiKey}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, geminiKey: e.target.value })
                  }
                  placeholder="AIza..."
                  autoComplete="current-password"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowGemini((s) => !s)}
                  aria-label="Gemini-Key anzeigen"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 cursor-pointer"
                >
                  {showGemini ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </form>

            <form
              onSubmit={(e) => e.preventDefault()}
              autoComplete="on"
            >
              <label
                htmlFor="set-gc-key"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                Google Cloud TTS Key (optional)
              </label>
              <div className="flex gap-2">
                <input
                  id="set-gc-key"
                  name="google-tts-key"
                  type={showGc ? 'text' : 'password'}
                  value={settings.gcTtsKey}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, gcTtsKey: e.target.value })
                  }
                  placeholder="AIza..."
                  autoComplete="current-password"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowGc((s) => !s)}
                  aria-label="Google TTS-Key anzeigen"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 cursor-pointer"
                >
                  {showGc ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </form>

            <form
              onSubmit={(e) => e.preventDefault()}
              autoComplete="on"
            >
              <label
                htmlFor="set-azure-key"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                Microsoft Azure TTS Key &amp; Region
              </label>
              <div className="flex gap-2">
                <input
                  id="set-azure-key"
                  name="azure-tts-key"
                  type="password"
                  value={settings.azureTtsKey}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, azureTtsKey: e.target.value })
                  }
                  placeholder="Azure Key"
                  autoComplete="current-password"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  list="azureRegionsDatalist"
                  value={settings.azureRegion}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      azureRegion: e.target.value.toLowerCase().replace(/\s+/g, ''),
                      azureRegionMigrated: true,
                    })
                  }
                  placeholder="germanywestcentral"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  className="w-44 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs"
                />
                <datalist id="azureRegionsDatalist">
                  <option value="germanywestcentral" />
                  <option value="westeurope" />
                  <option value="switzerlandnorth" />
                  <option value="northeurope" />
                  <option value="francecentral" />
                  <option value="eastus" />
                </datalist>
              </div>
            </form>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Gemini-Modell &amp; Auto-Fallback
            </label>
            <div className="flex gap-2">
              <select
                value={settings.model}
                onChange={(e) => onUpdateSettings({ ...settings, model: e.target.value })}
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="auto">Auto-Sparmodus (Fallback bei 429)</option>
                {modelOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={isFetchingModels}
                onClick={() => void onFetchModels()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isFetchingModels ? 'animate-spin' : ''}`} />
                Laden
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Audio-Provider
            </label>
            <select
              value={settings.audioProvider}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  audioProvider: e.target.value as AppSettings['audioProvider'],
                })
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="browser">Browser-Stimme (Standard · 0 Tokens)</option>
              <option value="google">Google Cloud Text-to-Speech (HD)</option>
              <option value="azure">Microsoft Azure Neural TTS (inkl. Swahili)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Stimme ({activeLangCode})
            </label>
            {settings.audioProvider === 'azure' ? (
              <select
                value={
                  settings.azureVoices?.[activeLangCode] ||
                  AZURE_VOICES_BY_LANG[activeLangCode]?.at(0)?.id ||
                  ''
                }
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    azureVoices: {
                      ...settings.azureVoices,
                      [activeLangCode]: e.target.value,
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {(AZURE_VOICES_BY_LANG[activeLangCode] || []).map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            ) : settings.audioProvider === 'google' ? (
              <select
                value={settings.gcGender || 'NEUTRAL'}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    gcGender: e.target.value as GoogleVoiceGender,
                  })
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="NEUTRAL">Standard (Neutral)</option>
                <option value="FEMALE">Weiblich</option>
                <option value="MALE">Männlich</option>
              </select>
            ) : (
              <select
                value={settings.browserVoices?.[activeLangCode] ?? settings.voiceURI}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    voiceURI: e.target.value,
                    browserVoices: {
                      ...settings.browserVoices,
                      [activeLangCode]: e.target.value,
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {voices.length === 0 ? (
                  <option value="">System-Standardstimme</option>
                ) : (
                  <>
                    <option value="">Automatisch (System-Standard)</option>
                    {voices.map((v) => (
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Sprechtempo: <span className="font-mono-tabular">{settings.rate.toFixed(2)}x</span>
            </label>
            <input
              type="range"
              min={0.5}
              max={1.3}
              step={0.05}
              value={settings.rate}
              onChange={(e) => onUpdateSettings({ ...settings, rate: Number(e.target.value) })}
              className="w-full accent-indigo-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Tonhöhe: <span className="font-mono-tabular">{settings.pitch.toFixed(2)}</span>
            </label>
            <input
              type="range"
              min={0.7}
              max={1.3}
              step={0.05}
              value={settings.pitch}
              onChange={(e) => onUpdateSettings({ ...settings, pitch: Number(e.target.value) })}
              className="w-full accent-indigo-600"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="set-custom-word-url"
            className="block text-sm font-semibold text-slate-600 dark:text-slate-300 mb-1"
          >
            Eigene Ziel-Webapp für angetippte Wörter (optional)
          </label>
          <input
            id="set-custom-word-url"
            type="url"
            value={settings.customWordUrl || ''}
            onChange={(e) =>
              onUpdateSettings({ ...settings, customWordUrl: e.target.value })
            }
            placeholder="https://de.pons.com/übersetzung/polnisch-deutsch/{word}"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Der Platzhalter <code className="font-mono-tabular">{'{word}'}</code> wird automatisch durch das angetippte Wort ersetzt und erscheint dann direkt im Wort-Menü.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isTestingConn}
              onClick={() => void onTestConnections()}
              className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              {isTestingConn ? 'Teste Verbindungen...' : 'Verbindungen testen'}
            </button>
            <button
              type="button"
              onClick={onClearKeys}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 px-3.5 py-2 text-xs font-semibold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Alle Keys löschen
            </button>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Audio-Zwischenspeicher: {audioCacheSize} Einträge
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {renderAmpelCard(connections.gemini)}
          {renderAmpelCard(connections.google)}
          {renderAmpelCard(connections.azure)}
        </div>

        {/* Cost Tracker */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <strong className="text-xs text-slate-800 dark:text-slate-200">
              Live-Kostenrechner (Gemini Token-Verbrauch)
            </strong>
            <button
              type="button"
              onClick={onResetCosts}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-medium cursor-pointer"
            >
              Zurücksetzen
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono-tabular">
            <div>
              Modell: <strong>{costs.lastModel}</strong>
            </div>
            <div>
              Prompt / Output:{' '}
              <strong>
                {costs.promptTokens} / {costs.outputTokens}
              </strong>
            </div>
            <div>
              Letzter Abruf: <strong>${costs.lastCost.toFixed(5)}</strong>
            </div>
            <div>
              Sitzung gesamt: <strong>${costs.totalCost.toFixed(5)}</strong>
            </div>
          </div>
        </div>
      </section>

      {/* Version Management & Changelog */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Versionsverwaltung
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-xs">
            <span className="rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 px-2.5 py-1 font-bold">
              Version {latestVersion.version} · Build #{latestVersion.build}
            </span>
            {deployNumber !== null && (
              <span className="rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 px-2.5 py-1 font-semibold">
                Deploy #{deployNumber}
              </span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
              Letzte Änderung
            </span>
            <span className="font-mono-tabular">
              {formattedBuildTime ? `Stand: ${formattedBuildTime}` : latestVersion.date}
            </span>
          </div>
          <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
            {latestVersion.summary}
          </p>
          {commitMessage && (
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/70 dark:border-slate-800/70">
              Git-Commit: <span className="font-mono-tabular">{commitMessage}</span>
            </p>
          )}
        </div>

        {previousVersions.length > 0 && (
          <div>
            <button
              type="button"
              onClick={() => setShowVersionHistory((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              {showVersionHistory ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  Änderungsverlauf ausblenden
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  Frühere Versionen anzeigen ({previousVersions.length})
                </>
              )}
            </button>

            {showVersionHistory && (
              <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40">
                {previousVersions.map((entry) => (
                  <li key={entry.build} className="p-3.5 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        v{entry.version} · Build #{entry.build}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">{entry.date}</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {entry.summary}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
