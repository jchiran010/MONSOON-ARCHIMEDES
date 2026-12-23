/* js/audio.js — Procedural Web Audio engine for Monsoon Archimedes (G0751) */
(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.initialized = false;
      this.masterGain = null;
      this.rainGain = null;
      this.waterGain = null;
      this.waterFilter = null;
      this.engineOsc = null;
      this.engineGain = null;
      this.musicTimer = null;
      this.musicStep = 0;
      this.isGameplayActive = false;
      this.currentIntensity = 0.6;
    }

    init() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }

      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.ctx = new AudioCtx();
      } catch (_err) {
        return;
      }

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.55 : 0;
      this.masterGain.connect(this.ctx.destination);

      this._setupNoiseLayers();

      // Low rotary tractor / auger drive hum
      this.engineOsc = this.ctx.createOscillator();
      this.engineGain = this.ctx.createGain();
      const engineFilter = this.ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 260;

      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 52;
      this.engineGain.gain.value = 0;

      this.engineOsc.connect(engineFilter);
      engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);
      this.engineOsc.start();

      this._startMusicLoop();
      this.initialized = true;
    }

    _setupNoiseLayers() {
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Steady monsoon rainfall ambience
      const rainSrc = this.ctx.createBufferSource();
      rainSrc.buffer = buffer;
      rainSrc.loop = true;

      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 950;
      rainFilter.Q.value = 0.7;

      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0.08;

      rainSrc.connect(rainFilter);
      rainFilter.connect(this.rainGain);
      this.rainGain.connect(this.masterGain);
      rainSrc.start();

      // Sluice water churn while rotating Archimedes screw-pumps
      const waterSrc = this.ctx.createBufferSource();
      waterSrc.buffer = buffer;
      waterSrc.loop = true;

      this.waterFilter = this.ctx.createBiquadFilter();
      this.waterFilter.type = 'bandpass';
      this.waterFilter.frequency.value = 460;
      this.waterFilter.Q.value = 1.2;

      this.waterGain = this.ctx.createGain();
      this.waterGain.gain.value = 0;

      waterSrc.connect(this.waterFilter);
      this.waterFilter.connect(this.waterGain);
      this.waterGain.connect(this.masterGain);
      waterSrc.start();
    }

    _startMusicLoop() {
      // Gentle pentatonic marimba/flute motif suited to hillside monsoon terraces
      const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
      const pattern = [0, 2, 4, 3, 5, 4, 2, 1];
      const bassNotes = [130.81, 146.83, 164.81, 196.0];

      this.musicTimer = global.setInterval(() => {
        if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;

        if (this.musicStep % 2 === 0 || this.isGameplayActive) {
          const idx = pattern[this.musicStep % pattern.length];
          const noteFreq = scale[idx];
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(noteFreq, now);

          const vol = this.isGameplayActive ? 0.048 : 0.028;
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.exponentialRampToValueAtTime(vol, now + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);

          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.58);
        }

        if (this.musicStep % 2 === 0 && this.isGameplayActive) {
          const bassFreq = bassNotes[(this.musicStep / 2) % bassNotes.length];
          const bOsc = this.ctx.createOscillator();
          const bGain = this.ctx.createGain();
          bOsc.type = 'sine';
          bOsc.frequency.setValueAtTime(bassFreq, now);
          bGain.gain.setValueAtTime(0.001, now);
          bGain.gain.exponentialRampToValueAtTime(0.045, now + 0.05);
          bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
          bOsc.connect(bGain);
          bGain.connect(this.masterGain);
          bOsc.start(now);
          bOsc.stop(now + 0.95);
        }

        this.musicStep++;
      }, 420);
    }

    setEnabled(flag) {
      this.enabled = Boolean(flag);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.enabled ? 0.55 : 0, this.ctx.currentTime, 0.05);
      }
    }

    toggle() {
      this.init();
      this.setEnabled(!this.enabled);
      return this.enabled;
    }

    setGameplayState(active, rainIntensity) {
      this.isGameplayActive = Boolean(active);
      this.currentIntensity = rainIntensity || 0.7;
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      if (this.rainGain) {
        const targetRain = this.isGameplayActive ? 0.09 + 0.07 * this.currentIntensity : 0.07;
        this.rainGain.gain.setTargetAtTime(targetRain, now, 0.25);
      }
      if (!this.isGameplayActive && this.engineGain && this.waterGain) {
        this.engineGain.gain.setTargetAtTime(0, now, 0.08);
        this.waterGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }

    updateTelemetry(speedRatio, isRotating) {
      if (!this.ctx || !this.enabled || !this.isGameplayActive) return;
      const now = this.ctx.currentTime;
      const spd = Math.max(0, Math.min(1, speedRatio || 0));
      const rot = Boolean(isRotating);

      if (this.engineOsc && this.engineGain) {
        const freq = 52 + spd * 55 + (rot ? 42 : 0);
        this.engineOsc.frequency.setTargetAtTime(freq, now, 0.06);
        this.engineGain.gain.setTargetAtTime(0.025 + spd * 0.04 + (rot ? 0.045 : 0), now, 0.08);
      }

      if (this.waterGain && this.waterFilter) {
        const churn = rot ? 0.14 : spd * 0.025;
        this.waterGain.gain.setTargetAtTime(churn, now, 0.08);
        this.waterFilter.frequency.setTargetAtTime(rot ? 640 : 380 + spd * 240, now, 0.08);
      }
    }

    playLift(hasParcel) {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const freqs = hasParcel ? [392.0, 523.25, 659.25] : [220.0, 293.66];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = hasParcel ? 'triangle' : 'sine';
        const t = now + idx * 0.055;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(hasParcel ? 0.11 : 0.06, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.2);
      });
    }

    playReversal() {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const freqs = [659.25, 440.0, 329.63];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        const t = now + idx * 0.07;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.085, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.21);
      });
    }

    playCisternFill() {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.06;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.11, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    }

    playSplash(strength) {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(260 + Math.random() * 90, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.22);

      const vol = Math.min(0.18, 0.05 + (strength || 0.5) * 0.12);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    playImpact(severity) {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.18);
      const vol = Math.min(0.22, 0.06 + (severity || 0.5) * 0.14);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.21);
    }

    playVictory() {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const notes = [392.0, 493.88, 587.33, 783.99];
      notes.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.11;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.14, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.5);
      });
    }

    playGameOver() {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const notes = [329.63, 293.66, 246.94, 196.0];
      notes.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        const t = now + idx * 0.14;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.08, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    }

    dispose() {
      if (this.musicTimer) {
        global.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      if (this.ctx && typeof this.ctx.close === 'function') {
        Promise.resolve(this.ctx.close()).catch(() => {});
      }
      this.ctx = null;
      this.initialized = false;
    }
  }

  MA.audio = new SoundEngine();
})(window);
