/* js/levels.js — Five progressive hillside paddy sluice stages for Monsoon Archimedes */
(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;

  /**
   * 5 distinct playable levels:
   * - Stage 1: Guided starter stage (calm hillside paddy sluices)
   * - Stage 2: Advanced multi-node stage (every 3rd activation reverses adjacent conveyors + surging runoff)
   * - Stage 3: Cascade Reservoir Sluices (3-terrace ascent + dual surging spillways)
   * - Stage 4: Crossflow Aqueduct Sluices (dual springs, 3 tiers, 2 upper cisterns, synchronized reversals)
   * - Stage 5: Cyclone Summit Sluices (3 cisterns, 7 pumps, 4 conveyors, 4 monsoon spillways)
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
      subtitle: 'Multi-Node Reversal Stage',
      description:
        'Coordinate 4 screw-pumps across dual-tier hillside paddies to fill both upper cisterns (6 parcels) while every 3rd activation reverses conveyors and monsoon runoff surges.',
      parTimeSec: 95,
      rainIntensity: 1.15,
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
        { id: 'c2_l1', x1: 315, x2: 615, y: 589, dir: -1, speed: 92, leftCap: 'pump', rightCap: 'drain' },
        { id: 'c2_r1', x1: 665, x2: 965, y: 589, dir: 1, speed: 92, leftCap: 'drain', rightCap: 'pump' },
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
    },
    {
      id: 3,
      code: 'STAGE 3',
      name: 'CASCADE RESERVOIR SLUICES',
      subtitle: 'Three-Tier Hillside Ascent',
      description:
        'Relay water parcels up 3 terraced paddy levels via paired switchback ramps to fill the summit Cascade Cistern (5 parcels) under heavy rainfall.',
      parTimeSec: 110,
      rainIntensity: 1.25,
      lightning: true,
      parcelSpawnInterval: 2.9,
      maxActiveParcels: 8,
      overflowRisePerSpill: 11,
      overflowPassiveDrain: 0.9,
      terraces: [
        { id: 't_lower', x1: 95, x2: 1165, y: 620, label: 'Lower Basin Terrace' },
        { id: 't_mid', x1: 150, x2: 1135, y: 475, label: 'Middle Switchback Terrace' },
        { id: 't_high', x1: 230, x2: 1055, y: 330, label: 'Upper Weir Terrace' }
      ],
      ramps: [
        { id: 'r3_low_mid', x1: 165, y1: 620, x2: 260, y2: 475 },
        { id: 'r3_mid_high', x1: 1085, y1: 475, x2: 990, y2: 330 }
      ],
      feeders: [
        { x: 325, y: 565, conveyorId: 'c3_low', initialDir: 1 }
      ],
      conveyors: [
        { id: 'c3_low', x1: 270, x2: 710, y: 604, dir: 1, speed: 94, leftCap: 'drain', rightCap: 'pump' },
        { id: 'c3_mid', x1: 360, x2: 880, y: 459, dir: -1, speed: 98, leftCap: 'pump', rightCap: 'drain' },
        { id: 'c3_high', x1: 330, x2: 860, y: 314, dir: 1, speed: 102, leftCap: 'drain', rightCap: 'pump' }
      ],
      pumps: [
        {
          id: 'p3_low',
          name: 'Basin Lift Screw',
          x: 740,
          y: 620,
          terraceId: 't_lower',
          intakeX1: 690,
          intakeX2: 785,
          intakeY: 604,
          targetKind: 'conveyor',
          targetId: 'c3_mid',
          dropX: 740,
          dropY: 459,
          adjacentConveyors: ['c3_low', 'c3_mid']
        },
        {
          id: 'p3_mid',
          name: 'Switchback Screw',
          x: 330,
          y: 475,
          terraceId: 't_mid',
          intakeX1: 285,
          intakeX2: 375,
          intakeY: 459,
          targetKind: 'conveyor',
          targetId: 'c3_high',
          dropX: 380,
          dropY: 314,
          adjacentConveyors: ['c3_mid', 'c3_high']
        },
        {
          id: 'p3_high',
          name: 'Cascade Summit Screw',
          x: 890,
          y: 330,
          terraceId: 't_high',
          intakeX1: 840,
          intakeX2: 935,
          intakeY: 314,
          targetKind: 'cistern',
          targetId: 'cistern_cascade',
          dropX: 1005,
          dropY: 185,
          adjacentConveyors: ['c3_high']
        }
      ],
      cisterns: [
        { id: 'cistern_cascade', label: 'Cascade Cistern', x: 1005, y: 175, width: 132, height: 80, capacity: 5 }
      ],
      runoffZones: [
        {
          id: 'ro_3w',
          x: 515,
          yTop: 255,
          yBottom: 620,
          width: 68,
          mode: 'surge',
          cycleOffset: 0.8,
          warnDuration: 1.5,
          activeDuration: 2.3,
          idleDuration: 4.4,
          damage: 25
        },
        {
          id: 'ro_3e',
          x: 815,
          yTop: 390,
          yBottom: 620,
          width: 66,
          mode: 'surge',
          cycleOffset: 4.1,
          warnDuration: 1.5,
          activeDuration: 2.3,
          idleDuration: 4.4,
          damage: 25
        }
      ],
      tips: [
        { trigger: 'start', text: '3-tier ascent! Relay water parcels up Lower -> Middle -> Upper Weir to fill Cascade Cistern.' },
        { trigger: 'reversal', text: 'Switchback conveyors reversed! Spin any docked pump through 3 activations to flip flow.' }
      ]
    },
    {
      id: 4,
      code: 'STAGE 4',
      name: 'CROSSFLOW AQUEDUCT SLUICES',
      subtitle: 'Dual-Spring Relay Stage',
      description:
        'Harvest twin outer hillside springs across 3 terraces and route the shared crown aqueduct to fill both West and East cisterns (8 parcels).',
      parTimeSec: 125,
      rainIntensity: 1.35,
      lightning: true,
      parcelSpawnInterval: 2.7,
      maxActiveParcels: 9,
      overflowRisePerSpill: 12,
      overflowPassiveDrain: 0.85,
      terraces: [
        { id: 't_lower', x1: 80, x2: 1200, y: 620, label: 'Outer Spring Basin' },
        { id: 't_mid', x1: 120, x2: 1160, y: 465, label: 'Crossflow Aqueduct Deck' },
        { id: 't_high', x1: 340, x2: 940, y: 325, label: 'Crown Sluice Ridge' }
      ],
      ramps: [
        { id: 'r4_ll', x1: 145, y1: 620, x2: 235, y2: 465 },
        { id: 'r4_lr', x1: 1135, y1: 620, x2: 1045, y2: 465 },
        { id: 'r4_hl', x1: 300, y1: 465, x2: 380, y2: 325 },
        { id: 'r4_hr', x1: 980, y1: 465, x2: 900, y2: 325 }
      ],
      feeders: [
        { x: 225, y: 565, conveyorId: 'c4_l1', spawnX: 225 },
        { x: 1055, y: 565, conveyorId: 'c4_r1', spawnX: 1055 }
      ],
      conveyors: [
        { id: 'c4_l1', x1: 185, x2: 485, y: 604, dir: 1, speed: 96, leftCap: 'drain', rightCap: 'pump' },
        { id: 'c4_r1', x1: 795, x2: 1095, y: 604, dir: -1, speed: 96, leftCap: 'pump', rightCap: 'drain' },
        { id: 'c4_mid', x1: 380, x2: 900, y: 449, dir: -1, speed: 102, leftCap: 'pump', rightCap: 'pump' },
        { id: 'c4_top', x1: 455, x2: 825, y: 309, dir: -1, speed: 104, leftCap: 'pump', rightCap: 'pump' }
      ],
      pumps: [
        {
          id: 'p4_l1',
          name: 'West Spring Screw',
          x: 515,
          y: 620,
          terraceId: 't_lower',
          intakeX1: 465,
          intakeX2: 555,
          intakeY: 604,
          targetKind: 'conveyor',
          targetId: 'c4_mid',
          dropX: 520,
          dropY: 449,
          adjacentConveyors: ['c4_l1', 'c4_mid']
        },
        {
          id: 'p4_r1',
          name: 'East Spring Screw',
          x: 765,
          y: 620,
          terraceId: 't_lower',
          intakeX1: 725,
          intakeX2: 815,
          intakeY: 604,
          targetKind: 'conveyor',
          targetId: 'c4_mid',
          dropX: 760,
          dropY: 449,
          adjacentConveyors: ['c4_r1', 'c4_mid']
        },
        {
          id: 'p4_ml',
          name: 'Aqueduct West Screw',
          x: 355,
          y: 465,
          terraceId: 't_mid',
          intakeX1: 315,
          intakeX2: 410,
          intakeY: 449,
          targetKind: 'conveyor',
          targetId: 'c4_top',
          dropX: 525,
          dropY: 309,
          adjacentConveyors: ['c4_mid', 'c4_top']
        },
        {
          id: 'p4_mr',
          name: 'Aqueduct East Screw',
          x: 925,
          y: 465,
          terraceId: 't_mid',
          intakeX1: 870,
          intakeX2: 965,
          intakeY: 449,
          targetKind: 'conveyor',
          targetId: 'c4_top',
          dropX: 755,
          dropY: 309,
          adjacentConveyors: ['c4_mid', 'c4_top']
        },
        {
          id: 'p4_top_l',
          name: 'West Crown Screw',
          x: 430,
          y: 325,
          terraceId: 't_high',
          intakeX1: 410,
          intakeX2: 480,
          intakeY: 309,
          targetKind: 'cistern',
          targetId: 'cistern_4w',
          dropX: 250,
          dropY: 185,
          adjacentConveyors: ['c4_top']
        },
        {
          id: 'p4_top_r',
          name: 'East Crown Screw',
          x: 850,
          y: 325,
          terraceId: 't_high',
          intakeX1: 800,
          intakeX2: 870,
          intakeY: 309,
          targetKind: 'cistern',
          targetId: 'cistern_4e',
          dropX: 1030,
          dropY: 185,
          adjacentConveyors: ['c4_top']
        }
      ],
      cisterns: [
        { id: 'cistern_4w', label: 'West Ridge Cistern', x: 250, y: 175, width: 128, height: 80, capacity: 4 },
        { id: 'cistern_4e', label: 'East Ridge Cistern', x: 1030, y: 175, width: 128, height: 80, capacity: 4 }
      ],
      runoffZones: [
        {
          id: 'ro_4w',
          x: 315,
          yTop: 520,
          yBottom: 620,
          width: 66,
          mode: 'surge',
          cycleOffset: 0.9,
          warnDuration: 1.45,
          activeDuration: 2.3,
          idleDuration: 4.3,
          damage: 25
        },
        {
          id: 'ro_4c',
          x: 640,
          yTop: 255,
          yBottom: 620,
          width: 72,
          mode: 'surge',
          cycleOffset: 3.4,
          warnDuration: 1.45,
          activeDuration: 2.3,
          idleDuration: 4.5,
          damage: 25
        },
        {
          id: 'ro_4e',
          x: 965,
          yTop: 520,
          yBottom: 620,
          width: 66,
          mode: 'surge',
          cycleOffset: 6.1,
          warnDuration: 1.45,
          activeDuration: 2.3,
          idleDuration: 4.3,
          damage: 25
        }
      ],
      tips: [
        { trigger: 'start', text: 'Twin springs feed left and right! Lift parcels through Crossflow Aqueduct up to the Crown Ridge.' },
        { trigger: 'reversal', text: 'Conveyors reversed! Use 3rd-activation flips to feed both West Ridge and East Ridge cisterns.' }
      ]
    },
    {
      id: 5,
      code: 'STAGE 5',
      name: 'CYCLONE SUMMIT SLUICES',
      subtitle: 'Final Monsoon Gauntlet',
      description:
        'Stabilize all 3 summit cisterns (9 parcels) across 7 screw-pumps and 4 crisscrossing conveyors as intense cyclone runoff surges lash every tier.',
      parTimeSec: 145,
      rainIntensity: 1.5,
      lightning: true,
      parcelSpawnInterval: 2.5,
      maxActiveParcels: 10,
      overflowRisePerSpill: 12,
      overflowPassiveDrain: 0.75,
      terraces: [
        { id: 't_lower', x1: 75, x2: 1205, y: 622, label: 'Cyclone Intake Basin' },
        { id: 't_mid', x1: 115, x2: 1165, y: 472, label: 'Split Terrace Weir' },
        { id: 't_high', x1: 270, x2: 1010, y: 328, label: 'Summit Reservoir Deck' }
      ],
      ramps: [
        { id: 'r5_ll', x1: 135, y1: 622, x2: 220, y2: 472 },
        { id: 'r5_lr', x1: 1145, y1: 622, x2: 1060, y2: 472 },
        { id: 'r5_hl', x1: 265, y1: 472, x2: 340, y2: 328 },
        { id: 'r5_hr', x1: 1015, y1: 472, x2: 940, y2: 328 }
      ],
      feeders: [
        {
          x: 640,
          y: 562,
          alternateConveyors: ['c5_l1', 'c5_r1'],
          spawnXByConveyor: { c5_l1: 580, c5_r1: 700 }
        }
      ],
      conveyors: [
        { id: 'c5_l1', x1: 300, x2: 610, y: 606, dir: -1, speed: 98, leftCap: 'pump', rightCap: 'drain' },
        { id: 'c5_r1', x1: 670, x2: 980, y: 606, dir: 1, speed: 98, leftCap: 'drain', rightCap: 'pump' },
        { id: 'c5_mid_w', x1: 280, x2: 530, y: 456, dir: 1, speed: 104, leftCap: 'drain', rightCap: 'pump' },
        { id: 'c5_mid_e', x1: 750, x2: 1000, y: 456, dir: -1, speed: 104, leftCap: 'pump', rightCap: 'drain' },
        { id: 'c5_high', x1: 380, x2: 900, y: 312, dir: -1, speed: 106, leftCap: 'pump', rightCap: 'pump' }
      ],
      pumps: [
        {
          id: 'p5_l1',
          name: 'West Basin Screw',
          x: 275,
          y: 622,
          terraceId: 't_lower',
          intakeX1: 235,
          intakeX2: 325,
          intakeY: 606,
          targetKind: 'conveyor',
          targetId: 'c5_mid_w',
          dropX: 345,
          dropY: 456,
          adjacentConveyors: ['c5_l1', 'c5_mid_w']
        },
        {
          id: 'p5_r1',
          name: 'East Basin Screw',
          x: 1005,
          y: 622,
          terraceId: 't_lower',
          intakeX1: 955,
          intakeX2: 1045,
          intakeY: 606,
          targetKind: 'conveyor',
          targetId: 'c5_mid_e',
          dropX: 935,
          dropY: 456,
          adjacentConveyors: ['c5_r1', 'c5_mid_e']
        },
        {
          id: 'p5_mw',
          name: 'West Weir Screw',
          x: 545,
          y: 472,
          terraceId: 't_mid',
          intakeX1: 500,
          intakeX2: 585,
          intakeY: 456,
          targetKind: 'conveyor',
          targetId: 'c5_high',
          dropX: 540,
          dropY: 312,
          adjacentConveyors: ['c5_mid_w', 'c5_high']
        },
        {
          id: 'p5_me',
          name: 'East Weir Screw',
          x: 735,
          y: 472,
          terraceId: 't_mid',
          intakeX1: 695,
          intakeX2: 780,
          intakeY: 456,
          targetKind: 'conveyor',
          targetId: 'c5_high',
          dropX: 740,
          dropY: 312,
          adjacentConveyors: ['c5_mid_e', 'c5_high']
        },
        {
          id: 'p5_top_w',
          name: 'West Summit Screw',
          x: 360,
          y: 328,
          terraceId: 't_high',
          intakeX1: 345,
          intakeX2: 415,
          intakeY: 312,
          targetKind: 'cistern',
          targetId: 'cistern_5w',
          dropX: 205,
          dropY: 185,
          adjacentConveyors: ['c5_high']
        },
        {
          id: 'p5_top_c',
          name: 'Apex Cistern Screw',
          x: 640,
          y: 328,
          terraceId: 't_high',
          intakeX1: 605,
          intakeX2: 675,
          intakeY: 312,
          targetKind: 'cistern',
          targetId: 'cistern_5c',
          dropX: 640,
          dropY: 185,
          adjacentConveyors: ['c5_high']
        },
        {
          id: 'p5_top_e',
          name: 'East Summit Screw',
          x: 920,
          y: 328,
          terraceId: 't_high',
          intakeX1: 865,
          intakeX2: 935,
          intakeY: 312,
          targetKind: 'cistern',
          targetId: 'cistern_5e',
          dropX: 1075,
          dropY: 185,
          adjacentConveyors: ['c5_high']
        }
      ],
      cisterns: [
        { id: 'cistern_5w', label: 'West Summit', x: 205, y: 175, width: 120, height: 78, capacity: 3 },
        { id: 'cistern_5c', label: 'Apex Cistern', x: 640, y: 175, width: 122, height: 78, capacity: 3 },
        { id: 'cistern_5e', label: 'East Summit', x: 1075, y: 175, width: 120, height: 78, capacity: 3 }
      ],
      runoffZones: [
        {
          id: 'ro_5w',
          x: 450,
          yTop: 255,
          yBottom: 622,
          width: 66,
          mode: 'surge',
          cycleOffset: 0.7,
          warnDuration: 1.4,
          activeDuration: 2.4,
          idleDuration: 4.1,
          damage: 25
        },
        {
          id: 'ro_5c',
          x: 640,
          yTop: 385,
          yBottom: 622,
          width: 72,
          mode: 'surge',
          cycleOffset: 3.1,
          warnDuration: 1.4,
          activeDuration: 2.4,
          idleDuration: 4.2,
          damage: 25
        },
        {
          id: 'ro_5e',
          x: 830,
          yTop: 255,
          yBottom: 622,
          width: 66,
          mode: 'surge',
          cycleOffset: 5.5,
          warnDuration: 1.4,
          activeDuration: 2.4,
          idleDuration: 4.1,
          damage: 25
        },
        {
          id: 'ro_5rim',
          x: 1095,
          yTop: 515,
          yBottom: 622,
          width: 64,
          mode: 'surge',
          cycleOffset: 2.0,
          warnDuration: 1.4,
          activeDuration: 2.2,
          idleDuration: 4.5,
          damage: 25
        }
      ],
      tips: [
        { trigger: 'start', text: 'Cyclone Summit Finale! Fill West, Apex, and East Summit cisterns while dodging 4 monsoon spillways.' },
        { trigger: 'reversal', text: '3rd Activation flipped summit flow! Intercept center parcels at Apex Screw or cycle back.' }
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
    const startX = cfg.id === 1 ? 520 : cfg.id === 3 ? 460 : 540;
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

    // Seed initial parcels so every stage starts immediately playable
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
    } else if (cfg.id === 2) {
      initialParcels.push(
        { id: 1, x: 520, y: 589, vx: 0, vy: 0, state: 'conveyor', conveyorId: 'c2_l1', liftData: null },
        { id: 2, x: 760, y: 589, vx: 0, vy: 0, state: 'conveyor', conveyorId: 'c2_r1', liftData: null }
      );
    } else if (cfg.id === 3) {
      initialParcels.push({
        id: 1,
        x: 410,
        y: 604,
        vx: 0,
        vy: 0,
        state: 'conveyor',
        conveyorId: 'c3_low',
        liftData: null
      });
    } else if (cfg.id === 4) {
      initialParcels.push(
        { id: 1, x: 260, y: 604, vx: 0, vy: 0, state: 'conveyor', conveyorId: 'c4_l1', liftData: null },
        { id: 2, x: 1020, y: 604, vx: 0, vy: 0, state: 'conveyor', conveyorId: 'c4_r1', liftData: null }
      );
    } else {
      initialParcels.push(
        { id: 1, x: 540, y: 606, vx: 0, vy: 0, state: 'conveyor', conveyorId: 'c5_l1', liftData: null },
        { id: 2, x: 740, y: 606, vx: 0, vy: 0, state: 'conveyor', conveyorId: 'c5_r1', liftData: null }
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
