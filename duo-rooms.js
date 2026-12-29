import { shapeSand } from './dune-surface.js'
import { sector, port, unit, supply, floor } from './sectors.js'

// Local coordinates. Checkpoint 2 has two sections, so the gate can be
// resumed without changing the campaign's boss / second-form identifiers.
const lead = {checkpoint:1}
const passed = {checkpoint:2}
const gatePoint = {checkpoint:2,section:1}
const rappel=(type,x,y)=>({...unit(x,'guard',y),rappel:type})
const part = (id,x,y=221) => ({id,x,y})
const service = (x=102) => port('supply','sideDoor',x)
const door = id => ({...part(id,422),door:524})
const find = (id,x,y=227) => ({id,x,y})
const lock = width => ({trigger:58,right:width-9,cameraLimit:width-512,enemyLeft:12,waves:[]})
const route = (id,name,art,options) =>
  sector(id,name,1024,{checkpoint:0,art:'p3-'+art,...options})
const battery = (id,name,art,chief,backup,shelves) =>
  sector(id,name,608,{...lead,art:'p3-'+art,kind:'arena',lock:lock(608),shelves,
    enemies:[chief,...backup],spawnPorts:[port('wing','topRail',383,65)],
    items:[supply(137,'R',shelves[0][1]-18),supply(271,'G'),supply(559,'H')]})
const elite = (id,name,art,targets,gimmicks,options) =>
  sector(id,name,576,{...passed,art:'p3-'+art,kind:'elite',lock:lock(576),
    shelves:[[89,182,115],[263,132,116],[427,178,112]],
    spawnPorts:[service(),port('extra','sideDoor',503,234,-1)],
    items:[supply(130,'H',164),supply(308,'G',114)],enemies:targets,gimmicks,...options})
function gate(id,name,art,waves,options) {
  const ports=[port('right','sideDoor',487,234,-1),port('rear','bgShutter',314,230),
    port('left','sideDoor',69),port('loft','upperSlide',436,161,-1),port('ceiling','topRail',222,63)]
  return sector(id,name,864,{...gatePoint,art:'p3-'+art,kind:'arena',
    lock:{...lock(584),cameraLimit:72,right:568,enemyLeft:45,
      waves:waves.map(row=>row.map((kind,i)=>({
        // A shield enters at the forward shutter, its shooter through the right door.
        port:ports[row[0]==='shield' && i<2 ? 1-i : i].id,kind,drop:i===0?'H':i===2?'G':undefined
      })))},
    spawnPorts:ports, enemies:[unit(303,'tower',118),unit(433,'drone',87)],
    shelves:[[90,184,121],[245,132,108],[355,175,110],[593,182,113],[717,130,109]],
    items:[supply(590,'H'),supply(648,'R',163),supply(802,'G')],...options})
}
function finale(name,art,devices,low=183) {
  return sector('boss',name,512,{art:'p3-'+art,checkpoint:3,kind:'boss',enterOffset:52,
    spawnPorts:[service(57),port('extra','sideDoor',466,234,-1),port('wing','topRail',119,64),
      port('support','topRail',433,68)],
    shelves:[[105,low,108],[252,130,93],[383,184,90]],
    items:[{...supply(155,'H',low-19),respawnDelay:18},{...supply(80,'R'),respawnDelay:16},
      {...supply(art==='keel'?266:298,'G',111),respawnDelay:14}],gimmicks:devices})
}

