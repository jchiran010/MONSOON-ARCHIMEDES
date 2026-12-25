/* js/walkthrough.js — Single-stretch deterministic autopilot and WebM video recorder for Stages 1-5 */
(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});
  const lockedTargets = new WeakMap();

  function getWaitingParcels(state, pump) {
    let count = 0;
    for (let i = 0; i < state.parcels.length; i++) {
      const p = state.parcels[i];
      if (
        p.state === 'conveyor' &&
        Math.abs(p.y - pump.intakeY) < 26 &&
        p.x >= pump.intakeX1 &&
        p.x <= pump.intakeX2
      ) {
        count++;
      }
    }
    return count;
  }

  function isCisternFull(state, cisternId) {
    const c = state.cisterns.find((item) => item.id === cisternId);
    return !c || c.filled >= c.capacity;
  }

  function conveyorFeedsPump(conv, pump) {
    return (
      Math.abs(conv.y - pump.intakeY) < 26 &&
      pump.intakeX2 >= conv.x1 - 24 &&
      pump.intakeX1 <= conv.x2 + 24
    );
  }

  function pumpReachableNeed(state, pump, visited) {
    if (pump.targetKind === 'cistern') {
      return !isCisternFull(state, pump.targetId);
    }
    const targetConv = state.conveyors.find((c) => c.id === pump.targetId);
    if (!targetConv) return false;
    return conveyorFeedsUnfilled(state, targetConv, visited);
  }

  function conveyorFeedsUnfilled(state, conv, visited) {
    const seen = visited || new Set();
    if (seen.has(conv.id)) return false;
    seen.add(conv.id);

    for (let i = 0; i < state.pumps.length; i++) {
      const p = state.pumps[i];
      if (conveyorFeedsPump(conv, p) && pumpReachableNeed(state, p, new Set(seen))) {
        return true;
      }
    }
    return false;
  }

  function getBadConveyors(state) {
    const bad = new Set();

    for (let i = 0; i < state.conveyors.length; i++) {
      const c = state.conveyors[i];
      // 1. Single-direction conveyor flowing toward drain/weir instead of its pump
      if (c.dir !== c.initialDir && (c.leftCap !== 'pump' || c.rightCap !== 'pump')) {
        bad.add(c.id);
        continue;
      }

      // 2. Shared bidirectional upper conveyor (e.g. c2_mid, c4_top, c5_high)
      if (c.leftCap === 'pump' && c.rightCap === 'pump') {
        const leftPumps = state.pumps.filter(
          (p) => conveyorFeedsPump(c, p) && p.x <= c.x1 + 35
        );
        const rightPumps = state.pumps.filter(
          (p) => conveyorFeedsPump(c, p) && p.x >= c.x2 - 35
        );
        const centerPumps = state.pumps.filter(
          (p) => conveyorFeedsPump(c, p) && p.x > c.x1 + 35 && p.x < c.x2 - 35
        );

        const leftNeeds = leftPumps.some((p) => pumpReachableNeed(state, p));
        const rightNeeds = rightPumps.some((p) => pumpReachableNeed(state, p));
        const centerNeeds = centerPumps.some((p) => pumpReachableNeed(state, p));

        if (c.dir === -1 && !leftNeeds && rightNeeds) {
          bad.add(c.id);
        } else if (c.dir === 1 && !rightNeeds && leftNeeds) {
          bad.add(c.id);
        } else if (!leftNeeds && !rightNeeds && centerNeeds) {
          // Only reverse if NO parcel on c is heading into or sitting in a center pump's intake,
          // AND at least one parcel is stranded behind the flow direction.
          const minIntakeX = Math.min(...centerPumps.map((p) => p.intakeX1));
          const maxIntakeX = Math.max(...centerPumps.map((p) => p.intakeX2));
          const hasWaitingOrIncoming = state.parcels.some((p) => {
            if (p.state !== 'conveyor' || p.conveyorId !== c.id) return false;
            return (
              (p.x >= minIntakeX && p.x <= maxIntakeX) ||
              (p.x < minIntakeX && c.dir > 0) ||
              (p.x > maxIntakeX && c.dir < 0)
            );
          });
          if (!hasWaitingOrIncoming) {
            const hasStrandedLeft = state.parcels.some(
              (p) => p.state === 'conveyor' && p.conveyorId === c.id && p.x < minIntakeX
            );
            const hasStrandedRight = state.parcels.some(
              (p) => p.state === 'conveyor' && p.conveyorId === c.id && p.x > maxIntakeX
            );
            if ((c.dir === -1 && hasStrandedLeft) || (c.dir === 1 && hasStrandedRight)) {
              bad.add(c.id);
            }
          }
        }
      }
    }

    return bad;
  }

  function isSurgeDangerous(r) {
    return (
      r.mode === 'surge' &&
      (r.phaseState === 'active' || (r.phaseState === 'warning' && r.intensity >= 0.4))
    );
  }

  function findHazardsBlocking(state, x1, x2, y) {
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    for (let i = 0; i < state.runoffZones.length; i++) {
      const r = state.runoffZones[i];
      if (!isSurgeDangerous(r)) continue;
      if (y < r.yTop - 10 || y > r.yBottom + 15) continue;
      const rzLeft = r.x - r.width * 0.5 - 30;
      const rzRight = r.x + r.width * 0.5 + 30;
      if (maxX >= rzLeft && minX <= rzRight) {
        return r;
      }
    }
    return null;
  }

  function chooseRampBetween(level, v, targetY) {
    const dy = targetY - v.y;
    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < level.ramps.length; i++) {
      const r = level.ramps[i];
      const rMinY = Math.min(r.y1, r.y2);
      const rMaxY = Math.max(r.y1, r.y2);
      if (v.y < rMinY - 24 || v.y > rMaxY + 24) continue;
      if (dy < 0 && rMinY >= v.y - 20) continue;
      if (dy > 0 && rMaxY <= v.y + 20) continue;
      const entryX = Math.abs(v.y - r.y1) < Math.abs(v.y - r.y2) ? r.x1 : r.x2;
      const score = Math.abs(v.x - entryX);
      if (score < bestScore) {
        bestScore = score;
        best = r;
      }
    }
    return best;
  }

  function getPumpWork(state, pump) {
    const waiting = getWaitingParcels(state, pump);
    let incoming = 0;
    for (let k = 0; k < state.parcels.length; k++) {
      const pr = state.parcels[k];
      if (pr.state === 'conveyor' && Math.abs(pr.y - pump.intakeY) < 26) {
        const conv = state.conveyors.find((c) => c.id === pr.conveyorId);
        if (conv && conveyorFeedsPump(conv, pump)) {
          const movingToward =
            (pr.x < pump.intakeX1 && conv.dir > 0) ||
            (pr.x > pump.intakeX2 && conv.dir < 0) ||
            (pr.x >= pump.intakeX1 && pr.x <= pump.intakeX2);
          if (movingToward) incoming++;
        }
      }
    }
    return { waiting, incoming };
  }

  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
  }

  /**
   * Computes single-stretch autopilot controls { left, right, up, down, rotateCW }
   * using only legal player actions to finish any stage 1-5 from start to victory.
   */
  function getNextInput(level, state) {
    const v = state.vehicle;
    if (!v) return {};

    // 1. Immediate dodge if vehicle stands inside or right beside high-warning/active runoff surge
    if (!v.onRampId) {
      for (let i = 0; i < state.runoffZones.length; i++) {
        const r = state.runoffZones[i];
        if (!isSurgeDangerous(r)) continue;
        if (v.y < r.yTop - 10 || v.y > r.yBottom + 15) continue;
        const dangerHalf = r.width * 0.5 + 42;
        if (Math.abs(v.x - r.x) < dangerHalf) {
          const terrace = level.terraces.find((t) => Math.abs(t.y - v.y) < 35) || level.terraces[0];
          let dir = v.x < r.x ? -1 : 1;
          if (dir < 0 && v.x - 70 < terrace.x1 + 36) dir = 1;
          if (dir > 0 && v.x + 70 > terrace.x2 - 36) dir = -1;
          return dir < 0 ? { left: true } : { right: true };
        }
      }
    }

    // 2. Determine whether any conveyor needs a reversal cycle
    const badConvs = getBadConveyors(state);
    let targetPump = null;
    let cyclingForReversal = false;

    if (badConvs.size > 0) {
      let bestScore = Infinity;
      for (let i = 0; i < state.pumps.length; i++) {
        const p = state.pumps[i];
        const fixesBad = p.adjacentConveyors.some((cid) => badConvs.has(cid));
        if (!fixesBad) continue;
        // Prefer upper pumps that disturb fewer conveyors, and if a bidirectional
        // center-only cistern pump (e.g. p5_top_c) sits on a bad conveyor, spin AT it so
        // the vehicle immediately catches parcels returning through the center intake.
        const collateralCount = p.adjacentConveyors.filter((cid) => !badConvs.has(cid)).length;
        const touchingBadBiCenter = p.adjacentConveyors.some((cid) => {
          const conv = state.conveyors.find((c) => c.id === cid);
          return (
            conv &&
            badConvs.has(cid) &&
            conv.leftCap === 'pump' &&
            conv.rightCap === 'pump' &&
            p.x > conv.x1 + 35 &&
            p.x < conv.x2 - 35
          );
        });
        const centerBias = touchingBadBiCenter ? -900 : 0;
        const dist = Math.abs(v.x - p.x) + Math.abs(v.y - p.y) * 2.2;
        const score =
          collateralCount * 2000 + dist + centerBias - (v.dockedPumpId === p.id ? 300 : 0);
        if (score < bestScore) {
          bestScore = score;
          targetPump = p;
        }
      }
      if (targetPump) {
        cyclingForReversal = true;
      }
    }

    // 3. Otherwise select best pump with parcels ready or parcels approaching
    const remainingCisternNeed = state.cisterns.reduce(
      (sum, c) => sum + Math.max(0, c.capacity - c.filled),
      0
    );
    let upperReady = 0;
    for (let k = 0; k < state.parcels.length; k++) {
      const pr = state.parcels[k];
      if (pr.state === 'lifting' && pr.liftData && pr.liftData.targetKind === 'cistern') {
        upperReady++;
      } else if (pr.state === 'conveyor') {
        const conv = state.conveyors.find((c) => c.id === pr.conveyorId);
        if (
          conv &&
          state.pumps.some(
            (pm) =>
              pm.targetKind === 'cistern' &&
              pumpReachableNeed(state, pm) &&
              conveyorFeedsPump(conv, pm)
          )
        ) {
          upperReady++;
        }
      }
    }
    const onlyServeCisterns = remainingCisternNeed > 0 && upperReady >= remainingCisternNeed;

    if (!targetPump) {
      const prevId = lockedTargets.get(state);
      if (prevId) {
        const prevPump = state.pumps.find((p) => p.id === prevId);
        if (
          prevPump &&
          pumpReachableNeed(state, prevPump) &&
          (!onlyServeCisterns || prevPump.targetKind === 'cistern')
        ) {
          const prevWork = getPumpWork(state, prevPump);
          if (prevWork.waiting > 0 || prevWork.incoming > 0) {
            targetPump = prevPump;
          }
        }
      }

      // Allow nearby same-terrace opportunistic grab without crossing the whole map
      const nearbyWaiting = state.pumps.find(
        (p) =>
          pumpReachableNeed(state, p) &&
          (!onlyServeCisterns || p.targetKind === 'cistern') &&
          Math.abs(v.y - p.y) < 35 &&
          Math.abs(v.x - p.x) < 180 &&
          getWaitingParcels(state, p) > 0
      );
      if (nearbyWaiting) {
        targetPump = nearbyWaiting;
      }

      if (!targetPump) {
        const pressureHigh = state.runoffOverflowPct >= 45 || state.parcels.length >= level.maxActiveParcels - 2;
        let bestPriority = -Infinity;
        for (let i = 0; i < state.pumps.length; i++) {
          const p = state.pumps[i];
          if (onlyServeCisterns && p.targetKind !== 'cistern') continue;
          if (!pumpReachableNeed(state, p)) continue;

          const { waiting, incoming } = getPumpWork(state, p);
          if (waiting === 0 && incoming === 0) continue;

          const sameTerrace = Math.abs(v.y - p.y) < 35 ? 1 : 0;
          const distPenalty = (Math.abs(v.x - p.x) + Math.abs(v.y - p.y) * 1.4) * 0.05;
          const cisternBonus = p.targetKind === 'cistern' ? 180 : 0;
          const incomingWeight = p.targetKind === 'cistern' ? 120 : 50;
          const waitWeight = pressureHigh ? 250 : 200;
          const priority =
            waiting * waitWeight +
            incoming * incomingWeight +
            cisternBonus +
            sameTerrace * 30 -
            distPenalty;

          if (priority > bestPriority) {
            bestPriority = priority;
            targetPump = p;
          }
        }
      }
    }

    // Fallback: wait near first needed pump if waiting for feeder spawn
    if (!targetPump) {
      if (onlyServeCisterns) {
        targetPump = state.pumps.find(
          (p) => p.targetKind === 'cistern' && pumpReachableNeed(state, p)
        );
      }
      if (!targetPump) {
        targetPump =
          state.pumps.find((p) => pumpReachableNeed(state, p)) || state.pumps[0];
      }
    }
    lockedTargets.set(state, targetPump.id);

    // 4. Execute rotation if docked at target pump & work is ready
    if (v.dockedPumpId === targetPump.id) {
      const waitCount = getWaitingParcels(state, targetPump);
      if (cyclingForReversal || waitCount > 0) {
        return { rotateCW: true };
      }
      // Wait patiently at dock until parcel enters intake
      return {};
    }

    // 5. Navigate along terraces and stone ramps toward targetPump
    if (Math.abs(targetPump.y - v.y) > 22) {
      const ramp = chooseRampBetween(level, v, targetPump.y);
      if (ramp) {
        const distToRamp = pointToSegmentDist(v.x, v.y, ramp.x1, ramp.y1, ramp.x2, ramp.y2);
        if (distToRamp <= 26) {
          if (
            !v.onRampId &&
            findHazardsBlocking(state, ramp.x1, ramp.x2, (ramp.y1 + ramp.y2) * 0.5)
          ) {
            return {};
          }
          return targetPump.y < v.y ? { up: true } : { down: true };
        }
        const entryX =
          Math.abs(v.y - ramp.y1) < Math.abs(v.y - ramp.y2) ? ramp.x1 : ramp.x2;
        const hazard = findHazardsBlocking(state, v.x, entryX, v.y);
        if (hazard && Math.abs(v.x - hazard.x) <= hazard.width * 0.5 + 54) {
          return {};
        }
        return entryX > v.x ? { right: true } : { left: true };
      }
    }

    const hazard = findHazardsBlocking(state, v.x, targetPump.x, v.y);
    if (hazard && Math.abs(v.x - hazard.x) <= hazard.width * 0.5 + 54) {
      return {};
    }

    if (Math.abs(targetPump.x - v.x) > 10) {
      return targetPump.x > v.x ? { right: true } : { left: true };
    }
    return {};
  }

  /**
   * Browser MediaRecorder wrapper to record a single-stretch canvas walkthrough into a downloadable .webm video.
   */
  class CanvasVideoRecorder {
    constructor(canvas, doc) {
      this.canvas = canvas;
      this.doc = doc || global.document;
      this.recorder = null;
      this.chunks = [];
      this.recording = false;
      this.stageId = 1;
    }

    isSupported() {
      return Boolean(
        this.canvas &&
          typeof this.canvas.captureStream === 'function' &&
          typeof global.MediaRecorder === 'function'
      );
    }

    start(stageId) {
      if (!this.isSupported() || this.recording) return false;
      this.stageId = stageId || 1;
      this.chunks = [];
      const stream = this.canvas.captureStream(30);
      const mimeTypes = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
      const mimeType = mimeTypes.find((m) => global.MediaRecorder.isTypeSupported(m)) || '';
      this.recorder = mimeType
        ? new global.MediaRecorder(stream, { mimeType })
        : new global.MediaRecorder(stream);

      this.recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) this.chunks.push(e.data);
      };
      this.recorder.onstop = () => {
        if (!this.chunks.length || !this.doc || !global.URL) return;
        const blob = new global.Blob(this.chunks, { type: 'video/webm' });
        const url = global.URL.createObjectURL(blob);
        const a = this.doc.createElement('a');
        a.href = url;
        a.download = `monsoon-archimedes-stage-${this.stageId}-walkthrough.webm`;
        this.doc.body.appendChild(a);
        a.click();
        a.remove();
        global.setTimeout(() => global.URL.revokeObjectURL(url), 4000);
      };

      this.recorder.start(250);
      this.recording = true;
      return true;
    }

    stop() {
      if (!this.recording || !this.recorder) return;
      this.recording = false;
      if (this.recorder.state !== 'inactive') {
        this.recorder.stop();
      }
    }
  }

  MA.walkthrough = {
    getNextInput,
    getBadConveyors,
    CanvasVideoRecorder
  };
})(window);
