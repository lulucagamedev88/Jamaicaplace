// Lightweight Web Audio API notification chime with safe browser autoplay unlock

let sharedAudioCtx: AudioContext | null = null;
let audioUnlocked = false;
let listenersBound = false;

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & {
    webkitAudioContext?: typeof AudioContext;
  };
  return window.AudioContext || win.webkitAudioContext || null;
}

function ensureAudioContext(): AudioContext | null {
  try {
    const Ctx = getAudioContextConstructor();
    if (!Ctx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new Ctx();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function unlockChatAudio(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx.resume().then(() => {
      audioUnlocked = true;
    }).catch(() => {
      // Autoplay blocked until next gesture; fail silently
    });
  } else {
    audioUnlocked = true;
  }
}

export function bindChatAudioUnlockOnce(): () => void {
  if (typeof window === 'undefined' || listenersBound) {
    return () => undefined;
  }

  listenersBound = true;
  const handleFirstGesture = () => {
    unlockChatAudio();
    if (audioUnlocked) {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    }
  };

  window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
  window.addEventListener('keydown', handleFirstGesture, { passive: true });

  return () => {
    window.removeEventListener('pointerdown', handleFirstGesture);
    window.removeEventListener('keydown', handleFirstGesture);
    listenersBound = false;
  };
}

export function playChatNotificationSound(enabled: boolean): void {
  if (!enabled || typeof window === 'undefined') return;

  try {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    const triggerTone = () => {
      try {
        const now = ctx.currentTime;

        // Soft two-note chime (E5 -> G#5) at low comfortable volume
        const notes = [
          { freq: 659.25, start: now, duration: 0.11 },
          { freq: 830.61, start: now + 0.08, duration: 0.15 },
        ];

        notes.forEach(({ freq, start, duration }) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, start);

          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.exponentialRampToValueAtTime(0.075, start + 0.018);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start(start);
          osc.stop(start + duration + 0.02);
        });
      } catch {
        // Ignore oscillator scheduling failures
      }
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(triggerTone).catch(() => {
        // Browser blocked audio before user interaction; fail silently
      });
    } else {
      triggerTone();
    }
  } catch {
    // Silence any unexpected Web Audio errors safely
  }
}
