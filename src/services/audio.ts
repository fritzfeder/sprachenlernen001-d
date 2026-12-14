import type { AppSettings } from '../types';
import { normalizeWorkerUrl } from './gemini';

export interface VoiceOption {
  id: string;
  label: string;
}

export const AZURE_VOICES_BY_LANG: Record<string, VoiceOption[]> = {
  'pl-PL': [
    { id: 'pl-PL-ZofiaNeural', label: 'Zofia (Neural · weiblich)' },
    { id: 'pl-PL-MarekNeural', label: 'Marek (Neural · männlich)' },
    { id: 'pl-PL-AgnieszkaNeural', label: 'Agnieszka (Neural · weiblich)' },
  ],
  'en-GB': [
    { id: 'en-GB-SoniaNeural', label: 'Sonia (Neural · weiblich)' },
    { id: 'en-GB-RyanNeural', label: 'Ryan (Neural · männlich)' },
    { id: 'en-GB-LibbyNeural', label: 'Libby (Neural · weiblich)' },
  ],
  'en-US': [
    { id: 'en-US-JennyNeural', label: 'Jenny (Neural · weiblich)' },
    { id: 'en-US-GuyNeural', label: 'Guy (Neural · männlich)' },
    { id: 'en-US-AriaNeural', label: 'Aria (Neural · weiblich)' },
  ],
  'sw-TZ': [
    { id: 'sw-TZ-RehemaNeural', label: 'Rehema (Neural · weiblich)' },
    { id: 'sw-TZ-DaudiNeural', label: 'Daudi (Neural · männlich)' },
  ],
  'it-IT': [
    { id: 'it-IT-ElsaNeural', label: 'Elsa (Neural · weiblich)' },
    { id: 'it-IT-DiegoNeural', label: 'Diego (Neural · männlich)' },
    { id: 'it-IT-IsabellaNeural', label: 'Isabella (Neural · weiblich)' },
  ],
  'ro-RO': [
    { id: 'ro-RO-AlinaNeural', label: 'Alina (Neural · weiblich)' },
    { id: 'ro-RO-EmilNeural', label: 'Emil (Neural · männlich)' },
  ],
  'es-ES': [
    { id: 'es-ES-ElviraNeural', label: 'Elvira (Neural · weiblich)' },
    { id: 'es-ES-AlvaroNeural', label: 'Alvaro (Neural · männlich)' },
  ],
  'fr-FR': [
    { id: 'fr-FR-DeniseNeural', label: 'Denise (Neural · weiblich)' },
    { id: 'fr-FR-HenriNeural', label: 'Henri (Neural · männlich)' },
  ],
  'ar-SA': [
    { id: 'ar-SA-ZariyahNeural', label: 'Zariyah (Neural · weiblich)' },
    { id: 'ar-SA-HamedNeural', label: 'Hamed (Neural · männlich)' },
  ],
  'tr-TR': [
    { id: 'tr-TR-EmelNeural', label: 'Emel (Neural · weiblich)' },
    { id: 'tr-TR-AhmetNeural', label: 'Ahmet (Neural · männlich)' },
  ],
  'zh-CN': [
    { id: 'zh-CN-XiaoxiaoNeural', label: 'Xiaoxiao (Neural · weiblich)' },
    { id: 'zh-CN-YunxiNeural', label: 'Yunxi (Neural · männlich)' },
    { id: 'zh-CN-XiaoyiNeural', label: 'Xiaoyi (Neural · weiblich)' },
  ],
};

