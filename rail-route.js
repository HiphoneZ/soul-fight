import { floor, sector, unit, supply, port } from './sectors.js'

// One coordinate space per convoy. A standard jump climbs about 83 px.
// All train floor openings, girders and projectile tests share these levels.
export const railId='cargo_railway'
// Feet, hatch openings, upper firing lines and cargo touch the middle
// of the roof. The eaves project ten pixels above and below this lane.
export const roof=141
export const railLine=279, platformRail=230
export const pitch=336, wagonShift=32
export const guardBase=160, antennaX=584
// Car 11: keep the lower service door clear of the deployed shield.
// The gun is 39 wide, and the shield reaches 41 to the left of its bearer.
export const serviceDrop=380
export const guardStop=serviceDrop+68
export const engineWidth=398, coreX=445
export const perch={x:353,y:213,w:55}
// The service van ends before the locomotive's receding rear wall.
// The lower sill follows its near edge, the roof lane its centre.
export const inspectionEnd=238, inspectionSill=inspectionEnd+31
const inspectionGrate=193, tearStart=inspectionGrate-64
export const armorFloor=244, tankWalk=218
export const locks={rear:99,front:230}

// Four cars on the coast line. The crossing and both leap shots use the
// same wheel line, scale and length. The cabs face away from the gangways.
const cab=362, car=245
export const runningGauge=22
const nearRail=floor+runningGauge/2
export const expressLine={
  left:244,right:886,warning:3,speed:792,
  cab,car,length:2*(cab+car),height:104,
  nearRail,roof:nearRail-86
}
// Detection, request, refusal and ejection. The mechanism is interlocked
// with the fourth line, not with the camera reaching the boss room.
const first=1.1,beat=1.25
export const railIntro={first,beat,release:first+3*beat,end:7.6}
export const components=['hook','cable','winch']
export function validParts(list,checkpoint) {
  if(!Array.isArray(list) || new Set(list).size!==list.length)return false
  const count=checkpoint===0?0:checkpoint===1?1:3
  return list.every(key=>components.slice(0,count).includes(key))
}
const station=(id,name,width,options)=>sector(id,name,width,{art:'rail-yard',checkpoint:0,...options})
const train=(id,name,width,options)=>sector(id,name,width,{art:'rail-estuary',checkpoint:2,...options})
const box=(x,y,drop)=>({x,y,drop,hp:5,hitAt:-1})
const parts=(x,y,part)=>({x,y,part,hp:3,hitAt:-1})
const lock=(width,waves=[],right=width-9)=>({trigger:54,right,enemyLeft:23,cameraLimit:width-512,waves})
const hatch=(name,x,y=roof-18)=>port(name,'bgShutter',x,y)
const service=x=>port('supply','sideDoor',x)
// Preserve the chassis and bogie pitch. Set the box back to leave open
// sky between two slanted end faces at each coupling.
export const recess=26
const freight=(no,i,load)=>({no,x:i*pitch,w:load==='inspection'?inspectionEnd+wagonShift+24:pitch,load})
const grate=(x,w)=>({x,y:roof,w,grate:true})
const rack=(x,w)=>({x,w,y:roof,steel:true})
const deck=(x,w,y=roof)=>({x,w,ground:true,y})
// The outer lip, the upper collision plane and the end of the lowest
// step stop at the same gap. No walkable floor across a drawbar.
const armor=x=>[deck(x+20,256,armorFloor),grate(x+20,70),rack(x+90,146),grate(x+236,40),
  {x:x+48,y:199,w:26,rung:true},{x:x+245,y:199,w:27,rung:true}]