export const dunesRooms=[
  route('landfall','搁浅渡口','shoal',{
    shelves:[[184,184,121],[370,140,127],[604,187,149],[808,132,108]],
    enemies:[rappel('dropship',364),unit(447,'tower',126),unit(549,'runner'),unit(661,'guard',173),
      unit(743,'shield'),unit(876,'guard',118),unit(923,'lobber')],items:[supply(496,'G'),supply(961,'H')]}),
  route('trench','铁锚沟','ribcage',{
    shelves:[[139,174,121],[314,149,108],[481,190,121],[693,145,116],[863,181,104]],gaps:[[400,179]],
    enemies:[unit(220,'air'),unit(354,'guard',135),unit(514,'escort',104),unit(637,'tower'),
      unit(757,'sniper',131),unit(832,'shield'),unit(921,'air')],items:[supply(533,'R',171)]}),
  battery('sandRamp','沙海炮巢','ribcage',unit(451,'launcher',222,'G'),
    [unit(327,'guard',133),unit(528,'repair',125),unit(326,'tower'),unit(402,'drone',90)],[[82,184,115],[255,147,110],[439,160,102]]),
  route('scorched','船肋坡','dryhold',{...lead,
    shelves:[[151,174,125],[375,133,111],[530,183,125],[796,148,122]],gaps:[[550,114]],
    enemies:[unit(242,'flamer'),unit(286,'guard'),unit(411,'tower',119),unit(494,'repair',98),
      unit(636,'runner',169),unit(747,'shield'),unit(850,'guard',134),unit(941,'flamer')],
    items:[supply(689,'H'),supply(876,'S',129)]}),
  route('pitchLocker','焦油舱','dryhold',{...lead,
    shelves:[[115,187,110],[248,139,112],[526,185,114],[737,151,157]],
    enemies:[unit(234,'flamer'),unit(311,'guard',125),unit(553,'air'),unit(608,'lobber',171),
      unit(710,'escort',112),unit(805,'sniper',137),unit(916,'tower')],
    items:[supply(572,'G',166)],gimmicks:[part('cacheBell',725)]}),
  route('bellHatch','雾钟声门','ribcage',{...lead,
    shelves:[[154,182,137],[362,138,100],[716,182,112],[851,134,97]],
    enemies:[unit(232,'air'),unit(414,'tower',124),unit(527,'guard'),unit(681,'flamer'),rappel('dropship',768,168),
      unit(810,'escort',106),unit(932,'air')],spawnPorts:[service(291)],gimmicks:[door('soundLock')],
    artifact:find('C04',616),items:[supply(380,'G',119),supply(958,'H')]}),
  elite('chimePit','晶甲回音谷','dryhold',[unit(422,'scorpion',216,'H'),
    unit(350,'guard',118),unit(486,'tower',164),unit(239,'drone',91)],[part('fogBell',206)]),
  route('spine','沙脊撞角','ribcage',{...passed,kind:'arena',lock:{...lock(1024),trigger:550,enemyLeft:550},
    shelves:[[119,186,107],[273,153,123],[519,188,123],[751,149,137]],gaps:[[336,147]],
    enemies:[rappel('dropship',220),unit(314,'air',139),unit(392,'escort',96),unit(591,'flamer'),unit(868,'breaker',235,'H'),
      unit(798,'sniper',135),unit(949,'repair',126),unit(589,'guard',174),unit(779,'tower')],items:[supply(307,'R',134),supply(629,'G')]}),
  gate('duneGate','发射塔外围','badlands',[
    ['shield','lobber','guard','sniper'],['air','guard','runner','guard','repair'],
    ['flamer','shield','air','tower','escort']]),
  sector('boss','掘沙者',512,{
    art:'p3-badlands',checkpoint:3,kind:'boss',enterOffset:52,
    spawnPorts:[service(57),port('extra','sideDoor',466,234,-1),port('wing','topRail',119,64),
      port('support','topRail',433,68)],
    platforms:[{x:0,y:floor,w:512,ground:true},{x:100,y:198,w:178,hinge:true},
      {x:324,y:184,w:116,stern:true}],
    gimmicks:[part('oilDrum',182,228)],
    items:[{...supply(155,'H',179),respawnDelay:18},{...supply(80,'R'),respawnDelay:16},
      {...supply(355,'G',165),respawnDelay:14}]
  })
].map(shapeSand)

