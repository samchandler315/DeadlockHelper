/* =========================================================================
   DEADLOCK HELPER — MAP DATA
   -------------------------------------------------------------------------
   Coordinates are on a 1024 x 1024 grid that matches assets/map-empty.webp,
   with the Hidden King base at the BOTTOM and Archmother at the TOP.
   Picking Archmother rotates the whole map 180° so your base is at the
   bottom, like the in-game minimap.

   Marker positions: the Deadlock Labs interactive map
   (deadlocklabs.gg/tools/map). Timers: deadlockhandbook.com and
   deadlock.wiki (Nov 2026 patch). Valve changes these often — update TIMERS
   after a big patch.
   ========================================================================= */

const MAP_SIZE = 1024;

const TEAMS = {
  hiddenking: { name: "Hidden King", color: "#f0962e" },
  archmother: { name: "Archmother", color: "#4f8ee0" },
};
const ENEMY_COLOR = "#e5484d";

const LANES = {
  yellow: { name: "York", color: "#f5c63c" },
  blue: { name: "Broadway", color: "#3fb6ec" },
  green: { name: "Greenwich", color: "#5fcf72" },
};

/* Jungle district on YOUR side of each lane. */
const DISTRICTS = {
  hiddenking: { yellow: "Haunted Lot", blue: "Broadway", green: "Chinatown" },
  archmother: { yellow: "Sunken Plaza", blue: "Broadway", green: "Theater" },
};

/* Spawn timers in minutes. */
const TIMERS = {
  camp1: { first: 2, respawn: "1:25" },
  camp2: { first: 5, respawn: "4:40" },
  camp3: { first: 8, respawn: "5:20" },
  sinner: { first: 8, respawn: "5:00" },
  crate: { first: 3, respawn: "2:45" },
  tough: { first: 3, respawn: "2:45" },
  statue: { first: 3, respawn: "2:45" },
  bridgebuff: { first: 5, respawn: "5:00" },
  urn: { first: 10, respawn: "5:00" },
  rift: { first: 11, respawn: "~7:00" },
};

const EVENTS = [
  { t: 2, label: "Small camps" },
  { t: 3, label: "Crates & statues" },
  { t: 5, label: "Medium camps · bridge buffs" },
  { t: 8, label: "Large camps · Sinner's" },
  { t: 10, label: "Soul Urn" },
  { t: 11, label: "Unstable Rift (±1 min)" },
];

/* Every timed spawn worth a heads-up, for the "Next" readout and live-clock
   alerts: the first spawns above, then the Soul Urn every 5:00 and the
   Unstable Rift roughly every 7:00. */
const SCHEDULE = [
  ...EVENTS,
  ...Array.from({ length: 10 }, (_, i) => ({ t: 15 + i * 5, label: "Soul Urn" })),
  ...Array.from({ length: 7 }, (_, i) => ({ t: 18 + i * 7, label: "Unstable Rift (about)" })),
].sort((a, b) => a.t - b.t);

/* `size` scales the icon; `group` is the "Show on map" toggle it belongs to. */
const KINDS = {
  patron: { label: "Patron", group: "objectives", size: 0.36, desc: "Destroy it to win." },
  shrine: { label: "Shrine", group: "objectives", size: 0.42, desc: "Both shrines must fall before the Patron is exposed." },
  walker: { label: "Walker", group: "objectives", size: 0.42, desc: "Tier 2 lane objective. Big soul swing when it falls." },
  guardian: { label: "Guardian", group: "objectives", size: 0.45, desc: "Tier 1 lane objective. Its lane shop closes when it dies." },
  baseguard: { label: "Base Guardian", group: "objectives", size: 0.34, desc: "Guards the base entrance for its lane." },
  midboss: { label: "Mid Boss", group: "objectives", size: 0.5, desc: "Up from the start. Respawns 7:00, then 6:00, then 5:00. Gives your team revives and Rejuvenator crystals." },
  camp1: { label: "Small camp", group: "camps", size: 0.55, desc: "Up from 2:00 · respawns 1:25 after a full clear. ~43 souls." },
  camp2: { label: "Medium camp", group: "camps", size: 0.55, desc: "Up from 5:00 · respawns 4:40 after a full clear. ~85 souls." },
  camp3: { label: "Large camp", group: "camps", size: 0.55, desc: "Up from 8:00 · respawns 5:20 after a full clear. ~189 souls. Bring sustain." },
  sinner: { label: "Sinner's Sacrifice", group: "sinners", size: 0.5, desc: "Up from 8:00 · back 5:00 after it breaks. Heavy melee pays double. It hits back (80 + 1% max HP per swing)." },
  crate: { label: "Crate", group: "crates", size: 0.36, desc: "Up from 3:00 · respawns 2:45. ~18 souls. Light melee it on the way past." },
  tough: { label: "Tough crate", group: "crates", size: 0.42, desc: "Needs a heavy melee. Always drops souls — about double a normal crate." },
  statue: { label: "Golden Statue", group: "statues", size: 0.36, desc: "Break it for a 50% chance at a permanent stat buff." },
  shop: { label: "Lane shop", group: "shops", size: 0.45, desc: "Closes when its Guardian dies. Spend souls whenever you pass." },
  secretshop: { label: "Secret shop", group: "shops", size: 0.45, desc: "Underground shop next to a teleporter." },
  urn: { label: "Soul Urn drop-off", group: "events", size: 0.5, desc: "First urn at 10:00, then every 5:00. Deliver within 45 s for big souls + 4 permanent buffs." },
  bridgebuff: { label: "Bridge buff", group: "events", size: 0.5, desc: "Power-up on the bridge. First at 5:00, then every 5:00. Heavy melee to claim; lasts 160 s." },
  rift: { label: "Unstable Rift", group: "events", size: 0.5, desc: "Appears on a side-lane bridge around 11:00 (±1), then about every 7:00." },
  teleporter: { label: "Teleporter", group: "movement", size: 0.42, desc: "Linked in pairs. 4-second channel, speed boost on arrival. Not usable while carrying the urn." },
  bounce: { label: "Bounce pad", group: "movement", size: 0.4, desc: "Launches you along the dashed arc." },
  vent: { label: "Steam vent", group: "movement", size: 0.4, desc: "Stand in it to hide from enemy heroes and regen faster. Dealing or taking damage reveals you." },
};