const tank=x=>[deck(x+24,224,tankWalk),rack(x+24,38),grate(x+62,134),rack(x+196,28),grate(x+224,24)]
const onTop=(x,kind)=>unit(x,kind,roof-14)
const cabinDoors=x=>[port('aft','sideDoor',x+123,armorFloor-14),port('fore','sideDoor',x+206,armorFloor-14,-1)]
const roofDoor=(name,x)=>hatch(name,x,roof-18)
const dropIn=(name,x,y)=>port(name,'topRail',x,y-56)
const topItem=(x,kind)=>supply(x,kind,roof-19)
const team=(...rows)=>rows.map(kinds=>kinds.map((kind,i)=>({
  kind,port:['front','loft','rear','lid','airlift'][i],drop:i===0?'H':i===2?'G':undefined
})))
export const railRooms=[
  station('rustYard','锈轨编组场',976,{
    shelves:[[103,182,148],[349,158,101],[506,189,92],[673,138,103],[826,182,108]],
    enemies:[unit(232,'guard'),unit(351,'guard'),unit(405,'sniper',144),unit(540,'runner'),unit(627,'drone',84),
      unit(716,'shield'),unit(749,'lobber',124),unit(799,'guard'),unit(911,'guard',168)],
    items:[supply(156,'R',163),supply(521,'H',170),supply(884,'G')],
    covers:[box(311,floor,'S'),box(693,138,'G')]
  }),
  station('signalBox','信号调度段',944,{
    shelves:[[72,179,126],[257,135,136],[456,181,156],[716,180,151]],
    enemies:[unit(176,'guard',165),unit(281,'shield'),unit(342,'guard'),unit(481,'runner'),
      unit(588,'tower',167),unit(742,'sniper',166),unit(836,'guard'),unit(887,'repair',109)],
    covers:[parts(322,135,'hook'),box(682,floor,'R')],
    spawnPorts:[hatch('door',529,230)],items:[supply(189,'G'),supply(506,'H',162),supply(763,'S')]
  }),
  station('switchJunction','交叉道岔站',656,{
    checkpoint:1,kind:'arena',lock:lock(656),
    shelves:[[77,183,111],[268,155,107],[461,184,147]],
    enemies:[unit(426,'railCart',224),unit(204,'welder'),unit(286,'guard',141),unit(560,'sniper',170)],
    covers:[box(336,floor,'H'),parts(570,184,'cable')],items:[supply(118,'R',164),supply(486,'G')]
  }),
  station('coastalTrack','沿海高架轨',1040,{
    checkpoint:1,shelves:[[83,178,124],[266,134,159],[462,130,191],[694,134,168],[910,182,97]],
    enemies:[unit(184,'air'),unit(336,'guard',120),unit(383,'guard'),unit(568,'air',116),unit(505,'tower',116),unit(738,'drone',77),
      unit(605,'runner'),unit(676,'shield'),unit(746,'guard'),unit(804,'sniper',120),unit(931,'escort',81)],
    covers:[box(457,floor,'G'),box(948,182,'H')],items:[supply(118,'S',159),supply(494,'G'),supply(727,'H',115)]
  }),
  station('departure','断轨加速站台',720,{
    checkpoint:1,kind:'arena',lock:lock(555,team(['guard','sniper','air'],['shield','welder','guard','air'])),
    shelves:[[79,183,120],[231,128,138],[399,177,113]],
    enemies:[unit(347,'tower',114),unit(422,'drone',79)],
    spawnPorts:[port('front','sideDoor',486,234,-1),port('loft','upperSlide',443,163,-1),
      port('rear','sideDoor',73),hatch('lid',352,230)],
    covers:[parts(302,128,'winch'),box(195,floor,'G')],items:[supply(478,'R',158),supply(525,'H')]
  }),
  train('serviceTail','三号尾厢顶',2*pitch,{
    checkpoint:1,platforms:[deck(0,280),deck(357,255)],
    cars:[freight(14,0,'tail'),freight(13,1,'goods')],
    spawnPorts:[roofDoor('tail',164),roofDoor('edge',431),dropIn('watch',536,76),roofDoor('last',585)],
    enemies:[onTop(214,'guard'),onTop(392,'guard'),onTop(471,'shield'),onTop(560,'sniper'),unit(615,'drone',89),
      onTop(593,'welder')],
    items:[topItem(112,'R'),topItem(381,'G'),topItem(535,'H')]
  }),
  train('relayCar','装甲厢与蓄能机组',2*pitch,{
    enterOffset:40,kind:'elite',lock:lock(2*pitch,[],616),cars:[freight(12,0,'armor'),freight(11,1,'battery')],
    platforms:[...armor(0),{...deck(357,259,248),weaponSlot:serviceDrop},grate(357,68),rack(425,137),grate(562,54),
      {x:362,y:199,w:39,rung:true},{x:578,y:199,w:36,rung:true}],
    enemies:[unit(guardBase+358,'railGuard',218,'H'),onTop(231,'guard'),onTop(589,'sniper'),
      onTop(391,'air')],
    spawnPorts:[port('supply','sideDoor',373,234,1),port('extra','sideDoor',602,234,-1),
      dropIn('lookout',487,73),...cabinDoors(0)],
    items:[topItem(101,'R'),supply(256,'G',armorFloor-19),topItem(552,'H')]
  }),
  train('fuelSpine','能源罐车与长箱',5*pitch,{
    enterOffset:36,platforms:[...tank(0),...tank(pitch),deck(693,255),deck(1029,255),deck(1365,255)],
    cars:[freight(10,0,'tank'),freight(9,1,'tank'),freight(8,2,'cooler'),
      freight(7,3,'cargo'),freight(6,4,'cargo')],
    enemies:[unit(196,'welder',tankWalk-14),onTop(218,'guard'),unit(312,'escort',76),
      unit(445,'shield',tankWalk-14),unit(547,'guard',tankWalk-14),onTop(570,'sniper'),unit(617,'glider',80),
      unit(732,'repair',86),onTop(826,'air'),onTop(881,'guard'),
      onTop(1093,'shield'),onTop(1194,'sniper'),unit(1237,'drone',72),
      onTop(1422,'guard'),onTop(1508,'shield'),onTop(1601,'lobber')],
    spawnPorts:[dropIn('firstWing',724,71),roofDoor('firstBox',1123),dropIn('escort',1301,74),
      roofDoor('secondBox',1454),dropIn('watch',1611,90)],
    covers:[box(76,tankWalk,'S'),box(545,roof,'G'),box(797,roof,'H'),box(1226,roof,'R')],
    items:[topItem(86,'R'),supply(559,'H',tankWalk-19),topItem(919,'G'),topItem(1581,'H')]
  }),
  train('escortGate','隧道护卫队',4*pitch,{
    section:1,enterOffset:40,kind:'arena',lock:lock(664,team(['shield','guard','air','sniper'],
      ['lightblade','welder','guard','lobber','escort'],['shield','sniper','guard','air','drone']),612),
    platforms:[deck(21,255),...armor(pitch),deck(693,255),deck(1029,255)],
    cars:[freight(5,0,'cargo'),freight(4,1,'armor'),freight(3,2,'goods'),freight(2,3,'brake')],
    spawnPorts:[roofDoor('front',484),roofDoor('loft',569),roofDoor('rear',171),
      roofDoor('lid',231),dropIn('airlift',324,77),roofDoor('squad',813),dropIn('lastWing',1104,83),...cabinDoors(pitch)],
    enemies:[onTop(912,'shield'),onTop(1058,'sniper'),onTop(1128,'welder')],
    covers:[box(203,roof,'S'),box(766,roof,'H')],
    items:[topItem(107,'R'),topItem(525,'G'),topItem(900,'R')]
  }),
  train('powerDeck','铁龙动力车头',512,{
    checkpoint:3,kind:'boss',enterOffset:50,
    platforms:[deck(19,inspectionSill-19,floor),rack(19,17),grate(36,61),rack(97,tearStart-97),
      {...rack(tearStart,64),tear:true},grate(inspectionGrate,inspectionEnd-inspectionGrate),
      {x:33,y:201,w:47,rung:true},{...perch,perch:true}],
    cars:[freight(1,0,'inspection')],spawnPorts:[service(49),port('extra','sideDoor',inspectionSill-4,234,-1)],
    items:[{...topItem(80,'H'),respawnDelay:18},{...supply(62,'R'),respawnDelay:16},
      {...topItem(202,'G'),respawnDelay:14}]
  })
]

// Derive each coupling from the two actual roofs, including the one at
// a room boundary. Steel and grating on the same car are a single span.
let previous
for(const room of railRooms) {
  if(!room.cars)continue
  for(const s of room.platforms) {
    if(s.y!==roof)continue
    if(previous) {
      const {car,end}=previous
      const next=s.x+(car===room?0:car.width)
      if(next>end)car.pits.push({x:end,w:next-end})
    }
    previous={car:room,end:s.x+s.w}
  }
}
