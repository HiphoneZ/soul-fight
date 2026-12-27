// Positions are local to a 1024px section between checkpoint flags.
// Each shelf is [left, top, width, occupant]. Hazards never remove the checkpoint landing.
const steps = {
  gaps: [
    [365, 165],
    [787, 104]
  ],
  shelves: [
    [137, 182, 121],
    [292, 124, 96, 'guard'],
    [452, 171, 98],
    [609, 110, 146, 'tower'],
    [809, 165, 90]
  ],
  guards: [303, 934],
  towers: [683],
  drones: [[565, 109]],
  runners: [754]
}
const tunnel = {
  gaps: [[534, 84]],
  shelves: [
    [100, 166, 154],
    [268, 166, 136, 'guard'],
    [496, 179, 130],
    [757, 159, 183, 'guard']
  ],
  guards: [452],
  towers: [326, 864],
  drones: [[690, 126]],
  runners: [486, 961]
}
const islands = {
  gaps: [
    [237, 184],
    [521, 323]
  ],
  shelves: [
    [218, 185, 112],
    [376, 128, 104, 'guard'],
    [512, 159, 101],
    [672, 195, 105],
    [816, 126, 119, 'guard']
  ],
  guards: [469],
  towers: [882],
  drones: [
    [343, 108],
    [771, 82]
  ],
  runners: [956]
}
const vault = {
  gaps: [[306, 451]],
  shelves: [
    [159, 177, 125],
    [349, 126, 119],
    [467, 182, 143, 'guard'],
    [662, 141, 118],
    [835, 182, 121, 'tower']
  ],
  guards: [217, 908],
  towers: [799],
  drones: [
    [409, 81],
    [616, 122]
  ],
  runners: []
}
const descent = {
  gaps: [
    [377, 135],
    [674, 201]
  ],
  shelves: [
    [114, 183, 91],
    [251, 124, 81],
    [397, 90, 96, 'guard'],
    [493, 174, 132],
    [711, 173, 111, 'tower'],
    [877, 110, 113]
  ],
  guards: [295],
  towers: [567],
  drones: [[670, 89]],
  runners: [945]
}
const ramparts = {
  gaps: [
    [224, 76],
    [578, 115],
    [815, 75]
  ],
  shelves: [
    [125, 154, 86, 'guard'],
    [319, 181, 105],
    [461, 116, 124, 'tower'],
    [631, 181, 109],
    [813, 122, 118]
  ],
  guards: [752, 947],
  towers: [385],
  drones: [[481, 162]],
  runners: [521]
}
const ridge = {
  gaps: [
    [411, 92],
    [606, 94]
  ],
  shelves: [
    [152, 180, 100],
    [296, 140, 133, 'guard'],
    [463, 104, 158],
    [693, 138, 122, 'guard'],
    [849, 181, 110]
  ],
  guards: [571],
  towers: [332, 788],
  drones: [[655, 106]],
  runners: [968]
}
const runway = {
  gaps: [],
  shelves: [
    [101, 170, 108],
    [269, 112, 145, 'tower'],
    [413, 181, 130],
    [638, 155, 124, 'guard'],
    [818, 98, 109]
  ],
  guards: [218, 657],
  towers: [479, 920],
  drones: [[797, 115]],
  runners: [395, 858]
}
const flight = {
  gaps: [[237, 508]],
  shelves: [
    [131, 185, 91],
    [278, 148, 92],
    [408, 94, 114, 'guard'],
    [412, 202, 159],
    [618, 163, 80],
    [765, 118, 143, 'tower']
  ],
  guards: [904],
  towers: [793],
  drones: [
    [373, 131],
    [622, 83]
  ],
  runners: []
}

// Shield teams tuple order: shield x, covering soldier x, soldier kind, platform top.
const portYard = {
  gaps: [[562, 105]],
  shelves: [
    [118, 184, 128],
    [266, 128, 135, 'sniper'],
    [432, 176, 113],
    [535, 139, 158],
    [727, 179, 120],
    [860, 122, 120, 'sniper']
  ],
  guards: [272],
  towers: [750],
  drones: [[485, 122]],
  runners: [942],
  shieldTeams: [[398, 463], [898, 970]],
  extra: [['breaker', 732], ['drone', 864, 152]]
}