const GROUPS = {
  camps: "Camps",
  sinners: "Sinner's Sacrifice",
  crates: "Crates",
  statues: "Golden Statues",
  shops: "Shops",
  events: "Urn, Rift & buffs",
  movement: "Teleporters, pads & vents",
  objectives: "Objectives",
};

/* ------------------------- Structures --------------------------------- */
const STRUCTURES = {
  hiddenking: {
    patron: [451.1, 894.6],
    shrine: [[375.8, 870.8], [526.2, 870.8]],
    yellow: { guardian: [121.9, 600.4], walker: [213.3, 737.5], baseguard: [[367.2, 816.5], [367.2, 833.7]], shop: [91.4, 604.6] },
    blue: { guardian: [512, 597.3], walker: [450.7, 677.4], baseguard: [[441.1, 771.9], [460.9, 771.7]], shop: [560.7, 571.4] },
    green: { guardian: [847.3, 606.5], walker: [780, 752.9], baseguard: [[534.8, 816.5], [534.8, 833.7]], shop: [818.3, 595.8] },
  },
  archmother: {
    patron: [572.9, 128.7],
    shrine: [[499.8, 153.2], [646.1, 153.2]],
    yellow: { guardian: [176.7, 417.5], walker: [254.1, 272.8], baseguard: [[489.2, 188.7], [489.2, 207.5]], shop: [205.7, 428.2] },
    blue: { guardian: [512, 426.7], walker: [573.3, 346.6], baseguard: [[562.7, 252.3], [583.3, 252.3]], shop: [468.7, 452.6] },
    green: { guardian: [899.1, 423.6], walker: [818.9, 284.6], baseguard: [[656.8, 188.7], [656.8, 207.5]], shop: [932.6, 419.4] },
  },
};

