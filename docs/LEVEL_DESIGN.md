# Level Design Specification (G0751)

All levels render within a single `1280×720` scaled hillside paddy scene (no scrolling camera).

## Stage 1 — Calm Paddy Sluices (Guided Starter)
- **Terraces & Ramps**: Lower Paddy Terrace (`y = 590`) and Middle Sluice Terrace (`y = 410`) connected by a stone ramp (`x = 190 → 310`).
- **Sluice Network**: Feeder at `x = 350` drops parcels onto `c1_lower` → Lower Screw-Pump (`p1_lower`, `x = 660`) → `c1_mid` → Upper Cistern Screw (`p1_mid`, `x = 940`) → `cistern_1` (Capacity: **4 parcels**).
- **Hazard**: Gentle static shallow runoff pool at the right end of the lower terrace (`ro_calm`).

## Stage 2 — Surging Terrace Sluices (Advanced Multi-Node)
- **Terraces & Ramps**: Lower Paddy Basin (`y = 605`) and Upper Sluice Terrace (`y = 425`) linked by twin West (`x = 145 → 245`) and East (`x = 1135 → 1035`) stone ramps.
- **Sluice Network**: Central hillside feeder (`x = 640`) alternates parcels left (`c2_l1`) and right (`c2_r1`) toward West Lower Screw (`p2_l1`) and East Lower Screw (`p2_r1`). Both lift onto the shared bidirectional upper conveyor (`c2_mid`), which routes parcels either left to West Cistern Screw (`p2_l2` → **3 parcels**) or right to East Cistern Screw (`p2_r2` → **3 parcels**).
- **Reversal Strategy**: Completing Stage 2 requires deliberately coordinating the **every-3rd-activation conveyor reversal** on `p2_l1`, `p2_r1`, `p2_l2`, and `p2_r2` so `c2_mid` feeds both West and East cisterns while preventing `c2_l1`/`c2_r1` from draining into center overflow.
- **Hazards**: 3 staggered overflowing monsoon runoff spillways (`ro_west` at `x = 470`, `ro_center` at `x = 640`, `ro_east` at `x = 810`) cycle through `idle → warning (1.6s) → active (2.3s)`.