export const ivyRooms=[
  route('roots','红树栈道','wetlands',{
    shelves:[[166,186,121],[327,141,110],[529,184,155],[735,136,116]],gaps:[[435,138],[816,78]],
    enemies:[unit(248,'shield'),rappel('canopy',349),unit(397,'tower',127),unit(474,'escort',108),
      unit(592,'guard',170),unit(667,'ambush'),unit(742,'sniper',122),unit(939,'guard')],
    items:[supply(203,'G'),supply(596,'R',165),supply(922,'H')]}),
  route('splice','断缆间','relay',{
    shelves:[[183,172,117],[450,126,114],[702,177,155]],
    enemies:[unit(233,'welder'),unit(378,'guard'),unit(498,'tower',112),unit(588,'shield'),
      unit(639,'guard'),unit(709,'shield'),unit(777,'sniper',163),unit(899,'welder')],
    items:[supply(264,'H'),supply(525,'G',107),supply(922,'R')]}),
  battery('hatchery','蜂群发射井','relay',unit(446,'nest',212,'H'),
    [unit(346,'guard',119),unit(505,'guard',163),unit(303,'tower'),unit(435,'drone',88)],[[86,180,120],[246,133,127],[450,177,116]]),
  route('treetop','垂藤吊梁','wetlands',{...lead,
    shelves:[[117,188,112],[254,126,134],[437,170,143],[663,144,139],[847,185,102]],gaps:[[339,275]],
    enemies:[unit(221,'welder'),unit(318,'tower',112),rappel('canopy',502,156),unit(532,'escort',94),
      unit(643,'runner'),unit(703,'lobber',130),unit(760,'guard',130),unit(777,'shield'),rappel('canopy',869,171),unit(945,'welder')],
    items:[supply(272,'G',107),supply(524,'S',151),supply(956,'H')]}),
  route('tapeRoom','封存机柜室','reels',{...lead,
    shelves:[[157,184,135],[324,137,115],[673,181,133],[828,125,117]],
    enemies:[unit(236,'welder'),unit(388,'guard',123),unit(714,'shield'),unit(782,'welder'),
      unit(857,'tower',111),unit(886,'guard'),unit(960,'repair',155)],spawnPorts:[service(284)],
    gimmicks:[door('steelLock')],props:[part('recorder',609,218)],artifact:find('C10',601),
    items:[supply(257,'H',165),supply(823,'G')]}),
  route('broadcast','伪声播送厅','reels',{...lead,
    shelves:[[97,184,110],[289,141,135],[461,178,98],[638,144,118],[823,183,130]],gaps:[[471,92]],
    enemies:[unit(202,'shield'),unit(289,'welder'),unit(335,'sniper',127),unit(494,'drone',93),
      unit(640,'runner'),unit(689,'shield'),unit(738,'guard',130),unit(812,'welder'),unit(884,'repair',120),unit(957,'tower')],
    items:[supply(477,'R',159),supply(606,'G'),supply(927,'H')]}),
  elite('symbiosis','共生穹顶','reels',[unit(444,'symbiote',205,'H'),
    unit(346,'tower',118),unit(484,'guard',164),unit(354,'drone',80)],
    [part('core',202,222),part('core',253,211),part('core',303,219)]),
  route('hornets','蜂群集结层','relay',{...passed,
    shelves:[[171,180,119],[311,135,133],[511,186,129],[720,130,115],[840,184,114]],gaps:[[348,210]],
    enemies:[unit(219,'welder'),unit(329,'guard',121),unit(353,'shield',121),unit(408,'escort',80),
      unit(603,'lobber',172),unit(574,'tower'),unit(699,'ambush'),unit(767,'sniper',116),unit(891,'welder'),unit(933,'repair',122)],
    items:[supply(185,'H',161),supply(632,'G'),supply(924,'S',165)]}),
  gate('relayGate','中继闸门','canopy',[
    ['shield','welder','runner','sniper'],['tower','ambush','lobber','guard','repair'],
    ['shield','welder','guard','sniper','escort']]),
  finale('蜂巢母机','canopy',[])
]