/* Lane lines (the zipline along each lane), as SVG paths. */
const LANE_PATHS = {
  yellow: "M570 -1.5Q563 11.9 560.4 33Q557.7 54.1 555.8 66.7Q553.9 79.2 552.4 97.5Q550.9 115.8 550.1 135.6Q549.3 155.4 518.5 176.8Q487.6 198.1 459.4 200.6Q431.2 203.1 416.3 201.8Q401.4 200.5 380.6 203.1Q359.8 205.7 334.7 222.9Q309.6 240 297.6 247.4Q285.7 254.7 277 258.7Q268.2 262.8 258.5 268.7Q248.8 274.7 245.1 283.6Q241.5 292.6 239.2 307.8Q236.8 323 228.1 333.7Q219.4 344.4 211.8 355.5Q204.2 366.6 191.6 378.4Q179 390.1 174.8 405.3Q170.7 420.6 168 438.9Q165.4 457.1 161.6 475.4Q157.9 493.6 153.6 502.8Q149.3 512 145.1 521.3Q140.8 530.5 137.3 551.7Q133.8 573 128.1 587Q122.4 601 121.4 609.1Q120.4 617.1 122 622.9Q123.6 628.6 138 637.3Q152.4 646.1 160.4 650.1Q168.4 654.1 175.6 659.2Q182.9 664.4 185.9 676.6Q189 688.8 195 704Q201.1 719.2 210.3 731.4Q219.4 743.6 236.2 751.2Q253 758.9 263.6 763.4Q274.3 768 281.9 775.6Q289.5 783.2 297.1 787.8Q304.8 792.4 317 804.5Q329.1 816.7 343.6 821.7Q358.1 826.7 373.3 832.4Q388.6 838.1 408 853.3Q427.4 868.6 428.2 888.4Q429 908.2 428.6 926.5Q428.2 944.8 430.1 957.3Q432 969.9 437 997.9L441.9 1025.8",
  blue: "M451 1025Q451 969.9 451 953.5Q451 937.1 451 908.5Q451 880 451 858.7Q451 837.3 451 820.6Q451 803.8 451 792.8Q451 781.7 451 762Q451 742.2 451 730.7Q451 719.2 451.4 708Q451.8 696.8 453.7 686.5Q455.6 676.2 460.6 669.1Q465.5 662.1 475.8 655.4Q486.1 648.8 499 641.3Q512 633.9 515 613.3Q518.1 592.8 518.1 581.3Q518.1 569.9 518.1 558.5Q518.1 547 516.6 538.7Q515 530.3 513.5 521.1Q512 512 510.5 502.9Q509 493.7 507.4 485.3Q505.9 477 505.9 465.5Q505.9 454.1 505.9 442.7Q505.9 431.2 509 410.7Q512 390.1 525 382.7Q537.9 375.2 548.2 368.6Q558.5 361.9 563.8 355Q569.1 348.2 570.9 338.3Q572.6 328.4 572.8 316.6Q573 304.8 573 293.3Q573 281.9 573 256Q573 230.1 573 208.4Q573 186.7 572.3 161.1Q571.7 135.5 572.3 115Q573 94.5 573 74.3Q573 54.1 573 31.8Q573 9.4 573 4L573 -1.5",
  green: "M460.2 1025.8Q470.1 969.9 472 957.3Q473.9 944.8 473.5 926.5Q473.1 908.2 473.9 888.4Q474.7 868.6 500.2 847.2Q525.7 825.9 559.2 820.2Q592.8 814.5 607.5 812.6Q622.2 810.7 640.5 804.6Q658.8 798.5 682.5 777.2Q706.2 755.8 722.2 755.4Q738.3 755 747.3 755.1Q756.3 755.1 762.5 752.4Q768.8 749.7 774 740.6Q779.2 731.4 781.2 716.2Q783.2 701 800 690.3Q816.8 679.6 820.1 670Q823.4 660.4 839.1 647.1Q854.7 633.9 854.3 618.6Q853.9 603.4 856.5 585.1Q859.1 566.9 862.9 548.7Q866.7 530.5 870.9 521.2Q875.2 512 879.4 502.8Q883.7 493.5 887.2 472.3Q890.7 451 896.4 437Q902.1 423 902.9 414.9Q903.6 406.9 902.3 401.1Q900.9 395.4 886.3 386.7Q871.6 377.9 863.6 373.9Q855.6 369.9 848.4 364.8Q841.1 359.6 837.7 347.4Q834.3 335.2 836.2 320Q838.1 304.8 829 294.1Q819.8 283.4 806.1 274.3Q792.4 265.1 778.9 255.7Q765.3 246.2 756 238.9Q746.7 231.6 734.5 224Q722.3 216.4 713 210.6Q703.8 204.8 684.8 201Q665.9 197.3 650.7 191.6Q635.4 185.9 616 170.7Q596.6 155.4 595.4 140.2Q594.3 125 593.1 102.1Q592 79.2 590.1 66.7Q588.2 54.1 585.3 33Q582.4 11.9 579 4.8L575.5 -2.3",
};

/* ------------------------- Neutral objects ----------------------------- */
const CAMPS = {
  1: [[450.3, 467.8], [576, 559.2], [812.2, 466.1], [170.7, 572.9]],
  2: [[272.8, 544.4], [716.2, 463.3], [298.7, 390.1], [725.3, 603.4], [603.4, 678.1], [298.7, 694.9], [783.3, 594.3], [240.7, 432.7], [249.9, 687.2], [789.3, 322.3], [812.2, 406.8], [234.7, 626.3], [691.8, 423.6], [321.5, 592.8], [420.6, 553.2], [605, 472.4], [101.4, 308.9], [892.9, 737.5], [396.2, 390.1], [670.5, 335.3], [133, 414.8], [737.5, 334.4], [889.9, 621], [354, 572]],
  3: [[277.9, 597.3], [728.4, 423.6], [696.4, 702.5], [344.4, 720.8], [661.3, 697.1], [625.9, 644.9], [330.6, 320.4], [472.4, 326.1], [370.3, 390.1], [693.4, 335.7], [949.4, 512], [71.6, 512]],
};

const SINNERS = [[666.6, 601.9], [356.6, 588.2], [710.1, 379.4], [617.2, 557.7], [406.3, 463.3], [787.8, 571.4], [239.2, 454.1], [230.1, 568.4], [793.5, 447.8], [408.4, 367.2], [408.4, 413]];
const BELLS = [[640.8, 607.2], [676.6, 576.9], [677.4, 626.3]]; // Bell Tower (Sinner's site at the top rings them)

const SHOPS_SECRET = [[698.7, 565.4], [325.3, 458.6]];
const URNS = [[198.1, 512.4], [812.2, 516.6]];
const BRIDGE_BUFFS = [[324.6, 505.5], [699.4, 518.1]];
const RIFTS = [[91.4, 512], [932.6, 512]];
const MIDBOSS = [512, 512];

