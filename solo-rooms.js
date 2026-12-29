import { sector, port, unit, spawn, supply, floor } from './sectors.js'

const arena = (width, left = 0) => ({
  trigger:left + 45, right:width - 8, cameraLimit:width - 512, enemyLeft:left + 12, waves:[]
})
const service = (x = 102) => port('supply', 'sideDoor', x)
const barrier = (type, x = 494) => ({id:type, x, y:224, door:x+96})
const caseFile = (id, x, y = 228) => ({ id, x, y })
const core = (id, name, art, kind, support, weapon = true, escort = []) => sector(id,name,576,{
  kind:'elite', checkpoint:2, art, lock:arena(576),
  spawnPorts:weapon ? [service()] : [],
  shelves:support, enemies:[unit(432,kind,kind === 'warden' ? 190 : 218,weapon && kind!=='warden'?'H':undefined),...escort],
  items:[supply(136,'H',support[0][1]-18)]
})
const cordon = (id, name, art, waves, grenades = true) => sector(id,name,816,{
  checkpoint:grenades ? 2 : 1, section:id==='holdingArea'?1:0, art, kind:'arena', lock:{
    trigger:74, right:552, cameraLimit:40, enemyLeft:30,
    waves:waves.map((line) => line.map((kind,i) => {
      const previous = line[i-1]
      const source=previous==='shield' ? (i===1?'pairedLeft':'pairedRight') : ['left','back','right','upper','rail'][i]
      const drop = i===0 ? 'H' : i===1 && grenades ? 'G' : undefined
      return {...spawn(source,kind),drop}
    }))
  },
  spawnPorts:[port('left','sideDoor',58),port('back','bgShutter',287,230),port('right','sideDoor',492,234,-1),
    port('upper','upperSlide',438,158,-1),port('rail','topRail',210,69),
    ...waves.some(w=>w[0]==='shield')?[port('pairedLeft','bgShutter',152,230)]:[],
    ...waves.some(w=>w[1]==='shield')?[port('pairedRight','bgShutter',365,230)]:[]],
  shelves:[[80,182,112],[256,130,110],[368,172,116],[627,182,106]],
  items:[supply(594,'H'),supply(681,'R',163),...grenades?[supply(749,'G')]:[]]
})
const boss = (id,name,art,tool,anchors) => sector(id,name,512,{
  art, checkpoint:3, kind:'boss', spawnPorts:[port('supply','sideDoor',477,234,-1),port('wing','topRail',109,64)],
  shelves:[[91,189,109],[244,135,100],[397,187,80]],
  gimmicks:anchors.map((x) => ({id:tool,x,y:223})),
  items:[{...supply(133,'H',170),respawnDelay:18},{...supply(84,'R'),respawnDelay:16},{...supply(297,'G',117),respawnDelay:14}]
})

export const jungleRooms = [
  sector('trail','前哨小径',928,{checkpoint:0,art:'vista',
    shelves:[[154,186,130],[395,149,120],[680,186,136]],
    enemies:[unit(279,'guard'),unit(448,'guard',135),unit(567,'guard'),unit(804,'guard'),unit(864,'guard')],
    items:[supply(216,'S',167),supply(830,'H')]}),
  sector('canopy','树冠火力点',1024,{checkpoint:0,art:'p2-cliffs',gaps:[[378,162],[840,80]],
    shelves:[[128,184,117],[264,132,121],[416,180,114],[603,149,131],[772,187,145]],
    enemies:[unit(240,'guard'),unit(318,'tower',118),unit(578,'tower'),unit(673,'guard',135),
      unit(728,'guard'),unit(938,'guard')],
    items:[supply(480,'R',161),supply(829,'H',168)]}),
  sector('machinePost','履带哨所',640,{checkpoint:0,art:'p2-bunker',lock:arena(640),kind:'arena',
    shelves:[[87,184,115],[254,135,108],[448,181,122]],
    enemies:[unit(470,'sentry',226,'H'),unit(535,'guard',167),unit(304,'guard',121)]}),
  sector('falls','瀑布观测站',1024,{checkpoint:1,art:'p2-falls',gaps:[[394,272]],
    shelves:[[127,182,127],[262,128,122],[388,181,115],[531,127,143],[726,179,112]],
    enemies:[unit(288,'tower'),unit(316,'guard',114),unit(770,'guard',165),unit(892,'tower'),unit(930,'guard')],
    props:[{id:'weather',x:599,y:111}],items:[supply(204,'S',163),supply(850,'H')]}),
  sector('trainingReef','旧演练礁',1088,{checkpoint:1,art:'p2-reef',gaps:[[280,103],[652,186]],
    shelves:[[167,184,153],[401,142,110],[550,191,118],[721,154,106],[874,186,106]],
    enemies:[unit(236,'guard'),unit(420,'guard'),unit(492,'guard',128),unit(603,'tower',177),
      unit(617,'guard'),unit(925,'guard',172),unit(1020,'tower')],items:[supply(441,'R',123),supply(967,'H')]}),
  cordon('greenGate','堡垒外墙','p2-cliffs',[['guard','guard','tower'],['guard','tower','guard','guard']],false),
  core('guardianPost','航线指挥所','p2-bunker','guardian',[[85,187,112],[276,145,114],[449,181,91]],false,
    [unit(329,'tower',131)])
]

