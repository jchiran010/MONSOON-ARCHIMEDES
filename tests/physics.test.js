'use strict';

const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadGameModules() {
  const sandbox = { console, Math };
  sandbox.window = sandbox;
  for (const file of ['levels.js', 'physics.js', 'walkthrough.js']) {
    const code = fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8');
    vm.runInNewContext(code, sandbox, { filename: `js/${file}` });
  }
  return sandbox.MA;
}

function makeState(MA, levelId) {
  const level = MA.levels.buildRuntimeLevel(levelId);
  return {
    level,
    state: {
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
      spawnTimer: 0,
      feederIndex: 0,
      nextParcelId: 20,
      score: 0,
      lastEvent: null
    }
  };
}

const MA = loadGameModules();
const { physics } = MA;

// 1. Test initial vehicle creation
{
  const v = physics.createVehicle(520, 590);
  assert.strictEqual(v.x, 520);
  assert.strictEqual(v.y, 590);
  assert.strictEqual(v.hullIntegrity, 100);
  assert.strictEqual(v.dockedPumpId, null);
}

// 2. Test every-3rd-activation conveyor reversal mechanic directly
{
  const { state } = makeState(MA, 2);
  const pLowerWest = state.pumps.find((p) => p.id === 'p2_l1');
  const cLowerWest = state.conveyors.find((c) => c.id === 'c2_l1');
  const cMid = state.conveyors.find((c) => c.id === 'c2_mid');
  const initDirL = cLowerWest.dir;
  const initDirM = cMid.dir;

  const r1 = physics.applyPumpActivation(state, pLowerWest);
  assert.strictEqual(r1.activationCount, 1);
  assert.strictEqual(r1.reversed, false);
  assert.strictEqual(cLowerWest.dir, initDirL);

  const r2 = physics.applyPumpActivation(state, pLowerWest);
  assert.strictEqual(r2.activationCount, 2);
  assert.strictEqual(r2.reversed, false);
  assert.strictEqual(cLowerWest.dir, initDirL);

  const r3 = physics.applyPumpActivation(state, pLowerWest);
  assert.strictEqual(r3.activationCount, 3);
  assert.strictEqual(r3.reversed, true);
  assert.strictEqual(cLowerWest.dir, -initDirL, '3rd activation must reverse lower conveyor');
  assert.strictEqual(cMid.dir, -initDirM, '3rd activation must reverse middle conveyor');
  assert.strictEqual(state.reversalsTriggered, 1);
}

// 3. Test rotate-driven vehicle docking, lifting parcel, and ramp climbing on Stage 1
{
  const { level, state } = makeState(MA, 1);
  const cfg = level.config;

  // Drive right from startX=520 to p1_lower (x=660)
  for (let i = 0; i < 16; i++) {
    state.time += 0.03;
    physics.stepVehicle(cfg, state, { right: true }, 0.03);
    physics.stepParcels(cfg, state, 0.03);
  }
  assert.strictEqual(state.vehicle.dockedPumpId, 'p1_lower', 'Vehicle should dock at p1_lower');

  for (let i = 0; i < 66; i++) {
    state.time += 0.03;
    physics.stepVehicle(cfg, state, {}, 0.03);
    physics.stepParcels(cfg, state, 0.03);
  }
  for (let i = 0; i < 35; i++) {
    state.time += 0.03;
    physics.stepVehicle(cfg, state, { rotateCW: true }, 0.03);
    physics.stepParcels(cfg, state, 0.03);
  }
  assert.ok(state.activationCount >= 1, 'Rotating while docked should increment activationCount');
  assert.ok(state.parcelsLifted >= 1, 'Docked pump activation should lift conveyor parcel');

  // Drive left to ramp (x=190, y=590) and latch climb up onto middle terrace (y=410)
  let climbing = false;
  for (let i = 0; i < 110; i++) {
    state.time += 0.03;
    if (!climbing && state.vehicle.x <= 215) {
      climbing = true;
    }
    physics.stepVehicle(cfg, state, climbing ? { up: true } : { left: true }, 0.03);
  }
  assert.ok(state.vehicle.y <= 435, `Vehicle should climb ramp onto upper terrace (y=${state.vehicle.y})`);
}

