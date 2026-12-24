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

// 1. 5 distinct playable stages
assert.strictEqual(levels.ALL.length, 5, 'Game requires 5 distinct playable levels');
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

// 3. Stage 2 validation (Multi-Node Reversal Stage)
const s2Summary = levels.getLevelSummary(2);
assert.strictEqual(s2Summary.id, 2);
assert.strictEqual(s2Summary.code, 'STAGE 2');
assert.strictEqual(s2Summary.name, 'SURGING TERRACE SLUICES');
assert.strictEqual(s2Summary.pumpCount, 4);
assert.strictEqual(s2Summary.conveyorCount, 3);
assert.strictEqual(s2Summary.cisternCount, 2);
assert.strictEqual(s2Summary.totalCapacity, 6);
assert.strictEqual(s2Summary.runoffHazardCount, 3);

// 4. Stage 3 validation (Cascade Reservoir Sluices)
const s3Summary = levels.getLevelSummary(3);
assert.strictEqual(s3Summary.id, 3);
assert.strictEqual(s3Summary.code, 'STAGE 3');
assert.strictEqual(s3Summary.name, 'CASCADE RESERVOIR SLUICES');
assert.strictEqual(s3Summary.pumpCount, 3);
assert.strictEqual(s3Summary.conveyorCount, 3);
assert.strictEqual(s3Summary.cisternCount, 1);
assert.strictEqual(s3Summary.totalCapacity, 5);
assert.strictEqual(s3Summary.runoffHazardCount, 2);
assert.strictEqual(levels.getLevelConfig(3).terraces.length, 3);

// 5. Stage 4 validation (Crossflow Aqueduct Sluices)
const s4Summary = levels.getLevelSummary(4);
assert.strictEqual(s4Summary.id, 4);
assert.strictEqual(s4Summary.code, 'STAGE 4');
assert.strictEqual(s4Summary.name, 'CROSSFLOW AQUEDUCT SLUICES');
assert.strictEqual(s4Summary.pumpCount, 6);
assert.strictEqual(s4Summary.conveyorCount, 4);
assert.strictEqual(s4Summary.cisternCount, 2);
assert.strictEqual(s4Summary.totalCapacity, 8);
assert.strictEqual(s4Summary.runoffHazardCount, 3);
assert.strictEqual(levels.getLevelConfig(4).feeders.length, 2);

// 6. Stage 5 validation (Cyclone Summit Sluices)
const s5Summary = levels.getLevelSummary(5);
assert.strictEqual(s5Summary.id, 5);
assert.strictEqual(s5Summary.code, 'STAGE 5');
assert.strictEqual(s5Summary.name, 'CYCLONE SUMMIT SLUICES');
assert.strictEqual(s5Summary.pumpCount, 7);
assert.strictEqual(s5Summary.conveyorCount, 5);
assert.strictEqual(s5Summary.cisternCount, 3);
assert.strictEqual(s5Summary.totalCapacity, 9);
assert.strictEqual(s5Summary.runoffHazardCount, 4);

// 7. Every pump across all 5 stages must declare valid adjacentConveyors
for (const cfg of levels.ALL) {
  const convIds = new Set(cfg.conveyors.map((c) => c.id));
  for (const pump of cfg.pumps) {
    assert.ok(
      Array.isArray(pump.adjacentConveyors) && pump.adjacentConveyors.length >= 1,
      `Stage ${cfg.id} pump ${pump.id} must declare adjacentConveyors`
    );
    for (const cid of pump.adjacentConveyors) {
      assert.ok(convIds.has(cid), `Stage ${cfg.id} pump ${pump.id} references unknown conveyor ${cid}`);
    }
  }
}

console.log('levels.test.js passed (5-stage validation OK)');
