export function speak(
  text: string,
  voiceHint?: string,
  rate = 1,
  pitch = 1,
  volume = 1
) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const utter = new SpeechSynthesisUtterance(text);
  const applySettings = () => {
    if (voiceHint) {
      const voices = window.speechSynthesis.getVoices();
      const match =
        voices.find((v) => v.name === voiceHint) ??
        voices.find((v) => v.name.includes(voiceHint) || v.lang.includes(voiceHint));
      if (match) utter.voice = match;
    }
    utter.rate = Math.max(0.5, Math.min(2, rate));
    utter.pitch = Math.max(0, Math.min(2, pitch));
    utter.volume = Math.max(0, Math.min(1, volume));
    window.speechSynthesis.speak(utter);
  };

  const voices = window.speechSynthesis.getVoices();
  if (!voices.length && voiceHint) {
    const handle = () => {
      applySettings();
      if (window.speechSynthesis.onvoiceschanged === handle) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
    window.speechSynthesis.onvoiceschanged = handle;
    window.setTimeout(handle, 250);
    return;
  }

  applySettings();
}

export function stopSpeaking() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
}

export function canSpeak() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function canRecognize() {
  if (typeof window === 'undefined') return false;
  return Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
}
