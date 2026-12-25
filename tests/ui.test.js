'use strict';

const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function makeMockElement(id) {
  const classes = new Set();
  return {
    id,
    textContent: '',
    style: {},
    attributes: {},
    classList: {
      add(c) {
        classes.add(c);
      },
      remove(c) {
        classes.delete(c);
      },
      toggle(c, force) {
        if (force === undefined) {
          if (classes.has(c)) classes.delete(c);
          else classes.add(c);
        } else if (force) {
          classes.add(c);
        } else {
          classes.delete(c);
        }
      },
      contains(c) {
        return classes.has(c);
      }
    },
    setAttribute(k, v) {
      this.attributes[k] = String(v);
    }
  };
}

// 1. Validate index.html contains required G0751 UI IDs and strictly 2 level cards
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const requiredIds = [
  'game-canvas',
  'hud-overlay',
  'hud-level-code',
  'hud-level-name',
  'hud-cisterns-text',
  'hud-reversal-pill',
  'hud-activation-text',
  'hud-hull-bar',
  'hud-hull-text',
  'hud-overflow-bar',
  'hud-overflow-text',
  'hud-rpm-text',
  'hud-timer-text',
  'hud-score-text',
  'hud-banner',
  'hud-banner-text',
  'btn-demo',
  'btn-record',
  'btn-audio',
  'btn-restart',
  'btn-pause',
  'btn-drive-left',
  'btn-drive-right',
  'btn-climb-up',
  'btn-climb-down',
  'btn-rotate-ccw',
  'btn-rotate-cw',
  'screen-menu',
  'screen-levels',
  'screen-instructions',
  'screen-pause',
  'screen-complete',
  'screen-gameover',
  'screen-victory'
];

for (const id of requiredIds) {
  assert.ok(html.includes(`id="${id}"`), `Missing element id="${id}" in index.html`);
}

const levelCardMatches = html.match(/class="level-card"/g) || [];
assert.strictEqual(levelCardMatches.length, 5, 'Stage Select should render 5 stages');

// 2. Validate MA.UIManager telemetry & reversal countdown highlight
const elements = {};
for (const id of requiredIds.concat([
  'complete-title',
  'complete-summary',
  'complete-time',
  'complete-reversals',
  'complete-score',
  'btn-next-level',
  'gameover-reason',
  'gameover-parcels',
  'gameover-activations',
  'gameover-score',
  'victory-score',
  'victory-reversals',
  'victory-time'
])) {
  elements[id] = makeMockElement(id);
}

const mockDoc = {
  getElementById(id) {
    return elements[id] || null;
  }
};

const sandbox = { console, document: mockDoc };
sandbox.window = sandbox;
const uiCode = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui.js'), 'utf8');
vm.runInNewContext(uiCode, sandbox, { filename: 'js/ui.js' });

const ui = new sandbox.MA.UIManager(mockDoc);
assert.strictEqual(sandbox.MA.formatTime(125), '02:05');

ui.showScreen('playing');
assert.strictEqual(elements['hud-overlay'].classList.contains('hidden'), false);
assert.strictEqual(elements['screen-menu'].classList.contains('hidden'), true);

ui.updateHud(
  { code: 'STAGE 2', name: 'SURGING TERRACE SLUICES' },
  {
    elapsed: 64,
    score: 1450,
    activationCount: 2,
    runoffOverflowPct: 75,
    vehicle: { hullIntegrity: 50, spinRpm: 85 },
    cisterns: [
      { filled: 3, capacity: 3 },
      { filled: 1, capacity: 3 }
    ]
  }
);

assert.strictEqual(elements['hud-cisterns-text'].textContent, '4 / 6');
assert.strictEqual(elements['hud-activation-text'].textContent, '#2 · NEXT REVERSES!');
assert.strictEqual(elements['hud-reversal-pill'].classList.contains('warning-next'), true);
assert.strictEqual(elements['hud-hull-text'].textContent, '50%');
assert.strictEqual(elements['hud-overflow-text'].textContent, '75%');
assert.strictEqual(elements['hud-overflow-bar'].classList.contains('critical'), true);
assert.strictEqual(elements['hud-rpm-text'].textContent, '85 RPM');
assert.strictEqual(elements['hud-timer-text'].textContent, '01:04');
assert.strictEqual(elements['hud-score-text'].textContent, '1450');

ui.showComplete(
  { id: 3, code: 'STAGE 3', name: 'CASCADE RESERVOIR SLUICES' },
  { elapsed: 75, reversalsTriggered: 2, score: 1800 }
);
assert.strictEqual(elements['complete-title'].textContent, 'STAGE 3 COMPLETE');
assert.strictEqual(elements['btn-next-level'].textContent, 'Proceed to Stage 4');

ui.setDemoActive(true);
assert.strictEqual(elements['btn-demo'].classList.contains('active'), true);
ui.setRecordingActive(true);
assert.strictEqual(elements['btn-record'].classList.contains('recording'), true);

console.log('ui.test.js passed (G0751 HUD & 5-stage UI OK)');