export const harborGunRooms = [
  sector('harborRescue','空港救援柜',1024,{checkpoint:0,art:'city',
    shelves:[[395,182,116],[576,131,105],[733,177,140]], gaps:[[612,122]],
    enemies:[unit(514,'guard'),unit(651,'drone',95),unit(778,'tower'),unit(886,'drone',158),unit(975,'guard')],
    items:[supply(457,'G',163),supply(801,'S',158)]}),
  sector('pierWatch','夜航栈桥',1024,{checkpoint:0,art:'p2-channel',
    shelves:[[130,180,118],[377,140,119],[517,187,95],[719,140,137]],gaps:[[534,115]],
    enemies:[unit(248,'shield'),unit(322,'guard'),unit(430,'sniper',126),unit(562,'drone',99),
      unit(727,'shield'),unit(806,'sniper'),unit(969,'tower')],items:[supply(196,'R',161),supply(910,'H')]}),
  sector('arcTransfer','电弧装卸场',1024,{checkpoint:0,art:'p2-shutters',
    shelves:[[187,179,102],[415,136,133],[710,181,104]],
    enemies:[unit(242,'arc'),unit(465,'shield'),unit(517,'guard'),unit(555,'sniper'),unit(706,'drone',104),
      unit(759,'arc'),unit(898,'guard'),unit(940,'tower')],items:[supply(441,'G',117),supply(804,'H',162)]}),
  sector('rollerShutter','断电货仓',1152,{checkpoint:1,art:'p2-shutters',kind:'arena',lock:arena(1152,612),
    shelves:[[140,187,108],[327,142,124],[668,184,105],[888,146,116]],spawnPorts:[service(260)],
    gimmicks:[barrier('shutter',398)],artifact:caseFile('C08',560),
    enemies:[unit(281,'arc'),unit(1040,'breaker',235,'H'),unit(817,'guard'),unit(932,'drone',94)],items:[supply(728,'G',165)]}),
  sector('coilBridge','吊板中转区',960,{checkpoint:1,art:'p2-channel',gaps:[[410,210]],
    shelves:[[142,179,103],[305,148,108],[534,193,81],[669,155,127]],
    enemies:[unit(245,'arc'),unit(352,'guard'),unit(540,'drone',106),unit(692,'shield'),unit(745,'sniper'),
      unit(829,'arc'),unit(912,'tower')],
    items:[supply(469,'R',121),supply(855,'H')],gimmicks:[{id:'lift',x:338,y:219}]}),
  core('magnetCrane','船坞磁吊','p2-magnet','magnet',[[81,181,118],[256,137,113],[422,185,99]],true,
    [unit(174,'guard',167),unit(216,'drone',86)]),
  cordon('airfield','起飞禁区','p2-magnet',[['arc','shield','guard','sniper'],['guard','arc','tower','guard','drone']]),
  boss('skyline','空港天际线','p2-rooftop','towerTap',[151,366])
]

