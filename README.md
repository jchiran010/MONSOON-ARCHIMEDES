# MONSOON ARCHIMEDES (G0751)

A single-screen 2D HTML5 Canvas vehicle puzzle game set in hillside paddy sluices during the monsoon season. Pilot a **rotate-driven Archimedes vehicle** along terraced stone embankments and climb stone ramps to rotate **Archimedes screw-pumps**, lifting water parcels into upper cisterns while **every 3rd activation reverses adjacent conveyor directions** and surging monsoon runoff forces rapid repositioning.

## Features (5 Playable Stages)

- **Five Progressive Stages**:
  1. **Stage 1 — Calm Paddy Sluices (Guided Starter)**: 2 terraces, 1 stone ramp, 2 screw-pumps, 2 conveyors, and 1 upper cistern (4 parcels).
  2. **Stage 2 — Surging Terrace Sluices (Multi-Node Reversal)**: 4 screw-pumps, 3 reversing conveyors, dual upper cisterns (6 parcels), and 3 surging monsoon runoff spillways.
  3. **Stage 3 — Cascade Reservoir Sluices (3-Tier Switchback)**: 3 terraces linked by paired switchback ramps, 3 screw-pumps, and the summit Cascade Cistern (5 parcels).
  4. **Stage 4 — Crossflow Aqueduct Sluices (Dual-Spring Relay)**: Twin hillside springs converging across 3 tiers into a crown aqueduct feeding West & East Ridge cisterns (8 parcels).
  5. **Stage 5 — Cyclone Summit Sluices (Final Gauntlet)**: 7 screw-pumps, 5 crisscrossing conveyors, 3 summit cisterns (9 parcels), and 4 staggered cyclone runoff spillways.
- **Rotate-Driven Screw-Pump & Reversal Mechanic**:
  - Docking near any screw-pump and rotating (`Space`, `E`, `Q`, click-hold, mouse wheel, or on-screen controls) turns the helical screw to lift conveyor water parcels upward.
  - Every **3rd activation** (`activationCount % 3 === 0`) reverses the flow direction of `pump.adjacentConveyors` (`dir *= -1`).
- **Keyboard & Mouse Controls**:
  - `A` / `D` or `←` / `→` (or click anywhere on a terrace): Drive left/right.
  - `W` / `S` or `↑` / `↓`: Climb/descend stone ramps between terraces.
  - `Space` / `E` / `Q` / Hold Left-Click on docked pump / Mouse Wheel: Rotate the Archimedes screw.
  - `P` / `Esc`: Pause & Resume · `R`: Instant Restart · `M`: Mute/Unmute Audio.
- **Zero Dependencies**: Pure HTML5 Canvas, CSS3, and modular vanilla JavaScript (`js/*.js`). Runs directly in any modern browser or via GitHub Pages.

## Running Locally & Testing

Open `index.html` directly in a browser (or serve statically), and run the Node test suite:

```bash
npm test
```
