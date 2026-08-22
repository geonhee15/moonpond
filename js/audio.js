/* MOONPOND — WebAudio 신스 SFX (에셋 0개) */
const Sound = (() => {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function setMuted(m) {
    muted = m;
    if (master) master.gain.value = muted ? 0 : 0.5;
  }

  // 기본 톤
  function tone(freq, dur, { type = 'square', vol = 0.22, slide = 0, delay = 0, attack = 0.004 } = {}) {
    if (muted) return;
    const c = ensure();
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // 노이즈 버스트 (휙/퐁당)
  function noise(dur, { vol = 0.3, freq = 1200, q = 1, slide = 0, delay = 0 } = {}) {
    if (muted) return;
    const c = ensure();
    const t0 = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(freq, t0);
    if (slide) filt.frequency.exponentialRampToValueAtTime(Math.max(50, freq + slide), t0 + dur);
    filt.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filt).connect(g).connect(master);
    src.start(t0);
  }

  const api = {
    setMuted,
    get muted() { return muted; },
    unlock() { ensure(); },

    click()   { tone(660, 0.06, { type: 'square', vol: 0.12 }); },
    hover()   { tone(440, 0.04, { type: 'square', vol: 0.06 }); },
    open()    { tone(392, 0.07, { vol: 0.12 }); tone(587, 0.09, { vol: 0.12, delay: 0.06 }); },
    close()   { tone(587, 0.07, { vol: 0.1 }); tone(392, 0.09, { vol: 0.1, delay: 0.05 }); },
    error()   { tone(140, 0.18, { type: 'sawtooth', vol: 0.18, slide: -40 }); },

    chargeTick(p) { tone(220 + p * 440, 0.04, { type: 'square', vol: 0.07 }); },
    cast()    { noise(0.28, { vol: 0.28, freq: 2400, slide: -1800, q: 0.8 }); },
    splash()  { noise(0.35, { vol: 0.34, freq: 900, slide: -600, q: 1.2 }); tone(180, 0.2, { type: 'sine', vol: 0.2, slide: -80 }); },
    bite()    { tone(880, 0.09, { vol: 0.3 }); tone(1175, 0.14, { vol: 0.3, delay: 0.09 }); },
    hook()    { tone(523, 0.06, { vol: 0.25 }); tone(784, 0.1, { vol: 0.25, delay: 0.05 }); },
    reelTick(){ tone(1320, 0.025, { type: 'square', vol: 0.05 }); },
    strain()  { tone(110, 0.1, { type: 'sawtooth', vol: 0.08, slide: 20 }); },
    escape()  { tone(392, 0.12, { type: 'sawtooth', vol: 0.2, slide: -180 }); tone(196, 0.25, { type: 'sawtooth', vol: 0.18, slide: -90, delay: 0.1 }); },
    coin()    { tone(988, 0.07, { vol: 0.16 }); tone(1319, 0.12, { vol: 0.16, delay: 0.06 }); },
    buy()     { tone(659, 0.07, { vol: 0.18 }); tone(880, 0.07, { vol: 0.18, delay: 0.06 }); tone(1319, 0.14, { vol: 0.18, delay: 0.12 }); },

    // 등급별 팡파레 (0=커먼 ~ 5=미시크)
    fanfare(tier) {
      const scales = [
        [523, 659],
        [523, 659, 784],
        [523, 659, 784, 1047],
        [587, 740, 880, 1175, 1480],
        [523, 659, 784, 1047, 1319, 1568],
        [523, 622, 784, 932, 1245, 1568, 1865, 2093],
      ];
      const notes = scales[Math.min(tier, scales.length - 1)];
      const gap = tier >= 4 ? 0.09 : 0.11;
      notes.forEach((f, i) => {
        tone(f, 0.18, { vol: 0.2, delay: i * gap });
        if (tier >= 3) tone(f / 2, 0.22, { type: 'triangle', vol: 0.12, delay: i * gap });
      });
      if (tier >= 4) notes.forEach((f, i) => tone(f * 2, 0.1, { type: 'sine', vol: 0.06, delay: 0.4 + i * gap }));
    },

    ending() {
      [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => {
        tone(f, 0.3, { vol: 0.2, delay: i * 0.16 });
        tone(f / 2, 0.34, { type: 'triangle', vol: 0.12, delay: i * 0.16 });
      });
    },

    // ---------- 제너러티브 BGM (펜타토닉 앰비언트) ----------
    startMusic() {
      if (this._musicTimer) return;
      const DAY = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3];   // C 메이저 펜타토닉
      const NIGHT = [220.0, 261.6, 293.7, 329.6, 392.0, 440.0]; // A 마이너 펜타토닉
      let idx = 2;
      const bar = () => {
        if (muted) return;
        const night = (typeof Water !== 'undefined') && Water.isNight;
        const scale = night ? NIGHT : DAY;
        // 낮은 드론
        tone(scale[0] / 2, 2.6, { type: 'triangle', vol: night ? 0.045 : 0.035, attack: 0.4 });
        // 아르페지오 랜덤 워크 3~4음
        const n = 3 + Math.floor(Math.random() * 2);
        for (let i = 0; i < n; i++) {
          idx += Math.floor(Math.random() * 3) - 1;
          idx = Math.max(0, Math.min(scale.length - 1, idx));
          tone(scale[idx], 0.9, { type: 'triangle', vol: 0.05, delay: 0.3 + i * 0.62, attack: 0.05 });
        }
      };
      bar();
      this._musicTimer = setInterval(bar, 2600);
    },
  };
  return api;
})();