const wreckApproach = {
  gaps: [[436, 105]],
  shelves: [
    [106, 181, 110],
    [255, 126, 132, 'sniper'],
    [407, 179, 162],
    [601, 148, 106],
    [780, 185, 148, 'guard']
  ],
  guards: [298],
  towers: [829],
  drones: [[552, 140]],
  runners: [918],
  shieldTeams: [[370, 413], [710, 775]],
  extra: [['breaker', 737], ['drone', 437, 144]]
}

const wreckGate = {
  gaps: [[596, 90]],
  shelves: [
    [115, 178, 108],
    [271, 120, 137, 'sniper'],
    [442, 181, 110],
    [575, 162, 135],
    [758, 181, 142],
    [890, 116, 117, 'sniper']
  ],
  guards: [273],
  towers: [799],
  drones: [[470, 129]],
  runners: [909],
  shieldTeams: [[506, 570], [746, 854]]
}

const checkpoint = {
  gaps: [],
  shelves: [[167, 192, 102], [403, 163, 134], [701, 183, 125]],
  guards: [686],
  towers: [],
  drones: [],
  runners: []
}

const forestGate = {
  gaps: [[451, 95]],
  shelves: [[138, 182, 104], [305, 153, 122], [434, 184, 139], [711, 175, 122]],
  guards: [335, 694, 922],
  towers: [790],
  drones: [],
  runners: []
}

const forgeWalk = {
  gaps: [[407, 128]],
  shelves: [[132, 185, 128], [286, 149, 118, 'lobber'], [389, 178, 163], [657, 165, 148, 'guard']],
  guards: [618, 879],
  towers: [975],
  drones: [],
  runners: []
}

const cellsPatrol = {
  gaps: [[585, 104]],
  shelves: [[138, 178, 110], [275, 145, 108], [559, 183, 145], [744, 173, 140, 'sniper']],
  guards: [297, 910],
  towers: [],
  drones: [],
  runners: [],
  extra: [['ambush', 486], ['ambush', 765]]
}

const maintenance = {
  gaps: [[511, 132]],
  shelves: [[115, 177, 127], [272, 132, 116, 'sniper'], [480, 178, 181], [738, 169, 152]],
  guards: [300, 705],
  towers: [897],
  drones: [],
  runners: [],
  shieldTeams: [[429, 489]],
  extra: [['repair', 468, 153], ['repair', 802, 151]]
}

const relayHives = {
  gaps: [[401, 138]],
  shelves: [[125, 185, 114], [265, 142, 99], [378, 179, 181], [606, 134, 147], [804, 180, 107]],
  guards: [291, 872],
  towers: [754],
  drones: [],
  runners: [],
  extra: [['escort', 368, 126], ['escort', 706, 112]]
}

const portSwitchyard = {
  ...ramparts,
  shelves: [[124, 171, 107], [296, 156, 159, 'sniper'], [534, 178, 172], [751, 140, 134], [899, 178, 96]],
  guards: [947],
  shieldTeams: [[540, 600, 'guard', 178], [733, 795]]
}

// First rooms for the unlock events leave a short, level approach to the prop.
const briefingLane = {
  gaps: [[580, 110]],
  shelves: [[341, 165, 119], [548, 184, 166], [760, 163, 118]],
  guards: [151, 502, 883],
  towers: [774],
  drones: [],
  runners: []
}

const liftScaffold = {
  gaps: [[362, 209], [779, 89]],
  shelves: [[109, 187, 113], [266, 145, 100, 'sniper'], [348, 183, 114], [483, 161, 116],
    [628, 133, 100], [748, 183, 143]],
  guards: [634, 928],
  towers: [746],
  drones: [[445, 112]],
  runners: [],
  extra: [['escort', 808, 128]]
}

const liftTransfer = {
  gaps: [[479, 126], [792, 92]],
  shelves: [[116, 175, 116], [278, 131, 120], [451, 182, 180], [674, 144, 112, 'sniper'], [793, 194, 107]],
  guards: [272, 905],
  towers: [684],
  drones: [[566, 99]],
  runners: [],
  extra: [['escort', 420, 145], ['escort', 813, 93]]
}

