import { barrelReach, mountFalcon } from './chase-flight.js'
import { prepareWalker } from './walk-art.js'
import { drawVisorShield } from './reactor-combat.js'
import { prepareChaseRunners, deckRun } from './footwork.js'
import { glow, line, ramp, rect, surface } from './render.js'
import { zoneCenter, bounded, deckX, gunBaseX, crateX, deckHeight, barrelLength, carrierWidth, plateX, plateHeight, crouchHeight, repairTicks, plateStrength } from './chase.js'

// Pixel bounds, separate from the physical pivots. A sprite is placed by
// horizontal centre and sole/bottom edge, so a changed pose keeps its footing.
const sheets = {
  'chase-lianas': {branch:[0,0,1902,322],ridge:[0,379,1902,447]},
  'chase-grapple': {
    dash0:[33,55,401,363],reachUp:[506,13,351,407],hanging:[981,10,247,426],
    ascend0:[1387,7,262,434],ascend1:[65,449,282,430],vault:[492,456,298,419],
    crouch:[940,487,329,297],dash1:[1393,458,318,409]
  },
  'chase-pendulum': {
    swing0:[31,12,392,418],swing1:[504,12,299,378],swing2:[948,16,340,409],swing3:[1345,19,415,325],
    swing4:[23,454,400,394],swing5:[475,458,372,415],swing6:[949,454,298,415],swing7:[1348,454,410,413]
  },
  'chase-soar': {
    soar0:[20,44,397,342],soar1:[533,51,230,356],soar2:[916,112,372,223],soar3:[1346,20,399,403],
    soar4:[12,556,426,173],soar5:[463,533,395,263],soar6:[889,488,441,295],soar7:[1367,497,377,348]
  },
  'chase-responder': {truck:[14,35,2087,693]},
  'chase-bulwark': {
    plateNew:[132,37,335,639],plateWorn:[653,37,335,639],
    plateBent:[1174,37,335,639],plateFolded:[1695,544,334,132]
  },
  'citadel':{citadel:[0,0,1774,887]},
  'citadel-wreck':{carrierWreck:[0,0,1774,887]},
  'falcon-lancer':{falcon:[0,0,2060,763]},
  'falcon-yaw':{yawLeft:[52,11,919,483], yawFront:[229,523,566,484], yawNose:[206,1038,610,490]},
  'convoy-machine':{motor:[74,87,463,451],visor:[616,175,629,281],grille:[16,810,583,236],turret:[624,796,619,243]},
  'chieftain':{jeep:[68,4,880,496],flat:[68,516,880,496],halt:[68,1028,880,508]},
  'chase-boarders': {
    duck:[78,146,315,275],stepOut:[483,43,350,361],ready:[952,17,335,400],aim:[1399,15,270,402],
    brace:[59,555,323,313],upShot:[505,468,320,402],stagger:[926,482,364,386],down:[1349,560,398,312]
  },
  'chase-dockstep': {
    walk0:[75,13,307,413],walk1:[533,12,235,415],walk2:[964,12,312,414],walk3:[1421,12,227,415],
    climb0:[80,448,292,429],climb1:[499,453,310,423],atRest:[998,446,204,431],bend:[1365,543,347,334]
  },
  'chase-footwork': {
    stride0:[70,16,315,404],stride1:[535,14,253,407],stride2:[1414,15,280,404],
    stride3:[60,459,333,405],stride4:[533,459,234,405],stride5:[978,458,231,406],stride6:[1392,459,304,403]
  },
  'chase-wright': {
    runQin0:[32,32,404,403],runQin1:[513,31,280,405],runQin2:[920,34,394,406],runQin3:[1406,29,261,408],
    joysticks:[34,518,366,334],spanner:[458,520,415,332],takeCover:[912,510,376,338],valve:[1363,521,359,331]
  },
  'chase-sniper': {
    sight0:[86,15,425,589],sight1:[668,95,491,508],sight2:[57,714,504,489],sight3:[660,694,544,510]
  },
  'chase-ramp': { ramp:[17,110,2153,545] },
  'chase-gunner': {
    handles:[332,7,355,419], flinch:[1066,5,361,422], suit:[315,434,379,446], belt:[1040,486,366,394]
  },
  'chase-cast': {
    unarmored:[114,9,283,430], regret:[529,15,312,424], away:[950,4,290,435], pauldron:[1465,340,184,96],
    logbook:[105,447,229,431],lowerLamp:[476,512,333,363],lowerGun:[921,462,393,415],standLu:[1394,448,310,428]
  },
  'chase-bridge': {span:[39,62,1684,213],lock:[13,327,1748,513]},
  'chase-sprint': {
    lu0:[35,45,373,295],lu1:[444,43,247,307],lu2:[769,50,337,297],lu3:[1184,43,220,309],
    lin0:[33,385,375,315],lin1:[449,371,225,337],lin2:[761,386,358,313],lin3:[1164,387,233,321],
    coat0:[17,738,430,323],coat1:[418,729,287,348],coat2:[744,736,387,331],coat3:[1137,728,272,351]
  },
  'chase-falcon': {
    tire:[48,568,321,314], gun:[428,619,691,247], drone:[1164,577,573,252]
  },
  'chase-crew': {
    vest:[58,23,287,414], handlesFiring:[467,36,388,399], high:[934,10,329,425], smg:[1356,44,390,391],
    wrench:[16,468,427,405], kneel:[443,525,395,348], driver:[916,463,355,411], steer:[1361,487,374,388]
  },
  'chase-deck': {
    step0:[72,15,292,385],step1:[544,12,235,387],step2:[907,19,380,378],load:[1406,77,327,315],
    leap:[99,446,249,318],left:[507,479,286,392],up:[947,409,328,461],back:[1385,438,308,438]
  },
  'chase-gear': {
    fuel:[72,41,303,372], engine:[454,50,420,358],plate:[903,60,395,341],ammo:[1348,37,410,390],
    barrier:[4,515,438,314],rocks:[448,514,412,297],wreck:[871,563,472,236]
  },
  'chase-rail': {locomotive:[7,2,1763,389],wagon:[38,515,881,363],sling:[1034,394,623,486]},
  'chase-pod': {sealed:[280,48,969,920]},
  'chase-rescue': {
    boat:[13,235,491,193],redPod:[540,30,448,422],pod:[1046,30,486,421],
    lamp:[138,528,231,459],bollard:[521,624,488,359],winch:[1055,517,420,473]
  },
  'chase-qin': {
    lantern:[91,25,315,470],qin:[647,17,220,478],palm:[1134,17,292,477],
    lever:[94,532,350,472],rope:[566,612,348,390],journal:[1092,572,355,432]
  },
  'pier-memory': {
    grip:[19,13,477,482],loosen:[531,13,478,482],openHand:[1042,13,478,482],
    defy:[9,520,456,477],argue:[468,520,549,477],resolute:[1037,520,490,477]
  },
  'pier-keeper': {
    listen:[45,11,475,588],question:[598,11,643,588],decline:[24,628,582,615]
  },
  'chase-helan': {
    flee:[55,88,460,398],helan:[619,11,322,481],point:[1051,16,465,477],
    judge:[51,517,447,491],cuffs:[637,517,297,490],reach:[1021,578,441,430]
  },
  'p4-act': {
    lu:[66,33,241,304],runLu:[397,36,272,301],landLu:[782,107,243,232],lin:[60,380,269,317],
    runLin:[390,387,294,313],landLin:[777,447,255,255],stillLin:[1171,373,202,329],arm:[54,733,267,336]
  },
  'p4-pilot': {dashQin:[1126,49,277,300],signal:[751,35,319,315]},
  'p2-rescue': {worker:[45,9,345,415],sailor:[552,454,229,418]},
  'p2-works': {tug:[1081,752,360,287],box:[407,766,271,289]},
  'combat-sprites': {guard:[891,261,123,102],shield:[696,258,102,105]}
}
const backdrops={estuary:'chase-estuary',gorge:'chase-gorge',gallery:'chase-tunnel',tunnel:'chase-shed',breaker:'chase-breaker',sea:'chase-sea',port:'chase-harbor',fleet:'chase-fleet',pier:'chase-pier',
  sunrise:'p3-horizon',sky:'p3-cloudsea',tower:'p3-fresnel',quay:'p2-pier'}

