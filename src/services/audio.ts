import type { AppSettings } from '../types';

const AZURE_VOICE_MAP: Record<string, string> = {
  'pl-PL': 'pl-PL-ZofiaNeural',
  'en-GB': 'en-GB-SoniaNeural',
  'en-US': 'en-US-JennyNeural',
  'sw-TZ': 'sw-TZ-RehemaNeural',
  'it-IT': 'it-IT-ElsaNeural',
  'ro-RO': 'ro-RO-AlinaNeural',
  'es-ES': 'es-ES-ElviraNeural',
  'fr-FR': 'fr-FR-DeniseNeural',
};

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
  public queueActive = false;

  get cacheSize() {
    return this.cache.size;
  }

  stop() {
    this.queueActive = false;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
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

    if (settings.audioProvider === 'google' && settings.gcTtsKey.trim()) {
      try {
        await this.playGoogleCloud(clean, langCode, settings);
        return;
      } catch (e) {
        onFallbackNotice?.(
          `Google TTS Fehler (${e instanceof Error ? e.message : 'Fehler'}) – Fallback auf Browser-Stimme.`
        );
      }
    }

    if (settings.audioProvider === 'azure' && settings.azureTtsKey.trim()) {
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
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = langCode;
      utter.rate = settings.rate || 1.0;
      utter.pitch = settings.pitch || 1.0;

      const voices = window.speechSynthesis.getVoices();
      const prefix = langCode.split('-').at(0)?.toLowerCase() || '';
      const chosen =
        voices.find((v) => v.voiceURI === settings.voiceURI) ||
        voices.find((v) => v.lang.toLowerCase() === langCode.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
      if (chosen) utter.voice = chosen;

      utter.onend = () => resolve();
      utter.onerror = () => resolve();
      window.speechSynthesis.speak(utter);
    });
  }

  private playBlobUrl(url: string, rate: number): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.audioEl) {
        this.audioEl = new Audio();
      }
      this.audioEl.src = url;
      this.audioEl.playbackRate = rate || 1.0;
      this.audioEl.onended = () => resolve();
      this.audioEl.onerror = () => reject(new Error('Audio-Wiedergabe fehlgeschlagen'));
      this.audioEl.play().catch(reject);
    });
  }

  private async playGoogleCloud(text: string, langCode: string, settings: AppSettings) {
    const key = `gc|${langCode}|${text}`;
    const cached = this.cache.get(key);
    if (cached) {
      await this.playBlobUrl(cached, settings.rate);
      return;
    }

    const gcLang = langCode === 'sw-TZ' ? 'sw-KE' : langCode;
    const url = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(
      settings.gcTtsKey.trim()
    )}`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        input: { text },
        voice: { languageCode: gcLang, ssmlGender: 'NEUTRAL' },
        audioConfig: { audioEncoding: 'MP3', speakingRate: settings.rate || 1.0 },
      }),
    });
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
    const key = `az|${langCode}|${text}`;
    const cached = this.cache.get(key);
    if (cached) {
      await this.playBlobUrl(cached, settings.rate);
      return;
    }

    const region = (settings.azureRegion || 'germanywestcentral').trim().toLowerCase();
    const voiceName = AZURE_VOICE_MAP[langCode] || 'en-GB-SoniaNeural';
    const ssml = `<speak version="1.0" xml:lang="${langCode}"><voice name="${voiceName}">${escapeXml(
      text
    )}</voice></speak>`;
    const url = `https://${encodeURIComponent(
      region
    )}.tts.speech.microsoft.com/cognitiveservices/v1`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': settings.azureTtsKey.trim(),
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      },
      body: ssml,
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const blobUrl = URL.createObjectURL(await resp.blob());
    this.cache.set(key, blobUrl);
    await this.playBlobUrl(blobUrl, settings.rate);
  }
}

export const audioEngine = new HybridAudioEngine();
