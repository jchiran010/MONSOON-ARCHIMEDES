'use strict';

const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadLevelsModule() {
  const sandbox = { console };
  sandbox.window = sandbox;
  const code = fs.readFileSync(path.join(__dirname, '..', 'js', 'levels.js'), 'utf8');
  vm.runInNewContext(code, sandbox, { filename: 'js/levels.js' });
  return sandbox.MA.levels;
}

const levels = loadLevelsModule();

// 1. Exactly 2 distinct playable levels per G0751 12-Hour Scope
assert.strictEqual(levels.ALL.length, 2, 'G0751 requires strictly 2 playable levels');
assert.strictEqual(levels.LOGICAL_WIDTH, 1280, 'Logical canvas width should be 1280');
assert.strictEqual(levels.LOGICAL_HEIGHT, 720, 'Logical canvas height should be 720');

// 2. Stage 1 validation (Guided Starter Stage)
const s1Summary = levels.getLevelSummary(1);
assert.strictEqual(s1Summary.id, 1);
assert.strictEqual(s1Summary.code, 'STAGE 1');
assert.strictEqual(s1Summary.name, 'CALM PADDY SLUICES');
assert.strictEqual(s1Summary.pumpCount, 2);
assert.strictEqual(s1Summary.conveyorCount, 2);
assert.strictEqual(s1Summary.cisternCount, 1);
assert.strictEqual(s1Summary.totalCapacity, 4);

const s1Runtime = levels.buildRuntimeLevel(1);
assert.strictEqual(s1Runtime.initialParcels.length, 1);
assert.strictEqual(s1Runtime.cisterns[0].filled, 0);
assert.strictEqual(s1Runtime.runoffZones[0].mode, 'staticPool');

// 3. Stage 2 validation (Advanced Multi-Node Stage)
const s2Summary = levels.getLevelSummary(2);
assert.strictEqual(s2Summary.id, 2);
assert.strictEqual(s2Summary.code, 'STAGE 2');
assert.strictEqual(s2Summary.name, 'SURGING TERRACE SLUICES');
assert.strictEqual(s2Summary.pumpCount, 4);
assert.strictEqual(s2Summary.conveyorCount, 3);
assert.strictEqual(s2Summary.cisternCount, 2);
assert.strictEqual(s2Summary.totalCapacity, 6);
assert.strictEqual(s2Summary.runoffHazardCount, 3);

const s2Runtime = levels.buildRuntimeLevel(2);
assert.strictEqual(s2Runtime.initialParcels.length, 2);
assert.ok(
  s2Runtime.runoffZones.every((r) => r.mode === 'surge'),
  'All Stage 2 runoff zones should actively surge'
);

// 4. Every pump must define adjacentConveyors for the every-3rd-activation reversal rule
for (const cfg of levels.ALL) {
  for (const pump of cfg.pumps) {
    assert.ok(
      Array.isArray(pump.adjacentConveyors) && pump.adjacentConveyors.length >= 1,
      `Pump ${pump.id} must declare adjacentConveyors`
    );
  }
}

console.log('levels.test.js passed (G0751 2-stage validation OK)');