// Several large sheets first appear together when the pods land, then
// again as the camera cuts to the truck. Rasterize those during loading,
// and skip that work for a save that starts at the final meeting.
const boardingLayers = new Set([
  'chase-pod','p3-cloudsea','p3-fresnel','p2-rescue','p4-pilot','chase-sea','chase-qin',
  'p2-pier','chieftain','combat-sprites','chase-boarders','chase-helan','chase-responder',
  'chase-falcon','chase-sprint','chase-dockstep','chase-crew','chase-wright','chase-gunner',
  'chase-sniper','chase-bulwark','chase-harbor','citadel','convoy-machine','chase-cast','chase-gear'
])

async function readChaseImage(name, fromPier) {
  const response=await fetch('art/'+name+'.webp')
  if (!response.ok) throw new Error('载入追车素材失败 '+name+' '+response.status)
  const bitmap=await createImageBitmap(await response.blob())
  if (fromPier || !boardingLayers.has(name)) return bitmap
  const image=surface(bitmap.width,bitmap.height,1,c=>c.drawImage(bitmap,0,0))
  bitmap.close()
  return image
}

// Measured on the unchanged axle sheet. All the cab faces, the ledges
// and the two bay interiors follow the same (188,-62) depth direction.
function carrierShell(a,key,lift){
  const original=a[key].image
  return surface(1974,949+lift,1,c=>{
    c.translate(0,62)
    const dx=188,dy=-62
    const wall=(x,y,u,v,fill)=>{
      c.fillStyle=fill
      c.beginPath()
      c.moveTo(x,y)
      c.lineTo(x+dx,y+dy)
      c.lineTo(u+dx,v+dy)
      c.lineTo(u,v)
      c.closePath()
      c.fill()
      c.lineWidth=4
      c.strokeStyle='#191722'
      c.stroke()
      line(c,'#e1bf7d',3,x+2,y,x+dx,y+dy)
    }
    const face=(name,x,y,u,v)=>{
      const {image,region}=a[name]
      c.save()
      c.translate(x,y)
      c.transform(1,dy/dx,(u-x)/(v-y),1,0,0)
      c.drawImage(image,...region,0,0,dx,v-y)
      c.restore()
    }
    c.save()
    c.translate(0,-lift)
    const roof=ramp(c,0,-3,0,122,'#ad8652','#796b40','#463d30')
    wall(159,132,1121,101,roof)
    wall(432,68,1128,68,roof)
    for(let j=0;j<6;j++){
      const x=502+j*93
      line(c,'#2c2931',12,x,64,x+150,15)
      line(c,'#d7aa69',3,x,60,x+150,11)
    }
    for(let j=0;j<6;j++){
      const x=506+j*94
      line(c,'#4c3b2e',4,x,80,x+160,27)
      for(let i=0;i<3;i++)rect(c,'#b0a37c',x+25+i*48,66-i*16,8,5)
    }
    for(const x of [370,828,1020]){
      line(c,'#2b2624',10,x+25,39,x+25,12,x+88,12,x+88,40)
      line(c,'#b2a071',3,x+25,38,x+25,8,x+87,8,x+87,15)
    }
    wall(1128,68,1200,143,'#6e5438')
    wall(1200,143,1200,267,'#352e25')
    wall(1200,265,1375,201,roof)
    wall(1341,203,1511,213,roof)
    wall(1492,212,1640,358,'#433934')
    polygon(c,'#3f372a',1341,205,1534,133,1692,149,1536,215)
    line(c,'#eac177',5,1407,207,1573,151,1692,151)
    face('visor',1510,201,1640,362)
    wall(1640,358,1689,408,'#957447')
    wall(1689,408,1689,442,'#4f3d28')
    wall(1692,436,1761,706+lift,ramp(c,0,438,0,687,'#554834','#211e21','#40382a'))
    for(let k=0;k<6;k++){
      const x=1716+k*9,y=523+k*30
      line(c,'#1c1720',20,x,y,x+dx-4,y+dy)
      line(c,k%2?'#be8838':'#604421',10,x,y-6,x+dx-4,y+dy-6)
    }
    wall(1550,700+lift,1761,706+lift,'#24232a')
    wall(1761,706+lift,1751,637+lift,'#312e2b')
    for(let k=0;k<5;k++){
      const x=1750+k*37,y=633+lift+k*dy/5
      line(c,'#b2906b',12,x,y,x+9,y+66)
    }
    face('grille',1623,380,1694,512)
    if(key==='citadel') {
      for(const y of [352,596+lift])wall(20,y,389,y,'#776c4a')
    }
    c.drawImage(original,0,0,1774,447,0,0,1774,447)
    c.drawImage(original,0,447,1774,90,0,447,1774,90+lift)
    c.drawImage(original,0,537,1774,350,0,537+lift,1774,350)
    if(key==='citadel')for(const y of [352,596+lift]){
      wall(363,y,1005,y,ramp(c,0,y-60,0,y,'#141925','#5e5742'))
      c.save()
      c.beginPath();c.rect(364,y-153,636,153);c.clip()
      wall(366,y,366,y-155,'#453627')
      for(let i=0;i<4;i++){
        const px=383+i*41
        line(c,'#151b25',11,px,y-150,px,y-6-i*13)
        line(c,'#65543d',4,px+5,y-146,px+5,y-12-i*13)
      }
      for(let i=0;i<6;i++){
        line(c,'#211e24',6,379+i*105,y-5,491+i*105,y-42)
        rect(c,'#f3ae52',395+i*103,y-163,31,5)
      }
      c.restore()
      line(c,'#bca069',4,366,y,985,y)
    }
    c.restore()
  })
}

