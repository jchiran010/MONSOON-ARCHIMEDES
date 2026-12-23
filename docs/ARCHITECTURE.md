# Architecture Overview (G0751)

Monsoon Archimedes is structured as modular zero-dependency scripts under the shared `window.MA` namespace:

1. **`js/levels.js` (`MA.levels`)**: Defines `LOGICAL_WIDTH = 1280`, `LOGICAL_HEIGHT = 720`, and `LEVEL_CONFIGS` containing 2 single-screen stages (`id: 1` and `id: 2`), plus `buildRuntimeLevel(levelId)`.
2. **`js/physics.js` (`MA.physics`)**: Pure state simulation functions:
   - `createVehicle(startX, startY)`
   - `stepVehicle(level, state, input, dt)` — Terrace clamping, ramp interpolation, pointer auto-navigation, pump docking, and rotary activation.
   - `applyPumpActivation(state, pump)` — Increments `activationCount`, triggers conveyor reversals on multiples of 3, and lifts up to 2 waiting intake parcels.
   - `stepParcels(level, state, dt)` — Spawns parcels from hillside feeders, transports along conveyors, interpolates helical lifting arcs, increments upper cistern fill counts, and increases `runoffOverflowPct` on drain spills.
   - `stepRunoffZones(level, state, dt)` — Evaluates periodic runoff spillways and applies sprite AABB collision damage + knockback.
   - `areAllCisternsFilled(state)` — Checks victory condition (`filled >= capacity` for all cisterns).
3. **`js/renderer.js` (`MA.GameRenderer`)**: Scales the `1280×720` world cleanly into any canvas aspect ratio and converts pointer coordinates via `clientToLogical()`.
4. **`js/audio.js` (`MA.audio`)**: Web Audio synthesizer producing rain ambience, rotary auger feedback, lift chimes, reversal alerts, cistern fill bells, and storm impacts.
5. **`js/ui.js` (`MA.UIManager`) & `js/main.js` (`MA.MonsoonGameApp`)**: Coordinates HUD updates, banners, pause/complete/gameover/victory modals, instant `R` restart, and keyboard/mouse events.
