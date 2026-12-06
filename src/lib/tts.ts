import type { LanguageCode } from '../types';
import { LANGUAGE_REGISTRY } from './i18n';

export type TtsStatus = 'idle' | 'speaking' | 'paused';
export type TtsListener = (status: TtsStatus) => void;

export interface TtsService {
  isSupported(): boolean;
  getStatus(): TtsStatus;
  speak(text: string, lang: LanguageCode, rate: number): void;
  pause(): void;
  resume(): void;
  stop(): void;
  subscribe(listener: TtsListener): () => void;
}

class WebSpeechTtsService implements TtsService {
  private status: TtsStatus = 'idle';
  private listeners = new Set<TtsListener>();

  private setStatus(next: TtsStatus) {
    this.status = next;
    for (const fn of this.listeners) {
      fn(next);
    }
  }

  isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  getStatus(): TtsStatus {
    return this.status;
  }

  subscribe(listener: TtsListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  speak(text: string, lang: LanguageCode, rate: number): void {
    if (!this.isSupported() || !text.trim()) {
      this.setStatus('idle');
      return;
    }

    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const bcp47 = LANGUAGE_REGISTRY[lang]?.bcp47 ?? 'en-IN';
    utterance.lang = bcp47;
    utterance.rate = Math.max(0.5, Math.min(1.5, rate));

    const voices = synth.getVoices();
    const exactVoice = voices.find((v) => v.lang.toLowerCase() === bcp47.toLowerCase());
    const prefixVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith(bcp47.split('-')[0].toLowerCase())
    );
    if (exactVoice || prefixVoice) {
      utterance.voice = exactVoice ?? prefixVoice ?? null;
    }

    utterance.onstart = () => this.setStatus('speaking');
    utterance.onpause = () => this.setStatus('paused');
    utterance.onresume = () => this.setStatus('speaking');
    utterance.onend = () => this.setStatus('idle');
    utterance.onerror = () => this.setStatus('idle');

    this.setStatus('speaking');
    synth.speak(utterance);
  }

  pause(): void {
    if (!this.isSupported()) return;
    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
      this.setStatus('paused');
    }
  }

  resume(): void {
    if (!this.isSupported()) return;
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      this.setStatus('speaking');
    }
  }

  stop(): void {
    if (!this.isSupported()) return;
    window.speechSynthesis.cancel();
    this.setStatus('idle');
  }
}

export const ttsService: TtsService = new WebSpeechTtsService();