export async function loadChaseArt(fromPier) {
  const art={}
  await Promise.all([...Object.keys(sheets),...Object.values(backdrops)].map(async name=>{
    const image=await readChaseImage(name,fromPier)
    art[name]=image
    if (Object.hasOwn(sheets,name)) {
      for (const [key,region] of Object.entries(sheets[name])) art[key]={image,region}
    }
  }))
  for (const [key,path] of Object.entries(backdrops)) art[key]=art[path]
  // Extend only the straight columns below the upper deck. Keep the
  // wheelbase, floor, roof, tyres and tread dimensions unchanged.
  const lift=Math.round(deckHeight*1774/carrierWidth)-(887-353)
  for (const key of ['citadel','carrierWreck']) {
    art[key].body=carrierShell(art,key,lift)
  }
  await prepareChaseRunners(art)
  for (const key of ['stride4','walk0','runQin0','coat0']) {
    const {image,region}=art[key]
    const [,,w,h]=region
    prepareWalker(key,surface(w,h,1,c=>c.drawImage(image,...region,0,0,w,h)))
  }
  // Cache fine asphalt grain, joints and paint once, not per step.
  art.pavement=surface(512,148,3,paintPavement)
  return art
}

export function sprite(c,art,key,x,bottom,h,face=1,width=0) {
  const {image,region}=art[key]
  const w=width || h*region[2]/region[3]
  if (face<0) {
    c.save()
    c.translate(x,bottom)
    c.scale(-1,1)
    c.drawImage(image,...region,-w/2,-h,w,h)
    c.restore()
  } else c.drawImage(image,...region,x-w/2,bottom-h,w,h)
}
export function polygon(c,fill,...p) {
  c.fillStyle=fill
  c.beginPath()
  c.moveTo(p[0],p[1])
  for (let i=2;i<p.length;i+=2) c.lineTo(p[i],p[i+1])
  c.closePath()
  c.fill()
}
export function oval(c,color,x,y,w,h) {
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,Math.PI*2)
  c.fillStyle=color
  c.fill()
}
export function label(c,value,x,y,size,color='#fff',align='left',weight=750) {
  c.font=weight+' '+size+'px "Microsoft YaHei", "PingFang SC", sans-serif'
  c.textAlign=align
  c.textBaseline='middle'
  c.fillStyle=color
  c.fillText(value,x,y)
}
export function shade(c,x,y,r) {
  oval(c,'#02081957',x,y,r,4.4)
  oval(c,'#04091899',x,y,r*.88,2.7)
}