export const spireRooms=[
  route('farewell','崖岸登舱台','cliff',{
    shelves:[[117,181,124],[344,132,112],[546,189,119],[701,132,123],[841,181,114]],gaps:[[407,151]],
    props:[part('console',175,224)],artifact:find('C15',190),
    enemies:[unit(371,'guard',118),unit(428,'glider',88),unit(607,'shield'),unit(673,'tower'),
      unit(763,'sniper',118),unit(875,'escort',114),unit(940,'runner')],
    items:[supply(336,'G'),supply(612,'R',170),supply(968,'H')]}),
  route('uplift','逆风井','funicular',{
    shelves:[[111,175,126],[300,133,147],[513,181,117],[715,131,117],[849,178,112]],gaps:[[337,245]],
    enemies:[unit(232,'flamer'),unit(272,'guard'),unit(415,'tower',119),unit(466,'glider',83),
      unit(613,'guard',167),unit(680,'shield'),unit(783,'glider',82),unit(914,'flamer')],
    items:[supply(161,'S',156),supply(537,'G',162),supply(977,'H')]}),
  battery('jetPost','涡轮狙击位','funicular',unit(452,'turbine',118,'R'),
    [unit(360,'guard'),unit(526,'glider',88),unit(297,'tower',113),unit(489,'guard',168)],[[91,182,119],[258,127,114],[416,182,121]]),
  route('brush','集电轨','funicular',{...lead,
    shelves:[[112,178,123],[316,126,118],[505,178,104],[661,142,138],[812,186,108]],gaps:[[422,136],[775,100]],
    enemies:[unit(246,'arc'),unit(335,'guard',112),unit(391,'sniper',112),unit(494,'glider',89),
      unit(623,'shield'),unit(690,'arc'),unit(723,'guard',128),unit(813,'escort',96),unit(933,'tower')],
    items:[supply(276,'H'),supply(546,'S',159),supply(726,'G',123)]}),
  route('permafrost','冰封闸箱','uplink',{...lead,
    shelves:[[103,184,121],[302,135,102],[642,169,118],[824,134,118]],
    enemies:[unit(207,'arc'),unit(303,'flamer'),unit(344,'guard',121),unit(660,'shield'),unit(719,'glider',87),
      unit(876,'lobber',120),unit(911,'flamer')],spawnPorts:[service(272),port('extra','sideDoor',393,234,-1)],
    gimmicks:[door('frostLock')],items:[supply(260,'G'),supply(669,'H',150),supply(881,'R',115)]}),
  route('thrust','风切外廊','uplink',{...lead,
    shelves:[[127,184,135],[293,129,126],[468,185,124],[623,134,124],[817,182,135]],gaps:[[270,236],[663,168]],
    enemies:[unit(226,'flamer'),unit(314,'glider',94),unit(365,'tower',115),unit(489,'guard',171),
      unit(612,'arc'),unit(720,'sniper',120),unit(768,'escort',97),unit(883,'guard',168),unit(945,'flamer')],
    items:[supply(152,'G'),supply(498,'R',166),supply(865,'H',163)]}),
  elite('coilLift','磁浮轨道','uplink',[unit(439,'maglev',158,'H'),
    unit(349,'guard',118),unit(351,'tower'),unit(491,'sniper',164),unit(219,'drone',86)],[part('iceRelay',226)]),
  route('stratus','云上接驳','cloudsea',{...passed,
    shelves:[[93,184,113],[271,132,133],[474,179,129],[638,137,140],[833,182,128]],gaps:[[209,146],[427,198],[784,109]],
    enemies:[unit(172,'guard',170),unit(307,'tower',118),unit(370,'glider',89),unit(413,'arc'),unit(523,'shield',165),
      unit(583,'drone',100),unit(716,'lobber',123),unit(727,'flamer'),unit(887,'glider',110),unit(953,'guard')],
    items:[supply(356,'G',113),supply(563,'S',160),supply(969,'H')]}),
  gate('airGate','登舰舱门','cloudsea',[
    ['runner','flamer','guard','tower','glider'],['shield','arc','lobber','sniper','escort'],
    ['flamer','arc','runner','guard','glider']]),
  finale('天穹哨兵','cloudsea',[])
]

