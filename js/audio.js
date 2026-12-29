'use strict';
(function (global) {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineOsc2 = null;
  let engineGain = null;
  let engineFilter = null;
  let sirenOsc = null;
  let sirenGain = null;
  let rainSrc = null;
  let rainGain = null;
  let skidSrc = null;
  let skidGain = null;
  let noiseBuf = null;
  let muted = false;

  function ensure() {
    if (muted) return false;
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return false;
    if (!ctx) {
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.34;
        master.connect(ctx.destination);
        const len = Math.floor(ctx.sampleRate * 1.5);
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      } catch (_) {
        return false;
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx.state === 'running';
  }

  function tone(freq, dur, type = 'sine', vol = 0.22, slideTo = null, delay = 0) {
    if (!ensure()) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, filterFreq, vol = 0.16, q = 1.0, filterType = 'bandpass') {
    if (!ensure() || !noiseBuf) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(filterFreq, t);
    flt.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  const DhoolAudio = {
    unlock() { ensure(); },
    suspend() {
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
    },
    resume() {
      if (!muted && ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    setMuted(m) {
      muted = !!m;
      if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.34, ctx.currentTime, 0.04);
      if (muted && engineGain && ctx) engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
      if (muted && sirenGain && ctx) sirenGain.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
      if (muted && rainGain && ctx) rainGain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      if (muted && skidGain && ctx) skidGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    },
    isMuted() { return muted; },

    step(surface = 'pavement') {
      if (surface === 'water') {
        noise(0.12, 900, 0.12, 0.8);
      } else if (surface === 'grass') {
        noise(0.06, 1400, 0.05, 0.9);
      } else {
        noise(0.05, 650, 0.08, 1.4);
        tone(95, 0.04, 'sine', 0.05, 55);
      }
    },

    jump() { tone(195, 0.13, 'sine', 0.14, 340); },
    land() { noise(0.09, 380, 0.14, 0.9); tone(85, 0.1, 'triangle', 0.12, 42); },
    punch() { noise(0.08, 450, 0.18, 0.9); tone(140, 0.09, 'triangle', 0.2, 55); },

    gun(kind = 'pistol') {
      if (kind === 'shotgun') {
        noise(0.24, 520, 0.42, 0.55, 'lowpass');
        noise(0.14, 1500, 0.28, 0.8);
        tone(135, 0.15, 'sawtooth', 0.26, 38);
      } else if (kind === 'rifle') {
        noise(0.11, 1300, 0.28, 0.75);
        tone(220, 0.08, 'square', 0.15, 65);
      } else {
        noise(0.13, 1050, 0.26, 0.85);
        tone(190, 0.09, 'triangle', 0.18, 52);
      }
    },

    crash(intensity = 0.5) {
      const v = Math.min(1, Math.max(0.15, intensity));
      noise(0.22, 340, 0.32 * v, 0.65, 'lowpass');
      tone(110, 0.18, 'sawtooth', 0.18 * v, 35);
    },

    explode() {
      noise(0.65, 220, 0.55, 0.5, 'lowpass');
      noise(0.38, 760, 0.32, 0.7);
      tone(95, 0.45, 'sawtooth', 0.35, 24);
    },

    thunder() {
      noise(1.15, 140, 0.32, 0.6, 'lowpass');
      tone(58, 0.9, 'sawtooth', 0.12, 26);
    },

    horn() {
      tone(370, 0.22, 'sawtooth', 0.12);
      tone(466, 0.22, 'sawtooth', 0.11);
    },

    pickup() {
      tone(880, 0.09, 'sine', 0.18, null, 0);
      tone(1318, 0.18, 'sine', 0.2, null, 0.07);
    },

    repair() {
      tone(440, 0.1, 'triangle', 0.16, null, 0);
      tone(660, 0.12, 'triangle', 0.16, null, 0.09);
      tone(880, 0.22, 'triangle', 0.18, null, 0.19);
    },

    mission() {
      tone(523.25, 0.14, 'triangle', 0.18, null, 0);
      tone(659.25, 0.14, 'triangle', 0.18, null, 0.11);
      tone(783.99, 0.16, 'triangle', 0.2, null, 0.22);
      tone(1046.5, 0.3, 'triangle', 0.22, null, 0.34);
    },

    missionFail() {
      tone(293.66, 0.22, 'sawtooth', 0.16, 220, 0);
      tone(220.0, 0.38, 'sawtooth', 0.18, 160, 0.22);
    },

    checkpoint() {
      tone(660, 0.08, 'sine', 0.14, null, 0);
      tone(990, 0.14, 'sine', 0.16, null, 0.06);
    },

    trainHorn() {
      // Authentic Indian Railways dual-tone diesel loco horn
      tone(246, 0.65, 'sawtooth', 0.13, 240, 0);
      tone(311, 0.65, 'sawtooth', 0.11, 305, 0);
      tone(246, 0.45, 'sawtooth', 0.12, 240, 0.78);
      tone(311, 0.45, 'sawtooth', 0.10, 305, 0.78);
    },

    trainClack(vol = 0.08) {
      noise(0.06, 420, vol, 1.2);
      noise(0.05, 360, vol * 0.8, 1.4);
    },

    wrench() {
      tone(520, 0.07, 'square', 0.10, 740, 0);
      tone(840, 0.12, 'triangle', 0.12, null, 0.08);
    },

    heroZap(freqStart = 880, freqEnd = 220, dur = 0.22) {
      tone(freqStart, dur, 'sawtooth', 0.16, freqEnd, 0);
      noise(dur * 0.65, 1600, 0.12, 1.1);
    },
    webZip() {
      noise(0.14, 2400, 0.18, 2.2);
      tone(620, 0.18, 'triangle', 0.12, 1480, 0.02);
    },
    shieldHit() {
      tone(920, 0.12, 'sine', 0.18, 520, 0);
      tone(1380, 0.18, 'triangle', 0.11, 880, 0.01);
    },
    portal() {
      noise(0.32, 920, 0.14, 0.9);
      tone(220, 0.30, 'sine', 0.16, 660, 0);
      tone(330, 0.26, 'triangle', 0.09, 990, 0.06);
    },
    heroSmash() {
      noise(0.45, 240, 0.44, 0.6, 'lowpass');
      tone(120, 0.36, 'sawtooth', 0.28, 30, 0);
    },

    _engOn: false,
    _lastSkid: -1,
    updateEngine(driving, speed, throttle, isAuto = false) {
      if (muted || !ctx || ctx.state !== 'running') return;
      if (!driving && !this._engOn) return;
      if (driving && !engineOsc) {
        engineOsc = ctx.createOscillator();
        engineOsc2 = ctx.createOscillator();
        engineFilter = ctx.createBiquadFilter();
        engineGain = ctx.createGain();
        engineOsc.type = 'sawtooth';
        engineOsc2.type = 'triangle';
        engineOsc.frequency.value = 48;
        engineOsc2.frequency.value = 96;
        engineFilter.type = 'lowpass';
        engineFilter.frequency.value = 210;
        engineGain.gain.value = 0;
        engineOsc.connect(engineFilter);
        engineOsc2.connect(engineFilter);
        engineFilter.connect(engineGain);
        engineGain.connect(master);
        engineOsc.start();
        engineOsc2.start();
      }
      if (!engineOsc) return;
      const t = ctx.currentTime;
      if (!driving) {
        this._engOn = false;
        engineGain.gain.cancelScheduledValues(t);
        engineGain.gain.setTargetAtTime(0, t, 0.06);
        return;
      }
      this._engOn = true;
      const absV = Math.abs(speed);
      const base = isAuto ? 62 : 44;
      // Simulated 3-speed transmission pitch drop for realism
      const gearPitch = absV < 9 ? absV * 4.2 : absV < 20 ? 22 + (absV - 9) * 3.1 : 38 + (absV - 20) * 2.4;
      const f = base + gearPitch + (throttle ? 10 : 0);
      engineOsc.frequency.setTargetAtTime(f, t, 0.06);
      engineOsc2.frequency.setTargetAtTime(f * 2.02, t, 0.06);
      engineFilter.frequency.setTargetAtTime(170 + absV * 24 + (throttle ? 90 : 0), t, 0.06);
      engineGain.gain.setTargetAtTime(0.055 + Math.min(0.08, absV * 0.003), t, 0.07);
    },

    updateSkid(amount) {
      try {
        if (muted || !ctx || ctx.state !== 'running' || !noiseBuf) return;
        const a = Number.isFinite(amount) ? Math.max(0, Math.min(1, amount)) : 0;
        if (Math.abs(a - this._lastSkid) < 0.02 && !(a === 0 && this._lastSkid !== 0)) return;
        this._lastSkid = a;
        if (a > 0.05 && !skidSrc) {
          skidSrc = ctx.createBufferSource();
          skidSrc.buffer = noiseBuf;
          skidSrc.loop = true;
          const flt = ctx.createBiquadFilter();
          flt.type = 'bandpass';
          flt.frequency.value = 1750;
          flt.Q.value = 4.2;
          skidGain = ctx.createGain();
          skidGain.gain.value = 0;
          skidSrc.connect(flt);
          flt.connect(skidGain);
          skidGain.connect(master);
          skidSrc.start();
        }
        if (!skidGain) return;
        const t = ctx.currentTime;
        if (a === 0) skidGain.gain.cancelScheduledValues(t);
        skidGain.gain.setTargetAtTime(a * 0.11, t, 0.05);
      } catch (_) {}
    },

    updateRain(intensity) {
      if (muted || !ctx || ctx.state !== 'running' || !noiseBuf) return;
      if (intensity > 0.05 && !rainSrc) {
        rainSrc = ctx.createBufferSource();
        rainSrc.buffer = noiseBuf;
        rainSrc.loop = true;
        const flt = ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = 2600;
        rainGain = ctx.createGain();
        rainGain.gain.value = 0;
        rainSrc.connect(flt);
        flt.connect(rainGain);
        rainGain.connect(master);
        rainSrc.start();
      }
      if (!rainGain) return;
      rainGain.gain.setTargetAtTime(Math.max(0, Math.min(0.18, intensity * 0.16)), ctx.currentTime, 0.25);
    },

    updateSiren(active, now, proximity = 1) {
      if (muted || !ctx || ctx.state !== 'running') return;
      if (active && !sirenOsc) {
        sirenOsc = ctx.createOscillator();
        sirenGain = ctx.createGain();
        sirenOsc.type = 'triangle';
        sirenOsc.frequency.value = 640;
        sirenGain.gain.value = 0;
        sirenOsc.connect(sirenGain);
        sirenGain.connect(master);
        sirenOsc.start();
      }
      if (!sirenOsc) return;
      const t = ctx.currentTime;
      if (!active) {
        sirenGain.gain.setTargetAtTime(0, t, 0.08);
        return;
      }
      const wail = 640 + Math.sin(now * 6.5) * 230;
      sirenOsc.frequency.setTargetAtTime(wail, t, 0.04);
      sirenGain.gain.setTargetAtTime(0.055 * proximity, t, 0.08);
    },

    // --- Synthesized GTA SA Style Radio Stations (100% offline Web Audio!) ---
    _radioStation: 0,
    _radioStep: 0,
    _radioAcc: 0,
    setRadio(stationIdx) {
      this._radioStation = stationIdx;
      this._radioStep = 0;
      this._radioAcc = 0;
    },
    tickRadio(dt) {
      if (muted || this._radioStation <= 0 || !ctx || ctx.state !== 'running') return;
      const bpm = this._radioStation === 1 ? 104 : this._radioStation === 2 ? 116 : 82;
      const stepDur = 60 / bpm / 2;
      this._radioAcc += dt;
      if (this._radioAcc < stepDur) return;
      this._radioAcc -= stepDur;
      const s = this._radioStep++ % 8;
      if (this._radioStation === 1) {
        // Dhool Beat (Indian Dhol-inspired groove + sitar-ish pluck)
        if (s === 0 || s === 3 || s === 6) tone(110, 0.14, 'triangle', 0.12, 58);
        if (s === 2 || s === 4) noise(0.08, 1200, 0.06, 1.2);
        const notes = [293.66, 0, 349.23, 392.0, 440.0, 0, 392.0, 329.63];
        if (notes[s] > 0) tone(notes[s], 0.18, 'sawtooth', 0.032, notes[s] * 0.995);
      } else if (this._radioStation === 2) {
        // Marine Synth (retro Sunset synthwave)
        if (s % 2 === 0) tone(73.42, 0.12, 'sawtooth', 0.05, 55);
        const bass = [146.83, 146.83, 174.61, 174.61, 130.81, 130.81, 164.81, 196.0];
        tone(bass[s], 0.16, 'square', 0.025);
        if (s === 0 || s === 4) tone(bass[s] * 2, 0.25, 'triangle', 0.035);
      } else {
        // Night Lo-Fi chill chord pulse
        if (s === 0) tone(220, 0.55, 'sine', 0.045);
        if (s === 4) tone(261.63, 0.55, 'sine', 0.04);
        if (s === 2 || s === 6) noise(0.04, 2400, 0.028, 1.0);
      }
    }
  };

  global.GaonAudio = DhoolAudio;
})(window);