function paintPavement(c) {
  rect(c,ramp(c,0,0,0,148,'#101b30','#496783','#253d5b','#1d3047','#101d36'),0,0,512,148)
  rect(c,'#0e182a',0,0,512,12)
  for (let row=0;row<3;row++) {
    const y=30+row*37
    for (const dy of [-10,1]) {
      rect(c,'#09162945',0,y+dy,512,4)
      rect(c,'#a4c0c726',0,y+dy+4,512,.7)
    }
    for (let x=0;x<512;x+=128) {
      line(c,'#0c17299c',.8,x,y-18,x-2,y+9)
      rect(c,'#9ea7a829',x+1,y-17,.7,26)
      for (let i=0;i<2;i++) {
        if (row<2) rect(c,'#ffffc0cb',x+6+i*62,y+10,i?20:47,1.5)
        for (let k=0;k<=row;k++) rect(c,'#adcce5af',x+44+i*64+k*4,y+10,2.5,1.3)
      }
    }
  }
  let state=245
  const rand=()=>((state=state*16807%2147483647)/2147483647)
  for (let i=0;i<4300;i++) {
    const x=rand()*512,y=rand()*114+9
    rect(c,i%5?'#050e1f37':'#f7dfb538',x,y,rand()*3+.4,.35)
    if (i%20===0) rect(c,'#b9e2fb20',x,y,rand()*24+.5,.6)
  }
  for (const y of [7,121]) {
    rect(c,'#222637',0,y-2,512,8)
    rect(c,'#ddad65',0,y,512,1.4)
    rect(c,'#e5def1',0,y+2,512,.7)
  }
  rect(c,'#111f32',0,126,512,22)
  for (let x=0;x<512;x+=32) {
    rect(c,'#3c4d60',x,127,30,3.5)
    rect(c,'#0a1326',x+1,131,28,12)
    polygon(c,'#ffb655',x+7,127,x+11,127,x+9,131,x+5,131)
    rect(c,'#8b9cab',x+23,128,3,1)
  }
}

function wheel(c,a,x,y,r,turn) {
  c.save()
  c.translate(x,y)
  c.rotate(turn)
  sprite(c,a,'tire',0,r,2*r,1,2*r)
  if (turn) {
    for (let j=0;j<3;j++) {
      c.beginPath()
      c.arc(0,0,r*.8,j*2.1,j*2.1+1.24)
      c.strokeStyle='#8ba4bc45'
      c.lineWidth=r*.13
      c.stroke()
    }
  }
  c.restore()
}

// Coordinates are measured in the same side-on elevation as the rig.
// Rotate only the rubber inside the arches, leaving the hub and paint intact.
function rollingWheel(c,a,key,x,y,r,spin) {
  const {image}=a[key]
  c.save()
  c.translate(x,y)
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip()
  c.rotate(spin)
  c.drawImage(image,x-r,y-r,2*r,2*r,-r,-r,2*r,2*r)
  c.restore()
}

export function enemyCar(c,a,x,y,w,spin,leader=true,damage=0) {
  const stopped=damage===2
  const key=stopped?'halt':damage?'flat':'jeep'
  const {image,region}=a[key]
  const [sx,sy,sw,sh]=region
  c.save()
  c.translate(x,y)
  c.scale(w/sw,w/sw)
  c.translate(-sx,-sy-sh)
  c.drawImage(image,...region,...region)
  if (!stopped) {
    if(!damage) rollingWheel(c,a,key,292,394,99,spin)
    rollingWheel(c,a,key,742,damage?906:394,99,spin)
  }
  // Crop at the open cabin sill and leave the windscreen pillar in front.
  if (leader) {
    c.save()
    c.beginPath()
    c.rect(266,sy+127,266,108)
    c.clip()
    sprite(c,a,'ready',459,sy+367,220,-1)
    sprite(c,a,'helan',345,sy+406,283,-1)
    c.restore()
  }
  glow(c,'#ff4420',180,sy+254,32,32,.68)
  c.restore()
}

export function transport(c,a,lane,x,y,w,spin,skid=0) {
  c.save()
  c.translate(x,y)
  c.scale(w/1774,w/1774)
  if (skid) c.rotate(-.028*Math.sin(skid*.23))
  c.translate(-887,-887)
  const key=skid?'carrierWreck':'citadel'
  const body=a[key].body
  c.drawImage(body,0,887-body.height)
  for (const dx of [354,682,1021,1361])
    if(!skid || dx>900) rollingWheel(c,a,key,dx,767,106,spin)
  if(!skid) {
    // Lane identification stays above the next truck's roofline.
    for(let i=0;i<=lane;i++) line(c,'#ffcf5e',20,507+i*41,45,531+i*41,18)
    glow(c,'#ff4927',236,146+887-body.height,67,59,.78)
    glow(c,'#ffc354',1792,325,96,49,.46)
  }
  c.restore()
}

