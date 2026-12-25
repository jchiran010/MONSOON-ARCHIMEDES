# Play Rules & Single-Stretch Walkthrough Reference (Stages 1–5)

## Core Play Rules
1. **Objective**: Fill every **Upper Cistern** shown on the hillside by rotating Archimedes screw-pumps with your rotate-driven buggy before overflowing monsoon runoff destroys your hull (`0%` Hull Integrity) or floods the sluice basin (`100%` Runoff Overflow).
2. **Driving & Terrace Ramps**:
   - Move horizontally along stone paddy terraces with `A` / `D` (`←` / `→`) or by clicking any terrace on the canvas.
   - Climb or descend diagonal stone ramps using `W` / `S` (`↑` / `↓`) or clicking the destination terrace.
3. **Rotate-Driven Screw-Pumps**:
   - Park inside a glowing circular screw-pump dock ring and hold `Space`, `E`, `Q`, left-click, or scroll the mouse wheel to turn the Archimedes auger (`~0.85s` per activation).
   - Each full activation lifts up to **2 water parcels** currently inside the pump's intake zone.
4. **Every 3rd Activation Reverses Adjacent Conveyors**:
   - Activations `#3, #6, #9...` automatically reverse the flow direction of all conveyor channels linked to that pump (`SCREW ACTIVATIONS` highlights amber on `#2`, `#5`, `#8...` with `NEXT REVERSES!`).
   - Empty pumps still count toward activations, allowing you to intentionally cycle any reversed conveyor back into position.
5. **Overflowing Monsoon Runoff**:
   - Amber dashed warning columns (`RUNOFF SURGE!`) give ~1.4–1.6s notice before active torrents hit (`-25%` hull integrity per hit). Wait outside warning corridors until the surge clears.

---

## Single-Stretch Finishing Walkthrough (Stage by Stage)

- **Stage 1 — `CALM PADDY SLUICES` (Target: `4 / 4`)**
  1. Drive right from start (`520`) to **Lower Screw-Pump** (`660`).
  2. Wait as parcels arrive from the feeder and rotate to lift parcels up to `c1_mid` (if Activation #3 flips `c1_lower`/`c1_mid`, cycle #4–#6 right away before climbing).
  3. Drive left to the stone ramp (`190`), hold `W` to climb onto the middle terrace, drive right to **Upper Cistern Screw** (`940`), and lift all 4 parcels into `cistern_1`.

- **Stage 2 — `SURGING TERRACE SLUICES` (Target: `6 / 6` = `3 West + 3 East`)**
  1. Alternate between **West Lower Screw** (`285`) and **East Lower Screw** (`995`) to lift 3+ parcels onto the upper conveyor `c2_mid` (watch the 3 staggered runoff spillways!).
  2. Climb the left ramp (`145 → 245`) to **West Cistern Screw** (`355`) and fill `West Cistern` (`3/3`).
  3. When Activation #3/#6 flips `c2_mid` eastward (or cycle `p2_r2` directly), drive to **East Cistern Screw** (`925`) and fill `East Cistern` (`3/3`).

- **Stage 3 — `CASCADE RESERVOIR SLUICES` (Target: `5 / 5`)**
  1. Lift lower parcels at **Basin Lift Screw** (`740`) up to `c3_mid`.
  2. Climb the left switchback ramp (`165 → 260`) to **Switchback Screw** (`330`) and lift parcels onto `c3_high` (cycling 3 activations if `c3_mid` flips toward drain).
  3. Drive right across `t_mid`, climb the east ramp (`1085 → 990`) to **Cascade Summit Screw** (`890`), and fill `Cascade Cistern` (`5/5`).

- **Stage 4 — `CROSSFLOW AQUEDUCT SLUICES` (Target: `8 / 8` = `4 West + 4 East`)**
  1. Clear parcels from both outer springs (**West Spring Screw** `515` and **East Spring Screw** `765`) onto `c4_mid`.
  2. Climb to `t_mid` and lift via **Aqueduct West** (`355`) / **Aqueduct East** (`925`) onto `c4_top`.
  3. Climb to `t_high`, fill **West Crown Screw** (`430` → `4/4`), use a 3rd-activation flip on `c4_top`, and fill **East Crown Screw** (`850` → `4/4`).

- **Stage 5 — `CYCLONE SUMMIT SLUICES` (Target: `9 / 9` = `3 West + 3 Apex + 3 East`)**
  1. Lift lower parcels from **West Basin Screw** (`275`) and **East Basin Screw** (`1005`) onto `c5_mid_w` / `c5_mid_e`.
  2. Climb to `t_mid` (`y=472`) and transfer parcels via **West Weir Screw** (`545`) and **East Weir Screw** (`735`) onto `c5_high`.
  3. Climb to `t_high` (`y=328`) and fill **West Summit** (`360`), **Apex Cistern** (`640`), and **East Summit** (`920`) while flipping `c5_high` via every-3rd activation and dodging the 4 cyclone spillways.

---

## Interactive Live Walkthrough & WebM Recording in Browser
Every stage card in **Select Stage (1–5)** and the in-game **🎬 Demo** / **⏺ Rec Video** HUD buttons include a **built-in single-stretch walkthrough player** (`js/walkthrough.js`) that plays the real physics engine from start to stage clear and lets you download a single-stretch `.webm` recording of each stage directly from the canvas.
