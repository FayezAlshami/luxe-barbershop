/**
 * Soft two-tone chime for new booking alerts (Web Audio API).
 * Sine waves, low gain, slow attack and long decay for a calm “luxury” cue.
 */
export async function playBookingChime(): Promise<void> {
  if (typeof window === "undefined") return;

  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AC) return;

  let ctx: AudioContext;
  try {
    ctx = new AC();
  } catch {
    return;
  }

  try {
    if (ctx.state === "suspended") await ctx.resume();
  } catch {
    /* may stay suspended until user gesture */
  }

  const master = ctx.createGain();
  master.gain.value = 0.1;
  master.connect(ctx.destination);

  const t0 = ctx.currentTime;

  function tone(freq: number, start: number, duration: number, peak: number) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t0 + start);
    const a = t0 + start;
    const b = a + 0.035;
    const c = a + duration;
    g.gain.setValueAtTime(0, a);
    g.gain.linearRampToValueAtTime(peak, b);
    g.gain.exponentialRampToValueAtTime(0.0006, c);
    osc.connect(g);
    g.connect(master);
    osc.start(a);
    osc.stop(c + 0.05);
  }

  // Warm ascending fifth: G4 → D5
  tone(392, 0, 0.45, 0.92);
  tone(587.33, 0.18, 0.52, 0.68);

  window.setTimeout(() => {
    try {
      void ctx.close();
    } catch {
      /* ignore */
    }
  }, 1200);
}

/** Call after user grants notification permission so the first chime can play (browser autoplay policy). */
export async function primeBookingChimeAudio(): Promise<void> {
  if (typeof window === "undefined") return;
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AC) return;
  try {
    const ctx = new AC();
    await ctx.resume();
    await ctx.close();
  } catch {
    /* ignore */
  }
}