// Source pivot is the rotor mast. The yaw frames carry their own nose
// bearing and tail axle; turns never flip a broadside in one step.
const aspects=[
  ['falcon',44,113,66,-7,34.6,16.4],
  ['yawLeft',33,82,45,-8,23,17],
  ['yawFront',21,48,24,-6,10,17],
  ['yawNose',26,52,0,0,0,17]
]
function blades(c,t){
  const phi=t*35
  oval(c,'#15203a38',0,-19,64,4.1)
  oval(c,'#fafdff30',0,-19,62,3.65)
  for(let i=0;i<4;i++){
    const phase=phi+i*Math.PI/2
    const x=64*Math.cos(phase),y=3.65*Math.sin(phase)-19
    line(c,'#0b1524',1.84,0,-19,x,y)
    line(c,'#a9b9ba',.8,0,-19.5,x,y-.5)
    line(c,'#ffd169',1.18,x*.87,y*.87-2.47,x,y)
  }
  oval(c,'#232534',0,-18.8,4.51,1.85)
  oval(c,'#d6b372',0,-19.7,3.9,.91)
}
function airframe(c,a,t,hp,flash,k) {
  const [key,axis,w,tailX,tailY]=aspects[k]
  sprite(c,a,key,w*.5-axis,21,41,1,w)
  if(tailX) {
    for (const phase of [t*48,t*48+1.571]) {
      const dx=Math.cos(phase)*(k===2?5:9),dy=Math.sin(phase)*9
      line(c,'#131928',1.35,tailX-dx,tailY-dy,tailX+dx,tailY+dy)
      line(c,'#ffc652',.65,tailX+.65*dx,tailY+.65*dy,tailX+dx,tailY+dy)
    }
    oval(c,'#b99461',tailX,tailY,1.32,1.4)
    glow(c,'#ff391e',tailX-1.4,tailY-5.8,5.7,4,.65+.34*Math.sin(t*15))
  }
  blades(c,t)
  if(hp<=22.5){
    const fx=k<2?13:8
    polygon(c,'#170f25',fx-4,-7,fx+7,-4,fx+2,5,fx-3,3)
    glow(c,'#ff5f1d',fx,-2,8,6,.82)
    for(let i=0;i<12;i++){
      const p=(i/12+t*1.62)%1
      oval(c,'rgba(44,35,51,'+(.8*(1-p))+')',fx+p*49,-2-17*p+2*Math.sin(i*3+t*5),2+6*p,2+4*p)
    }
  }
  if (flash)glow(c,'#ffe18d',-6,3,31,17,.78)
}

export function rotorcraft(c,a,e,t,frame){
  const f=e.fall/103
  const k=Math.round(6*Math.min(e.turn,1-e.turn))
  const face=e.turn<.5?-1:1
  const [,,,,,nose,chin]=aspects[k]
  c.save()
  c.translate(e.x,e.y)
  c.rotate(e.bank-f*.91*face)
  c.scale(face*(1-f*.74),1-f*.74)
  airframe(c,a,t-f*f*.35,e.hp,e.flash,k)
  if(!e.inRange || e.fall){
    c.translate(-nose,chin)
    const azimuth=e.cannon-e.bank
    c.rotate(Math.atan2(Math.sin(azimuth),Math.cos(azimuth)*face)-Math.PI)
    const reach=21.9-k*3.6
    sprite(c,a,'turret',-reach*.375,4.18,8.3,1,reach)
  }
  c.restore()
  if(!e.hp || !e.inRange)return
  const [x,y]=mountFalcon(e)
  c.save()
  c.translate(x,y)
  c.rotate(e.cannon)
  const recoil=Math.max(0,1-(frame-e.fired)/7)
  const kick=1.9*Math.sin(Math.PI*recoil)
  sprite(c,a,'turret',8.2-kick/2,4.18,8.3,-1,21.9-kick)
  oval(c,'#453128',0,0,2.22,2.22)
  oval(c,'#d89e5e',0,0,1.35,1.35)
  if(recoil>0){
    glow(c,'#ff6529',barrelReach,0,12,8,.95*recoil)
    polygon(c,'#fff4a5',barrelReach-kick,-1.8,barrelReach+9*recoil,0,barrelReach-kick,1.8)
  }
  c.restore()
}

export function paintChasePortrait(canvas, image, frame) {
  const c=canvas.getContext('2d')
  const region=sheets[frame==='falcon'?'falcon-lancer':'chase-falcon'][frame]
  if (frame==='falcon') {
    const scale=Math.min(canvas.width/146,canvas.height/53)
    c.save()
    c.translate(canvas.width/2-scale*2,canvas.height*.5)
    c.scale(scale,scale)
    airframe(c,{falcon:{image,region}},.014,45,0,0)
    line(c,'#171620',4,-34.6,16.4,-52,22)
    line(c,'#b2884c',1.5,-34.6,16,-52,21.6)
    c.restore()
  } else c.drawImage(image,...region,0,0,canvas.width,canvas.height)
}

