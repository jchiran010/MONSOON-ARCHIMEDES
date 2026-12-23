/* js/renderer.js — Single-screen 2D Canvas renderer for G0751: Monsoon Archimedes */
(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  class GameRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = 1280;
      this.height = 720;
      this.rainDrops = [];
      this.lightningAlpha = 0;
      this.nextLightningIn = 7;

      this._initRain();
      this.resize();
    }

    _initRain() {
      this.rainDrops = [];
      for (let i = 0; i < 150; i++) {
        this.rainDrops.push({
          x: Math.random() * 1280,
          y: Math.random() * 720,
          len: 12 + Math.random() * 16,
          speed: 440 + Math.random() * 240,
          alpha: 0.16 + Math.random() * 0.28
        });
      }
    }

    resize() {
      if (!this.canvas) return;
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(320, Math.round(rect.width || 1280));
      this.height = Math.max(240, Math.round(rect.height || 720));
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    /**
     * Converts client pixel coordinates to 1280x720 logical game coordinates.
     */
    getLogicalTransform() {
      const LW = MA.levels ? MA.levels.LOGICAL_WIDTH : 1280;
      const LH = MA.levels ? MA.levels.LOGICAL_HEIGHT : 720;
      const scale = Math.min(this.width / LW, this.height / LH);
      const offsetX = (this.width - LW * scale) * 0.5;
      const offsetY = (this.height - LH * scale) * 0.5;
      return { LW, LH, scale, offsetX, offsetY };
    }

    clientToLogical(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const { LW, LH, scale, offsetX, offsetY } = this.getLogicalTransform();
      return {
        x: Math.max(0, Math.min(LW, (px - offsetX) / scale)),
        y: Math.max(0, Math.min(LH, (py - offsetY) / scale))
      };
    }

    updateEffects(level, dt) {
      const safeDt = Math.min(dt || 0, 0.05);
      const intensity = level ? level.rainIntensity : 0.7;

      for (let i = 0; i < this.rainDrops.length; i++) {
        const r = this.rainDrops[i];
        r.y += r.speed * intensity * safeDt;
        r.x -= r.speed * 0.14 * intensity * safeDt;
        if (r.y > 720) {
          r.y = -20;
          r.x = Math.random() * 1400;
        }
        if (r.x < -40) r.x += 1340;
      }

      if (level && level.lightning) {
        this.nextLightningIn -= safeDt;
        if (this.nextLightningIn <= 0) {
          this.lightningAlpha = 0.28;
          this.nextLightningIn = 5.5 + Math.random() * 8;
        }
      }
      if (this.lightningAlpha > 0) {
        this.lightningAlpha = Math.max(0, this.lightningAlpha - safeDt * 1.15);
      }
    }

    render(level, state) {
      const ctx = this.ctx;
      const { LW, LH, scale, offsetX, offsetY } = this.getLogicalTransform();

      ctx.save();
      ctx.fillStyle = '#08131c';
      ctx.fillRect(0, 0, this.width, this.height);

      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      ctx.beginPath();
      ctx.rect(0, 0, LW, LH);
      ctx.clip();

      this._drawHillsideBackdrop(ctx, level, state, LW, LH);

      if (level && state) {
        this._drawTerracesAndRamps(ctx, level);
        this._drawFeeders(ctx, level, state);
        this._drawCisterns(ctx, state);
        this._drawConveyors(ctx, state);
        this._drawPumps(ctx, state);
        this._drawParcels(ctx, state);
        this._drawRunoffZones(ctx, state);
        this._drawVehicle(ctx, state);
        this._drawParticles(ctx, state);
      }

      this._drawRainAndFlash(ctx, level, LW, LH);
      ctx.restore();
    }

    _drawHillsideBackdrop(ctx, level, state, LW, LH) {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, LH);
      skyGrad.addColorStop(0, '#0a1926');
      skyGrad.addColorStop(0.55, '#132a3c');
      skyGrad.addColorStop(1, '#10242c');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, LW, LH);

      // Distant monsoon mountain ridge
      ctx.fillStyle = '#0e2230';
      ctx.beginPath();
      ctx.moveTo(0, 320);
      ctx.lineTo(190, 210);
      ctx.lineTo(420, 275);
      ctx.lineTo(690, 175);
      ctx.lineTo(960, 255);
      ctx.lineTo(1280, 195);
      ctx.lineTo(1280, LH);
      ctx.lineTo(0, LH);
      ctx.closePath();
      ctx.fill();

      // Closer lush hillside terrace silhouette
      ctx.fillStyle = '#132f34';
      ctx.beginPath();
      ctx.moveTo(0, 420);
      ctx.lineTo(260, 315);
      ctx.lineTo(540, 365);
      ctx.lineTo(860, 295);
      ctx.lineTo(1160, 345);
      ctx.lineTo(1280, 310);
      ctx.lineTo(1280, LH);
      ctx.lineTo(0, LH);
      ctx.closePath();
      ctx.fill();

      // Storm clouds
      const t = state ? state.time : 0;
      ctx.fillStyle = 'rgba(20, 42, 60, 0.72)';
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 250 + t * 14) % 1460) - 90;
        const cy = 54 + (i % 2) * 26;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 130, 30, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Overflow drain pool at bottom floor
      const floodPct = state ? state.runoffOverflowPct : 0;
      const poolHeight = 32 + (floodPct / 100) * 58;
      const poolY = LH - poolHeight;
      const waterGrad = ctx.createLinearGradient(0, poolY, 0, LH);
      waterGrad.addColorStop(0, floodPct > 70 ? 'rgba(245, 158, 11, 0.36)' : 'rgba(14, 116, 144, 0.38)');
      waterGrad.addColorStop(1, 'rgba(8, 47, 73, 0.75)');
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, poolY, LW, poolHeight);

      ctx.strokeStyle = floodPct > 70 ? 'rgba(251, 191, 36, 0.65)' : 'rgba(56, 189, 248, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, poolY);
      for (let x = 0; x <= LW; x += 40) {
        ctx.lineTo(x, poolY + Math.sin(x * 0.03 + t * 4) * 2.5);
      }
      ctx.stroke();
    }

    _drawTerracesAndRamps(ctx, level) {
      // Draw terraced stone masonry decks + paddy rim grass
      for (let i = 0; i < level.terraces.length; i++) {
        const tr = level.terraces[i];
        const w = tr.x2 - tr.x1;

        // Masonry under-wall
        const wallGrad = ctx.createLinearGradient(0, tr.y, 0, tr.y + 42);
        wallGrad.addColorStop(0, '#334e58');
        wallGrad.addColorStop(1, '#1b2e38');
        ctx.fillStyle = wallGrad;
        drawRoundedRectPath(ctx, tr.x1, tr.y, w, 34, 8);
        ctx.fill();

        // Top mossy paddy embankment strip
        ctx.fillStyle = '#15803d';
        drawRoundedRectPath(ctx, tr.x1 - 4, tr.y - 6, w + 8, 11, 5);
        ctx.fill();

        ctx.strokeStyle = 'rgba(134, 239, 172, 0.38)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(tr.x1, tr.y - 5);
        ctx.lineTo(tr.x2, tr.y - 5);
        ctx.stroke();

        // Terrace title plaque
        ctx.font = '600 11px "Inter", sans-serif';
        ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
        ctx.textAlign = 'left';
        ctx.fillText(tr.label.toUpperCase(), tr.x1 + 12, tr.y + 22);
      }

      // Draw climbing stone ramps
      for (let i = 0; i < level.ramps.length; i++) {
        const r = level.ramps[i];
        ctx.save();
        ctx.strokeStyle = '#3f5d6b';
        ctx.lineWidth = 24;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(r.x1, r.y1);
        ctx.lineTo(r.x2, r.y2);
        ctx.stroke();

        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(r.x1, r.y1);
        ctx.lineTo(r.x2, r.y2);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawFeeders(ctx, level, state) {
      const t = state.time;
      for (let i = 0; i < level.feeders.length; i++) {
        const f = level.feeders[i];
        // Stone hillside spring nozzle
        ctx.fillStyle = '#3b5866';
        drawRoundedRectPath(ctx, f.x - 24, f.y - 36, 48, 22, 6);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Shimmering water trickle
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = -t * 48;
        ctx.beginPath();
        ctx.moveTo(f.x, f.y - 14);
        ctx.lineTo(f.x, f.y + 26);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = '700 10px "Inter", sans-serif';
        ctx.fillStyle = '#bae6fd';
        ctx.textAlign = 'center';
        ctx.fillText('SLUICE FEEDER', f.x, f.y - 42);
      }
    }

    _drawCisterns(ctx, state) {
      for (let i = 0; i < state.cisterns.length; i++) {
        const c = state.cisterns[i];
        const x = c.x - c.width * 0.5;
        const y = c.y - c.height * 0.5;
        const fillRatio = Math.min(1, c.filled / Math.max(1, c.capacity));
        const complete = c.filled >= c.capacity;

        // Tank body
        ctx.fillStyle = 'rgba(15, 32, 46, 0.88)';
        drawRoundedRectPath(ctx, x, y, c.width, c.height, 10);
        ctx.fill();

        // Rising water level
        if (fillRatio > 0) {
          const waterH = (c.height - 10) * fillRatio;
          const wy = y + c.height - 5 - waterH;
          const wg = ctx.createLinearGradient(0, wy, 0, y + c.height);
          wg.addColorStop(0, complete ? '#34d399' : '#38bdf8');
          wg.addColorStop(1, complete ? '#059669' : '#0284c7');
          ctx.fillStyle = wg;
          drawRoundedRectPath(ctx, x + 5, wy, c.width - 10, waterH, 6);
          ctx.fill();
        }

        // Tank border & gauge ticks
        ctx.strokeStyle = complete ? '#34d399' : '#7dd3fc';
        ctx.lineWidth = complete ? 3 : 2;
        drawRoundedRectPath(ctx, x, y, c.width, c.height, 10);
        ctx.stroke();

        // Segment markings
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1;
        for (let k = 1; k < c.capacity; k++) {
          const ty = y + c.height - (c.height * k) / c.capacity;
          ctx.beginPath();
          ctx.moveTo(x + 8, ty);
          ctx.lineTo(x + 22, ty);
          ctx.stroke();
        }

        // Label + Counter
        ctx.textAlign = 'center';
        ctx.font = '700 12px "Inter", sans-serif';
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(c.label.toUpperCase(), c.x, y - 10);

        ctx.font = '800 18px "JetBrains Mono", monospace';
        ctx.fillStyle = complete ? '#a7f3d0' : '#ffffff';
        ctx.fillText(`${c.filled}/${c.capacity}`, c.x, c.y + 6);
      }
    }

    _drawConveyors(ctx, state) {
      const t = state.time;
      for (let i = 0; i < state.conveyors.length; i++) {
        const c = state.conveyors[i];
        const w = c.x2 - c.x1;
        const flashing = c.flashTimer > 0;

        // Sluice trough background
        ctx.fillStyle = flashing ? 'rgba(245, 158, 11, 0.24)' : 'rgba(12, 34, 48, 0.85)';
        drawRoundedRectPath(ctx, c.x1, c.y - 12, w, 24, 8);
        ctx.fill();

        ctx.strokeStyle = flashing ? '#fbbf24' : '#38bdf8';
        ctx.lineWidth = flashing ? 2.8 : 1.8;
        drawRoundedRectPath(ctx, c.x1, c.y - 12, w, 24, 8);
        ctx.stroke();

        // Moving flow chevrons showing conveyor direction (+1 right, -1 left)
        const spacing = 36;
        const shift = ((t * c.speed * c.dir) % spacing + spacing) % spacing;
        ctx.strokeStyle = flashing ? '#fde68a' : 'rgba(125, 211, 252, 0.78)';
        ctx.lineWidth = 2.2;
        for (let x = c.x1 + 14 + shift; x < c.x2 - 14; x += spacing) {
          ctx.beginPath();
          if (c.dir > 0) {
            ctx.moveTo(x - 5, c.y - 5);
            ctx.lineTo(x + 4, c.y);
            ctx.lineTo(x - 5, c.y + 5);
          } else {
            ctx.moveTo(x + 5, c.y - 5);
            ctx.lineTo(x - 4, c.y);
            ctx.lineTo(x + 5, c.y + 5);
          }
          ctx.stroke();
        }

        // End caps (drain grate vs pump intake)
        if (c.leftCap === 'drain') {
          this._drawDrainCap(ctx, c.x1, c.y);
        }
        if (c.rightCap === 'drain') {
          this._drawDrainCap(ctx, c.x2, c.y);
        }

        if (flashing) {
          ctx.font = '800 11px "Inter", sans-serif';
          ctx.fillStyle = '#fde68a';
          ctx.textAlign = 'center';
          ctx.fillText('REVERSED!', (c.x1 + c.x2) * 0.5, c.y - 18);
        }
      }
    }

    _drawDrainCap(ctx, x, y) {
      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    _drawPumps(ctx, state) {
      const dockedId = state.vehicle ? state.vehicle.dockedPumpId : null;
      const revSoon = state.activationCount % 3 === 2;

      for (let i = 0; i < state.pumps.length; i++) {
        const p = state.pumps[i];
        const isDocked = p.id === dockedId;

        // Inclined Archimedes Screw Tube from intake (p.x, p.intakeY) to drop (p.dropX, p.dropY)
        const sx = p.x;
        const sy = p.intakeY;
        const ex = p.dropX;
        const ey = p.dropY;
        const dx = ex - sx;
        const dy = ey - sy;
        const len = Math.hypot(dx, dy) || 1;
        const angle = Math.atan2(dy, dx);

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(angle);

        // Glass/steel outer cylinder
        ctx.fillStyle = isDocked ? 'rgba(45, 212, 191, 0.22)' : 'rgba(30, 58, 76, 0.55)';
        drawRoundedRectPath(ctx, 0, -13, len, 26, 8);
        ctx.fill();
        ctx.strokeStyle = p.pulseTimer > 0 ? '#fde047' : isDocked ? '#2dd4bf' : '#64748b';
        ctx.lineWidth = isDocked ? 2.5 : 1.6;
        drawRoundedRectPath(ctx, 0, -13, len, 26, 8);
        ctx.stroke();

        // Central rotating axle
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(len - 6, 0);
        ctx.stroke();

        // Helical screw blades animated by p.screwAngle
        ctx.strokeStyle = isDocked ? '#5eead4' : '#94a3b8';
        ctx.lineWidth = 2.4;
        const pitch = 20;
        const phase = ((p.screwAngle / (Math.PI * 2)) % 1 + 1) % 1;
        ctx.beginPath();
        for (let u = 8 + phase * pitch; u < len - 8; u += pitch) {
          ctx.moveTo(u - 4, -10);
          ctx.lineTo(u + 6, 10);
        }
        ctx.stroke();
        ctx.restore();

        // Dock platform ring around vehicle dock position
        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x, p.y - 12, 30, 0, Math.PI * 2);
        ctx.strokeStyle = isDocked
          ? revSoon
            ? '#fbbf24'
            : '#2dd4bf'
          : 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = isDocked ? 3.2 : 1.5;
        ctx.setLineDash(isDocked ? [] : [5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Circular rotation activation progress arc
        if (p.rotationProgress > 0.01) {
          ctx.beginPath();
          ctx.arc(
            p.x,
            p.y - 12,
            34,
            -Math.PI * 0.5,
            -Math.PI * 0.5 + Math.PI * 2 * p.rotationProgress
          );
          ctx.strokeStyle = revSoon ? '#f59e0b' : '#38bdf8';
          ctx.lineWidth = 4;
          ctx.stroke();
        }

        // Pump label & prompt badge
        ctx.font = '700 11px "Inter", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = isDocked ? '#99f6e4' : '#cbd5e1';
        ctx.fillText(p.name, p.x, p.y + 34);

        if (isDocked) {
          ctx.fillStyle = revSoon ? '#fbbf24' : '#38bdf8';
          ctx.font = '800 11px "Inter", sans-serif';
          ctx.fillText(
            revSoon ? 'HOLD SPACE/CLICK (NEXT REVERSES!)' : 'HOLD SPACE / CLICK TO ROTATE',
            p.x,
            p.y - 48
          );
        }
        ctx.restore();
      }
    }

    _drawParcels(ctx, state) {
      const r = MA.CONSTANTS ? MA.CONSTANTS.PARCEL_RADIUS : 11;
      for (let i = 0; i < state.parcels.length; i++) {
        const p = state.parcels[i];
        const liftGlow = p.state === 'lifting';

        ctx.save();
        // Outer water aura
        ctx.fillStyle = liftGlow ? 'rgba(45, 212, 191, 0.35)' : 'rgba(56, 189, 248, 0.3)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2);
        ctx.fill();

        // Droplet / parcel body
        const grad = ctx.createRadialGradient(p.x - 3, p.y - 3, 2, p.x, p.y, r);
        grad.addColorStop(0, '#e0f2fe');
        grad.addColorStop(0.6, liftGlow ? '#2dd4bf' : '#38bdf8');
        grad.addColorStop(1, '#0369a1');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawRunoffZones(ctx, state) {
      const t = state.time;
      for (let i = 0; i < state.runoffZones.length; i++) {
        const r = state.runoffZones[i];
        const x = r.x - r.width * 0.5;
        const h = r.yBottom - r.yTop;

        if (r.mode === 'staticPool') {
          ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
          drawRoundedRectPath(ctx, x, r.yTop, r.width, h, 8);
          ctx.fill();
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.font = '700 10px "Inter", sans-serif';
          ctx.fillStyle = '#fde68a';
          ctx.textAlign = 'center';
          ctx.fillText('RUNOFF POOL', r.x, r.yTop - 8);
          continue;
        }

        if (r.phaseState === 'idle') {
          // Spillway chute grate overhead
          ctx.fillStyle = 'rgba(30, 41, 59, 0.7)';
          drawRoundedRectPath(ctx, x + 8, r.yTop - 16, r.width - 16, 16, 4);
          ctx.fill();
        } else if (r.phaseState === 'warning') {
          // Pulsing amber hazard column before monsoon surge
          const pulse = 0.25 + 0.3 * Math.sin(t * 14);
          ctx.fillStyle = `rgba(245, 158, 11, ${pulse.toFixed(2)})`;
          ctx.fillRect(x, r.yTop, r.width, h);

          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 6]);
          ctx.strokeRect(x, r.yTop, r.width, h);
          ctx.setLineDash([]);

          ctx.font = '800 12px "Inter", sans-serif';
          ctx.fillStyle = '#fde047';
          ctx.textAlign = 'center';
          ctx.fillText('RUNOFF SURGE!', r.x, r.yTop - 10);
        } else if (r.phaseState === 'active') {
          // Active overflowing monsoon torrent
          const torrentGrad = ctx.createLinearGradient(x, 0, x + r.width, 0);
          torrentGrad.addColorStop(0, 'rgba(234, 88, 12, 0.32)');
          torrentGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.68)');
          torrentGrad.addColorStop(1, 'rgba(234, 88, 12, 0.32)');
          ctx.fillStyle = torrentGrad;
          ctx.fillRect(x, r.yTop, r.width, h);

          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(x, r.yTop, r.width, h);

          // Fast downward water streaks
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
          ctx.lineWidth = 2.5;
          for (let k = 0; k < 4; k++) {
            const sx = x + 12 + k * ((r.width - 24) / 3);
            const offset = ((t * 360 + k * 48) % h);
            ctx.beginPath();
            ctx.moveTo(sx, r.yTop + offset);
            ctx.lineTo(sx, Math.min(r.yBottom, r.yTop + offset + 28));
            ctx.stroke();
          }

          ctx.font = '800 11px "Inter", sans-serif';
          ctx.fillStyle = '#fed7aa';
          ctx.textAlign = 'center';
          ctx.fillText('OVERFLOWING!', r.x, r.yTop - 10);
        }
      }
    }

    _drawVehicle(ctx, state) {
      const v = state.vehicle;
      if (!v) return;

      // Optional pointer destination marker
      if (v.pointerTarget) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(v.pointerTarget.x, v.pointerTarget.y - 12, 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (v.invulnTimer > 0 && Math.floor(v.invulnTimer * 14) % 2 === 0) {
        ctx.save();
        ctx.globalAlpha = 0.5;
      } else {
        ctx.save();
      }

      ctx.translate(v.x, v.y - 18);
      ctx.scale(v.facing || 1, 1);

      // Chassis hull
      const hullGrad = ctx.createLinearGradient(0, -18, 0, 12);
      hullGrad.addColorStop(0, '#0ea5e9');
      hullGrad.addColorStop(1, '#0369a1');
      ctx.fillStyle = hullGrad;
      drawRoundedRectPath(ctx, -30, -12, 60, 22, 8);
      ctx.fill();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Glass cab
      ctx.fillStyle = '#0f172a';
      drawRoundedRectPath(ctx, -12, -25, 28, 15, 6);
      ctx.fill();
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Front rotate-driven Archimedes coupling auger head
      ctx.save();
      ctx.translate(30, -3);
      ctx.rotate(v.screwAngle || 0);
      ctx.fillStyle = '#f59e0b';
      drawRoundedRectPath(ctx, -4, -9, 14, 18, 4);
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-2, -6);
      ctx.lineTo(8, 6);
      ctx.moveTo(-2, 6);
      ctx.lineTo(8, -6);
      ctx.stroke();
      ctx.restore();

      // Wheels
      const wheelOffsets = [-19, 19];
      for (let i = 0; i < wheelOffsets.length; i++) {
        ctx.save();
        ctx.translate(wheelOffsets[i], 10);
        ctx.rotate(v.wheelRotation || 0);
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(6, 0);
        ctx.moveTo(0, -6);
        ctx.lineTo(0, 6);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }

    _drawParticles(ctx, state) {
      for (let i = 0; i < state.particles.length; i++) {
        const pt = state.particles[i];
        const alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color || '#7dd3fc';
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size || 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    _drawRainAndFlash(ctx, level, LW, LH) {
      const intensity = level ? level.rainIntensity : 0.6;
      ctx.save();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const dropCount = Math.min(this.rainDrops.length, Math.round(90 + 60 * intensity));
      for (let i = 0; i < dropCount; i++) {
        const r = this.rainDrops[i];
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - r.len * 0.14, r.y + r.len);
      }
      ctx.stroke();

      if (this.lightningAlpha > 0) {
        ctx.fillStyle = `rgba(224, 242, 254, ${this.lightningAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, LW, LH);
      }
      ctx.restore();
    }
  }

  MA.GameRenderer = GameRenderer;
})(window);