const TELEPORTER_PAIRS = [[[326.1, 426.7], [682.7, 379.4]], [[697.9, 597.3], [341.3, 644.6]]];
const BOUNCE_PADS = ["M666.3 166.5Q587 132.3 512 175.2", "M479.6 166.5Q554.6 209.4 633.9 175.2", "M365.1 848.4Q446 884.6 523.5 841.6", "M537.3 848.4Q459 805 377.3 841.5", "M723.8 624.7Q695.2 660 706.3 704", "M307.8 390.1Q308.6 354.3 280.4 332.2", "M871.6 693.4Q833.5 674.3 795.4 693.4", "M221 545.5Q282.7 551.6 324.6 505.9", "M803 484.6Q742.8 475.4 699.4 518.1", "M630.1 697.5Q619.3 719.1 630.1 740.6", "M598.8 609.5Q544.8 582.5 490.7 609.5", "M428.2 416.6Q481.3 441.8 533.3 414.5", "M399.3 486.1Q357 477.3 324.6 505.9", "M625.9 539.1Q667.9 547 699.4 518.1", "M710.1 441.9Q721.6 419 710.1 396.2", "M112.4 332.1Q166.8 368.6 228.6 347", "M428.5 362.9Q430.4 331.1 406.1 310.5"];
const VENTS = [[544, 665], [235, 524], [274, 629], [637, 620], [783, 579], [791, 501], [814, 351], [635, 442], [270, 421], [478, 359], [413, 582], [765, 444], [699, 293], [635, 363], [486, 556], [538, 468], [328, 497], [696, 527], [344, 445], [680, 579], [179, 314], [116, 393], [177, 632], [282, 621], [716, 403], [588, 638], [668, 672], [271, 332], [367, 483], [306, 539], [710, 485], [452, 443], [475, 588], [622, 448], [262, 635], [325, 691], [651, 262], [620, 389], [557, 543], [473, 476], [101, 677], [89, 368], [665, 734], [527, 728], [494, 299], [854, 730]];

const STATUES = [[571, 513], [524, 711], [538, 645], [426, 583], [473, 619], [496, 319], [487, 378], [597, 441], [549, 408], [453, 512], [654, 391], [655, 365], [504, 432], [713, 581], [659, 576], [659, 628], [312, 443], [663, 713], [660, 713], [664, 680], [658, 620], [621, 627], [649, 576], [691, 541], [598, 622], [583, 730], [644, 767], [636, 750], [703, 630], [586, 590], [686, 550], [751, 653], [740, 653], [659, 581], [517, 517], [521, 524], [512, 542], [503, 524], [501, 558], [483, 570], [507, 507], [503, 501], [512, 482], [521, 500], [523, 466], [493, 541], [531, 483], [800, 567], [880, 608], [901, 639], [721, 624], [913, 523], [774, 577], [717, 605], [730, 625], [745, 590], [826, 512], [741, 552], [913, 501], [927, 405], [810, 416], [791, 398], [771, 410], [826, 420], [352, 571], [183, 615], [309, 588], [352, 609], [294, 666], [322, 545], [362, 597], [303, 606], [331, 626], [279, 552], [272, 555], [256, 566], [365, 629], [235, 609], [329, 531], [341, 533], [290, 692], [356, 731], [217, 603], [379, 650], [349, 574], [362, 575], [266, 565], [244, 568], [246, 619], [306, 581], [309, 650], [294, 681], [294, 635], [401, 616], [712, 475], [693, 377], [702, 475], [721, 418], [693, 398], [710, 396], [751, 463], [740, 355], [715, 433], [759, 374], [757, 439], [718, 440], [757, 349], [756, 349], [674, 319], [659, 397], [731, 477], [682, 472], [617, 424], [710, 370], [662, 349], [662, 392], [347, 390], [446, 282], [468, 339], [352, 390], [337, 472], [300, 360], [371, 446], [378, 419], [416, 381], [437, 337], [431, 329], [450, 404], [337, 475], [312, 390], [269, 399], [314, 459], [287, 415], [416, 399], [154, 408], [70, 372], [213, 458], [111, 501], [178, 512], [260, 441], [283, 457], [111, 523], [94, 619], [730, 301], [814, 247], [804, 224], [723, 222], [658, 773], [841, 779], [938, 657], [891, 704], [921, 725], [678, 743], [865, 696], [645, 744], [754, 793], [249, 774], [304, 709], [165, 781], [134, 315], [336, 174], [353, 254], [338, 272], [396, 280], [431, 286], [155, 354], [256, 353], [367, 298]];

const TOUGH_CRATES = [[481, 699], [423, 541], [538, 645], [542, 328], [487, 379], [609, 484], [644, 261], [398, 762], [691, 584], [653, 576], [665, 576], [653, 628], [665, 628], [338, 444], [698, 559], [725, 655], [704, 732], [619, 753], [591, 603], [540, 527], [525, 545], [484, 529], [536, 557], [484, 497], [499, 479], [540, 495], [488, 467], [475, 546], [489, 557], [533, 468], [549, 478], [788, 601], [946, 535], [949, 488], [930, 405], [812, 359], [798, 470], [769, 369], [355, 609], [292, 539], [339, 651], [228, 554], [256, 571], [268, 691], [372, 629], [391, 716], [358, 574], [250, 623], [334, 543], [678, 459], [734, 355], [738, 324], [757, 435], [720, 324], [437, 340], [330, 289], [392, 476], [326, 466], [273, 400], [384, 362], [372, 362], [367, 418], [389, 418], [70, 369], [54, 484], [240, 422], [98, 619], [66, 539], [767, 304], [939, 660], [674, 744], [777, 796], [225, 680], [170, 781], [303, 713], [153, 327], [311, 197], [420, 261]];