export const polarRooms = [
  // A flat firing corridor precedes the original frozen slope and patrol.
  sector('cellGates','冰封牢门',1360,{checkpoint:0,art:'cells',
    shelves:[[558,185,136],[819,145,120],[1046,175,113]],
    enemies:[unit(705,'guard'),unit(789,'ambush'),unit(893,'guard',131),unit(1107,'tower',161),
      unit(1152,'ambush'),unit(1286,'guard')],items:[supply(610,'S',166),supply(1237,'H')]}),
  sector('cryoLab','液氮实验室',1024,{checkpoint:0,art:'p2-lab',gaps:[[661,106]],
    shelves:[[163,182,117],[358,137,117],[610,176,122],[823,137,105]],
    enemies:[unit(257,'cryo'),unit(457,'ambush'),unit(535,'guard'),unit(601,'tower'),
      unit(696,'drone',99),unit(808,'cryo'),unit(937,'ambush')],items:[supply(400,'R',118),supply(884,'H')]}),
  sector('frostVan','低温防线',640,{checkpoint:0,art:'p2-vent',kind:'arena',lock:arena(640),
    shelves:[[95,187,119],[259,135,122],[456,178,112]],
    enemies:[unit(466,'frostVan',226,'H'),unit(537,'guard',164),unit(318,'guard',121)]}),
  sector('heatValve','地热泄压井',1120,{checkpoint:1,art:'p2-vent',gaps:[[687,238]],
    shelves:[[134,181,127],[307,148,110],[586,178,105],[776,157,103],[951,182,101]],
    gimmicks:[barrier('heatValve'),{id:'iceBridge',x:652,y:223}],spawnPorts:[service(334)],
    enemies:[unit(302,'cryo'),unit(390,'ambush'),unit(612,'cryo'),unit(842,'drone',98),unit(1022,'guard')],
    items:[supply(971,'H',163)]}),
  sector('survey','探照监舍',1056,{checkpoint:1,section:1,art:'p2-prison',
    shelves:[[88,177,128],[314,127,193],[659,158,129],[836,170,140]],
    enemies:[unit(240,'searchlight',89),unit(277,'guard'),unit(603,'guard'),unit(640,'searchlight',89)]}),
  cordon('holdingArea','候押区','p2-prison',[['cryo','ambush','guard'],['guard','cryo','tower','guard']],false),
  core('release','典狱长吊轨','p2-hoist','warden',[[95,184,106],[242,135,101],[418,184,116]])
]

export const tidalRooms = [
  sector('diveBay','潜水员工具箱',1024,{checkpoint:0,art:'abyss',
    shelves:[[380,181,103],[562,139,124],[760,185,114]],gaps:[[666,104]],
    enemies:[unit(472,'guard'),unit(618,'drone',106),unit(798,'ambush'),unit(905,'tower')],
    items:[supply(437,'G',162),supply(958,'S')]}),
  sector('mineBelt','水雷带',960,{checkpoint:0,art:'p2-reefglass',
    shelves:[[115,181,111],[376,132,131],[548,182,146],[762,151,120]],
    enemies:[unit(243,'mine'),unit(376,'guard'),unit(431,'mine',118),unit(612,'tower',168),
      unit(649,'mine'),unit(790,'mine'),unit(864,'lobber',137)],items:[supply(425,'R',113),supply(739,'H')]}),
  sector('acidWorks','腐蚀处理槽',1024,{checkpoint:0,art:'p2-rust',
    shelves:[[192,182,113],[413,148,111],[702,186,143]],
    enemies:[unit(260,'acid'),unit(427,'shield'),unit(493,'guard'),unit(541,'tower'),unit(743,'acid'),
      unit(828,'tower'),unit(890,'tower')],gimmicks:[{id:'plate',x:850,y:163}],
    items:[supply(449,'G',129),supply(940,'H')]}),
  sector('seaWindow','观测长窗',1216,{checkpoint:1,art:'p2-reefglass',kind:'arena',lock:arena(1216,685),
    shelves:[[136,184,106],[330,139,102],[741,183,111],[967,140,112]],
    gimmicks:[barrier('chain',476)],artifact:caseFile('C13',635),spawnPorts:[service(332)],
    enemies:[unit(274,'acid'),unit(1070,'driller',166,'H'),unit(398,'guard',125),
      unit(813,'guard'),unit(1024,'tower',126),unit(1120,'drone',86)],items:[supply(801,'S',164)]}),
  sector('pressureLock','旧减压闸',992,{checkpoint:1,art:'p2-rust',gaps:[[384,174]],
    shelves:[[117,188,131],[295,142,124],[472,184,128],[707,144,124]],
    enemies:[unit(268,'cryo'),unit(349,'mine'),unit(394,'guard',128),unit(571,'drone',97),unit(632,'acid'),unit(770,'mine',130),
      unit(796,'guard'),unit(873,'acid')],items:[supply(349,'G',123),supply(938,'H')]}),
  core('ballast','压舱绞盘','p2-ballast','diver',[[84,179,112],[245,146,110],[428,181,97]],true,
    [unit(476,'guard',167),unit(362,'drone',88)]),
  cordon('pumpGate','泵房闸门','p2-ballast',[['acid','mine','guard','lobber'],['shield','guard','acid','guard','drone']]),
  sector('sluice','紧急泄洪室',512,{
    art:'p2-sluice',checkpoint:3,kind:'boss',enterOffset:52,
    spawnPorts:[port('supply','sideDoor',58,234),port('wing','topRail',109,64)],
    platforms:[{x:0,y:floor,w:512,ground:true},{x:50,y:185,w:107},{x:178,y:137,w:154,hinge:true}],
    gimmicks:[{id:'sluice',x:313,y:223}],
    items:[{...supply(116,'H',166),respawnDelay:18},{...supply(84,'R'),respawnDelay:16},
      {...supply(263,'G',118),respawnDelay:14}]
  })
]

