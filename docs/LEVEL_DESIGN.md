# Level Design Specification (5 Stages)

All levels render within a single `1280×720` scaled hillside paddy scene (no scrolling camera).

## Stage 1 — Calm Paddy Sluices (Guided Starter)
- **Terraces & Ramps**: 2 terraces (`y = 590, 410`) connected by 1 ramp (`190 → 310`).
- **Targets**: 1 Upper Cistern (**4 parcels**), 2 pumps, 2 conveyors, 1 calm runoff pool.

## Stage 2 — Surging Terrace Sluices (Multi-Node Reversal)
- **Terraces & Ramps**: 2 terraces (`y = 605, 425`) linked by twin West & East ramps.
- **Targets**: West & East Cisterns (**6 parcels**), 4 pumps, 3 reversing conveyors, 3 surging spillways.

## Stage 3 — Cascade Reservoir Sluices (3-Tier Switchback)
- **Terraces & Ramps**: 3 terraces (`y = 620, 475, 330`) connected by switchback ramps (`r3_low_mid`, `r3_mid_high`).
- **Targets**: Cascade Cistern (**5 parcels**), 3 pumps, 3 conveyors, 2 surging spillways.

## Stage 4 — Crossflow Aqueduct Sluices (Dual-Spring Relay)
- **Terraces & Ramps**: 3 terraces (`y = 620, 465, 325`) linked by 4 symmetric ramps.
- **Targets**: West Ridge + East Ridge Cisterns (**8 parcels**), 6 pumps, 4 conveyors, twin feeders, 3 spillways.

## Stage 5 — Cyclone Summit Sluices (Final Gauntlet)
- **Terraces & Ramps**: 3 terraces (`y = 622, 472, 328`) linked by 4 ramps.
- **Targets**: West Summit + Apex + East Summit Cisterns (**9 parcels**), 7 pumps, 5 conveyors, 4 cyclone spillways.