export const dockRooms=[
  route('steelMoon','夜泊舰腹','berth',{
    shelves:[[152,184,117],[295,130,124],[464,184,136],[611,143,131],[800,188,143]],gaps:[[417,161]],
    enemies:[unit(247,'spider',104),unit(323,'shield'),unit(374,'lobber',116),unit(546,'guard',170),
      unit(661,'runner'),unit(721,'spider',83),unit(844,'tower',174),unit(927,'guard')],
    items:[supply(186,'S'),supply(486,'G',165),supply(961,'H')]}),
  route('buttress','船腹横肋','berth',{
    shelves:[[120,177,119],[347,136,134],[517,187,111],[699,135,126],[840,185,119]],gaps:[[392,117],[727,125]],
    enemies:[unit(231,'welder'),unit(321,'shield'),unit(407,'sniper',122),unit(492,'spider',91),
      unit(577,'tower',173),unit(681,'welder'),unit(743,'guard',121),unit(822,'repair',83),unit(943,'guard')],
    items:[supply(423,'G',117),supply(609,'H'),supply(858,'R',166)]}),
  battery('twinDeck','交叉炮廊','hoist',unit(463,'battery',235,'H'),
    [unit(370,'shield'),unit(520,'repair',105),unit(312,'spider',74),unit(274,'guard',116),unit(476,'sniper',165)],[[91,189,123],[241,130,118],[414,179,143]]),
  route('suspended','吊桥配重','hoist',{...lead,
    shelves:[[124,182,129],[309,138,109],[698,170,129],[864,123,117]],gaps:[[470,187]],
    enemies:[unit(237,'welder'),unit(376,'guard',124),unit(590,'spider',82),unit(680,'shield'),unit(729,'welder'),
      unit(760,'tower',156),unit(831,'escort',88),unit(920,'lobber',109),unit(968,'guard')],
    gimmicks:[part('bridgeCable',397,155)],items:[supply(290,'G'),supply(820,'H')]}),
  route('coolant','冷却贮舱','hoist',{...lead,
    shelves:[[94,185,114],[277,133,117],[451,182,126],[681,133,117],[819,182,119]],gaps:[[325,119],[528,166]],
    enemies:[unit(245,'cryo'),unit(319,'guard',119),unit(409,'glider',91),unit(502,'welder',168),unit(563,'spider',92),
      unit(723,'cryo'),unit(752,'sniper',119),unit(798,'shield'),unit(888,'guard',168),unit(939,'welder')],
    items:[supply(120,'G',166),supply(552,'R',163),supply(899,'H')]}),
  elite('kiln','铸舰冷炼室','furnace',[unit(404,'smelter',217,'H'),
    unit(348,'guard',118),unit(472,'tower',164),unit(258,'drone',82),unit(412,'spider',91)],[part('quench',304,135)],
    {props:[part('console',524,217)],artifact:find('C11',526)}),
  route('ram','液压通廊','furnace',{...passed,kind:'arena',lock:{...lock(1024),trigger:543,enemyLeft:543},
    shelves:[[152,181,136],[348,137,126],[526,188,115],[701,140,105],[860,177,113]],gaps:[[245,158]],
    enemies:[unit(214,'cryo'),unit(379,'guard',123),unit(445,'spider',80),unit(483,'welder'),unit(694,'shield'),unit(579,'tower',174),
      unit(732,'lobber',126),unit(858,'breaker',235,'H'),unit(912,'repair',125)],items:[supply(219,'R',162),supply(548,'G')]}),
  route('rivets','焊花栈道','keel',{...passed,
    shelves:[[145,188,128],[313,138,105],[478,181,118],[626,134,127],[804,188,135]],gaps:[[337,239],[766,89]],
    enemies:[unit(230,'welder'),unit(336,'tower',124),unit(393,'spider',78),unit(555,'guard',167),unit(643,'cryo'),
      unit(695,'tower',120),unit(758,'spider',82),unit(885,'guard',174),unit(899,'welder'),unit(958,'repair',100)],
    items:[supply(176,'H',169),supply(513,'R',162),supply(749,'G')]}),
  gate('dockGate','重装列阵','keel',[
    ['welder','guard','runner','tower','spider'],['cryo','shield','welder','sniper','escort'],
    ['guardian','welder','cryo','guard','repair']]),
  finale('铸舰巨臂','keel',[part('quenchValve',145),part('counterCable',304,131)])
]