// 4. Test overflowing monsoon runoff sprite collision damage in Stage 2
{
  const { level, state } = makeState(MA, 2);
  const cfg = level.config;
  const roWest = state.runoffZones.find((r) => r.id === 'ro_west');

  state.time = 6.5;
  state.vehicle.x = roWest.x;
  state.vehicle.y = 605;
  physics.stepRunoffZones(cfg, state, 0.03);

  assert.strictEqual(roWest.phaseState, 'active');
  assert.strictEqual(state.vehicle.hullIntegrity, 75, 'Active runoff collision should deal 25% damage');
  assert.strictEqual(state.lastEvent.kind, 'runoffHit');
}

// 5. Test 3-terrace pointer navigation on Stage 3 and dual-feeder spawning on Stage 4
{
  const { level: l3, state: s3 } = makeState(MA, 3);
  s3.vehicle.pointerTarget = { x: 265, y: 475 };
  for (let i = 0; i < 120; i++) {
    s3.time += 0.03;
    physics.stepVehicle(l3.config, s3, {}, 0.03);
  }
  assert.ok(Math.abs(s3.vehicle.y - 475) < 12, `Stage 3 should reach middle terrace (y=${s3.vehicle.y})`);

  s3.vehicle.pointerTarget = { x: 990, y: 330 };
  for (let i = 0; i < 155; i++) {
    s3.time += 0.03;
    physics.stepVehicle(l3.config, s3, {}, 0.03);
  }
  assert.ok(s3.vehicle.y <= 345, `Stage 3 should reach 3rd upper terrace (y=${s3.vehicle.y})`);

  const { level: l4, state: s4 } = makeState(MA, 4);
  const initialCount = s4.parcels.length;
  s4.spawnTimer = l4.config.parcelSpawnInterval;
  physics.stepParcels(l4.config, s4, 0.03);
  s4.spawnTimer = l4.config.parcelSpawnInterval;
  physics.stepParcels(l4.config, s4, 0.03);
  assert.strictEqual(s4.parcels.length, initialCount + 2, 'Stage 4 dual feeders should spawn on both springs');
}

// 6. Test Win Condition helper across single & multi-cistern stages (Stages 1, 2, 5)
{
  const { state: s1 } = makeState(MA, 1);
  assert.strictEqual(physics.areAllCisternsFilled(s1), false);
  s1.cisterns[0].filled = s1.cisterns[0].capacity;
  assert.strictEqual(physics.areAllCisternsFilled(s1), true);

  const { state: s2 } = makeState(MA, 2);
  s2.cisterns[0].filled = s2.cisterns[0].capacity;
  assert.strictEqual(physics.areAllCisternsFilled(s2), false, 'Stage 2 needs both cisterns full');
  s2.cisterns[1].filled = s2.cisterns[1].capacity;
  assert.strictEqual(physics.areAllCisternsFilled(s2), true);

  const { state: s5 } = makeState(MA, 5);
  s5.cisterns[0].filled = s5.cisterns[0].capacity;
  s5.cisterns[1].filled = s5.cisterns[1].capacity;
  assert.strictEqual(physics.areAllCisternsFilled(s5), false, 'Stage 5 needs all 3 summit cisterns full');
  s5.cisterns[2].filled = s5.cisterns[2].capacity;
  assert.strictEqual(physics.areAllCisternsFilled(s5), true);
}

// 7. Continuous single-stretch playthrough verification for ALL 5 STAGES via MA.walkthrough
for (const stageId of [1, 2, 3, 4, 5]) {
  const { level, state } = makeState(MA, stageId);
  const cfg = level.config;
  const dt = 0.04;
  let completed = false;

  for (let step = 0; step < 5500; step++) {
    state.time += dt;
    state.elapsed += dt;
    const cmd = MA.walkthrough.getNextInput(cfg, state);
    physics.stepVehicle(cfg, state, cmd, dt);
    physics.stepParcels(cfg, state, dt);
    physics.stepRunoffZones(cfg, state, dt);

    assert.ok(
      state.vehicle.hullIntegrity > 0,
      `Stage ${stageId} single-stretch walkthrough lost hull at t=${state.time.toFixed(1)}s`
    );
    assert.ok(
      state.runoffOverflowPct < 100,
      `Stage ${stageId} single-stretch walkthrough overflowed at t=${state.time.toFixed(1)}s`
    );

    if (physics.areAllCisternsFilled(state)) {
      completed = true;
      break;
    }
  }

  assert.strictEqual(
    completed,
    true,
    `Stage ${stageId} must finish in one continuous stretch (filled: ${state.cisterns
      .map((c) => `${c.id}=${c.filled}/${c.capacity}`)
      .join(', ')})`
  );
}

console.log('physics.test.js passed (5-stage mechanics & continuous single-stretch playthroughs OK)');