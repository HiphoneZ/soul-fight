import { port, sector } from './sectors.js'

// Each wave waits for the player AND its remaining-opponent threshold.
// R5 and R9 can overlap waves when the player has stored a full meter.
const harbor = [
  ['dockBreach', '码头塌棚', 'quay'],
  ['slipwayYard', '船台斜道', 'quay'],
  ['crateLane', '货柜栈道', 'yard'],
  ['craneDeck', '龙门甲板', 'yard'],
  ['unarmedCage', '泊位拳赛场', 'pier'],
  ['cleaverCut', '拆船刀场', 'yard'],
  ['steelWalk', '钢构栈桥', 'quay'],
  ['cargoMaze', '集装箱阵', 'yard'],
  ['wharfClimax', '围堵大泊位', 'pier'],
  ['armoryPier', '军备栈桥', 'pier']
]
const prison = [
  ['cellBreak', '审讯室走廊', 'lockup'],
  ['brightHall', '复明监区', 'lockup'],
  ['frostCorridor', '冰钢长廊', 'panopticon'],
  ['tierCells', '双层监舍', 'panopticon'],
  ['yardBrawl', '放风中庭', 'panopticon'],
  ['bladeLocker', '刑具通道', 'lockup'],
  ['glassGallery', '玻璃审讯廊', 'panopticon'],
  ['securityWing', '安保侧翼', 'armory'],
  ['wardenLobby', '军械前厅', 'armory'],
  ['armoryVault', '冰牢军械库', 'armory']
]
const widths = [768,896,896,896,896,1024,896,896,1024,512]
const checkpoints = [0,0,0,0,1,2,3,3,3,4]
const tiers = [[180,184,124],[380,136,136],[590,184,124]]
const decks = [[176,184,124],[376,136,140],[584,184,124]]
const left = (x) => port('left', 'sideDoor', x)
const right = (x) => port('right', 'sideDoor', x, 234, -1)
const door = (id, x) => port(id, 'bgShutter', x, 230)
const rail = (id, x) => port(id, 'topRail', x, 54)
const high = (id, x, y) => port(id, 'upperSlide', x, y - 14, -1)

function prologue(lin) {
  const basic = lin ? 'wardenGuard' : 'scrapper'
  const heavy = lin ? 'shade' : 'baton'
  const wave = (at, names, pattern, leftAlive = 0) => ({
    at, leftAlive, units: names.split(' ').map((port, i) => ({ port, kind: pattern[i] === 'x' ? heavy : basic }))
  })
  const rooms = [
    { spawnPorts: [door('first',288),door('second',480),right(706),door('back',384)],
      waves: [wave(54,'first','o'),wave(244,'second','o'),wave(424,'back right','oo')] },
    { spawnPorts: [door('first',282),door('second',506),door('rear',403),right(783)],
      waves: [wave(46,'first','o'),wave(221,'second',lin?'o':'x'),wave(484,'right rear',lin?'oo':'xo')],
      props: lin ? [{ id:'lamp', x:690, y:217 }] : [] },
    { spawnPorts: [door('a',336),left(172),door('b',518),door('c',632),right(800)],
      shelves: lin ? [] : [[470,186,112],[600,152,104]],
      waves: [wave(60,'a','o'),wave(294,'left b','xo',1),wave(475,'c right','ox',2)],
      props: [{id:'med',x:820,y:230}] },
    { spawnPorts: [high('upper',277,184),door('rear',202),high('top',485,136),high('far',687,184),right(824)],
      shelves:tiers, waves:[wave(58,'upper','o'),wave(239,'top rear','ox',1),wave(474,'far right','ox',2)] },
    { spawnPorts:[left(104),right(792),door('a',320),door('b',576)],
      waves:lin ? [wave(225,'left a b','oox'),wave(262,'a right','xo',2),wave(290,'left b right','oox',2)] :
        [wave(225,'left a b','oox'),wave(262,'a b right','oxo',2),wave(290,'left right','ox',2)] },
    { spawnPorts:[door('a',399),door('b',518),door('c',744),right(926),door('rear',542)],
      waves:[wave(141,'a b','oo'),wave(394,'b c','ox',1),wave(603,'rear right',lin?'xo':'oo',1)] },
    { spawnPorts:[high('a',268,184),door('b',360),high('c',474,136),high('d',667,184),right(836)],
      shelves:decks, waves:[wave(52,'a b','ox'),wave(292,'c','o',1),wave(480,'d right','ox',1)],
      props:[{id:'med',x:446,y:118}] },
    { spawnPorts:lin ? [door('a',420),rail('b',260),rail('c',640),right(816)] :
        [door('a',310),door('b',610),right(824)],
      waves:lin ? [wave(140,'a b','ox'),wave(374,'c a right','xxo',2)] :
        [wave(112,'a','o'),wave(318,'b a','ox',1),wave(530,'right b','xo',2)] },
    { spawnPorts:[left(108),right(916),door('lift',512),rail('top',lin?320:310),
        lin ? rail('far',704) : port('far','dropSlide',740,196,-1)],
      waves:[wave(260,'left right','ox'),wave(326,'lift top far',lin?'oxx':'oox',2),
        wave(362,'top lift right','oox',2),wave(388,'left top lift far','oxox',1)] },
    { spawnPorts:[door('a',264),right(412)], waves:[wave(36,'a right','ox')],
      props:[{id:'armory',x:lin?416:418,y:228}] }
  ]
  return (lin ? prison : harbor).map(([id,name,art], i) =>
    sector(id, name, widths[i], { checkpoint:checkpoints[i], art:'p2-'+art, ...rooms[i] }))
}

export const harborRooms = prologue(false)
export const prisonRooms = prologue(true)
