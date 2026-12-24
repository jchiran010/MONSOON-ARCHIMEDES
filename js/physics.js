/* js/physics.js — Rotate-driven vehicle movement, screw-pump lifting, 3rd-activation conveyor reversals, and sprite collisions */
(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const CONSTANTS = {
    DRIVE_SPEED: 295,
    RAMP_SPEED: 225,
    SCREW_ROTATE_RATE: 1.18, // cycles per second while rotating
    VEHICLE_HALF_W: 36,
    VEHICLE_HEIGHT: 34,
    PUMP_DOCK_DIST: 56,
    PARCEL_RADIUS: 11
  };

  MA.CONSTANTS = CONSTANTS;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function createVehicle(startX, startY) {
    return {
      x: startX,
      y: startY,
      vx: 0,
      vy: 0,
      facing: 1,
      wheelRotation: 0,
      screwAngle: 0,
      spinRpm: 0,
      onRampId: null,
      terraceId: 't_lower',
      dockedPumpId: null,
      hullIntegrity: 100,
      invulnTimer: 0,
      pointerTarget: null // { x, y } optional click-to-move destination
    };
  }

  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy || 1;
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
  }

  /**
   * Computes whether vehicle is near a terrace stone ramp using closest segment distance.
   */
  function findNearestRamp(level, x, y) {
    let best = null;
    let bestDist = 28;
    for (let i = 0; i < level.ramps.length; i++) {
      const r = level.ramps[i];
      const d = pointToSegmentDist(x, y, r.x1, r.y1, r.x2, r.y2);
      if (d <= bestDist) {
        bestDist = d;
        best = r;
      }
    }
    return best;
  }

  function findClosestTerrace(level, x, y) {
    let best = level.terraces[0];
    let bestDist = Infinity;
    for (let i = 0; i < level.terraces.length; i++) {
      const t = level.terraces[i];
      if (x >= t.x1 - 20 && x <= t.x2 + 20) {
        const d = Math.abs(y - t.y);
        if (d < bestDist) {
          bestDist = d;
          best = t;
        }
      }
    }
    return best;
  }

  /**
   * Helper exported for unit testing: triggers every-3rd-activation adjacent conveyor reversal.
   */
  function applyPumpActivation(state, pump) {
    state.activationCount++;
    pump.pulseTimer = 0.55;

    let reversed = false;
    const reversedIds = [];
    if (state.activationCount % 3 === 0) {
      reversed = true;
      for (let i = 0; i < pump.adjacentConveyors.length; i++) {
        const cid = pump.adjacentConveyors[i];
        const conv = state.conveyors.find((c) => c.id === cid);
        if (conv) {
          conv.dir *= -1;
          conv.flashTimer = 1.25;
          reversedIds.push(cid);
        }
      }
      state.reversalsTriggered++;
      if (MA.audio) MA.audio.playReversal();
    }

    // Lift up to 2 waiting parcels in this pump's intake zone
    let liftedNow = 0;
    for (let i = 0; i < state.parcels.length; i++) {
      const p = state.parcels[i];
      if (
        p.state === 'conveyor' &&
        Math.abs(p.y - pump.intakeY) < 26 &&
        p.x >= pump.intakeX1 &&
        p.x <= pump.intakeX2
      ) {
        p.state = 'lifting';
        p.conveyorId = null;
        p.liftData = {
          startX: p.x,
          startY: p.y,
          targetX: pump.dropX + (liftedNow * 14 - 7),
          targetY: pump.dropY,
          targetKind: pump.targetKind,
          targetId: pump.targetId,
          progress: 0
        };
        liftedNow++;
        state.parcelsLifted++;
        state.score += 75;
        if (liftedNow >= 2) break;
      }
    }

    if (MA.audio) {
      MA.audio.playLift(liftedNow > 0);
    }

    return {
      activationCount: state.activationCount,
      reversed,
      reversedIds,
      liftedNow
    };
  }

  function spawnSplashParticles(state, x, y, color, count) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 150,
        vy: -50 - Math.random() * 120,
        life: 0.45 + Math.random() * 0.2,
        maxLife: 0.65,
        size: 2.5 + Math.random() * 2.5,
        color: color || '#7dd3fc'
      });
    }
  }

  /**
   * Updates overflowing monsoon runoff hazard cycles and checks sprite collision with vehicle.
   */
  function stepRunoffZones(level, state, dt) {
    const v = state.vehicle;
    const t = state.time;

    for (let i = 0; i < state.runoffZones.length; i++) {
      const r = state.runoffZones[i];
      if (r.mode === 'staticPool') {
        r.phaseState = 'active';
        r.intensity = 1;
      } else {
        const cycle = r.idleDuration + r.warnDuration + r.activeDuration;
        const phaseT = (t + r.cycleOffset) % cycle;
        if (phaseT < r.idleDuration) {
          r.phaseState = 'idle';
          r.intensity = 0;
        } else if (phaseT < r.idleDuration + r.warnDuration) {
          r.phaseState = 'warning';
          r.intensity = (phaseT - r.idleDuration) / r.warnDuration;
        } else {
          r.phaseState = 'active';
          r.intensity = 1;
        }
      }

      // Sprite collision between active overflowing monsoon runoff and vehicle
      if (r.phaseState === 'active' && v.invulnTimer <= 0) {
        const vLeft = v.x - CONSTANTS.VEHICLE_HALF_W * 0.78;
        const vRight = v.x + CONSTANTS.VEHICLE_HALF_W * 0.78;
        const vTop = v.y - CONSTANTS.VEHICLE_HEIGHT;
        const vBottom = v.y;

        const rLeft = r.x - r.width * 0.45;
        const rRight = r.x + r.width * 0.45;

        if (vRight > rLeft && vLeft < rRight && vBottom > r.yTop && vTop < r.yBottom) {
          v.hullIntegrity = clamp(v.hullIntegrity - r.damage, 0, 100);
          v.invulnTimer = 0.9;
          v.pointerTarget = null;
          // Knockback away from runoff chute
          const pushDir = v.x < r.x ? -1 : 1;
          v.x += pushDir * 36;
          spawnSplashParticles(state, v.x, v.y - 16, '#fb923c', 12);
          if (MA.audio) MA.audio.playImpact();
          state.lastEvent = {
            kind: 'runoffHit',
            message: `Hit overflowing monsoon runoff! (-${r.damage}% integrity)`
          };
        }
      }
    }
  }

  /**
   * Updates rotate-driven vehicle navigation along terraces/ramps and screw-pump rotation.
   */
  function stepVehicle(level, state, input, dt) {
    const safeDt = clamp(dt || 0, 0, 0.05);
    if (safeDt <= 0) return;
    dt = safeDt;

    const v = state.vehicle;
    if (v.invulnTimer > 0) v.invulnTimer = Math.max(0, v.invulnTimer - dt);

    // Keyboard movement cancels pointer click-to-move target
    let moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (moveX !== 0 || moveY !== 0) {
      v.pointerTarget = null;
    } else if (v.pointerTarget) {
      const dx = v.pointerTarget.x - v.x;
      const dy = v.pointerTarget.y - v.y;
      if (Math.abs(dy) > 22) {
        // Navigate to best ramp connected to current height that leads toward pointerTarget.y
        let bestRamp = level.ramps[0];
        let bestScore = Infinity;
        for (let i = 0; i < level.ramps.length; i++) {
          const r = level.ramps[i];
          const rMinY = Math.min(r.y1, r.y2);
          const rMaxY = Math.max(r.y1, r.y2);
          if (v.y < rMinY - 24 || v.y > rMaxY + 24) continue;
          if (dy < 0 && rMinY >= v.y - 20) continue;
          if (dy > 0 && rMaxY <= v.y + 20) continue;
          const midX = (r.x1 + r.x2) * 0.5;
          const entryX = Math.abs(v.y - r.y1) < Math.abs(v.y - r.y2) ? r.x1 : r.x2;
          const score = Math.abs(v.x - entryX) + Math.abs(v.pointerTarget.x - midX) * 0.25;
          if (score < bestScore) {
            bestScore = score;
            bestRamp = r;
          }
        }
        const onRamp = findNearestRamp(level, v.x, v.y);
        if (onRamp === bestRamp) {
          moveY = dy > 0 ? 1 : -1;
        } else {
          const entryX = Math.abs(v.y - bestRamp.y1) < Math.abs(v.y - bestRamp.y2) ? bestRamp.x1 : bestRamp.x2;
          moveX = entryX > v.x + 8 ? 1 : entryX < v.x - 8 ? -1 : 0;
        }
      } else if (Math.abs(dx) > 10) {
        moveX = dx > 0 ? 1 : -1;
      } else {
        v.pointerTarget = null;
      }
    }

    // Check ramp traversal vs terrace ledge driving
    const nearRamp = findNearestRamp(level, v.x, v.y);
    if (nearRamp && (moveY !== 0 || (v.onRampId === nearRamp.id && moveX === 0))) {
      // Ramp interpolation parameter s in [0, 1] from (x1, y1) to (x2, y2)
      const rdx = nearRamp.x2 - nearRamp.x1;
      const rdy = nearRamp.y2 - nearRamp.y1;
      const len = Math.hypot(rdx, rdy) || 1;
      let s = ((v.x - nearRamp.x1) * rdx + (v.y - nearRamp.y1) * rdy) / (len * len);
      // moveY < 0 means climb toward higher terrace (smaller y)
      const climbSign = moveY === 0 ? 0 : rdy < 0 ? -moveY : moveY;
      s = clamp(s + (climbSign * CONSTANTS.RAMP_SPEED * dt) / len, 0, 1);
      v.x = nearRamp.x1 + rdx * s;
      v.y = nearRamp.y1 + rdy * s;
      v.vx = climbSign * (rdx / len) * CONSTANTS.RAMP_SPEED;
      v.vy = climbSign * (rdy / len) * CONSTANTS.RAMP_SPEED;
      v.onRampId = nearRamp.id;
    } else {
      v.onRampId = null;
      const terrace = findClosestTerrace(level, v.x, v.y);
      v.terraceId = terrace.id;
      v.y += (terrace.y - v.y) * Math.min(1, dt * 16);
      v.vx = moveX * CONSTANTS.DRIVE_SPEED;
      v.vy = 0;
      v.x = clamp(
        v.x + v.vx * dt,
        terrace.x1 + CONSTANTS.VEHICLE_HALF_W,
        terrace.x2 - CONSTANTS.VEHICLE_HALF_W
      );
    }

    if (moveX !== 0) v.facing = moveX > 0 ? 1 : -1;
    v.wheelRotation += ((v.vx || v.vy) * dt) / 14;

    // Dock check against nearest Screw-Pump Node
    let dockedPump = null;
    let bestPumpDist = CONSTANTS.PUMP_DOCK_DIST;
    for (let i = 0; i < state.pumps.length; i++) {
      const p = state.pumps[i];
      const d = Math.hypot(v.x - p.x, v.y - p.y);
      if (d < bestPumpDist) {
        bestPumpDist = d;
        dockedPump = p;
      }
      if (p.pulseTimer > 0) p.pulseTimer = Math.max(0, p.pulseTimer - dt);
    }
    v.dockedPumpId = dockedPump ? dockedPump.id : null;

    // Rotate-driven Archimedes screw-pump action
    const rotateDir = input.rotateCCW ? -1 : input.rotate || input.rotateCW ? 1 : 0;
    const isRotating = rotateDir !== 0;

    if (isRotating) {
      v.spinRpm = Math.round(72 * CONSTANTS.SCREW_ROTATE_RATE);
      v.screwAngle += rotateDir * Math.PI * 2 * CONSTANTS.SCREW_ROTATE_RATE * dt;

      if (dockedPump) {
        dockedPump.screwAngle += rotateDir * Math.PI * 2 * CONSTANTS.SCREW_ROTATE_RATE * dt;
        dockedPump.rotationProgress += CONSTANTS.SCREW_ROTATE_RATE * dt;
        if (dockedPump.rotationProgress >= 1) {
          dockedPump.rotationProgress -= 1;
          const res = applyPumpActivation(state, dockedPump);
          spawnSplashParticles(state, dockedPump.x, dockedPump.y - 34, '#38bdf8', 8);
          if (res.reversed) {
            state.lastEvent = {
              kind: 'reversal',
              message: `Activation #${res.activationCount}: Adjacent conveyors reversed direction!`
            };
          } else if (res.liftedNow > 0) {
            state.lastEvent = {
              kind: 'lift',
              message: `Lifted ${res.liftedNow} water parcel(s)! (${res.activationCount % 3}/3 to reversal)`
            };
          }
        }
      }
    } else {
      // Driving slowly rotates vehicle's rotary drive shaft for visual feedback
      v.spinRpm = Math.round(Math.abs(v.vx) * 0.14);
      v.screwAngle += (v.vx * dt) / 28;
      if (dockedPump) {
        dockedPump.rotationProgress = Math.max(0, dockedPump.rotationProgress - 0.35 * dt);
      }
    }

    // Decay conveyor flash timers
    for (let i = 0; i < state.conveyors.length; i++) {
      if (state.conveyors[i].flashTimer > 0) {
        state.conveyors[i].flashTimer = Math.max(0, state.conveyors[i].flashTimer - dt);
      }
    }
  }

  /**
   * Updates parcel spawning, conveyor transport, screw-pump lifts, cistern fills, and overflow runoff.
   */
  function stepParcels(level, state, dt) {
    const safeDt = clamp(dt || 0, 0, 0.05);
    if (safeDt <= 0) return;
    dt = safeDt;

    // 1. Spawn water parcels from hillside feeders
    state.spawnTimer += dt;
    if (
      state.spawnTimer >= level.parcelSpawnInterval &&
      state.parcels.length < level.maxActiveParcels
    ) {
      state.spawnTimer = 0;
      const feeder = level.feeders[state.feederIndex % level.feeders.length];
      let targetConvId = feeder.conveyorId;
      if (feeder.alternateConveyors && feeder.alternateConveyors.length > 0) {
        targetConvId =
          feeder.alternateConveyors[state.feederIndex % feeder.alternateConveyors.length];
      }
      state.feederIndex++;
      const conv = state.conveyors.find((c) => c.id === targetConvId);
      if (conv) {
        let spawnX = feeder.spawnX !== undefined ? feeder.spawnX : feeder.x;
        if (feeder.spawnXByConveyor && feeder.spawnXByConveyor[conv.id] !== undefined) {
          spawnX = feeder.spawnXByConveyor[conv.id];
        } else if (conv.id === 'c2_l1') {
          spawnX = conv.x2 - 30;
        } else if (conv.id === 'c2_r1') {
          spawnX = conv.x1 + 30;
        }
        state.parcels.push({
          id: ++state.nextParcelId,
          x: spawnX,
          y: conv.y,
          vx: 0,
          vy: 0,
          state: 'conveyor',
          conveyorId: conv.id,
          liftData: null
        });
      }
    }

    // 2. Move parcels along conveyors or lifting helices
    for (let i = state.parcels.length - 1; i >= 0; i--) {
      const p = state.parcels[i];

      if (p.state === 'lifting' && p.liftData) {
        const ld = p.liftData;
        ld.progress = Math.min(1, ld.progress + dt * 1.6);
        const s = ld.progress;
        // Helical visual wiggle as parcel ascends the Archimedes screw
        const spiralOffset = Math.sin(s * Math.PI * 6) * 8 * (1 - s);
        p.x = ld.startX + (ld.targetX - ld.startX) * s + spiralOffset;
        p.y = ld.startY + (ld.targetY - ld.startY) * s;

        if (ld.progress >= 1) {
          if (ld.targetKind === 'cistern') {
            const cistern = state.cisterns.find((c) => c.id === ld.targetId);
            if (cistern && cistern.filled < cistern.capacity) {
              cistern.filled++;
              state.score += 250;
              spawnSplashParticles(state, cistern.x, cistern.y - 10, '#2dd4bf', 14);
              if (MA.audio) MA.audio.playCisternFill();
            }
            state.parcels.splice(i, 1);
          } else {
            p.state = 'conveyor';
            p.conveyorId = ld.targetId;
            p.liftData = null;
          }
        }
        continue;
      }

      if (p.state === 'conveyor') {
        const conv = state.conveyors.find((c) => c.id === p.conveyorId);
        if (!conv) {
          state.parcels.splice(i, 1);
          continue;
        }
        p.y = conv.y;
        p.x += conv.dir * conv.speed * dt;

        // Check bounds at left/right caps of conveyor
        if (p.x <= conv.x1) {
          p.x = conv.x1;
          if (conv.leftCap === 'drain') {
            // Spilled into overflowing monsoon drain
            state.runoffOverflowPct = clamp(
              state.runoffOverflowPct + level.overflowRisePerSpill,
              0,
              100
            );
            spawnSplashParticles(state, p.x, p.y, '#38bdf8', 8);
            state.parcels.splice(i, 1);
          }
        } else if (p.x >= conv.x2) {
          p.x = conv.x2;
          if (conv.rightCap === 'drain') {
            state.runoffOverflowPct = clamp(
              state.runoffOverflowPct + level.overflowRisePerSpill,
              0,
              100
            );
            spawnSplashParticles(state, p.x, p.y, '#38bdf8', 8);
            state.parcels.splice(i, 1);
          }
        }
      }
    }

    // 3. Basin overflow pressure if unpumped parcels build up; gentle passive drain when clear
    const waitingCount = state.parcels.filter((p) => p.state === 'conveyor').length;
    if (waitingCount >= level.maxActiveParcels - 1) {
      state.runoffOverflowPct = clamp(state.runoffOverflowPct + 2.4 * dt, 0, 100);
    } else if (level.overflowPassiveDrain > 0) {
      state.runoffOverflowPct = clamp(
        state.runoffOverflowPct - level.overflowPassiveDrain * dt,
        0,
        100
      );
    }
  }

  function areAllCisternsFilled(state) {
    return state.cisterns.every((c) => c.filled >= c.capacity);
  }

  MA.physics = {
    createVehicle,
    applyPumpActivation,
    stepRunoffZones,
    stepVehicle,
    stepParcels,
    areAllCisternsFilled
  };
})(window);