const dryDockGantry = {
  gaps: [[535, 145]],
  shelves: [[118, 180, 148], [288, 146, 126, 'lobber'], [504, 175, 191], [757, 147, 146]],
  guards: [276, 714],
  towers: [816],
  drones: [],
  runners: [],
  shieldTeams: [[381, 446], [748, 872]],
  extra: [['repair', 431, 194], ['battery', 858], ['repair', 815, 128]]
}

const dockWeldingBay = {
  gaps: [[222, 91], [651, 129]],
  shelves: [[190, 183, 144], [363, 145, 107, 'sniper'], [606, 175, 196], [838, 149, 109]],
  guards: [346, 823],
  towers: [626, 928],
  drones: [[539, 127]],
  runners: [],
  shieldTeams: [[508, 624, 'lobber', 175], [855, 914, 'sniper', 149]],
  extra: [['repair', 580, 193], ['battery', 566], ['escort', 813, 123]]
}

const deckHangar = {
  gaps: [[438, 108]],
  shelves: [[108, 171, 132], [286, 126, 129], [408, 179, 171], [675, 154, 107, 'lobber'], [829, 181, 118]],
  guards: [293, 586, 874],
  towers: [801],
  drones: [],
  runners: [],
  shieldTeams: [[369, 417]],
  extra: [['ambush', 392], ['ambush', 745], ['escort', 815, 115]]
}

const commandWalk = {
  gaps: [[501, 122]],
  shelves: [[127, 190, 122], [306, 144, 140, 'sniper'], [467, 181, 173], [658, 151, 115], [815, 180, 113]],
  guards: [264, 691],
  towers: [800, 964],
  drones: [],
  runners: [],
  shieldTeams: [[401, 468], [738, 830, 'sniper', 180]],
  extra: [['ambush', 858], ['repair', 789, 143]]
}

const beaconGrid = {
  gaps: [[369, 153], [734, 125]],
  shelves: [[110, 176, 112], [261, 130, 107], [341, 179, 199], [579, 137, 105], [691, 188, 185]],
  guards: [257, 565, 935],
  towers: [322, 657],
  drones: [],
  runners: [],
  extra: [['escort', 442, 99], ['escort', 802, 116], ['repair', 658, 130]]
}

const beaconApproach = {
  gaps: [[476, 123]],
  shelves: [[137, 184, 115], [286, 140, 103], [441, 181, 179], [705, 142, 134]],
  guards: [327, 806],
  towers: [698],
  drones: [],
  runners: [],
  extra: [['escort', 535, 114]]
}

const staging = {
  ...checkpoint,
  supplies: [[725, 'G'], [895, 'R']]
}

// Gate reinforcements are [kind, section x, y, drop]. The approach stays
// traversable, and the fixed platforms give the player a lane above the floor.
const gateApproach = {
  ...checkpoint,
  shelves: [[167, 192, 102], [528, 184, 102], [669, 126, 114], [779, 181, 124]],
  guards: [292]
}
const portGate = {
  ...gateApproach,
  waves: [
    [['guard', 533], ['guard', 565, 170], ['drone', 707, 155], ['tower', 821, 167, 'H']],
    [['drone', 539, 151], ['guard', 591], ['breaker', 697, 234, 'G'], ['guard', 779], ['tower', 847, 167]]
  ]
}
const sandGate = {
  ...gateApproach,
  waves: [
    [['guard', 545], ['guard', 571, 170], ['guard', 694], ['tower', 834, 167], ['drone', 757, 120]],
    [['escort', 538, 116], ['breaker', 610, 234, 'G'], ['guard', 748, 112], ['tower', 854, 167]],
    [['drone', 548, 146], ['guard', 575], ['guard', 665], ['guard', 719, 112], ['tower', 846, 167, 'H']]
  ]
}
const shipyardGate = {
  ...gateApproach,
  waves: [
    [['guard', 542], ['lobber', 572, 170], ['breaker', 675], ['guard', 718, 112], ['drone', 743, 149], ['tower', 847, 167, 'H']],
    [['guard', 527], ['escort', 565, 106], ['repair', 725, 155], ['battery', 756, 234, 'G'], ['tower', 848, 167]],
    [['guard', 535], ['guard', 571, 170], ['guard', 701, 112], ['guardMech', 783, 226, 'H'], ['guard', 867]]
  ]
}

