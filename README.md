# MONSOON ARCHIMEDES (G0751)

A single-screen 2D HTML5 Canvas vehicle puzzle game set in hillside paddy sluices during the monsoon season. Pilot a **rotate-driven Archimedes vehicle** along terraced stone embankments and climb stone ramps to rotate **Archimedes screw-pumps**, lifting water parcels into upper cisterns while **every 3rd activation reverses adjacent conveyor directions** and surging monsoon runoff forces rapid repositioning.

## Features (G0751 Specification)

- **Two Distinct Playable Stages**:
  1. **Stage 1 — Calm Paddy Sluices (Guided Starter)**: 2 terraces, 1 climbing stone ramp, 2 screw-pumps, 2 sluice conveyors, and 1 upper cistern (4 parcels) with a gentle calm runoff pool.
  2. **Stage 2 — Surging Terrace Sluices (Advanced Multi-Node)**: 4 screw-pumps across lower and upper terraces, 3 reversing conveyors, dual upper cisterns (West + East, 6 parcels total), and 3 surging overflowing monsoon runoff spillways.
- **Rotate-Driven Screw-Pump & Reversal Mechanic**:
  - Docking near any screw-pump and rotating (`Space`, `E`, `Q`, click-hold, mouse wheel, or on-screen controls) turns the helical screw to lift conveyor water parcels upward.
  - Every **3rd activation** (`activationCount % 3 === 0`) reverses the flow direction of `pump.adjacentConveyors` (`dir *= -1`).
- **Keyboard & Mouse Controls**:
  - `A` / `D` or `←` / `→` (or click anywhere on a terrace): Drive left/right.
  - `W` / `S` or `↑` / `↓`: Climb/descend stone ramps between terraces.
  - `Space` / `E` / `Q` / Hold Left-Click on docked pump / Mouse Wheel: Rotate the Archimedes screw.
  - `P` / `Esc`: Pause & Resume · `R`: Instant Restart · `M`: Mute/Unmute Audio.
- **Zero Dependencies**: Pure HTML5 Canvas, CSS3, and modular vanilla JavaScript (`js/*.js`). Runs directly in any modern browser or via GitHub Pages.

## Project Structure

- `index.html` — Single-screen game shell, G0751 HUD, 2-stage select, and end-state modals
- `css/style.css` & `css/hud.css` — Rainy atmospheric UI and responsive HUD telemetry
- `js/levels.js` — Stage 1 & Stage 2 layouts (`1280×720` logical space)
- `js/physics.js` — Vehicle navigation, screw activation, 3rd-activation reversal, parcel transport, and runoff collision detection
- `js/renderer.js` — Scaled `1280×720` 2D Canvas renderer for terraces, helical screws, conveyors, cisterns, runoff surges, vehicle, and rain
- `js/audio.js` — Procedural Web Audio engine (rainfall, rotary hum, screw lift chimes, reversal alert, cistern fill)
- `js/ui.js` — HUD telemetry and modal state controller
- `js/main.js` — Main `requestAnimationFrame` loop, keyboard/mouse input bindings, and win/lose/restart flow
- `tests/` — Automated Node unit tests (`npm test`)

## Running Locally & Testing

Open `index.html` directly in a browser (or serve statically), and run the Node test suite:

```bash
npm test
```