function cockpit(c,a,r,braced) {
  // The front window follows the bevel on the cab. Leave the armoured
  // pillars outside the cutaway and the driver's hands above its sill.
  polygon(c,'#101927',54,-51,56,-53,73,-53,82,-37,56,-37,54,-39)
  c.save()
  c.beginPath()
  c.moveTo(56,-51)
  c.lineTo(72,-51)
  c.lineTo(79,-38)
  c.lineTo(56,-38)
  c.clip()
  rect(c,ramp(c,0,-51,0,-38,'#091023','#22566a'),55,-52,27,16)
  const turn=braced || r.turn || r.frame-r.lastMistake<38 && r.slip==='lin'
  sprite(c,a,turn?'steer':'driver',66,turn?-27:-26,25)
  glow(c,'#2effee',73,-39,10,4,.47)
  line(c,'#e1faf731',1.15,70,-52,65,-38)
  c.restore()
  line(c,'#a3acb0',.95,55,-39,55,-50,57,-52,72,-52,80,-38,56,-38)
  line(c,'#fff8d4',.55,57,-51,72,-51,79,-39)
  line(c,'#5bc3cc',.76,57,-38,78,-38)
}

function plating(c,r) {
  for (let i=0;i<3;i++) {
    const [x,y]=zoneCenter(i)
    const patched=r.patches & (1<<i)
    const n=r.hits[i]
    const w=[22,14,13][i]
    if (!patched && !n && r.armor>0) continue
    c.save()
    c.translate(x,y)
    if (!r.armor || r.armor<=25 && n>=24) {
      rect(c,'#101726',-w/2,-5,w,11)
      for (let k=-w/2;k<w/2-3;k+=5) {
        line(c,'#6c7781',1.8,k,-5,k+3,6)
        line(c,'#cda680',.6,k,-5,k+3,6)
      }
      line(c,'#20283a',2,-w/2,2,w/2,0)
    } else {
      if (patched) {
        rect(c,'#060d1c',-w/2-1,-5.5,w+2,11)
        rect(c,ramp(c,0,-5,0,5,'#eddbb5','#72899a','#445264'),-w/2,-5,w,10)
        line(c,'#ffe195',.8,-w/2,-5,w/2,-5)
        for (const k of [-1,1]) for (const j of [-1,1]) oval(c,'#19273d',k*(w/2-1.7),j*3.5,.75,.75)
      }
      if (n) {
        if (r.armor<=75) {
          const shimmy=Math.sin(r.time*27)*.85
          polygon(c,'#101423',-w/2,-4,w/2,-3,w/2,4,-w/2,4)
          polygon(c,'#465162',-w/2,-4-shimmy,w/2,-4,w/2-3,0,0,-.6,-w/2,5+shimmy)
          line(c,'#efe6c6',.65,-w/2,5+shimmy,-2,0,0,1,3,-1,w/2-2,0)
          if (r.armor<=50) {
            polygon(c,'#727b88',1,-2,w/2,0,w/2+1,6+shimmy)
            line(c,'#d2b887',.8,1,-2,w/2+1,6+shimmy)
          }
        }
        for (let k=0;k<Math.min(5,Math.ceil(n/11));k++) {
          const u=(k*7%(w-3))-w/2+2,v=k*3%7-3
          oval(c,'#d9c8a9',u,v+1,1.6,1.3)
          oval(c,'#181527',u,v,1.63,1.35)
        }
      }
    }
    c.restore()
  }
}