const routes = {
  vista: [forestGate, null, null, { ...forestGate, gaps: [[655, 94]] }, forestGate, checkpoint],
  city: [{ ...briefingLane, extra: [['breaker', 495, 234, 'G']] }, null, null, portYard, portSwitchyard, portGate],
  reactor: [briefingLane, null, null, forgeWalk, { ...ramparts, extra: [['lobber', 730]] }, checkpoint],
  cells: [tunnel, steps, vault, cellsPatrol, { ...steps, extra: [['ambush', 718]] }, checkpoint],
  abyss: [briefingLane, tunnel, islands, { ...descent, extra: [['lobber', 289], ['ambush', 916]] }, cellsPatrol, checkpoint],
  storm: [briefingLane, islands, flight, { ...ridge, extra: [['lobber', 780]] }, portSwitchyard, checkpoint],
  dunes: [runway, descent, ramparts, wreckApproach, wreckGate, sandGate],
  grove: [steps, vault, ridge, relayHives, maintenance, { ...checkpoint, extra: [['escort', 584, 125]] }],
  spire: [islands, ramparts, flight, liftScaffold, liftTransfer, staging],
  dock: [ramparts, runway, steps, dryDockGantry, dockWeldingBay, shipyardGate],
  deck: [vault, ridge, tunnel, deckHangar, commandWalk, staging],
  dawn: [flight, steps, runway, beaconGrid, beaconApproach, staging]
}

const routeWidth = 1024
const bossWidth = 512
export const floor = 248
const bossSupplyDelay = { H: 18, R: 16, G: 14 }

const deck = (x, y, w) => ({ x, y, w })
export const supply = (x, kind, y = 229) => ({ x, y, kind })
export const unit = (x, kind, y = 234, drop) => ({ x, y, kind, drop })
export const port = (id, type, x, y = 234, direction = 1) => ({ id, type, x, y, direction })
export const spawn = (port, kind) => ({ port, kind })
export const sector = (id, name, width, { shelves = [], gaps = [], ...rest }) => {
  const platforms = []
  let left = 0
  for (const [x, w] of gaps) {
    platforms.push({ x: left, y: floor, w: x - left, ground: true })
    left = x + w
  }
  platforms.push({ x: left, y: floor, w: width - left, ground: true }, ...shelves.map((s) => deck(...s)))
  return { id, name, width, kind: 'route', enterOffset: 18, platforms,
    pits: gaps.map(([x, w]) => ({ x, w })), ...rest }
}