const CRATES = [[474, 710], [478, 710], [525, 683], [429, 583], [526, 710], [530, 710], [530, 683], [454, 646], [450, 647], [460, 622], [557, 589], [507, 680], [519, 674], [561, 589], [538, 621], [406, 601], [409, 601], [462, 552], [466, 552], [536, 716], [559, 539], [538, 625], [537, 648], [537, 642], [467, 622], [463, 622], [501, 585], [503, 585], [565, 403], [561, 403], [557, 403], [519, 344], [503, 351], [654, 362], [578, 375], [575, 377], [547, 314], [543, 313], [517, 303], [513, 303], [500, 340], [497, 337], [488, 308], [467, 437], [471, 437], [562, 474], [566, 474], [593, 441], [487, 399], [487, 403], [615, 423], [618, 423], [466, 484], [426, 455], [424, 454], [653, 396], [653, 400], [502, 433], [500, 433], [487, 374], [487, 382], [637, 570], [639, 570], [520, 643], [508, 376], [432, 728], [591, 297], [363, 751], [635, 514], [389, 509], [679, 560], [726, 607], [726, 611], [726, 609], [748, 652], [584, 585], [582, 585], [640, 568], [640, 566], [578, 532], [580, 532], [587, 532], [346, 464], [286, 405], [284, 405], [282, 405], [439, 492], [444, 492], [446, 492], [388, 456], [390, 456], [680, 689], [660, 680], [661, 619], [655, 619], [640, 663], [649, 631], [620, 631], [620, 622], [691, 544], [698, 599], [704, 655], [705, 675], [735, 677], [582, 680], [542, 708], [537, 708], [599, 628], [580, 727], [586, 733], [637, 766], [644, 760], [602, 759], [603, 629], [581, 590], [577, 590], [693, 544], [689, 544], [656, 581], [662, 581], [598, 641], [602, 639], [688, 687], [619, 704], [706, 582], [592, 624], [484, 521], [510, 557], [514, 557], [569, 591], [571, 591], [510, 580], [512, 581], [514, 581], [502, 604], [500, 603], [498, 604], [491, 562], [540, 503], [510, 467], [514, 467], [470, 460], [468, 460], [515, 448], [517, 448], [519, 448], [512, 512], [878, 599], [753, 595], [753, 599], [779, 601], [804, 568], [804, 572], [900, 610], [885, 642], [881, 642], [752, 612], [744, 609], [732, 624], [803, 534], [757, 577], [744, 611], [744, 605], [735, 625], [930, 472], [930, 468], [803, 496], [935, 449], [935, 445], [819, 444], [819, 448], [830, 395], [830, 391], [803, 383], [802, 379], [808, 483], [804, 483], [775, 410], [767, 410], [784, 398], [787, 398], [838, 653], [647, 468], [649, 468], [596, 436], [566, 440], [635, 445], [632, 445], [578, 349], [578, 346], [413, 535], [443, 531], [398, 565], [396, 565], [340, 571], [342, 571], [343, 572], [326, 572], [324, 572], [323, 571], [232, 578], [232, 580], [232, 582], [221, 602], [221, 604], [209, 623], [207, 623], [433, 587], [435, 589], [426, 675], [425, 677], [425, 679], [303, 524], [305, 524], [279, 593], [279, 591], [382, 593], [382, 588], [290, 698], [362, 664], [364, 636], [362, 601], [300, 606], [332, 618], [332, 622], [295, 606], [266, 557], [266, 561], [315, 644], [360, 636], [284, 545], [280, 545], [260, 669], [257, 669], [252, 668], [362, 629], [362, 616], [358, 615], [358, 629], [251, 642], [248, 642], [239, 609], [231, 609], [334, 528], [334, 534], [337, 533], [346, 533], [297, 691], [293, 691], [290, 702], [333, 732], [371, 720], [371, 724], [383, 651], [189, 617], [189, 613], [315, 569], [315, 573], [301, 640], [301, 644], [313, 545], [310, 655], [393, 609], [231, 633], [381, 615], [697, 376], [718, 485], [689, 378], [751, 437], [755, 437], [748, 474], [755, 463], [724, 418], [693, 406], [693, 402], [729, 418], [742, 449], [707, 396], [714, 396], [708, 477], [717, 477], [722, 323], [758, 377], [681, 448], [679, 448], [781, 421], [777, 421], [670, 437], [742, 313], [739, 313], [703, 349], [699, 349], [628, 315], [687, 323], [756, 359], [649, 398], [662, 397], [662, 411], [666, 411], [689, 461], [693, 461], [690, 493], [746, 449], [659, 349], [691, 323], [628, 320], [724, 323], [705, 336], [658, 316], [707, 447], [631, 417], [788, 391], [709, 433], [670, 281], [347, 387], [347, 393], [447, 278], [438, 287], [488, 320], [484, 319], [468, 342], [398, 362], [353, 362], [454, 433], [449, 375], [449, 379], [323, 485], [293, 360], [296, 360], [285, 332], [458, 433], [353, 418], [378, 362], [375, 418], [381, 418], [291, 330], [431, 333], [431, 326], [334, 479], [331, 479], [283, 415], [290, 415], [321, 459], [317, 459], [447, 275], [310, 441], [396, 310], [437, 394], [289, 368], [158, 398], [142, 430], [133, 392], [133, 387], [125, 401], [154, 416], [210, 453], [210, 450], [272, 426], [272, 422], [272, 445], [207, 504], [210, 414], [274, 440], [89, 579], [89, 575], [90, 553], [90, 557], [207, 520], [214, 414], [213, 354], [89, 509], [857, 258], [858, 254], [810, 243], [804, 227], [804, 221], [718, 187], [720, 183], [762, 302], [764, 290], [730, 247], [733, 249], [803, 354], [665, 265], [661, 265], [740, 235], [904, 391], [936, 509], [866, 693], [939, 696], [936, 695], [881, 687], [885, 688], [844, 743], [840, 743], [910, 716], [910, 712], [840, 782], [840, 786], [756, 811], [753, 811], [700, 791], [700, 786], [644, 747], [865, 699], [750, 788], [753, 790], [722, 789], [597, 821], [249, 771], [250, 766], [204, 793], [203, 789], [223, 687], [152, 749], [152, 743], [109, 691], [106, 691], [224, 712], [285, 836], [281, 832], [246, 790], [246, 786], [158, 660], [154, 660], [222, 640], [222, 636], [263, 767], [123, 636], [278, 314], [282, 314], [122, 355], [122, 351], [150, 301], [150, 297], [278, 212], [282, 212], [330, 251], [338, 275], [380, 260], [259, 353], [263, 353], [333, 171], [298, 233], [328, 249], [296, 230], [376, 264], [376, 260], [235, 223], [232, 223], [169, 270], [165, 270], [375, 255], [371, 256], [150, 305], [88, 329], [85, 329], [376, 294], [376, 290], [388, 206]];

