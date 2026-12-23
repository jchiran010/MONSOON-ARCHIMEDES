/* js/levels.js — Two distinct hillside paddy sluice stages for G0751: Monsoon Archimedes */
(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;

  /**
   * Exactly 2 distinct playable levels per G0751 specification:
   * - Level 1: Guided starter stage (calm hillside paddy sluices)
   * - Level 2: Advanced multi-node stage (every 3rd activation reverses adjacent conveyors + active overflowing monsoon runoff)
   */
  const LEVEL_CONFIGS = [
    {
      id: 1,
      code: 'STAGE 1',
      name: 'CALM PADDY SLUICES',
      subtitle: 'Guided Starter Stage',
      description:
        'Practice driving along hillside terraces and rotating Archimedes screw-pumps to lift 4 water parcels to the upper cistern across calm paddy sluices.',
      parTimeSec: 65,
      rainIntensity: 0.55,
      lightning: false,
      parcelSpawnInterval: 3.4,
      maxActiveParcels: 5,
      overflowRisePerSpill: 8,
      overflowPassiveDrain: 1.8,
      terraces: [
        { id: 't_lower', x1: 110, x2: 1120, y: 590, label: 'Lower Paddy Terrace' },
        { id: 't_mid', x1: 170, x2: 1120, y: 410, label: 'Middle Sluice Terrace' }
      ],
      ramps: [
        { id: 'r_left', x1: 190, y1: 590, x2: 310, y2: 410 }
      ],
      feeders: [
        { x: 350, y: 545, conveyorId: 'c1_lower', initialDir: 1 }
      ],
      conveyors: [
        { id: 'c1_lower', x1: 260, x2: 630, y: 574, dir: 1, speed: 82, leftCap: 'weir', rightCap: 'pump' },
        { id: 'c1_mid', x1: 420, x2: 910, y: 394, dir: 1, speed: 86, leftCap: 'weir', rightCap: 'pump' }
      ],
      pumps: [
        {
          id: 'p1_lower',
          name: 'Lower Screw-Pump',
          x: 660,
          y: 590,
          terraceId: 't_lower',
          intakeX1: 615,
          intakeX2: 705,
          intakeY: 574,
          targetKind: 'conveyor',
          targetId: 'c1_mid',
          dropX: 660,
          dropY: 394,
          adjacentConveyors: ['c1_lower', 'c1_mid']
        },
        {
          id: 'p1_mid',
          name: 'Upper Cistern Screw',
          x: 940,
          y: 410,
          terraceId: 't_mid',
          intakeX1: 895,
          intakeX2: 985,
          intakeY: 394,
          targetKind: 'cistern',
          targetId: 'cistern_1',
          dropX: 980,
          dropY: 225,
          adjacentConveyors: ['c1_mid']
        }
      ],
      cisterns: [
        { id: 'cistern_1', label: 'Upper Cistern', x: 980, y: 215, width: 130, height: 84, capacity: 4 }
      ],
      runoffZones: [
        // Calm shallow runoff puddle on far right end of lower terrace (gentle tutorial hazard)
        {
          id: 'ro_calm',
          x: 1030,
          yTop: 550,
          yBottom: 590,
          width: 78,
          mode: 'staticPool',
          cycleOffset: 0,
          warnDuration: 1.5,
          activeDuration: 2.0,
          idleDuration: 99,
          damage: 12
        }
      ],
      tips: [
        { trigger: 'start', text: 'Drive to Lower Screw-Pump (A/D or Click) and hold Space / E / Click to rotate and lift parcels!' },
        { trigger: 'lifted1', text: 'Great! Climb the left stone ramp (W / ↑ or click upper terrace) to reach the Upper Cistern Screw.' },
        { trigger: 'reversal', text: 'Every 3rd activation reverses adjacent conveyors! Rotate any screw-pump to cycle flow back.' }
      ]
    },
    {
      id: 2,
      code: 'STAGE 2',
      name: 'SURGING TERRACE SLUICES',
      subtitle: 'Advanced Multi-Node Stage',
      description:
        'Coordinate 4 screw-pumps across multi-tier hillside paddies to fill both upper cisterns (6 parcels) as every 3rd activation reverses conveyors and overflowing monsoon runoff surges.',
      parTimeSec: 95,
      rainIntensity: 1.2,
      lightning: true,
      parcelSpawnInterval: 2.8,
      maxActiveParcels: 8,
      overflowRisePerSpill: 12,
      overflowPassiveDrain: 1.0,
      terraces: [
        { id: 't_lower', x1: 90, x2: 1190, y: 605, label: 'Lower Paddy Basin' },
        { id: 't_mid', x1: 130, x2: 1150, y: 425, label: 'Upper Sluice Terrace' }
      ],
      ramps: [
        { id: 'r_left', x1: 145, y1: 605, x2: 245, y2: 425 },
        { id: 'r_right', x1: 1135, y1: 605, x2: 1035, y2: 425 }
      ],
      feeders: [
        { x: 640, y: 545, alternateConveyors: ['c2_l1', 'c2_r1'] }
      ],
      conveyors: [
        // Lower-left flows left to Pump L1 (or right to center runoff drain if reversed)
        { id: 'c2_l1', x1: 315, x2: 615, y: 589, dir: -1, speed: 92, leftCap: 'pump', rightCap: 'drain' },
        // Lower-right flows right to Pump R1 (or left to center runoff drain if reversed)
        { id: 'c2_r1', x1: 665, x2: 965, y: 589, dir: 1, speed: 92, leftCap: 'drain', rightCap: 'pump' },
        // Middle shared conveyor routes parcels between Pump L2 (West Cistern) and Pump R2 (East Cistern)
        { id: 'c2_mid', x1: 385, x2: 895, y: 409, dir: -1, speed: 96, leftCap: 'pump', rightCap: 'pump' }
      ],
      pumps: [
        {
          id: 'p2_l1',
          name: 'West Lower Screw',
          x: 285,
          y: 605,
          terraceId: 't_lower',
          intakeX1: 245,
          intakeX2: 335,
          intakeY: 589,
          targetKind: 'conveyor',
          targetId: 'c2_mid',
          dropX: 410,
          dropY: 409,
          adjacentConveyors: ['c2_l1', 'c2_mid']
        },
        {
          id: 'p2_r1',
          name: 'East Lower Screw',
          x: 995,
          y: 605,
          terraceId: 't_lower',
          intakeX1: 945,
          intakeX2: 1035,
          intakeY: 589,
          targetKind: 'conveyor',
          targetId: 'c2_mid',
          dropX: 870,
          dropY: 409,
          adjacentConveyors: ['c2_r1', 'c2_mid']
        },
        {
          id: 'p2_l2',
          name: 'West Cistern Screw',
          x: 355,
          y: 425,
          terraceId: 't_mid',
          intakeX1: 315,
          intakeX2: 405,
          intakeY: 409,
          targetKind: 'cistern',
          targetId: 'cistern_west',
          dropX: 255,
          dropY: 220,
          adjacentConveyors: ['c2_mid']
        },
        {
          id: 'p2_r2',
          name: 'East Cistern Screw',
          x: 925,
          y: 425,
          terraceId: 't_mid',
          intakeX1: 875,
          intakeX2: 965,
          intakeY: 409,
          targetKind: 'cistern',
          targetId: 'cistern_east',
          dropX: 1025,
          dropY: 220,
          adjacentConveyors: ['c2_mid']
        }
      ],
      cisterns: [
        { id: 'cistern_west', label: 'West Cistern', x: 255, y: 210, width: 126, height: 84, capacity: 3 },
        { id: 'cistern_east', label: 'East Cistern', x: 1025, y: 210, width: 126, height: 84, capacity: 3 }
      ],
      runoffZones: [
        // Active overflowing monsoon runoff spillways forcing rapid repositioning
        {
          id: 'ro_west',
          x: 470,
          yTop: 290,
          yBottom: 605,
          width: 66,
          mode: 'surge',
          cycleOffset: 1.0,
          warnDuration: 1.6,
          activeDuration: 2.3,
          idleDuration: 4.5,
          damage: 25
        },
        {
          id: 'ro_center',
          x: 640,
          yTop: 290,
          yBottom: 605,
          width: 72,
          mode: 'surge',
          cycleOffset: 4.2,
          warnDuration: 1.6,
          activeDuration: 2.3,
          idleDuration: 4.8,
          damage: 25
        },
        {
          id: 'ro_east',
          x: 810,
          yTop: 290,
          yBottom: 605,
          width: 66,
          mode: 'surge',
          cycleOffset: 7.4,
          warnDuration: 1.6,
          activeDuration: 2.3,
          idleDuration: 4.5,
          damage: 25
        }
      ],
      tips: [
        { trigger: 'start', text: 'Multi-node sluice active! Watch warning markers for overflowing monsoon runoff and reposition fast.' },
        { trigger: 'reversal', text: '3rd Activation reversed adjacent conveyors! Route middle flow between West and East cisterns.' }
      ]
    }
  ];

  function getLevelConfig(levelId) {
    return LEVEL_CONFIGS.find((l) => l.id === levelId) || LEVEL_CONFIGS[0];
  }

  function getLevelSummary(levelId) {
    const cfg = getLevelConfig(levelId);
    const totalCapacity = cfg.cisterns.reduce((sum, c) => sum + c.capacity, 0);
    return {
      id: cfg.id,
      code: cfg.code,
      name: cfg.name,
      pumpCount: cfg.pumps.length,
      conveyorCount: cfg.conveyors.length,
      cisternCount: cfg.cisterns.length,
      totalCapacity,
      runoffHazardCount: cfg.runoffZones.length
    };
  }

  function buildRuntimeLevel(levelId) {
    const cfg = getLevelConfig(levelId);
    const startTerrace = cfg.terraces[0];
    const startX = cfg.id === 1 ? 520 : 540;
    const startY = startTerrace.y;

    const conveyors = cfg.conveyors.map((c) => ({
      ...c,
      initialDir: c.dir,
      flashTimer: 0
    }));

    const pumps = cfg.pumps.map((p) => ({
      ...p,
      screwAngle: 0,
      rotationProgress: 0,
      pulseTimer: 0
    }));

    const cisterns = cfg.cisterns.map((c) => ({
      ...c,
      filled: 0
    }));

    const runoffZones = cfg.runoffZones.map((r) => ({
      ...r,
      phaseState: r.mode === 'staticPool' ? 'active' : 'idle',
      intensity: r.mode === 'staticPool' ? 1 : 0
    }));

    // Seed initial parcels so gameplay begins immediately
    const initialParcels = [];
    if (cfg.id === 1) {
      initialParcels.push({
        id: 1,
        x: 420,
        y: 574,
        vx: 0,
        vy: 0,
        state: 'conveyor',
        conveyorId: 'c1_lower',
        liftData: null
      });
    } else {
      initialParcels.push(
        {
          id: 1,
          x: 520,
          y: 589,
          vx: 0,
          vy: 0,
          state: 'conveyor',
          conveyorId: 'c2_l1',
          liftData: null
        },
        {
          id: 2,
          x: 760,
          y: 589,
          vx: 0,
          vy: 0,
          state: 'conveyor',
          conveyorId: 'c2_r1',
          liftData: null
        }
      );
    }

    return {
      config: cfg,
      startX,
      startY,
      conveyors,
      pumps,
      cisterns,
      runoffZones,
      initialParcels,
      triggeredTips: new Set()
    };
  }

  MA.levels = {
    ALL: LEVEL_CONFIGS,
    LOGICAL_WIDTH,
    LOGICAL_HEIGHT,
    getLevelConfig,
    getLevelSummary,
    buildRuntimeLevel
  };
})(window);
