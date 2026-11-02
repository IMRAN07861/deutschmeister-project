/**
 * Speech integration point. Uses the browser's built-in German voice for
 * text-to-speech. Swap these functions for a cloud TTS / speech-recognition
 * service later without changing the pages.
 */
export function speak(text: string, rate = 0.9) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "de-DE";
  u.rate = rate;
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith("de"));
  if (voice) u.voice = voice;
  window.speechSynthesis.speak(u);
  return true;
}

type SR = { lang: string; interimResults: boolean; onresult: (e: any) => void; onerror: (e: any) => void; onend: () => void; start: () => void; stop: () => void };

export function getRecognizer(): SR | null {
  if (typeof window === "undefined") return null;
  const C = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!C) return null;
  const r: SR = new C();
  r.lang = "de-DE";
  r.interimResults = false;
  return r;
}