export const bridgeRooms=[
  route('redWalk','红灯步廊','passage',{
    shelves:[[132,180,131],[318,128,113],[534,187,113],[723,135,133]],gaps:[[386,192]],
    enemies:[unit(245,'lightblade'),unit(355,'guard',114),unit(403,'lobber',114),unit(468,'escort',97),
      unit(602,'tower',173),unit(676,'lightblade'),unit(757,'shield'),unit(810,'sniper',121),unit(914,'guard')],
    items:[supply(162,'R'),supply(545,'G',168),supply(953,'H')]}),
  route('oxidizer','锈蚀气闸','passage',{
    shelves:[[153,186,128],[327,134,121],[629,174,125],[825,126,113]],
    enemies:[unit(208,'acid'),unit(314,'guard'),unit(376,'tower',120),unit(620,'shield'),
      unit(683,'acid'),unit(693,'spider',91),unit(786,'lightblade'),unit(855,'sniper',112),unit(929,'guard')],
    spawnPorts:[service(281)],gimmicks:[door('pinLock')],items:[supply(194,'S',167),supply(696,'G',155),supply(952,'H')]}),
  battery('adjunct','督战队前哨','observatory',unit(439,'commander',222,'R'),
    [unit(292,'lightblade'),unit(355,'tower',116),unit(518,'repair',126),unit(466,'guard',166),unit(251,'drone',80)],[[81,182,120],[244,130,126],[435,180,116]]),
  route('outside','镜面舰舷','passage',{...lead,
    shelves:[[133,180,132],[303,123,112],[460,186,123],[658,136,113],[805,184,148]],gaps:[[325,206],[769,88]],
    enemies:[unit(225,'air'),unit(341,'shield',109),unit(383,'guard',109),unit(504,'tower',172),unit(559,'glider',96),
      unit(628,'acid'),unit(713,'sniper',122),unit(742,'lightblade'),unit(883,'tower',170),unit(945,'air')],
    items:[supply(224,'G',161),supply(526,'R',167),supply(911,'H')]}),
  route('sight','反光校准廊','gyroscope',{...lead,
    shelves:[[134,179,127],[303,134,142],[614,185,127],[782,131,137]],
    enemies:[unit(209,'air'),unit(283,'acid'),unit(377,'sniper',120),unit(609,'shield'),unit(686,'lightblade'),
      unit(705,'guard',171),unit(771,'air'),unit(870,'lobber',117),unit(916,'acid')],
    spawnPorts:[service(274),port('extra','sideDoor',381,234,-1)],gimmicks:[door('testMirror')],
    items:[supply(227,'H',160),supply(655,'S',166),supply(940,'G')]}),
  elite('returnFire','反制力场','gyroscope',[unit(432,'archon',215,'H'),
    unit(344,'tower',118),unit(469,'guard',164),unit(378,'sniper'),unit(248,'orbit',88)],[part('siegeMirror',208)]),
  gate('helmGate','指挥官密室','observatory',[
    ['lightblade','shield','acid','guard','repair'],['air','tower','runner','sniper','glider'],
    ['commander','acid','air','guard','escort']],
    {props:[part('secret',787,108)],artifact:find('C12',785,112)}),
  route('swingArm','传动连廊','gyroscope',{...gatePoint,
    shelves:[[118,188,121],[274,133,139],[457,184,119],[643,126,141],[829,179,123]],gaps:[[183,220],[507,135],[771,96]],
    enemies:[unit(167,'tower',174),unit(298,'guard',119),unit(355,'glider',82),unit(426,'lightblade'),
      unit(488,'shield',170),unit(521,'sniper',170),unit(695,'spider',76),unit(743,'guard',112),unit(894,'shield'),unit(951,'air')],
    items:[supply(331,'R',114),supply(556,'H',165),supply(902,'G',160)]}),
  route('zenith','引航臂基座','darksun',{...gatePoint,kind:'arena',lock:{...lock(1024),trigger:570,enemyLeft:568},
    shelves:[[132,183,111],[303,134,131],[540,187,104],[713,135,132],[847,180,121]],gaps:[[321,189]],
    enemies:[unit(213,'acid'),unit(347,'tower',120),unit(426,'escort',102),unit(555,'lightblade'),unit(690,'shield'),
      unit(754,'sniper',121),unit(851,'battery',235,'G'),unit(921,'repair',115)],items:[supply(364,'G',115),supply(739,'R',116),supply(975,'H')]}),
  finale('赫岚将军','darksun',[])
]