/* Recommended crate runs (Deadlock Labs), one per lane per side, in order.
   Each point is [x, y, tough?]. */
const CRATE_RUNS = {
  hiddenking: {
    yellow: [[263.1, 766.9], [246.1, 789.7], [246.2, 786], [249.1, 771.1], [249.8, 766.4], [223.5, 712.4], [223.2, 687.2], [224.7, 679.6, 1], [158.3, 660.4], [154.3, 660], [123.2, 635.6], [97.5, 618.7, 1], [89.2, 579.1]],
    blue: [[431.5, 727.9], [473.9, 710.1], [477.7, 710.1], [481.1, 699, 1], [453.5, 645.9], [450.3, 647.4], [459.5, 621.7], [463.3, 621.7], [467, 621.7], [506.6, 679.7], [519.3, 674], [537.2, 648.4], [537.2, 642.3], [520.4, 643.1], [537.5, 644.9, 1], [537.5, 624.7], [537.5, 621], [557, 588.9], [509.7, 557], [514.3, 557], [536.4, 557, 1], [489.2, 557, 1], [512.3, 512]],
    green: [[597.1, 821.4], [637.3, 766.1], [644.2, 760.4], [700.2, 790.8], [700.2, 786.3], [673.9, 743.6, 1], [704.4, 732.2, 1], [721.5, 789.3], [750.4, 787.7], [752.7, 790.1], [837.8, 652.9], [884.5, 641.5], [880.7, 641.5], [878.4, 599.1]],
  },
  archmother: {
    yellow: [[388, 205.5], [311.3, 196.6, 1], [330.4, 251.2], [327.6, 248.6], [298.4, 232.7], [295.6, 230], [281.9, 212.2], [278.4, 313.9], [263.2, 353.1], [259.4, 353.1], [213.4, 353.9], [157.8, 398.2], [210.4, 413.9], [154.2, 416.2], [142.2, 430]],
    blue: [[591.4, 296.8], [542.6, 313.3], [546.5, 314.2], [542, 327.5, 1], [578.4, 374.6], [575, 376.5], [564.5, 403], [560.7, 403], [557, 403], [518.7, 344], [503.4, 350.8], [508.3, 376.1], [486.8, 374.1], [486.8, 381.7], [486.5, 379.1, 1], [486.5, 399.3], [486.5, 403], [467, 436.5], [470.8, 436.5], [509.7, 467], [514.3, 467], [487.6, 467, 1], [532.6, 467.5, 1]],
    green: [[720.4, 183.4], [718.4, 186.6], [729.6, 246.7], [740.1, 234.7], [732.8, 248.8], [803.8, 227], [764.1, 289.5], [809.7, 243.1], [803, 353.5], [812, 359, 1], [829.7, 390.9], [829.7, 394.6], [903.8, 390.5], [930.3, 405.3, 1], [934.8, 444.9], [934.8, 448.7]],
  },
};

