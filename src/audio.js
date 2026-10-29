/** Bounded procedural voices. Only a trusted browser gesture opens the device. */
export function createAudio({ button = null } = {}) {
  let context = null, master = null, voices = null;
  let unlocked = false, muted = false, paused = false, hiddenPage = false, disposed = false;
  let previousBeat = 0, previousRoar = false, flapCount = 0, roarCount = 0;
  const sources = [];
  const gains = { wind: 0, wing: 0, fire: 0, surf: 0, roar: 0, master: 0 };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const label = () => {
    if (!button) return;
    button.textContent = muted ? 'Sound off · U' : unlocked ? 'Sound on · U' : 'Enable sound · U';
    button.setAttribute('aria-pressed', String(!muted && unlocked));
  };
  const target = (param, value, time = 0.04) => param.setTargetAtTime(value, context.currentTime, time);

  function build() {
    if (context || disposed) return;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 77, pink = 0;
    for (let i = 0; i < data.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      pink = pink * 0.96 + ((seed >>> 0) / 2147483648 - 1) * 0.12;
      data[i] = pink;
    }
    const noise = (type, frequency) => {
      const source = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain();
      source.buffer = buffer; source.loop = true;
      filter.type = type; filter.frequency.value = frequency; filter.Q.value = 0.7;
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(master);
      source.start(); sources.push(source);
      return { filter, gain };
    };
    const tone = (type, frequency, output) => {
      const osc = context.createOscillator();
      osc.type = type; osc.frequency.value = frequency; osc.connect(output); osc.start();
      sources.push(osc);
      return osc;
    };
    voices = {
      wind: noise('bandpass', 160), wing: noise('lowpass', 180),
      fire: noise('bandpass', 500), surf: noise('lowpass', 280),
      roar: context.createGain(),
    };
    voices.roar.gain.value = 0;
    voices.roar.connect(master);
    voices.rumble = context.createGain();
    voices.rumble.gain.value = 0.025;
    voices.rumble.connect(voices.fire.filter);
    tone('sawtooth', 110, voices.rumble);
    voices.chord = [1, 1.48, 2.03].map(ratio => ({ ratio,
      osc: tone('sine', 180 * ratio, voices.roar) }));
  }

  function lifecycle() {
    if (!context || disposed) return;
    const silent = muted || paused || document.hidden || hiddenPage;
    gains.master = silent ? 0 : 0.32;
    target(master.gain, gains.master);
    // Muting keeps the clock alive, but pausing releases device processing.
    const suspend = paused || document.hidden || hiddenPage;
    const ctx = context;
    const pending = suspend ? ctx.suspend() : ctx.resume();
    pending.catch(() => {}).then(() => {
      // A rapid hide/show can resolve out of order.
      if (ctx !== context || disposed || ctx.state === 'closed') return;
      const shouldSuspend = paused || document.hidden || hiddenPage;
      if (shouldSuspend && ctx.state === 'running') ctx.suspend().catch(() => {});
      else if (!shouldSuspend && ctx.state === 'suspended') ctx.resume().catch(() => {});
    });
  }
  function gesture(event) {
    if (!event.isTrusted || disposed) return;
    if (event.type === 'pointerdown' && event.target === button) return;
    unlocked = true;
    build(); lifecycle(); label();
  }
  function toggle() {
    muted = !muted;
    lifecycle(); label();
  }
  const click = event => { if (!unlocked) gesture(event); else toggle(); };
  function key(event) {
    const wasUnlocked = unlocked;
    gesture(event);
    if (event.isTrusted && !event.repeat && event.key.toLowerCase() === 'u' && wasUnlocked) toggle();
  }
  function close() {
    for (const source of sources.splice(0)) { source.stop(); source.disconnect(); }
    if (context) context.close().catch(() => {});
    context = null; master = null; voices = null;
    gains.master = 0;
  }
  const visibility = () => lifecycle();
  const pagehide = () => { hiddenPage = true; close(); };
  const pageshow = () => {
    hiddenPage = false;
    if (unlocked) { build(); lifecycle(); }
  };
  addEventListener('keydown', key);
  addEventListener('pointerdown', gesture);
  document.addEventListener('visibilitychange', visibility);
  addEventListener('pagehide', pagehide);
  addEventListener('pageshow', pageshow);
  button?.addEventListener('click', click);
  label();

  return {
    setPaused(value) {
      if (paused === value) return;
      paused = value; lifecycle();
    },
    update(flight, controls, ground) {
      const beat = Math.sin(controls.flapPhase);
      const flap = previousBeat >= -0.2 && beat < -0.2;
      previousBeat = beat;
      const roar = flight.roaring && !previousRoar;
      previousRoar = flight.roaring;
      if (!context || !voices) return;
      gains.wind = clamp((flight.speed - 6) / 28, 0, 1) * 0.35;
      gains.fire = flight.fire * 0.38;
      // Both coastal proximity (ground is negative offshore) and height above
      // the water matter, not height above an inland mountain.
      gains.surf = ground < 4 ? clamp(1 - flight.position.y / 100, 0, 1) * 0.24 : 0;
      target(voices.wind.filter.frequency, 160 + clamp(flight.speed / 34, 0, 1) * 620);
      for (const name of ['wind', 'fire', 'surf']) target(voices[name].gain.gain, gains[name]);
      if (flap && controls.flapAmp > 0.1) {
        flapCount++;
        gains.wing = controls.flapAmp * 0.6;
        const p = voices.wing.gain.gain, now = context.currentTime;
        p.cancelScheduledValues(now); p.setValueAtTime(p.value, now);
        p.linearRampToValueAtTime(gains.wing, now + 0.035);
        p.exponentialRampToValueAtTime(0.0001, now + 0.28);
      }
      if (roar) {
        roarCount++;
        const now = context.currentTime, p = voices.roar.gain;
        p.cancelScheduledValues(now); p.setValueAtTime(0, now);
        p.linearRampToValueAtTime(0.10, now + 0.06);
        p.exponentialRampToValueAtTime(0.0001, now + 0.95);
        for (const { osc, ratio } of voices.chord) {
          osc.frequency.cancelScheduledValues(now);
          osc.frequency.setValueAtTime(180 * ratio, now);
          osc.frequency.exponentialRampToValueAtTime(68 * ratio, now + 0.85);
        }
      }
    },
    get status() {
      return { unlocked, muted, paused, state: context?.state ?? 'locked',
        windGain: gains.wind, fireGain: gains.fire, masterGain: gains.master,
        flapCount, roarCount, sources: sources.length };
    },
    dispose() {
      disposed = true; close();
      removeEventListener('keydown', key); removeEventListener('pointerdown', gesture);
      document.removeEventListener('visibilitychange', visibility);
      removeEventListener('pagehide', pagehide); removeEventListener('pageshow', pageshow);
      button?.removeEventListener('click', click);
    },
  };
}
