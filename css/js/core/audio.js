// Procedural audio via WebAudio — no sound files needed.
// Everything is synthesized: SFX are short envelopes, music is a tiny loop.
(function () {
  let ctx = null;
  let master = null;
  let musicTimer = null;
  let musicStep = 0;

  function unlock() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch (e) {
      ctx = null; // audio unavailable — game continues silently
    }
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ctx || !master) return;
    const t = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "square";
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  const sfx = {
    jump:    () => tone(280, 0.2, "square", 0.07, 560),
    coin:    () => { tone(988, 0.07, "square", 0.08); tone(1319, 0.2, "square", 0.08, 0, 0.07); },
    stomp:   () => tone(240, 0.15, "triangle", 0.18, 70),
    hurt:    () => tone(320, 0.3, "sawtooth", 0.1, 90),
    brick:   () => tone(160, 0.12, "square", 0.1, 50),
    powerup: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, "square", 0.08, 0, i * 0.08)),
    star:    () => [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.1, "square", 0.08, 0, i * 0.06)),
    death:   () => { tone(400, 0.25, "square", 0.1, 120); tone(300, 0.4, "square", 0.1, 60, 0.25); },
    win:     () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, "triangle", 0.1, 0, i * 0.12)),
  };

  // Cheerful pentatonic loop over a walking bass.
  const LEAD = [523, 0, 659, 784, 0, 880, 784, 659, 523, 0, 659, 523, 0, 587, 659, 0];
  const BASS = [131, 165, 196, 165];

  function musicTick() {
    if (!ctx) return;
    const s = musicStep++;
    const lead = LEAD[s % LEAD.length];
    if (lead) tone(lead, 0.16, "triangle", 0.04);
    if (s % 4 === 0) tone(BASS[(s >> 2) % BASS.length], 0.3, "square", 0.03);
  }

  GAME.core.audio = {
    unlock,
    play(name) {
      if (sfx[name]) sfx[name]();
    },
    startMusic() {
      if (musicTimer || !ctx) return;
      musicStep = 0;
      musicTimer = setInterval(musicTick, 155);
    },
    stopMusic() {
      if (musicTimer) clearInterval(musicTimer);
      musicTimer = null;
    },
    toggleMusic() {
      if (musicTimer) this.stopMusic();
      else this.startMusic();
      return !!musicTimer;
    },
  };
})();