/* -------------------------------------------------------------------------
   FARM ROUTES — one set per team and lane.
   Stop formats:
     { own: "guardian" | "walker" | "shop" }   your lane's structure
     { k: "camp" | "sinner" | "urn" | "midboss" | ..., at: [x, y] }
        → snaps to the nearest object of that type
   The "Crate run" phase is filled in automatically from CRATE_RUNS.
   ------------------------------------------------------------------------- */
const S = (k, x, y, text) => ({ k, at: [x, y], text });
const G = (text) => ({ own: "guardian", text });

const ROUTES = {
  hiddenking: {
    yellow: {
      summary: "Your jungle is the Haunted Lot, packed in behind your York guardian. One small camp right by the lane, two Sinner's Sacrifices, and a large camp out on the west edge by the urn drop-off.",
      lane: [G("Last-hit and deny — this is most of your early souls."), S("camp", 170.7, 572.9, "At 2:00, take this small camp when the enemy backs or your wave is pushed."), G("Back before the next wave arrives.")],
      jungle: [G("Shove the wave first."), S("camp", 170.7, 572.9), S("camp", 272.8, 544.4), S("camp", 354, 572), S("camp", 321.5, 592.8), S("camp", 234.7, 626.3), S("camp", 249.9, 687.2), S("camp", 298.7, 694.9), G("Catch the next wave.")],
      full: [G("Push hard — ideally two waves."), S("camp", 71.6, 512), S("camp", 170.7, 572.9), S("sinner", 230.1, 568.4), S("camp", 272.8, 544.4), S("camp", 277.9, 597.3), S("camp", 321.5, 592.8), S("sinner", 356.6, 588.2), S("camp", 344.4, 720.8), S("camp", 298.7, 694.9), S("camp", 234.7, 626.3), G("Back to the wave. Repeat as camps respawn.")],
      late: [G("Push the wave so it covers you."), S("urn", 198.1, 512.4, "West urn drop-off. Be here 30 s before an urn spawns."), S("camp", 240.7, 432.7, "Enemy jungle — only when their laner is shown elsewhere."), S("sinner", 239.2, 454.1), S("camp", 133, 414.8), S("camp", 71.6, 512), G()],
    },
    blue: {
      summary: "Mid lane. Your pocket is small — one small, two medium and one large camp plus a Sinner's — so take crates, rotate to help a side lane, and plan around Mid Boss.",
      lane: [G("Last-hit and deny. Mid waves meet fastest."), S("camp", 576, 559.2, "At 2:00, the small camp just behind your guardian."), G()],
      jungle: [G("Shove the wave first."), S("camp", 576, 559.2), S("camp", 603.4, 678.1), S("camp", 420.6, 553.2), G("Catch the next wave.")],
      full: [G("Push two waves if you can."), S("camp", 576, 559.2), S("sinner", 617.2, 557.7), S("camp", 625.9, 644.9), S("camp", 603.4, 678.1), S("camp", 420.6, 553.2), G()],
      late: [G("Push the wave."), S("midboss", 512, 512, "Group with your team for Mid Boss. Respawns 7:00 → 6:00 → 5:00."), S("camp", 450.3, 467.8, "Enemy small camp."), S("sinner", 406.3, 463.3), S("camp", 605, 472.4), G()],
    },
    green: {
      summary: "Your jungle is Chinatown. No small camp near this lane, so win it early — then the Bell Tower Sinner's and two large camps make it very rich from 8:00. Breaking the Bell Tower machine rings a bell the whole map hears.",
      lane: [G("Last-hit and deny. No small camp on this side — stay and win the lane."), { own: "shop", text: "Spend souls at your lane shop when you back." }, G()],
      jungle: [G("Shove the wave first."), S("camp", 783.3, 594.3), S("camp", 725.3, 603.4), S("camp", 892.9, 737.5), S("camp", 889.9, 621), G("Catch the next wave.")],
      full: [G("Push hard first."), S("camp", 783.3, 594.3), S("sinner", 787.8, 571.4), S("camp", 725.3, 603.4), S("sinner", 666.6, 601.9, "Bell Tower Sinner's — it rings a bell the whole map hears."), S("camp", 661.3, 697.1), S("camp", 696.4, 702.5), S("camp", 892.9, 737.5), S("camp", 889.9, 621), S("camp", 949.4, 512), G("Back to the wave. Repeat as camps respawn.")],
      late: [G("Push the wave first."), S("urn", 812.2, 516.6, "East urn drop-off. Be here 30 s before an urn spawns."), S("camp", 812.2, 466.1, "Enemy small camp."), S("sinner", 793.5, 447.8), S("camp", 812.2, 406.8), S("camp", 949.4, 512), G()],
    },
  },
  archmother: {
    yellow: {
      summary: "Your jungle is Sunken Plaza — three Sinner's Sacrifices (two of them in the plaza's fog, which drains stamina) and two large camps. York is your RIGHT lane.",
      lane: [G("Last-hit and deny. No small camp on this side — stay and win the lane."), { own: "shop", text: "Spend souls at your lane shop when you back." }, G()],
      jungle: [G("Shove the wave first."), S("camp", 133, 414.8), S("camp", 101.4, 308.9), S("camp", 298.7, 390.1), S("camp", 240.7, 432.7), G("Catch the next wave.")],
      full: [G("Push hard — ideally two waves."), S("camp", 71.6, 512), S("camp", 133, 414.8), S("camp", 101.4, 308.9), S("camp", 330.6, 320.4), S("camp", 370.3, 390.1), S("sinner", 408.4, 367.2), S("sinner", 408.4, 413), S("camp", 298.7, 390.1), S("sinner", 239.2, 454.1), S("camp", 240.7, 432.7), G("Back to the wave. Repeat as camps respawn.")],
      late: [G("Push the wave so it covers you."), S("urn", 198.1, 512.4, "Urn drop-off. Be here 30 s before an urn spawns."), S("camp", 170.7, 572.9, "Enemy small camp — only when their laner is shown elsewhere."), S("sinner", 230.1, 568.4), S("camp", 272.8, 544.4), G()],
    },
    blue: {
      summary: "Mid lane. One small, two medium and one large camp plus a Sinner's on your side — take crates, rotate to help a side lane, and plan around Mid Boss.",
      lane: [G("Last-hit and deny. Mid waves meet fastest."), S("camp", 450.3, 467.8, "At 2:00, the small camp just behind your guardian."), G()],
      jungle: [G("Shove the wave first."), S("camp", 450.3, 467.8), S("camp", 396.2, 390.1), S("camp", 605, 472.4), G("Catch the next wave.")],
      full: [G("Push two waves if you can."), S("camp", 450.3, 467.8), S("sinner", 406.3, 463.3), S("camp", 396.2, 390.1), S("camp", 472.4, 326.1), S("camp", 605, 472.4), G()],
      late: [G("Push the wave."), S("midboss", 512, 512, "Group with your team for Mid Boss. Respawns 7:00 → 6:00 → 5:00."), S("camp", 576, 559.2, "Enemy small camp."), S("sinner", 617.2, 557.7), S("camp", 420.6, 553.2), G()],
    },
    green: {
      summary: "Your jungle is the Theater — the densest pocket on your side: a small camp by the lane, six medium and two large camps, and two Sinner's Sacrifices. Greenwich is your LEFT lane.",
      lane: [G("Last-hit and deny."), S("camp", 812.2, 466.1, "At 2:00, take this small camp when the enemy backs or your wave is pushed."), G("Back before the next wave arrives.")],
      jungle: [G("Shove the wave first."), S("camp", 812.2, 466.1), S("camp", 812.2, 406.8), S("camp", 716.2, 463.3), S("camp", 691.8, 423.6), S("camp", 737.5, 334.4), S("camp", 789.3, 322.3), G("Catch the next wave.")],
      full: [G("Push hard first."), S("camp", 949.4, 512), S("camp", 812.2, 466.1), S("sinner", 793.5, 447.8), S("camp", 812.2, 406.8), S("camp", 728.4, 423.6), S("camp", 716.2, 463.3), S("sinner", 710.1, 379.4), S("camp", 693.4, 335.7), S("camp", 670.5, 335.3), S("camp", 737.5, 334.4), S("camp", 789.3, 322.3), G("Back to the wave. Repeat as camps respawn.")],
      late: [G("Push the wave first."), S("urn", 812.2, 516.6, "Urn drop-off. Be here 30 s before an urn spawns."), S("camp", 889.9, 621, "Enemy jungle — only when their laner is shown elsewhere."), S("sinner", 787.8, 571.4), S("camp", 783.3, 594.3), G()],
    },
  },
};

