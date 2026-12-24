# Changelog

## v2.1.0 — Expanded 5-Stage Hillside Campaign
- Added **3 new playable stages** (`js/levels.js`):
  - **Stage 3 (`CASCADE RESERVOIR SLUICES`)**: 3-tier switchback climb with 3 pumps and 5-parcel Cascade Cistern.
  - **Stage 4 (`CROSSFLOW AQUEDUCT SLUICES`)**: Dual hillside springs, 3 tiers, 6 pumps, Crown Aqueduct conveyor, and 8 total capacity across West/East Ridge cisterns.
  - **Stage 5 (`CYCLONE SUMMIT SLUICES`)**: 7 screw-pumps, 5 conveyors, 3 summit cisterns (9 parcels), and 4 monsoon runoff spillways.
- Upgraded `js/physics.js` with exact segment-distance ramp matching, multi-tier pointer click-to-move routing, and multi-feeder parcel spawning.
- Updated `index.html`, `css/style.css`, `js/ui.js`, and `js/main.js` for 5-stage navigation, dynamic stage transitions, and final campaign completion.
- Updated `tests/levels.test.js`, `tests/physics.test.js`, and `tests/ui.test.js` for 5-stage validation.

## v2.0.0 — G0751: Monsoon Archimedes Alignment
- Rebuilt level architecture into single-screen `1280×720` hillside paddy sluice gameplay with rotate-driven Archimedes screw lifting, every-3rd-activation conveyor reversals, and overflowing monsoon runoff sprite collisions.
