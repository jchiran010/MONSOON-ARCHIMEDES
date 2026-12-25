/* js/main.js — Main single-screen game loop, keyboard/mouse input, and 5-stage flow for G0751 */
(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  class MonsoonGameApp {
    constructor(doc) {
      this.doc = doc || global.document;
      this.canvas = this.doc.getElementById('game-canvas');
      this.renderer = new MA.GameRenderer(this.canvas);
      this.ui = new MA.UIManager(this.doc);

      this.mode = 'menu'; // menu | levels | instructions | playing | pause | complete | gameover | victory
      this.currentLevelId = 1;
      this.totalCampaignScore = 0;
      this.demoMode = false;
      this.recorder = MA.walkthrough
        ? new MA.walkthrough.CanvasVideoRecorder(this.canvas, this.doc)
        : null;

      this.level = MA.levels.buildRuntimeLevel(1);
      this.state = this._createInitialState(this.level);

      this.input = {
        left: false,
        right: false,
        up: false,
        down: false,
        rotate: false,
        rotateCW: false,
        rotateCCW: false,
        mouseRotate: false,
        wheelRotateTimer: 0
      };

      this._lastTs = 0;
      this._rafId = null;

      this._bindButtons();
      this._bindKeyboard();
      this._bindCanvasPointer();
      this._bindResize();

      this.ui.showScreen('menu');
      this.ui.setAudioIcon(MA.audio ? MA.audio.enabled : true);
    }

    _createInitialState(level) {
      return {
        time: 0,
        elapsed: 0,
        paused: false,
        vehicle: MA.physics.createVehicle(level.startX, level.startY),
        conveyors: level.conveyors.map((c) => ({ ...c })),
        pumps: level.pumps.map((p) => ({ ...p })),
        cisterns: level.cisterns.map((c) => ({ ...c })),
        runoffZones: level.runoffZones.map((r) => ({ ...r })),
        parcels: level.initialParcels.map((p) => ({ ...p })),
        particles: [],
        activationCount: 0,
        reversalsTriggered: 0,
        parcelsLifted: 0,
        runoffOverflowPct: 0,
        spawnTimer: 1.5,
        feederIndex: 0,
        nextParcelId: 20,
        score: 0,
        lastEvent: null
      };
    }

    startLevel(levelId, options) {
      if (MA.audio) MA.audio.init();
      const cfg = MA.levels.getLevelConfig(Number(levelId) || 1);
      this.currentLevelId = cfg.id;
      if (this.currentLevelId === 1) {
        this.totalCampaignScore = 0;
      }

      if (this.recorder && this.recorder.recording) {
        this.recorder.stop();
        this.ui.setRecordingActive(false);
      }

      this.level = MA.levels.buildRuntimeLevel(this.currentLevelId);
      this.state = this._createInitialState(this.level);
      this._clearInputs();
      this.demoMode = Boolean(options && options.demo);
      this.ui.setDemoActive(this.demoMode);

      this.mode = 'playing';
      this.ui.setLevelInfo(this.level.config);
      this.ui.showScreen('playing');

      if (this.demoMode) {
        this.ui.setBanner(
          `SINGLE-STRETCH WALKTHROUGH: ${this.level.config.code} auto-pilot running (click 🎬 or press any key to take control).`
        );
      } else {
        const startTip = this.level.config.tips.find((t) => t.trigger === 'start');
        if (startTip) {
          this.level.triggeredTips.add('start');
          this.ui.setBanner(startTip.text);
        }
      }

      this.ui.updateHud(this.level.config, this.state);
      if (MA.audio) MA.audio.setGameplayState(true, this.level.config.rainIntensity);
    }

    _clearInputs() {
      this.input.left = false;
      this.input.right = false;
      this.input.up = false;
      this.input.down = false;
      this.input.rotate = false;
      this.input.rotateCW = false;
      this.input.rotateCCW = false;
      this.input.mouseRotate = false;
      this.input.wheelRotateTimer = 0;
    }

    togglePause() {
      if (this.mode === 'playing') {
        this.mode = 'pause';
        this.state.paused = true;
        this._clearInputs();
        this.ui.showScreen('pause');
        if (MA.audio) MA.audio.setGameplayState(false, this.level.config.rainIntensity);
      } else if (this.mode === 'pause') {
        this.mode = 'playing';
        this.state.paused = false;
        this.ui.showScreen('playing');
        if (MA.audio) MA.audio.setGameplayState(true, this.level.config.rainIntensity);
      }
    }

    restartCurrentLevel() {
      this.startLevel(this.currentLevelId);
    }

    _bindButtons() {
      const bindClick = (id, fn) => {
        const el = this.doc.getElementById(id);
        if (el) el.addEventListener('click', fn);
      };

      bindClick('btn-start', () => this.startLevel(1));
      bindClick('btn-levels', () => {
        this.mode = 'levels';
        this.ui.showScreen('levels');
      });
      bindClick('btn-instructions', () => {
        this.mode = 'instructions';
        this.ui.showScreen('instructions');
      });
      bindClick('btn-levels-back', () => {
        this.mode = 'menu';
        this.ui.showScreen('menu');
      });
      bindClick('btn-instructions-back', () => {
        this.mode = 'menu';
        this.ui.showScreen('menu');
      });

      const stageButtons = this.doc.querySelectorAll('.level-launch');
      stageButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const lvl = Number(btn.getAttribute('data-level')) || 1;
          this.startLevel(lvl);
        });
      });

      const demoButtons = this.doc.querySelectorAll('.level-demo');
      demoButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const lvl = Number(btn.getAttribute('data-level')) || 1;
          this.startLevel(lvl, { demo: true });
        });
      });

      bindClick('btn-demo', () => {
        if (this.mode !== 'playing') return;
        this.demoMode = !this.demoMode;
        this.ui.setDemoActive(this.demoMode);
        this.ui.setBanner(
          this.demoMode
            ? `SINGLE-STRETCH WALKTHROUGH: ${this.level.config.code} auto-pilot enabled.`
            : 'Manual control resumed.'
        );
      });

      bindClick('btn-record', () => {
        if (!this.recorder || !this.recorder.isSupported()) {
          this.ui.setBanner('Video recording requires a modern desktop browser supporting MediaRecorder.');
          return;
        }
        if (this.recorder.recording) {
          this.recorder.stop();
          this.ui.setRecordingActive(false);
          this.ui.setBanner('Walkthrough video saved (.webm download triggered).');
        } else {
          this.recorder.start(this.currentLevelId);
          this.ui.setRecordingActive(true);
          this.ui.setBanner(`Recording ${this.level.config.code} canvas video (.webm)... finish or click ⏺ to save.`);
        }
      });

      bindClick('btn-pause', () => this.togglePause());
      bindClick('btn-resume', () => this.togglePause());
      bindClick('btn-restart', () => this.restartCurrentLevel());
      bindClick('btn-pause-restart', () => this.restartCurrentLevel());
      bindClick('btn-retry', () => this.restartCurrentLevel());
      bindClick('btn-complete-replay', () => this.restartCurrentLevel());
      bindClick('btn-victory-replay', () => this.startLevel(1));

      bindClick('btn-next-level', () => this.startLevel(this.currentLevelId + 1));

      const toMenu = () => {
        this.mode = 'menu';
        this._clearInputs();
        this.ui.showScreen('menu');
        if (MA.audio) MA.audio.setGameplayState(false, 0.5);
      };

      bindClick('btn-pause-menu', toMenu);
      bindClick('btn-complete-menu', toMenu);
      bindClick('btn-gameover-menu', toMenu);
      bindClick('btn-victory-menu', toMenu);

      bindClick('btn-audio', () => {
        if (MA.audio) {
          const enabled = MA.audio.toggle();
          this.ui.setAudioIcon(enabled);
        }
      });

      // Bind on-screen hold controls for mouse & touch accessibility
      const bindHold = (id, key) => {
        const el = this.doc.getElementById(id);
        if (!el) return;
        const down = (e) => {
          e.preventDefault();
          this.input[key] = true;
          el.classList.add('pressed');
        };
        const up = () => {
          this.input[key] = false;
          el.classList.remove('pressed');
        };
        el.addEventListener('pointerdown', down);
        el.addEventListener('pointerup', up);
        el.addEventListener('pointerleave', up);
        el.addEventListener('pointercancel', up);
      };

      bindHold('btn-drive-left', 'left');
      bindHold('btn-drive-right', 'right');
      bindHold('btn-climb-up', 'up');
      bindHold('btn-climb-down', 'down');
      bindHold('btn-rotate-ccw', 'rotateCCW');
      bindHold('btn-rotate-cw', 'rotateCW');
    }

    _bindKeyboard() {
      const onKeyDown = (e) => {
        if (e.repeat && (e.code === 'KeyP' || e.code === 'Escape' || e.code === 'KeyR' || e.code === 'KeyM')) {
          return;
        }

        if (e.code === 'KeyM') {
          if (MA.audio) {
            const enabled = MA.audio.toggle();
            this.ui.setAudioIcon(enabled);
          }
          return;
        }

        if (e.code === 'KeyR' && (this.mode === 'playing' || this.mode === 'pause' || this.mode === 'gameover' || this.mode === 'complete')) {
          e.preventDefault();
          this.restartCurrentLevel();
          return;
        }

        if (e.code === 'KeyP' || e.code === 'Escape') {
          if (this.mode === 'playing' || this.mode === 'pause') {
            e.preventDefault();
            this.togglePause();
          }
          return;
        }

        if (e.code === 'Enter') {
          if (this.mode === 'menu') {
            this.startLevel(1);
          } else if (this.mode === 'complete') {
            this.startLevel(this.currentLevelId + 1);
          } else if (this.mode === 'gameover') {
            this.restartCurrentLevel();
          } else if (this.mode === 'victory') {
            this.startLevel(1);
          }
          return;
        }

        if (this.mode !== 'playing') return;

        if (e.code === 'KeyG' && !e.repeat) {
          this.demoMode = !this.demoMode;
          this.ui.setDemoActive(this.demoMode);
          this.ui.setBanner(
            this.demoMode
              ? `SINGLE-STRETCH WALKTHROUGH: ${this.level.config.code} auto-pilot enabled.`
              : 'Manual control resumed.'
          );
          return;
        }

        switch (e.code) {
          case 'ArrowLeft':
          case 'KeyA':
            if (this.demoMode) {
              this.demoMode = false;
              this.ui.setDemoActive(false);
            }
            this.input.left = true;
            break;
          case 'ArrowRight':
          case 'KeyD':
            if (this.demoMode) {
              this.demoMode = false;
              this.ui.setDemoActive(false);
            }
            this.input.right = true;
            break;
          case 'ArrowUp':
          case 'KeyW':
            if (this.demoMode) {
              this.demoMode = false;
              this.ui.setDemoActive(false);
            }
            this.input.up = true;
            break;
          case 'ArrowDown':
          case 'KeyS':
            if (this.demoMode) {
              this.demoMode = false;
              this.ui.setDemoActive(false);
            }
            this.input.down = true;
            break;
          case 'Space':
          case 'KeyE':
            e.preventDefault();
            if (this.demoMode) {
              this.demoMode = false;
              this.ui.setDemoActive(false);
            }
            this.input.rotateCW = true;
            break;
          case 'KeyQ':
            if (this.demoMode) {
              this.demoMode = false;
              this.ui.setDemoActive(false);
            }
            this.input.rotateCCW = true;
            break;
          default:
            break;
        }
      };

      const onKeyUp = (e) => {
        switch (e.code) {
          case 'ArrowLeft':
          case 'KeyA':
            this.input.left = false;
            break;
          case 'ArrowRight':
          case 'KeyD':
            this.input.right = false;
            break;
          case 'ArrowUp':
          case 'KeyW':
            this.input.up = false;
            break;
          case 'ArrowDown':
          case 'KeyS':
            this.input.down = false;
            break;
          case 'Space':
          case 'KeyE':
            this.input.rotateCW = false;
            break;
          case 'KeyQ':
            this.input.rotateCCW = false;
            break;
          default:
            break;
        }
      };

      global.addEventListener('keydown', onKeyDown);
      global.addEventListener('keyup', onKeyUp);
    }

    _bindCanvasPointer() {
      if (!this.canvas) return;

      this.canvas.addEventListener('pointerdown', (e) => {
        if (this.mode !== 'playing') return;
        const pt = this.renderer.clientToLogical(e.clientX, e.clientY);
        const v = this.state.vehicle;

        // If docked at a pump and clicking near the pump or vehicle (or right click), rotate the screw!
        const dockedPump = this.state.pumps.find((p) => p.id === v.dockedPumpId);
        if (
          dockedPump &&
          (e.button === 2 ||
            Math.hypot(pt.x - dockedPump.x, pt.y - (dockedPump.y - 16)) < 68 ||
            Math.hypot(pt.x - v.x, pt.y - (v.y - 16)) < 60)
        ) {
          this.input.mouseRotate = true;
          return;
        }

        // Otherwise click-to-move vehicle toward target coordinate
        v.pointerTarget = { x: pt.x, y: pt.y };
      });

      const stopMouseRotate = () => {
        this.input.mouseRotate = false;
      };
      global.addEventListener('pointerup', stopMouseRotate);
      global.addEventListener('pointercancel', stopMouseRotate);

      this.canvas.addEventListener('contextmenu', (e) => {
        e.preventDefault();
      });

      this.canvas.addEventListener(
        'wheel',
        (e) => {
          if (this.mode !== 'playing') return;
          e.preventDefault();
          if (this.state.vehicle.dockedPumpId) {
            this.input.wheelRotateTimer = 0.24;
          }
        },
        { passive: false }
      );
    }

    _bindResize() {
      global.addEventListener('resize', () => {
        this.renderer.resize();
      });
    }

    step(dt) {
      const safeDt = Math.min(dt || 0, 0.05);
      this.renderer.updateEffects(this.level.config, safeDt);

      if (this.mode !== 'playing') {
        return;
      }

      this.state.time += safeDt;
      this.state.elapsed += safeDt;

      if (this.input.wheelRotateTimer > 0) {
        this.input.wheelRotateTimer = Math.max(0, this.input.wheelRotateTimer - safeDt);
      }

      const combinedInput = this.demoMode && MA.walkthrough
        ? MA.walkthrough.getNextInput(this.level.config, this.state)
        : {
            left: this.input.left,
            right: this.input.right,
            up: this.input.up,
            down: this.input.down,
            rotate: this.input.rotate || this.input.mouseRotate || this.input.wheelRotateTimer > 0,
            rotateCW: this.input.rotateCW,
            rotateCCW: this.input.rotateCCW
          };

      MA.physics.stepVehicle(this.level.config, this.state, combinedInput, safeDt);
      MA.physics.stepParcels(this.level.config, this.state, safeDt);
      MA.physics.stepRunoffZones(this.level.config, this.state, safeDt);

      // Update splash/spray particles
      for (let i = this.state.particles.length - 1; i >= 0; i--) {
        const pt = this.state.particles[i];
        pt.x += pt.vx * safeDt;
        pt.y += pt.vy * safeDt;
        pt.vy += 320 * safeDt;
        pt.life -= safeDt;
        if (pt.life <= 0) {
          this.state.particles.splice(i, 1);
        }
      }

      // Dynamic tips & event banners
      if (this.state.lastEvent) {
        const ev = this.state.lastEvent;
        this.state.lastEvent = null;
        if (ev.kind === 'reversal') {
          this.ui.setBanner(ev.message, 'reversal');
        } else if (ev.kind === 'runoffHit') {
          this.ui.setBanner(ev.message, 'danger');
        } else {
          this.ui.setBanner(ev.message);
        }
      } else if (
        this.state.parcelsLifted >= 1 &&
        !this.level.triggeredTips.has('lifted1')
      ) {
        const tip = this.level.config.tips.find((t) => t.trigger === 'lifted1');
        if (tip) {
          this.level.triggeredTips.add('lifted1');
          this.ui.setBanner(tip.text);
        }
      } else if (
        this.state.reversalsTriggered >= 1 &&
        !this.level.triggeredTips.has('reversal')
      ) {
        const tip = this.level.config.tips.find((t) => t.trigger === 'reversal');
        if (tip) {
          this.level.triggeredTips.add('reversal');
          this.ui.setBanner(tip.text, 'reversal');
        }
      }

      if (MA.audio) {
        const spdRatio = Math.min(1, Math.hypot(this.state.vehicle.vx, this.state.vehicle.vy) / 295);
        const rotating = combinedInput.rotate || combinedInput.rotateCW || combinedInput.rotateCCW;
        MA.audio.updateTelemetry(spdRatio, rotating);
      }

      this.ui.updateHud(this.level.config, this.state);

      // Check Win Condition (all upper cisterns filled)
      if (MA.physics.areAllCisternsFilled(this.state)) {
        if (this.recorder && this.recorder.recording) {
          this.recorder.stop();
          this.ui.setRecordingActive(false);
        }
        this.demoMode = false;
        this.ui.setDemoActive(false);
        const timeBonus = Math.max(0, Math.round((this.level.config.parTimeSec - this.state.elapsed) * 18));
        this.state.score += 500 + timeBonus;
        this.totalCampaignScore += this.state.score;
        if (MA.audio) {
          MA.audio.setGameplayState(false, this.level.config.rainIntensity);
          MA.audio.playVictory();
        }
        if (this.currentLevelId >= MA.levels.ALL.length) {
          this.mode = 'victory';
          this.ui.showVictory(this.totalCampaignScore, this.state);
        } else {
          this.mode = 'complete';
          this.ui.showComplete(this.level.config, this.state);
        }
        return;
      }

      // Check Lose Conditions (runoff hull failure or 100% basin overflow)
      if (this.state.vehicle.hullIntegrity <= 0) {
        this._triggerGameOver('Hull damaged beyond repair by overflowing monsoon runoff.');
      } else if (this.state.runoffOverflowPct >= 100) {
        this._triggerGameOver('Hillside sluice basin overflowed (100% monsoon runoff).');
      }
    }

    _triggerGameOver(reason) {
      this.mode = 'gameover';
      this.demoMode = false;
      this.ui.setDemoActive(false);
      if (this.recorder && this.recorder.recording) {
        this.recorder.stop();
        this.ui.setRecordingActive(false);
      }
      this._clearInputs();
      if (MA.audio) {
        MA.audio.setGameplayState(false, this.level.config.rainIntensity);
        MA.audio.playGameOver();
      }
      this.ui.showGameOver(reason, this.state);
    }

    startLoop() {
      const tick = (ts) => {
        if (!this._lastTs) this._lastTs = ts;
        const dt = (ts - this._lastTs) / 1000;
        this._lastTs = ts;

        this.step(dt);
        this.renderer.render(this.level.config, this.state);

        this._rafId = global.requestAnimationFrame(tick);
      };

      this._rafId = global.requestAnimationFrame(tick);
    }
  }

  MA.MonsoonGameApp = MonsoonGameApp;

  if (global.document && !global.__MA_DISABLE_AUTOSTART__) {
    global.document.addEventListener('DOMContentLoaded', () => {
      const app = new MonsoonGameApp(global.document);
      global.__monsoonApp = app;
      app.startLoop();
    });
  }
})(window);
