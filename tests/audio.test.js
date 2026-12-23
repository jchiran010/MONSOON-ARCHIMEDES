'use strict';

const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadAudioModule() {
  const sandbox = { console, Math, setInterval, clearInterval };
  sandbox.window = sandbox;
  const code = fs.readFileSync(path.join(__dirname, '..', 'js', 'audio.js'), 'utf8');
  vm.runInNewContext(code, sandbox, { filename: 'js/audio.js' });
  return sandbox.MA.audio;
}

const audio = loadAudioModule();

// Safe graceful degradation when Web AudioContext is absent (e.g. Node CI)
audio.init();
assert.strictEqual(audio.enabled, true);

const toggled = audio.toggle();
assert.strictEqual(toggled, false);
assert.strictEqual(audio.toggle(), true);

// Exercise all G0751 sound methods without throwing
audio.setGameplayState(true, 1.2);
audio.updateTelemetry(0.6, true);
audio.playLift(true);
audio.playLift(false);
audio.playReversal();
audio.playCisternFill();
audio.playSplash(0.8);
audio.playImpact(0.7);
audio.playVictory();
audio.playGameOver();
audio.dispose();

console.log('audio.test.js passed (G0751 SoundEngine safe execution OK)');