export const stormRooms = [
  sector('bridgehead','风暴桥头',664,{checkpoint:0,art:'storm',gaps:[[336,106]],
    shelves:[[189,184,121],[359,139,100],[502,177,109]],
    enemies:[unit(302,'guard'),unit(428,'drone',95),unit(551,'sniper',163),unit(614,'tower')],
    items:[supply(102,'G'),supply(235,'R',165)]}),
  sector('cableRun','斜拉索桥',1088,{checkpoint:0,art:'p2-cables',gaps:[[368,125],[773,98]],
    shelves:[[116,182,115],[299,140,134],[555,189,110],[707,137,103],[895,181,129]],
    enemies:[unit(250,'shield'),unit(339,'sniper',126),unit(567,'runner',236),unit(617,'sniper',175),
      unit(748,'guard'),unit(912,'sniper'),unit(983,'sniper',167)],items:[supply(393,'S',121),supply(713,'H')]}),
  sector('gust','侧风断口',1152,{checkpoint:0,art:'p2-cables',gaps:[[492,118],[880,115]],
    shelves:[[169,181,128],[408,169,142],[678,135,141],[833,185,124]],
    enemies:[unit(231,'air'),unit(393,'guard'),unit(454,'tower'),unit(655,'air'),unit(710,'drone',98),
      unit(774,'guard'),unit(841,'tower'),unit(1080,'air')],items:[supply(473,'G',150),supply(1016,'H')]}),
  sector('arcDeck','磁暴塔台',672,{checkpoint:1,art:'p2-tesla',lock:arena(672),kind:'arena',
    shelves:[[88,173,136],[290,136,113],[491,173,128]],enemies:[unit(523,'tesla',209,'H'),
      unit(339,'guard',122),unit(565,'tower',159),unit(430,'drone',86)]}),
  sector('shelter','桥头避风亭',1088,{checkpoint:1,art:'p2-relay',
    shelves:[[157,182,95],[356,143,128],[614,181,138],[889,145,117]],spawnPorts:[service(328)],
    gimmicks:[barrier('mirror'),{id:'box',x:779,y:225}],
    enemies:[unit(247,'air'),unit(315,'runner',236),unit(460,'guard',129),unit(691,'tower',167),unit(693,'air'),unit(904,'sniper',131),unit(967,'guard')],
    items:[supply(415,'S',124),supply(1012,'G')]}),
  core('prism','棱镜发射台','p2-tesla','prism',[[81,178,117],[241,128,91],[381,181,113]],true,
    [unit(281,'guard',114),unit(466,'tower',167)]),
  cordon('stormLock','锚索防线','p2-relay',[['air','guard','runner','sniper'],['shield','guard','air','lobber','drone']]),
  boss('thunder','风眼断桥','p2-thunder','groundRod',[149,369])
]