export function filterBrowserVoicesForLang(
  allVoices: SpeechSynthesisVoice[],
  langCode: string
): SpeechSynthesisVoice[] {
  const normCode = langCode.replace('_', '-').toLowerCase();
  const prefix = normCode.split('-').at(0) || '';
  return allVoices.filter((v) => {
    const vLang = (v.lang || '').replace('_', '-').toLowerCase();
    return vLang.startsWith(normCode) || (prefix && vLang.startsWith(prefix));
  });
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

class HybridAudioEngine {
  private cache = new Map<string, string>();
  private audioEl: HTMLAudioElement | null = null;
  private activeStopResolver: (() => void) | null = null;
  public queueActive = false;

  get cacheSize() {
    return this.cache.size;
  }

  setLivePlaybackRate(rate: number) {
    if (this.audioEl && this.audioEl.src) {
      this.audioEl.playbackRate = rate || 1.0;
    }
  }

  stop() {
    this.queueActive = false;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (this.audioEl) {
      this.audioEl.onended = null;
      this.audioEl.onerror = null;
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    }
    if (this.activeStopResolver) {
      const resolvePending = this.activeStopResolver;
      this.activeStopResolver = null;
      resolvePending();
    }
  }

  togglePause(provider: AppSettings['audioProvider']): boolean {
    if (provider === 'browser' && 'speechSynthesis' in window) {
      if (window.speechSynthesis.speaking) {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
          return false;
        }
        window.speechSynthesis.pause();
        return true;
      }
      return false;
    }
    if (this.audioEl && this.audioEl.src) {
      if (this.audioEl.paused) {
        void this.audioEl.play();
        return false;
      }
      this.audioEl.pause();
      return true;
    }
    return false;
  }

  async speak(
    text: string,
    langCode: string,
    settings: AppSettings,
    onFallbackNotice?: (msg: string) => void
  ): Promise<void> {
    const clean = text.trim();
    if (!clean) return;

    const isWorker = settings.connectionMode === 'worker';
    const hasWorker = Boolean(
      isWorker && settings.workerUrl?.trim() && settings.workerToken?.trim()
    );

    if (
      settings.audioProvider === 'google' &&
      (hasWorker || (!isWorker && settings.gcTtsKey.trim()))
    ) {
      try {
        await this.playGoogleCloud(clean, langCode, settings);
        return;
      } catch (e) {
        onFallbackNotice?.(
          `Google TTS Fehler (${e instanceof Error ? e.message : 'Fehler'}) – Fallback auf Browser-Stimme.`
        );
      }
    }

    if (
      settings.audioProvider === 'azure' &&
      (hasWorker || (!isWorker && settings.azureTtsKey.trim()))
    ) {
      try {
        await this.playAzure(clean, langCode, settings);
        return;
      } catch (e) {
        onFallbackNotice?.(
          `Azure TTS Fehler (${e instanceof Error ? e.message : 'Fehler'}) – Fallback auf Browser-Stimme.`
        );
      }
    }

    await this.playBrowser(clean, langCode, settings);
  }

  private playBrowser(text: string, langCode: string, settings: AppSettings): Promise<void> {
    return new Promise((resolve) => {
      if (!('speechSynthesis' in window)) {
        resolve();
        return;
      }
      window.speechSynthesis.cancel();
      const finish = () => {
        if (this.activeStopResolver === finish) {
          this.activeStopResolver = null;
        }
        resolve();
      };
      this.activeStopResolver = finish;

      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = langCode;
      utter.rate = settings.rate || 1.0;
      utter.pitch = settings.pitch || 1.0;

      const voices = window.speechSynthesis.getVoices();
      const matchingVoices = filterBrowserVoicesForLang(voices, langCode);
      const preferredUri = settings.browserVoices?.[langCode] || settings.voiceURI;
      const normCode = langCode.replace('_', '-').toLowerCase();
      const chosen =
        matchingVoices.find((v) => v.voiceURI === preferredUri) ||
        voices.find((v) => v.voiceURI === settings.voiceURI && (v.lang || '').replace('_', '-').toLowerCase().startsWith(normCode.split('-').at(0) || '')) ||
        matchingVoices.find((v) => v.lang.replace('_', '-').toLowerCase() === normCode) ||
        matchingVoices.at(0);
      if (chosen) utter.voice = chosen;

      utter.onend = finish;
      utter.onerror = finish;
      window.speechSynthesis.speak(utter);
    });
  }

  private playBlobUrl(url: string, rate: number): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.audioEl) {
        this.audioEl = new Audio();
      }
      const finishOk = () => {
        if (this.activeStopResolver === finishOk) {
          this.activeStopResolver = null;
        }
        resolve();
      };
      this.activeStopResolver = finishOk;

      this.audioEl.src = url;
      this.audioEl.playbackRate = rate || 1.0;
      this.audioEl.onended = finishOk;
      this.audioEl.onerror = () => {
        if (this.activeStopResolver === finishOk) {
          this.activeStopResolver = null;
        }
        reject(new Error('Audio-Wiedergabe fehlgeschlagen'));
      };
      this.audioEl.play().catch((err) => {
        if (this.activeStopResolver === finishOk) {
          this.activeStopResolver = null;
        }
        reject(err);
      });
    });
  }

  private async playGoogleCloud(text: string, langCode: string, settings: AppSettings) {
    const gender = settings.gcGender || 'NEUTRAL';
    const key = `gc|${langCode}|${gender}|${text}`;
    const cached = this.cache.get(key);
    if (cached) {
      await this.playBlobUrl(cached, settings.rate);
      return;
    }

    const gcLangMap: Record<string, string> = {
      'sw-TZ': 'sw-KE',
      'ar-SA': 'ar-XA',
      'zh-CN': 'cmn-CN',
    };
    const gcLang = gcLangMap[langCode] || langCode;
    const isWorker = settings.connectionMode === 'worker';
    const workerBase = normalizeWorkerUrl(settings.workerUrl);
    const workerToken = (settings.workerToken || '').trim();

    const resp = isWorker
      ? await fetch(`${workerBase}/tts/google`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-App-Token': workerToken,
          },
          body: JSON.stringify({
            text,
            languageCode: gcLang,
            ssmlGender: gender,
            speakingRate: settings.rate || 1.0,
          }),
        })
      : await fetch(
          `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(
            settings.gcTtsKey.trim()
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              input: { text },
              voice: { languageCode: gcLang, ssmlGender: gender },
              audioConfig: { audioEncoding: 'MP3', speakingRate: settings.rate || 1.0 },
            }),
          }
        );
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    const binStr = atob(data.audioContent);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i += 1) {
      bytes[i] = binStr.charCodeAt(i);
    }
    const blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'audio/mp3' }));
    this.cache.set(key, blobUrl);
    await this.playBlobUrl(blobUrl, settings.rate);
  }

  private async playAzure(text: string, langCode: string, settings: AppSettings) {
    const defaultVoice = AZURE_VOICES_BY_LANG[langCode]?.at(0)?.id || 'en-GB-SoniaNeural';
    const voiceName = settings.azureVoices?.[langCode] || defaultVoice;
    const key = `az|${langCode}|${voiceName}|${text}`;
    const cached = this.cache.get(key);
    if (cached) {
      await this.playBlobUrl(cached, settings.rate);
      return;
    }

    const isWorker = settings.connectionMode === 'worker';
    const workerBase = normalizeWorkerUrl(settings.workerUrl);
    const workerToken = (settings.workerToken || '').trim();

    let resp: Response;
    if (isWorker) {
      resp = await fetch(`${workerBase}/tts/azure`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-App-Token': workerToken,
        },
        body: JSON.stringify({ text, langCode, voiceName }),
      });
    } else {
      const region = (settings.azureRegion || 'germanywestcentral').trim().toLowerCase();
      const ssml = `<speak version="1.0" xml:lang="${langCode}"><voice name="${voiceName}">${escapeXml(
        text
      )}</voice></speak>`;
      const url = `https://${encodeURIComponent(
        region
      )}.tts.speech.microsoft.com/cognitiveservices/v1`;
      resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': settings.azureTtsKey.trim(),
          'Content-Type': 'application/ssml+xml',
          'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
        },
        body: ssml,
      });
    }
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const blobUrl = URL.createObjectURL(await resp.blob());
    this.cache.set(key, blobUrl);
    await this.playBlobUrl(blobUrl, settings.rate);
  }
}

export const audioEngine = new HybridAudioEngine();