function repairBay(c,a,r,t) {
  const part=r.cargo[0]
  const work=part?part.age/192:0
  const flinch=r.shock>8 || r.defense || r.flight && r.airTime<.25
  const fumble=r.slip==='qin' && r.frame-r.lastMistake<65
  const welding=r.plateRepair>0 && r.plateRepair<repairTicks-80
  const pose=flinch?'takeCover':work>.14 && work<.86 ?
    part.kind==='fuel'?'valve':'spanner':welding?'spanner':'joysticks'
  // Armoured rear cabin. A recessed glass layer, protected sill and
  // sliding blast door keep Qin inside the hull even while the crane works.
  c.save()
  c.beginPath()
  c.roundRect(-74,-52,33,18,3)
  c.clip()
  rect(c,ramp(c,0,-51,0,-34,'#060e18','#234959'),-74,-52,34,18)
  for (let i=0;i<4;i++) rect(c,'#51747d',-72+8*i,-51,1,17)
  sprite(c,a,'lamp',-70,-38,10)
  glow(c,'#ffce6a',-70,-41,8,9,.61)
  const lean=Math.sin(work*7*Math.PI)
  sprite(c,a,pose,-57+lean,-33.6+lean*.45+(fumble?2:0),18.2)
  rect(c,'#1d3344',-51,-37.7,10,4)
  rect(c,'#4bfed5',-49,-37.7,5,1.3)
  line(c,'#c5eff628',2,-62,-52,-70,-34)
  line(c,'#fbffff21',.8,-59,-52,-67,-34)
  if (r.defense) {
    const drop=12*Math.sin(r.defense*Math.PI/28)
    rect(c,'#434c53',-74,-52,33,drop)
    rect(c,'#ffb34a',-74,-52+drop,33,1.7)
  }
  c.restore()
  c.beginPath()
  c.roundRect(-74,-52,33,18,3)
  c.strokeStyle='#111625'
  c.lineWidth=2
  c.stroke()
  c.strokeStyle='#9c9998'
  c.lineWidth=.82
  c.stroke()
  line(c,'#ffbf71',.8,-71,-52,-44,-52)
  line(c,'#151f2c',1.6,-72,-34,-43,-34)
  for (const dx of [-72,-44]) oval(c,'#c2c3bd',dx,-34,.6,.6)

  // A lit servicing rail behind the two middle windows. Each of the
  // three bays below the floor shows only the cargo actually waiting.
  for (const x of [-11,15]) {
    const v=x===-11?r.engine:r.armor
    for (let i=0;i<5;i++) rect(c,20*i<v?'#41b2af':'#263648',x+2+i*3.4,-41,2.4,1.2)
    line(c,'#30444d',1.6,x+2,-48,x+18,-48)
    rect(c,'#93fff6',x+4,-49,9,.57)
    glow(c,'#39dde6',x+10,-48,10,5,.27)
    if (part) {
      const pos=x+10+Math.sin(work*6)*6
      line(c,'#aa8777',1.1,pos,-48,pos,-44)
      sprite(c,a,part.kind,pos,-41,6.5)
    }
  }
  rect(c,'#091626',-45,-17,31,13)
  line(c,'#6c818e',.8,-45,-17,-14,-17,-14,-4,-45,-4,-45,-17)
  for (const [i,k] of ['fuel','engine','plate'].entries()) {
    const n=r.cargo.filter(p=>p.kind===k).length
    const x=-39.5+10*i
    rect(c,'#143040',x-4.4,-15.8,8.8,10.1)
    if (n) {
      sprite(c,a,k,x,-5.9,8.3)
      if (n>1) label(c,n,x+4,-8,5,'white','right')
    } else {
      for (let y=-14;y< -6;y+=2.5) rect(c,'#475460',x-3.6,y,7,.75)
    }
    rect(c,n?'#9efbd7':'#447687',x-2,-16.6,4,1)
  }
  if (!part) return
  const zone=part.kind==='engine'?[33,-24]:part.kind==='fuel'?[-24,-25]:zoneCenter(part.zone)
  const u=bounded((work-.17)*3.2,0,1)
  const start=part.kind==='fuel'?-39.5:part.kind==='engine'?-29.5:-19.5
  const tx=start+(zone[0]-start)*u, ty=-11+(zone[1]+11)*u-5*Math.sin(u*Math.PI)
  // The carriage runs along the outside of the body, below the glass.
  const hx=bounded(tx-9,-39,54),hy=-30
  line(c,'#141425',3.8,hx,hy,tx-5,ty-5,tx,ty-2)
  line(c,'#df7739',2,hx,hy,tx-5,ty-5,tx,ty-2)
  oval(c,'#e5ceb0',hx,hy,1.8,1.8)
  if (work>.09 && work<.81) sprite(c,a,part.kind,tx,ty+3,9)
  if (part.age>=102 && part.age<115 || part.age>=152 && part.age<166)
    glow(c,'#ffdb7c',tx,ty,9,7,.97)
}

const pedestal=gunBaseX-128
function mount(c,a,x,y,angle,recoil) {
  c.save()
  c.lineJoin='round'
  line(c,'#090f1e',4,pedestal,-60,pedestal,-66,x,y+2)
  line(c,'#819294',1.65,pedestal,-60,pedestal,-66,x,y+2)
  line(c,'#c9823b',1.2,pedestal-6,-60,pedestal,-67,pedestal+6,-60)
  c.translate(x-recoil,y)
  c.rotate(angle)
  sprite(c,a,'gun',12,7.4,10.5,1,28)
  c.restore()
}

// Gunner, barricade, muzzle and shield all share the tilting roof.
function barricade(c,a,r,t) {
  const x=plateX-128,y=-deckHeight
  const broken=!r.plateHp
  const key=broken?'plateFolded':r.plateHp<=2?'plateBent':r.plateHp<plateStrength?'plateWorn':'plateNew'
  // The cap projects above the roof. Its full height clears the crouched head
  // without drawing a broad side panel across the character.
  const h=broken?5:plateHeight
  const since=r.frame-r.plateHit
  sprite(c,a,key,x,y+.4,h,1,15)
  if (since<14) glow(c,'#ffb246',x+3,y-h*.68,8,8,.94*(1-since/14))
  if (broken && r.plateRepair<repairTicks-80) {
    const tip=x+Math.sin(t*3.5)*5
    line(c,'#0a1b2e',2.3,x-17,y,x-14,y-7,tip,y-3)
    line(c,'#e5843d',.94,x-17,y,x-14,y-7,tip,y-3)
    if (r.plateRepair%64<41) {
      glow(c,'#74edff',tip,y-3,7,5,.88)
      for(let i=0;i<4;i++){
        const u=(t*4+i*.25)%1
        line(c,'#fff1ab',.65,tip-u*(i*2+1),y-3-u*(i+3),tip-u*(i*2+3),y-3-u*(i+4))
      }
    }
  }
}