export const dawnRooms=[
  route('broadside','猩红外舷','hull',{
    shelves:[[109,182,122],[296,131,133],[481,178,146],[719,126,116],[869,186,109]],gaps:[[385,142],[605,87]],
    enemies:[unit(234,'flamer'),unit(332,'guard',117),unit(388,'orbit',92),unit(547,'tower',164),unit(604,'glider',89),
      unit(714,'shield'),unit(756,'sniper',112),unit(830,'arc'),unit(874,'lightblade'),unit(928,'repair',112)],
    items:[supply(178,'G'),supply(526,'S',159),supply(954,'H')]}),
  route('swarm','浮游炮台','hull',{
    shelves:[[161,181,131],[331,126,123],[496,184,139],[675,138,115],[843,182,131]],gaps:[[413,135],[764,87]],
    enemies:[unit(226,'air'),unit(319,'shield'),unit(373,'tower',112),unit(411,'orbit',87),unit(585,'guard',170),
      unit(675,'cryo'),unit(734,'sniper',124),unit(766,'spider',86),unit(893,'guard',168),unit(957,'runner')],
    items:[supply(184,'H',162),supply(523,'G',165),supply(924,'R')]}),
  battery('redHowitzer','旗舰重炮列阵','hull',unit(454,'redTank',218,'G'),
    [unit(291,'lightblade'),unit(362,'orbit',102),unit(537,'repair',154),unit(488,'sniper',102),unit(338,'tower',136)],[[105,179,113],[304,150,120],[451,116,126]]),
  route('shipGuard','黑潮仪仗廊','collection',{...lead,
    shelves:[[108,183,111],[246,138,130],[458,181,115],[636,129,115],[838,181,126]],gaps:[[340,160]],
    enemies:[unit(222,'acid'),unit(281,'shield',124),unit(318,'guard',124),unit(414,'glider',80),unit(553,'welder'),
      unit(662,'lightblade'),unit(721,'tower',115),unit(753,'orbit',73),unit(848,'shield'),unit(902,'guard',167),unit(948,'acid')],
    items:[supply(208,'R',164),supply(526,'G',162),supply(965,'H')]}),
  route('brass','旧塔陈列舱','collection',{...lead,
    shelves:[[138,185,115],[267,130,126],[511,185,138],[718,134,144]],
    props:[part('secret',518,221)],artifact:find('C16',531),
    enemies:[unit(216,'arc'),unit(290,'lightblade'),unit(348,'sniper',116),unit(419,'spider',91),
      unit(636,'tower',171),unit(709,'shield'),unit(776,'flamer'),unit(807,'guard',120),unit(936,'air')],
    items:[supply(174,'H',166),supply(553,'R',166),supply(908,'G')]}),
  route('escortHall','最后督战队','fresnel',{...lead,kind:'arena',lock:{...lock(1024),trigger:552,enemyLeft:549},
    shelves:[[120,180,130],[294,129,115],[504,183,123],[666,138,136],[824,185,142]],gaps:[[238,184]],
    enemies:[unit(203,'cryo'),unit(335,'tower',115),unit(432,'orbit',112),unit(591,'guard',169),unit(782,'tower',124),unit(571,'welder'),unit(660,'air'),
      unit(723,'sniper',124),unit(862,'commander',222,'H'),unit(924,'repair',101),unit(962,'acid')],
    items:[supply(351,'S',110),supply(539,'G',164),supply(980,'H')]}),
  route('lightWell','六路汇流井','fresnel',{...lead,
    shelves:[[159,182,133],[355,133,120],[532,178,125],[718,132,124],[858,180,109]],
    enemies:[unit(174,'cryo'),unit(240,'flamer'),unit(344,'arc'),unit(389,'tower',119),unit(495,'welder'),unit(547,'lightblade'),
      unit(627,'guard',164),unit(618,'orbit',84),unit(677,'acid'),unit(733,'sniper',118),unit(796,'air'),unit(913,'flamer')],
    items:[supply(170,'G',163),supply(579,'R',159),supply(973,'H')]}),
  elite('doubleLock','光路双卫','fresnel',[unit(342,'insulator',216,'G'),unit(473,'archon',215,'H'),
      unit(267,'guard',119),unit(432,'tower',165),unit(354,'orbit',82),unit(513,'drone',87)],
    [part('boiler',166),part('siegeMirror',250)],{shelves:[[91,185,115],[245,133,100],[384,179,132]]}),
  gate('crownGate','灯塔前庭','horizon',[
    ['lightblade','shield','welder','tower','orbit'],['commander','arc','air','sniper','glider'],
    ['battery','shield','flamer','guard','repair'],['lightblade','acid','cryo','tower','orbit']]),
  sector('boss','黑日核心',512,{
    art:'p3-horizon',checkpoint:3,kind:'boss',enterOffset:52,
    spawnPorts:[service(57),port('extra','sideDoor',466,234,-1),port('wing','topRail',119,64),
      port('support','topRail',433,68)],
    platforms:[{x:0,y:floor,w:512,ground:true},{x:27,y:189,w:78},
      {x:132,y:163,w:90,sunDeck:'break'},{x:239,y:187,w:90,sunDeck:'lift'}],
    items:[{...supply(161,'H',144),respawnDelay:18},{...supply(74,'R'),respawnDelay:16},
      {...supply(283,'G',168),respawnDelay:14}]
  })
]
