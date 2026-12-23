# Changelog

## v2.0.0 — G0751: Monsoon Archimedes Alignment
- Rebuilt level architecture into **2 distinct single-screen stages** (`STAGE 1: CALM PADDY SLUICES` and `STAGE 2: SURGING TERRACE SLUICES`) in a scaled `1280×720` logical playfield (`js/levels.js`).
- Implemented the **terrace-sluice Archimedes (rotate-driven vehicle)** mechanic in `js/physics.js`: driving along terraces, climbing stone ramps, docking at screw-pump nodes, and rotating helical screws to lift water parcels upward.
- Added the **every-3rd-activation conveyor reversal** rule (`activationCount % 3 === 0` flips `pump.adjacentConveyors`).
- Added **overflowing monsoon runoff sprite collisions** with idle → warning → active surge cycles, hull integrity damage, and basin drain overflow (`runoffOverflowPct`).
- Rebuilt `js/renderer.js`, `js/audio.js`, `js/ui.js`, `js/main.js`, `index.html`, and CSS for G0751 keyboard + mouse input (click-to-move, hold-to-rotate, mouse wheel) and instant restart (`R`).
- Rewrote `tests/levels.test.js`, `tests/physics.test.js`, `tests/ui.test.js`, and `tests/audio.test.js` for 100% G0751 coverage.