function gunnerSprite(c,a,r,t,state) {
  if (state==='stowed') {
    // The pivot folds flush before the tunnel. Only the armoured lid
    // remains above the roof line while the driver goes under the beam.
    rect(c,'#0a131f',pedestal-10,-62,28,2.6)
    rect(c,'#b9a28c',pedestal-10,-62,28,.7)
    return
  }
  if (state==='empty') return mount(c,a,pedestal,-67,.04,0)
  const battle=state==='battle'
  const x=battle?r.luX-128:deckX-128
  const y=-deckHeight-(battle?r.luJump:0)
  const fired=battle?r.frame-r.lastFired:1000
  const impact=battle?bounded(1-(r.frame-r.lastHit)/22,0,1):0
  const ready=r.mounted && battle
  const angle=battle?r.angle:0
  const crouch=battle && r.ducking
  const resting=battle && !r.mounted && !r.walking && !r.jump && !r.reload && fired>32
  const moving=battle && r.walking && !r.jump
  const aimPose=ready?[fired<28?'handlesFiring':'handles','back','high'][angle]:['smg','left','up'][angle]
  const pose=crouch || battle && !r.hp?'crouch':state==='suit'?'suit':state==='strap'?'vest':state==='smg'?'sight0':impact>.5?'flinch':resting?'standLu':battle && r.reload?r.reload>22?'load':'belt':
    battle && r.jump?'leap':moving?'run':aimPose
  const height=pose==='crouch'?crouchHeight:pose==='load'?23:pose==='belt'?27:pose==='leap'?24:
    ['back','high','up','suit'].includes(pose)?34:30
  const recoil=fired<7 ? (1-fired/7)*1.25 : 0
  c.save()
  c.translate(x-recoil-impact*2,y)
  c.rotate(-impact*.09)
  if (pose==='run') deckRun(c,0,0,height,r.stride,r.walking)
  else sprite(c,a,pose,0,0,height,pose==='back' || moving && r.walking<0 ? -1:1)
  if (r.vest && ['vest','high','up','handles','standLu'].includes(pose)) {
    line(c,'#f0ead7',.57,.6,-17,3.5,-19)
    line(c,'#8c7d6d',.49,.6,-16,3.5,-18)
  }
  c.restore()
  // The folding turret, muzzle flash and projectile share a trunnion.
  const px=ready?r.socketX:pedestal
  const py=ready?r.socketY:-67
  const direction=ready?r.barrelAngle:.04
  if (battle) barricade(c,a,r,t)
  if (battle && crouch) {
    // Fold the gun for a low stance without hiding the gunner.
    sprite(c,a,'gun',pedestal+3,-deckHeight+.7,7,1,19)
  } else mount(c,a,px,py,direction,recoil)
  if (battle) {
    if (r.shield) {
      c.save()
      c.translate(x,y)
      c.scale(.86,.86)
      drawVisorShield(c,t,crouch,r.deflectAt)
      c.restore()
    }
    if (impact>0) glow(c,'#ff673d',x,y-19,12,13,impact*.8)
  }
  if (!crouch && fired<6 && !r.done) {
    const dx=Math.cos(r.barrelAngle)*barrelLength(ready)
    const dy=Math.sin(r.barrelAngle)*barrelLength(ready)
    glow(c,'#ffb038',r.socketX+dx,r.socketY+dy,8,6,.88)
    oval(c,'#fff4ac',r.socketX+dx,r.socketY+dy,1.8,1.3)
  }
}

export function truck(c,a,r,x,y,t,{scale=1,tilt=0,spin=0,state='battle',crew=true,deploy=0}={}) {
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  c.rotate(tilt)
  const moving=spin!==0 && !r.flight
  const bounce=moving?Math.sin(t*31)*.52+Math.sin(t*50)*.25:0
  c.save()
  c.translate(0,bounce)
  sprite(c,a,'truck',0,0,60,1,176)
  if (crew) {
    cockpit(c,a,r,state==='braced')
    plating(c,r)
    repairBay(c,a,r,t)
    if (r.crates && state==='battle') {
      const shelf=crateX-128
      const raised=bounded((r.time-r.lastLift)*3.4,0,1)
      sprite(c,a,'ammo',shelf,-deckHeight,14*raised,1,16)
      if (r.crates>1) label(c,r.crates,shelf,-66,7,'#fff','center')
      if (r.ammoReady) {
        const top=-81+Math.sin(t*7)*1.5
        polygon(c,'#ffdd6a',shelf-3,top,shelf+3,top,shelf,top+3)
      }
    }
  }
  if (deploy>0) {
    c.save()
    c.translate(plateX-128,-deckHeight)
    c.rotate((deploy-1)*Math.PI/2)
    c.translate(128-plateX,deckHeight)
    barricade(c,a,r,t)
    c.restore()
  }
  gunnerSprite(c,a,r,t,crew?state:'empty')
  glow(c,'#61eeff',82,-30,17,6,.68)
  glow(c,'#ff491c',-85,-31,9,6,.76)
  if (r.engine<70) for (let i=0;i<6;i++) {
    const age=(i/6+t*1.5)%1
    oval(c,'rgba(30,34,45,'+(.58*(1-age))+')',-75-age*32,-17-14*age,2+6*age,2+4*age)
  }
  c.restore()
  // Each axle has its own suspension phase, with the rear tyre touching first.
  for (const [i,dx] of [-61,-.6,57.4].entries()) {
    const compression=r.landing?Math.sin((28-r.landing)*.26+i)*r.landing/18:0
    const move=moving?Math.sin(t*41+i*2)*.6:0
    const radius=12.9
    wheel(c,a,dx,-radius+move+compression,radius,spin)
  }
  c.restore()
}