export const reactorRooms = [
  sector('briefingLane', '棱镜引桥', 1024, {
    checkpoint: 0, gaps: briefingLane.gaps, shelves: briefingLane.shelves,
    enemies: [...briefingLane.guards.map((x) => unit(x, 'guard')), unit(774, 'tower')],
    items: [supply(475, 'G'), supply(400.5, 'S', 146), supply(965, 'H')]
  }),
  sector('forgeWalk', '热流廊道', 1024, {
    checkpoint: 0, gaps: forgeWalk.gaps, shelves: forgeWalk.shelves,
    enemies: [unit(345, 'lobber', 135), unit(731, 'lobber', 151), unit(618, 'guard'),
      unit(879, 'guard'), unit(975, 'tower'), unit(807, 'drone', 113)],
    items: [supply(183, 'G', 166), supply(786, 'S', 146)]
  }),
  sector('flameFoundry', '喷火车间', 1024, {
    checkpoint: 0, shelves: [[110, 188, 105], [177, 140, 72], [410, 183, 108],
      [479, 134, 90], [725, 184, 100], [785, 137, 94]],
    enemies: [unit(260, 'flamer'), unit(541, 'guard'), unit(611, 'guard'),
      unit(698, 'runner', 236), unit(794, 'runner', 236), unit(820, 'flamer'),
      unit(807, 'guard', 170), unit(947, 'guard'), unit(990, 'tower')],
    gimmicks: [{ id: 'barrels', x: 890 }]
  }),
  sector('hammerDeck', '重锤锻台', 640, {
    checkpoint: 1, kind: 'arena',
    lock: { trigger: 60, right: 625, cameraLimit: 128, enemyLeft: 24, waves: [] },
    shelves: [[52, 182, 96], [258, 140, 124], [486, 182, 96]],
    enemies: [unit(500, 'hammer', 218, 'H'), unit(320, 'drone', 96)]
  }),
  sector('steamValveHall', '蒸汽锁廊', 1024, {
    checkpoint: 1, shelves: [[125, 187, 100], [239, 146, 106], [417, 185, 95], [771, 174, 123]],
    artifact: { id: 'C02', x: 486, y: 166 },
    enemies: [unit(248, 'shield'), unit(287, 'guard'), unit(301, 'lobber', 132), unit(453, 'flamer'), unit(883, 'tower')],
    spawnPorts: [port('supply', 'sideDoor', 380)],
    gimmicks: [{ id: 'kettle', x: 570, door: 680 }],
    items: [supply(834, 'G')]
  }),
  sector('boilerArena', '冷却大锅房', 576, {
    checkpoint: 2, section: 6, kind: 'arena',
    lock: { trigger: 56, right: 566, cameraLimit: 64, enemyLeft: 16, waves: [] },
    shelves: [[42, 184, 92], [250, 146, 108], [426, 184, 104]],
    enemies: [unit(440, 'insulator', 217, 'H')],
    spawnPorts: [port('supply', 'sideDoor', 24), port('reserve', 'bgShutter', 114)],
    gimmicks: [{ id: 'boiler', x: 186 }]
  }),
  sector('slagGate', '炉前闸门', 768, {
    checkpoint: 2, section: 6, kind: 'arena',
    lock: { trigger: 60, right: 540, cameraLimit: 28, enemyLeft: 12, waves: [
      [spawn('left', 'flamer'), spawn('shutterA', 'guard'), spawn('shutterB', 'guard'), spawn('upper', 'lobber')],
      [spawn('left', 'shield'), spawn('shutterB', 'guard'), spawn('rail', 'tower'), spawn('shutterA', 'flamer')]
    ] },
    shelves: [[99, 184, 107], [251, 174, 104], [398, 171, 120], [581, 188, 166]],
    spawnPorts: [port('left', 'sideDoor', 48), port('shutterA', 'bgShutter', 210, 230),
      port('shutterB', 'bgShutter', 360, 230), port('upper', 'upperSlide', 496, 157, -1),
      port('rail', 'topRail', 335, 104)],
    items: [supply(608, 'H', 169), supply(663, 'G', 169), supply(717, 'R', 169)]
  }),
  sector('coreChamber', '熔岩炉芯', 512, {
    checkpoint: 3, kind: 'boss',
    platforms:[{x:0,y:floor,w:512,ground:true},{x:27,y:172,w:79},{x:120,y:185,w:102,crushable:true}],
    spawnPorts: [port('supply', 'sideDoor', 476, 234, -1)],
    gimmicks: [{ id: 'oil', x: 160 }, { id: 'oil', x: 340 }],
    items: [supply(206, 'H', 164), supply(78, 'R', 223), supply(107, 'G')]
      .map((item) => ({ ...item, respawnDelay: bossSupplyDelay[item.kind] }))
  })
]

