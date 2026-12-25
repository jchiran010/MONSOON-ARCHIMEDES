/* js/ui.js — Screen navigation and G0751 HUD telemetry updates */
(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  class UIManager {
    constructor(doc) {
      this.doc = doc || global.document;
      this.screens = {
        menu: this.doc.getElementById('screen-menu'),
        levels: this.doc.getElementById('screen-levels'),
        instructions: this.doc.getElementById('screen-instructions'),
        pause: this.doc.getElementById('screen-pause'),
        complete: this.doc.getElementById('screen-complete'),
        gameover: this.doc.getElementById('screen-gameover'),
        victory: this.doc.getElementById('screen-victory')
      };

      this.hud = this.doc.getElementById('hud-overlay');
      this.levelCode = this.doc.getElementById('hud-level-code');
      this.levelName = this.doc.getElementById('hud-level-name');
      this.cisternsText = this.doc.getElementById('hud-cisterns-text');
      this.reversalPill = this.doc.getElementById('hud-reversal-pill');
      this.activationText = this.doc.getElementById('hud-activation-text');
      this.hullBar = this.doc.getElementById('hud-hull-bar');
      this.hullText = this.doc.getElementById('hud-hull-text');
      this.overflowBar = this.doc.getElementById('hud-overflow-bar');
      this.overflowText = this.doc.getElementById('hud-overflow-text');
      this.rpmText = this.doc.getElementById('hud-rpm-text');
      this.timerText = this.doc.getElementById('hud-timer-text');
      this.scoreText = this.doc.getElementById('hud-score-text');
      this.banner = this.doc.getElementById('hud-banner');
      this.bannerText = this.doc.getElementById('hud-banner-text');
      this.audioBtn = this.doc.getElementById('btn-audio');
      this.demoBtn = this.doc.getElementById('btn-demo');
      this.recordBtn = this.doc.getElementById('btn-record');
    }

    showScreen(name) {
      Object.keys(this.screens).forEach((key) => {
        const el = this.screens[key];
        if (el) {
          el.classList.toggle('hidden', key !== name);
        }
      });

      const showHud = name === 'playing' || name === 'pause';
      if (this.hud) {
        this.hud.classList.toggle('hidden', !showHud);
      }
    }

    setAudioIcon(enabled) {
      if (!this.audioBtn) return;
      this.audioBtn.textContent = enabled ? '🔊' : '🔇';
      this.audioBtn.setAttribute('aria-pressed', String(enabled));
    }

    setDemoActive(active) {
      if (!this.demoBtn) return;
      this.demoBtn.classList.toggle('active', Boolean(active));
      this.demoBtn.setAttribute('aria-pressed', String(Boolean(active)));
    }

    setRecordingActive(recording) {
      if (!this.recordBtn) return;
      this.recordBtn.classList.toggle('recording', Boolean(recording));
      this.recordBtn.setAttribute('aria-pressed', String(Boolean(recording)));
    }

    setLevelInfo(level) {
      if (!level) return;
      if (this.levelCode) this.levelCode.textContent = level.code;
      if (this.levelName) this.levelName.textContent = level.name;
    }

    setBanner(message, tone) {
      if (!this.banner || !this.bannerText || !message) return;
      this.bannerText.textContent = message;
      this.banner.classList.remove('reversal', 'danger');
      if (tone === 'reversal' || tone === 'danger') {
        this.banner.classList.add(tone);
      }
    }

    updateHud(level, state) {
      if (!level || !state) return;
      const v = state.vehicle;

      const totalFilled = state.cisterns.reduce((sum, c) => sum + c.filled, 0);
      const totalCapacity = state.cisterns.reduce((sum, c) => sum + c.capacity, 0);
      if (this.cisternsText) {
        this.cisternsText.textContent = `${totalFilled} / ${totalCapacity}`;
      }

      const acts = state.activationCount || 0;
      const mod = acts % 3;
      const rem = 3 - mod;
      if (this.activationText) {
        this.activationText.textContent =
          mod === 2 ? `#${acts} · NEXT REVERSES!` : `#${acts} · REV IN ${rem}`;
      }
      if (this.reversalPill) {
        this.reversalPill.classList.toggle('warning-next', mod === 2);
      }

      const hull = Math.round(v.hullIntegrity);
      if (this.hullBar) {
        this.hullBar.style.width = `${hull}%`;
        this.hullBar.classList.toggle('low', hull < 35);
      }
      if (this.hullText) {
        this.hullText.textContent = `${hull}%`;
      }

      const overflow = Math.round(state.runoffOverflowPct || 0);
      if (this.overflowBar) {
        this.overflowBar.style.width = `${overflow}%`;
        this.overflowBar.classList.toggle('critical', overflow >= 70);
      }
      if (this.overflowText) {
        this.overflowText.textContent = `${overflow}%`;
      }

      if (this.rpmText) {
        this.rpmText.textContent = `${Math.round(v.spinRpm || 0)} RPM`;
      }
      if (this.timerText) {
        this.timerText.textContent = formatTime(state.elapsed);
      }
      if (this.scoreText) {
        this.scoreText.textContent = `${Math.round(state.score)}`;
      }
    }

    showComplete(level, state) {
      this.showScreen('complete');
      const titleEl = this.doc.getElementById('complete-title');
      const summaryEl = this.doc.getElementById('complete-summary');
      const timeEl = this.doc.getElementById('complete-time');
      const revEl = this.doc.getElementById('complete-reversals');
      const scoreEl = this.doc.getElementById('complete-score');

      if (titleEl) titleEl.textContent = `${level.code} COMPLETE`;
      if (summaryEl) {
        summaryEl.textContent = `All upper cisterns filled cleanly across ${level.name.toLowerCase()}.`;
      }
      if (timeEl) timeEl.textContent = formatTime(state.elapsed);
      if (revEl) revEl.textContent = String(state.reversalsTriggered || 0);
      if (scoreEl) scoreEl.textContent = String(Math.round(state.score));

      const nextBtn = this.doc.getElementById('btn-next-level');
      if (nextBtn) {
        nextBtn.textContent = `Proceed to Stage ${level.id + 1}`;
      }
    }

    showGameOver(reason, state) {
      this.showScreen('gameover');
      const reasonEl = this.doc.getElementById('gameover-reason');
      const parcelsEl = this.doc.getElementById('gameover-parcels');
      const actsEl = this.doc.getElementById('gameover-activations');
      const scoreEl = this.doc.getElementById('gameover-score');

      if (reasonEl) reasonEl.textContent = reason;
      if (parcelsEl) parcelsEl.textContent = String(state.parcelsLifted || 0);
      if (actsEl) actsEl.textContent = String(state.activationCount || 0);
      if (scoreEl) scoreEl.textContent = String(Math.round(state.score || 0));
    }

    showVictory(totalScore, state) {
      this.showScreen('victory');
      const scoreEl = this.doc.getElementById('victory-score');
      const revEl = this.doc.getElementById('victory-reversals');
      const timeEl = this.doc.getElementById('victory-time');

      if (scoreEl) scoreEl.textContent = String(Math.round(totalScore));
      if (revEl) revEl.textContent = String(state.reversalsTriggered || 0);
      if (timeEl) timeEl.textContent = formatTime(state.elapsed);
    }
  }

  MA.UIManager = UIManager;
  MA.formatTime = formatTime;
})(window);