/* Phases shared by every route. `key` picks the stop list above. */
const PHASES = [
  { key: "lane", name: "Lane", from: 0, to: 3, goal: "Lane only. Last-hit every trooper and deny theirs. Waves arrive every 30 s." },
  { key: "crates", name: "Crate run", from: 3, to: 5, goal: "Crates and Golden Statues are up. Push the wave, run this crate route while the next wave walks, and be back before it hits your guardian." },
  { key: "jungle", name: "Jungle", from: 5, to: 8, goal: "Medium camps are up. Push, clear this loop, come back for the next wave." },
  { key: "full", name: "Full loop", from: 8, to: 15, goal: "Large camps and Sinner's Sacrifice are up. Push two waves, then run the whole loop." },
  { key: "late", name: "Late", from: 15, to: 30, goal: "Farm where the waves are, steal enemy camps when their laner is shown elsewhere, and be at the urn or Mid Boss 30 s before it spawns." },
];

const GENERAL_TIPS = [
  "Waves come every 30 s until 20:00, then every 25 s. Never let a wave hit your guardian while you farm.",
  "Priority: waves → Sinner's Sacrifice → camps → crates. Late game, camps before Sinner's if both are up.",
  "Never share a lane or jungle with a teammate — you each get about half the souls.",
  "Be at an objective (urn, Mid Boss, Rift) 30 s before it spawns.",
  "Unspent souls do nothing — shop whenever you pass one. Lane shops close when their guardian dies.",
  "Steam vents hide you from enemy heroes — great for waiting in ambush or escaping.",
];

/* Paste output from "Copy positions" here to make adjustments permanent. */
const POSITION_OVERRIDES = {};