// These definitions keep the legacy placements in room-local coordinates.
export function legacyRoomDefinitions(info) {
  const route = routes[info.art]
  const definitions = route.map((room, i) => {
    const platforms = [], enemies = [], items = []
    const ground = (x, w) => platforms.push({ x, y: floor, w, ground: true })
    const shelf = (x, y, w) => platforms.push({ x, y, w, ground: false })
    const enemy = (x, y, kind, drop) => {
      if (info.outpostTraining && kind !== 'guard' && kind !== 'tower') return
      enemies.push({ x, y, kind, drop })
    }
    if (info.grenades && (info.duo ? i === 1 || i === 3 : i % 2 === 0)) {
      items.push({ x: i === 0 ? 475 : 190, y: floor - 19, kind: 'G' })
    }
    if (room) {
      let edge = 0
      for (const [start, width] of room.gaps) {
        ground(edge, start - edge)
        edge = start + width
      }
      ground(edge, routeWidth - edge)
      for (const [left, y, width, kind] of room.shelves) {
        shelf(left, y, width)
        if (kind) enemy(left + width / 2, y - 14, kind)
      }
      for (const left of room.guards) enemy(left, floor - 14, 'guard')
      for (const left of room.towers) enemy(left, floor - 14, 'tower')
      for (const [left, top] of room.drones) enemy(left, top, 'drone')
      for (const left of room.runners) enemy(left, floor - 12, 'runner')
      for (const [shield, shooter, kind = 'guard', top = floor] of room.shieldTeams ?? []) {
        enemy(shield, floor - 14, 'shield')
        enemy(shooter, top - 14, kind)
      }
      for (const [kind, left, top = floor - 14, drop] of room.extra ?? []) enemy(left, top, kind, drop)
      for (const [left, kind] of room.supplies ?? []) items.push({ x: left, y: floor - 19, kind })
      const free = room.shelves.filter((s) => !s[3])
      const [left, top, width] = free[i % free.length]
      items.push({ x: left + width / 2, y: top - 19, kind: ['S', 'H', 'R'][i % 3] })
      items.push({ x: 965, y: floor - 19, kind: i === 1 ? 'S' : 'H' })
    } else if (i === 1) {
      ground(0, 290)
      ground(448, 190)
      ground(788, 236)
      shelf(97, 185, 90)
      shelf(280, 138, 122)
      shelf(465, 179, 100)
      shelf(661, 169, 94)
      shelf(838, 106, 117)
      items.push({ x: 330, y: 118, kind: 'H' }, { x: 712, y: 150, kind: 'R' })
      enemy(226, 234, 'guard')
      enemy(376, 124, 'guard')
      enemy(547, 234, 'tower')
      enemy(657, 121, 'drone')
      enemy(887, 234, 'guard')
      enemy(917, 92, 'guard')
      if (!info.outpostTraining) enemy(465, 87, 'drone')
    } else {
      ground(0, 476)
      ground(809, 215)
      shelf(140, 184, 122)
      shelf(342, 126, 92)
      shelf(505, 187, 93)
      shelf(679, 141, 95)
      shelf(884, 184, 96)
      items.push({ x: 381, y: 106, kind: 'S' }, { x: 548, y: 167, kind: 'H' })
      enemy(235, 234, 'tower')
      enemy(315, 103, 'drone')
      enemy(424, 234, 'guard')
      enemy(557, 173, 'guard')
      enemy(702, 127, 'tower')
      enemy(797, 95, 'drone')
      enemy(900, 234, 'guard')
      if (info.forgeRouteReinforcement) enemy(937, 170, 'tower')
    }
    const pits = []
    let edge = 0
    for (const platform of platforms.filter(({ ground }) => ground)) {
      if (platform.x > edge) pits.push({ x: edge, w: platform.x - edge })
      edge = platform.x + platform.w
    }
    const lock = room?.waves ? { trigger: 410, right: 925, cameraLimit: 427, enemyLeft: 443, waves: room.waves } : null
    return {
      id: 'route_' + (i + 1), name: '区段 ' + (i + 1), width: routeWidth,
      kind: lock ? 'arena' : 'route', checkpoint: Math.min(2, i), section: i > 2 ? i : 0,
      enterOffset: 18, lock, platforms, pits, enemies, items
    }
  })
  const lowDeck = info.deckY ?? 182
  const items = [{ x: 156, y: lowDeck - 21, kind: 'H' }, { x: 78, y: 223, kind: 'R' }]
  if (info.grenades) items.push({ x: 107, y: floor - 19, kind: 'G' })
  if (info.respawnsBossSupplies) for (const item of items) item.respawnDelay = bossSupplyDelay[item.kind]
  definitions.push({
    id: 'boss', name: info.boss, width: bossWidth, kind: 'boss', checkpoint: 3, enterOffset: 18,
    platforms: [
      { x: 0, y: floor, w: bossWidth, ground: true },
      { x: 120, y: lowDeck, w: 102, ground: false },
      { x: 265, y: 130, w: 75, ground: false }
    ], items
  })
  return definitions
}
