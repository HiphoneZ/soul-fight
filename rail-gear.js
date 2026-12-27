import { rect, line, ramp, glow, surface } from './render.js'
import { railSprite } from './rail-atlas.js'
import { expressLine, runningGauge } from './rail-route.js'
import { recede, shellWidth, shellDepth, chassisHeight, engineLength, bearing, dimHeadlights } from './rail-engine.js'

// Platforms in the yard meet the player at their front lip. Car roofs use the centre.
export function steelFace(c,ink,...points) {
  c.beginPath()
  c.moveTo(points[0],points[1])
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
  c.closePath()
  c.fillStyle=ink
  c.fill()
}

// Keep sleepers and third rail in the same plane as the two rows of wheels.
// The repeat starts on a tie, not at the edge of a support.
export function makeRailBed() {
  return surface(216,65,2,c=>{
    rect(c,'#100e20',0,0,216,65)
    rect(c,ramp(c,0,23,0,40,'#6b4a46','#242237','#0e172b'),0,23,216,42)
    for(let i=-90;i<253;i+=18) {
      steelFace(c,'#724840',i+84,0,i+94,0,i+10,28,i,28)
      line(c,'#e5a35f',1.1,i+84,0,i,28)
      rect(c,'#15101f',i+2,24,7,4)
      rect(c,'#c3b9a7',i+3,24,3.5,1.3)
    }
    for(const [y,steel] of [[0,'#a9b0be'],[22,'#fff2b6'],[29,'#75f3ff']]){
      rect(c,'#0e1122',0,y+1,216,5)
      rect(c,'#7f5654',0,y+1.5,216,2.8)
      rect(c,steel,0,y,216,1.5)
      rect(c,'#342633',194,y,2,3)
    }
    for(let i=0;i<216;i+=36){
      rect(c,'#111426',i+1,38,34,19)
      line(c,'#615362',3,i+3,38,i+17,54,i+33,38)
      rect(c,'#c78051',i+15,37,5,1.2)
    }
    line(c,'#d78253',1.5,0,34,216,34)
    line(c,'#21172a',6,0,59,216,59)
  })
}

export function trackBed(c,bed,y,distance,w=512,dir=-1) {
  // During the pass the camera crosses broadside. The rails stay
  // level; the ties turn continuously, together with the wagon ends.
  if(Math.abs(dir)<1){
    rect(c,'#191522',-6,y-22,w+12,29)
    for(let x=-(distance%18)-86;x<w+81;x+=18){
      const far=x+dir*shellDepth
      steelFace(c,'#694435',x,y,x+10,y,far+10,y-22,far,y-22)
      line(c,'#d79556',1.2,x,y,far,y-22)
    }
    rect(c,'#a9b0be',0,y-22,w,1.4)
    for(let x=-(distance%216)-216;x<w;x+=216)
      c.drawImage(bed,0,44,432,86,x,y,216,43)
    return
  }
  c.save()
  c.scale(dir,1)
  const offset=(dir>0?0:-w)-((dir*distance%216+216)%216)
  for(let x=offset-216;x<(dir>0?w:0)+10;x+=216)c.drawImage(bed,x,y-22,216,65)
  c.restore()
}

export function wheelSet(c,art,left,bottom,w,turn) {
  const y=bottom-w*.116
  railSprite(c,art,'iron',0,left,bottom-w*.338,w,w*.338)
  for(let k=0;k<3;k++){
    const cx=left+w*(.157+.344*k)
    c.save()
    c.translate(cx,y)
    c.rotate(turn)
    railSprite(c,art,'iron',1,-w*.115,-w*.115,w*.23,w*.23)
    c.restore()
  }
  if(w>51) {
    line(c,'#1e1726',w*.038,left+w*.155,y,left+w*.843,y)
    line(c,'#bc976c',.78,left+w*.155,y-.7,left+w*.843,y-.7)
  }
}

// The coast express has its own windows and trucks. Its lead and the
// coupled coaches use one wheel line in both the crossing and the leap.
export function express(c,art,x,rail) {
  const {cab,car,height,length}=expressLine
  const top=rail-height
  railSprite(c,art,'transit',1,x,top,cab,height,true)
  // The middle cars carry the same window belt and running gear, with
  // flexible gangways filling the cut end of the source side panel.
  const aft=x+length-cab
  railSprite(c,art,'transit',2,x+cab,top,car,height)
  railSprite(c,art,'transit',2,x+cab+car,top,car,height,true)
  railSprite(c,art,'transit',1,aft,top,cab,height)
  for(const door of [x+cab,x+cab+car,aft]) {
    rect(c,'#161b2d',door-6,top+24,12,70)
    for(let i=-4;i<=4;i+=2)rect(c,'#3a4257',door+i,top+25,1,64)
    for(const dx of [-8,6]){
      rect(c,'#cac7c9',door+dx,top+25,2,63)
      rect(c,'#ffe298',door+dx,top+25,2,4)
    }
  }
  const nose=x+cab*.109
  glow(c,'#ffe4a2',nose,rail-height*.32,61,32,.84)
  // The trailing control cab has marker lights, not a second headlamp.
  const tail=x+length-cab*.109
  line(c,'#621d2f',6,tail-14,rail-35,tail+10,rail-30)
  line(c,'#ff4549',3,tail-12,rail-35,tail+8,rail-31)
  glow(c,'#ff3138',tail,rail-32,30,14,.66)
}

// One axle datum serves the passing cab, the rear work face and the final stop.
// The traction motor is not a free-floating decoration under a moving shell.
// Two-axle bogie shared by the locomotive and every freight car.
export function truck(c,art,x,y,roll){
  const ink='#0e1020'
  const axle=y-10.5
  rect(c,ink,x-19,y-25,38,8)
  for(const sign of [-1,1]){
    const p=x+sign*19.5
    c.save();c.translate(p,axle);c.rotate(roll/10.5)
    ring(c,0,0,10.65,10.65,ink,'#604c48',1)
    railSprite(c,art,'iron',1,-10.1,-10.1,20.2,20.2)
    ring(c,0,0,10.3,10.3,'#0f1525a5','#ab9276',.64)
    c.restore()
  }
  steelFace(c,'#121221',x-30,y-21,x+30,y-21,x+25,axle+3,x+13,axle+3,x+9,y-3,x-9,y-3,x-13,axle+3,x-25,axle+3)
  steelFace(c,ramp(c,0,y-20,0,15,'#745951','#34303b','#151623'),x-29,y-20,x+29,y-20,x+23,axle,x+13,axle,x+7,y-5,x-7,y-5,x-13,axle,x-23,axle)
  line(c,'#c79570',1,x-27,y-20,x+27,y-20)
  for(const sign of [-1,1]){
    const p=x+sign*19.5
    rect(c,ink,p-5,axle-6,10,9)
    rect(c,'#53434a',p-4,axle-5,8,7)
    rect(c,'#aa8270',p-4,axle-5,8,1)
    ring(c,p,axle-.4,2.9,2.9,'#211e29','#9c7563')
    pivotStud(c,p,axle-.3)
  }
  rect(c,'#161520',x-8,y-18,16,10)
  for(let j=-6;j<=6;j+=4)for(let f=0;f<4;f++)line(c,'#9a775d',1.2,x+j-1,y-16+f*2,x+j+1,y-16.5+f*2)
  line(c,'#79534b',2,x-11,axle+3,x-6,axle+5,x+6,axle+5,x+11,axle+3)
}


export function locomotive(c,art,x,rail,width,turn,front,lighting=1) {
  c.save()
  c.translate(x,rail)
  const z=width/engineLength
  c.scale(z,z)
  const near=front?0:shellDepth
  const far=front?shellDepth:0
  const height=chassisHeight
  const back=shellDepth/recede
  const unit=engineLength/398
  const centers=[49,180,311]
  const angle=i=>Array.isArray(turn)?turn[i]:turn
  function wheels(delta,y,farSide){
    c.save()
    c.translate(near+delta,y)
    c.scale(unit,unit)
    for(const [i,mid] of centers.entries()){
      const x=mid/unit
      truck(c,art,x,0,angle(i)*10.5)
      if(farSide)rect(c,'#0d0f23aa',x-32,-25,64,25)
    }
    c.restore()
  }
  wheels(far-near,-runningGauge*unit,true)
  steelFace(c,'#160f19',near,-height-3,near+shellWidth,-height-3,
    far+shellWidth,-height-back,far+shellWidth,-10-back,near+shellWidth,-10,
    near,-10,far,-10-back,far,-height-back)
  c.save()
  c.transform(front?1:-1,-1/recede,0,1,near+(front?shellWidth:0),-height)
  rect(c,ramp(c,0,0,0,19,'#291d27','#604343','#211726'),0,1,shellDepth,14)
  line(c,'#be704c',1,0,3,shellDepth,3)
  for(let q=0;q<5;q++){
    rect(c,'#161123',q*13,5,10,6)
    rect(c,'#d08a53',q*13,6,10,1)
  }
  c.restore()
  rect(c,'#151220',near,-height-2,shellWidth,10)
  rect(c,'#633934',near+4,-height,shellWidth-8,5)
  line(c,'#ca8159',.95,near+6,-height+1,near+shellWidth-5,-height+1)
  for(const v of [112,245]){
    const p=near+v
    rect(c,'#131321',p-24,-30,48,19)
    rect(c,ramp(c,0,-24,0,12,'#745b58','#312a35','#1b1a2c'),p-21,-24,42,12)
    for(const a of [-13,10])rect(c,'#171623',p+a,-25,3,14)
    line(c,'#755046',1.2,p-28,-21,p-22,-19,p+20,-19,p+30,-22)
  }
  for(const p of centers){
    rect(c,'#191323',near+p-26,-30,52,8)
    line(c,'#ad6e4c',1,near+p-24,-28,near+p+24,-28)
  }
  wheels(0,0,false)
  for(const p of [near+85,near+274]){
    line(c,'#2a2636',4,p,-25,p+6,4,p+14,4)
    line(c,'#b9945e',1.05,p,-23,p+6,4,p+14,4)
    if(lighting>0)glow(c,'#5cf5ff',p+12,4,10,3,lighting*.52)
  }
  const shell=front?art.loco.nose:art.loco.work
  c.drawImage(shell,-4,-height-150,engineLength+16,154)
  if(front) {
    socket(c,bearing+shellDepth/2,-160,0)
    if(lighting<.63)dimHeadlights(c,lighting)
    for(const dz of [18,48]){
      const lamp=317+dz,y=-height-101-dz/recede
      const strength=Math.max(0,lighting-(dz===18?.11:.38))
      if(strength>0)glow(c,'#fff3b1',lamp,y,31,17,strength)
    }
    if(lighting>0)glow(c,'#ffbf53',369,-147,81,18,.5*lighting)
  }
  c.restore()
}

// Flat treads on the station, short steps and the external footboards.
export function deckTop(c,x,y,w,grate,depth=6,dir=-1) {
  const dx=dir*depth*recede
  const top=ramp(c,0,y-depth,0,depth,grate?'#ffbe58':'#c68b68',grate?'#86451e':'#675763','#272133')
  steelFace(c,top,x,y,x+dx,y-depth,x+w+dx,y-depth,x+w,y)
  line(c,grate?'#ffe5a0':'#ffd69b',1,x+dx,y-depth,x+w+dx,y-depth)
  for(let p=2;p<w-4;p+=grate?6:19){
    line(c,grate?'#362531':'#2a2736',grate?2.8:1.1,x+p,y-.3,x+p+dx,y-depth+.4)
    if(!grate)line(c,'#ffd0a36d',.6,x+p+1,y-1,x+p+dx,y-depth+1)
  }
  if(w>=70&&!grate)for(const off of [w*.17,w*.6]) {
    line(c,'#302434',1.1,x+off,y-2.2,x+off+21,y-2.2)
    rect(c,'#ffc26f',x+off,y-4,4,1)
  }
}

// The attached brace and the part on the magnet share their outline,
// caution tabs and rivet pitches. Splinters alone don't explain a lost floor.
export function roofSpan(c,x,y,w,bend,dir=-1) {
  c.save()
  c.translate(x,y)
  const half=shellDepth*398/engineLength/2
  const depth=half/recede
  const ink=ramp(c,0,-depth,0,depth*2,'#aa7753','#704c46','#5a4641','#332b32')
  // Bend the near and far edges around the same attachment at the centre.
  for(const side of [1,-1]){
    c.save()
    if(side<0)c.translate(w,0)
    c.scale(side,1)
    const n=w*.5
    c.transform(1,-bend/n,0,1,0,0)
    c.save()
    c.transform(1,0,-dir*side*recede,1,0,0)
    rect(c,ink,0,-depth,n+.3,depth*2)
    for(const px of [0,8,22,n]){
      line(c,'#31222a',1.1,px,-depth,px,depth)
      line(c,px===0?'#ffc26e':'#a5876d',.64,px+.8,-depth,px+.8,depth)
    }
    line(c,'#ffe7a2',1,0,-depth,n,-depth)
    c.restore()
    c.translate(-half*dir*side,depth)
    rect(c,'#180f20',0,-.5,n+.4,13)
    rect(c,'#a4583b',0,0,n+.4,8)
    rect(c,'#231d29',3,4,n-4,6)
    line(c,'#d79466',1.4,3,4,11,10,19,4,27,10)
    rect(c,'#ffda75',0,0,n+.3,1.5)
    for(let j=0;j<4;j++){
      rect(c,'#1a1520',3+j*8,2,3,3)
      rect(c,'#ffddb2',3+j*8,2,1.6,1.6)
    }
    if(bend>1)line(c,'#ff5538',1.8,1,-2,1,14)
    c.restore()
  }
  c.restore()
}

export function endWall(c,x,y,h,dir=-1) {
  if(Math.abs(dir)<.025)return
  c.save()
  c.translate(x,y)
  c.scale(dir,1)
  x=0;y=0
  steelFace(c,ramp(c,x,y,14,0,'#321e2c','#8f4d44','#23152b'),x,y,x+15,y-5,x+15,y+h-5,x,y+h)
  for(let v=6;v<h-4;v+=9)line(c,'#170f24',2,x+2,y+v,x+14,y+v-4)
  line(c,'#201526',2,x+14,y-5,x+14,y+h-5)
  line(c,'#f6b57a',1.3,x+12,y-4,x+12,y+h-4)
  c.restore()
}

function ram(c,art,x,y,x2,y2,h) {
  const span=Math.hypot(x2-x,y2-y)
  c.save()
  c.translate(x,y)
  c.rotate(Math.atan2(y2-y,x2-x))
  c.save()
  {
    c.beginPath()
    c.moveTo(0,-8)
    const taper=Math.min(span*.26,15)
    c.lineTo(taper,-h*.395)
    c.lineTo(span+2,-h*.39)
    c.lineTo(span+2,h*.41)
    c.lineTo(taper,h*.385)
    c.lineTo(0,7)
    c.arc(0,0,7,Math.PI/2,Math.PI*1.5)
    c.closePath()
    c.clip()
  }
  // Far cheek and pushrod, then the near casting around the same pin.
  line(c,'#100e1f',h*.78,1,0,span,0)
  line(c,'#685963',h*.59,0,2.1,span,2.1)
  line(c,'#0e0e1d',h*.65,0,0,span,0)
  line(c,'#a4846e',h*.38,0,0,span,0)
  line(c,'#ffdf9f',1.6,0,-h*.14,span,-h*.14)
  const grip=Math.min(span,4.8*h)
  railSprite(c,art,'iron',4,-grip*.094,-h*.43,grip*1.19,h)
  c.restore()
  railSprite(c,art,'iron',1,span-h*.406,-h*.406,h*.812,h*.812)
  glow(c,'#ffa23a',span,0,h*.29,h*.29,.79)
  rect(c,'#ffe990',span-1.8,-1.8,3.6,3.6)
  c.restore()
}

// Both views use the same deck socket. Two retaining plates slide along
// the fore and aft runners. Nothing protrudes before the lock releases.
export function socket(c,x,y,open) {
  c.save()
  c.translate(x,y)
  c.beginPath()
  c.ellipse(0,0,25,6,0,0,Math.PI*2)
  c.clip()
  for(const sign of [-1,1]){
    c.save()
    c.scale(sign,1)
    c.translate(26*open,0)
    rect(c,ramp(c,0,-6,0,12,'#e7a25a','#895039','#3c2932'),.6,-6,26,12)
    line(c,'#2a1b28',1.6,4,-6,4,6)
    for(let j=0;j<3;j++)line(c,'#ffc161',1,7+j*4,-2,10+j*4,2)
    c.restore()
  }
  c.restore()
  if(open<1)for(const dir of [-1,1]){
    const sx=x+dir*26
    rect(c,'#19111a',sx-3,y-1.8,6,4)
    const color=open?'#ff5831':'#60f7ff'
    rect(c,color,sx-2,y-.7,4,1.65)
    glow(c,color,sx,y,open?9:4,4,.73)
  }
}

// Drive the shoulder, then the second hydraulic cylinder, then the wrist.
// The folded assembly rises through the opening, with a fixed shoulder pin.
// These are exactly the same three links and winch used in combat.
export function deployMagnet(c,art,pivot,t,restY,spring) {
  socket(c,pivot,119,ease((t-.04)/.41))
  if(t<.45)return
  const rise=ease((t-.45)/.57)
  const swing=ease((t-.68)/.84)
  const reach=ease((t-1.07)/.89)
  const settle=ease((t-1.93)/.43)
  const elbow=pivot-6*rise-56.83*swing
  const hinge=136-86*rise+26.8*settle
  const middle=elbow-9*rise-59.9*swing
  const height=hinge+12*rise-18*reach+4*settle+spring*1.7
  const x=middle-7*rise-58*reach+6.3*settle
  const y=height+47-18*reach+settle*(restY-height-29)
  const head=y-34
  c.save()
  c.beginPath()
  c.rect(pivot-304,-50,335,169+9*rise)
  c.clip()
  links(c,art,pivot,119,elbow,hinge,middle,height,x,head,y,t>1.22,rise)
  c.restore()
}

const ease=t=>{const u=Math.min(1,Math.max(0,t));return u*u*(3-2*u)}

export function drawMagnet(c,art,x0,x,y,u,spring,powered) {
  const elbow=x0+(x-x0)*.33
  const head=Math.min(y-32,Math.max(59,Math.min(96,y-34)))
  const hinge=78-u*3
  const middle=elbow+(x-elbow)*.54
  const height=hinge+(head-hinge)*.32+spring*1.7
  links(c,art,x0,119,elbow,hinge,middle,height,x,head,y,powered)
}

// Two steel cheeks share a transverse pin. The dark load collar is seated
// in the hatch; the linked arm revolves above it, never inside the deck.
function ring(c,x,y,w,h,paint,rim,weight=1){
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,Math.PI*2)
  c.fillStyle=paint;c.fill()
  if(rim){c.lineWidth=weight;c.strokeStyle=rim;c.stroke()}
}
function pivotStud(c,x,y){
  ring(c,x,y,1.32,1.28,'#130f1e')
  rect(c,'#fac982',x-.76,y-.78,1.36,1)
}
function turntable(c,x,y,lift) {
  const ink='#110f1d'
  c.save()
  c.translate(x,y)
  const high=lift*5
  ring(c,0,0,24.7,5.84,'#201824','#c5733d',.83)
  for(let j=0;j<=high;j+=.5)ring(c,0,-j,22.6,5.15,j<1?'#955938':'#2b2231')
  for(const u of [-19,-13,-8,6,12,18]) {
    const b=5.35*(1-u*u*.00135)
    rect(c,'#95685d',u,b-high,2.56,high)
    rect(c,'#57332a',u+1,b-high,1.41,high)
  }
  ring(c,0,-high,22.5,5.4,ramp(c,-23,0,46,0,'#423039','#ad7559','#674235','#402736'),ink,1.14)
  ring(c,0,-high-.6,20,4,'#483440','#e9975c',.81)
  for(const v of [-17,-10,10,17])pivotStud(c,v,-high+4-v*v*.0076)
  c.restore()
}
function ear(c,x,y,front,powered){
  const ink='#110f1d'
  c.save()
  c.translate(x,y)
  const side=ramp(c,-10,0,20,0,'#3b2933','#aa6151','#673539')
  const red=ramp(c,0,-9,0,25,'#d2764b','#9d422e','#61252b','#2e1928')
  steelFace(c,ink,-16,14,-15,9,-10,3,-9,-5,-4,-10,5,-10,10,-5,11,4,15,10,15,15,-16,15)
  steelFace(c,front?red:side,-14.6,13,-13,8,-9,3,-8,-5,-3,-9,4,-9,9,-5,10,5,13.7,10,13.7,13)
  line(c,'#ffb65c',1.07,-13,9,-9,3,-8,-5,-3,-8.85,4,-8.85,9,-5,10,5,13.6,10)
  for(const p of [-11,10])pivotStud(c,p,10.5)
  rect(c,ink,-16,12.3,32,3)
  rect(c,'#b26948',-15,12.3,30,1.1)
  if(front) {
    // A stepped housing and pin cap fully cover the link's cut end.
    ring(c,0,0,8,8,'#28192a',ink,1.12)
    ring(c,0,0,7.21,7.21,'#473945','#f6ae68',.97)
    ring(c,0,0,5.6,5.6,'#171827','#7d5d54',.91)
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3
      rect(c,'#d79661',6.34*Math.cos(a)-.52,6.34*Math.sin(a)-.55,.96,1.05)
    }
    steelFace(c,'#d28b53',-3.8,0,-2,-3.35,2,-3.35,3.8,0,2,3.35,-2,3.35)
    ring(c,.25,.2,2.27,2.27,'#372838',ink,.71)
    line(c,'#f8cc90',.9,-1.5,1.2,1.51,-1.04)
    rect(c,ink,-6,8.35,12,3.2)
    rect(c,powered?'#ffb650':'#785041',-4.9,9,10,1.52)
  }
  c.restore()
}
function stay(c,x,y,endX,endY) {
  const u=x+14,v=y+11
  const ex=x+(endX-x)*.49,ey=y+(endY-y)*.49-5
  const a=u+(ex-u)*.52,b=v+(ey-v)*.52
  line(c,'#150f1e',5.7,u,v,ex,ey)
  line(c,'#886d65',3.35,u,v,ex,ey)
  line(c,'#ffe8be',1.14,u,v-1,ex,ey-1)
  line(c,'#181322',8.65,u,v,a,b)
  line(c,'#7f4033',6.35,u,v,a,b)
  line(c,'#df9d6e',1.17,u,v-2,a,b-2)
  for(const [px,py]of [[u,v],[ex,ey]]){
    ring(c,px,py,3.58,3.58,'#69423c','#130f1e',1.05)
    pivotStud(c,px,py)
  }
}

function links(c,art,x0,y0,elbow,hinge,middle,height,x,head,y,powered,lift=1) {
  const tip=y-25
  const axis=y0+16-34*lift
  turntable(c,x0,y0,lift)
  c.save()
  c.beginPath()
  c.rect(x0-310,-100,340,y0+101)
  c.clip()
  ear(c,x0-6,axis-2,false,powered)
  line(c,'#100e1b',11,x0-6,axis-2,x0+6,axis+2)
  line(c,'#d08752',7,x0-6,axis-2,x0+6,axis+2)
  c.save()
  c.beginPath()
  c.moveTo(x0-10,axis+7)
  c.quadraticCurveTo(elbow-8,hinge+39,middle,height+8)
  c.quadraticCurveTo((middle+x)/2,height+38,x,head)
  c.strokeStyle='#100e20'
  c.lineWidth=4.7
  c.stroke()
  c.strokeStyle='#b35d43'
  c.lineWidth=1.1
  c.stroke()
  c.restore()
  stay(c,x0,axis,elbow,hinge)
  ram(c,art,x0,axis,elbow,hinge,31)
  ear(c,x0+6,axis+2,true,powered)
  c.restore()
  ram(c,art,elbow,hinge,middle,height,28)
  ram(c,art,middle,height,x,head,21)
  for(const [u,v,rad] of [[elbow,hinge,7.1],[middle,height,6.1]]) {
    ring(c,u,v,rad,rad,'#5c3e38','#17121e',1.2)
    ring(c,u,v,rad-.9,rad-.9,'#302734','#e0a26a',.83)
    ring(c,u,v,rad*.56,rad*.56,'#704938','#110e20',1.25)
    ring(c,u,v,rad*.33,rad*.33,'#ffb552','#241423',.69)
    line(c,'#fff2b5',.62,u-1,v-1,u+1,v-1)
  }
  for(const i of [-4,4]) {
    line(c,'#0b0f1c',3.4,x+i,head,x+i,tip+6)
    line(c,'#eead65',.98,x+i+.6,head,x+i+.6,tip+6)
  }
  railSprite(c,art,'iron',5,x-21,y-31,42,32)
  if(powered)glow(c,'#1beaff',x,y-3,22,7,.54)
}
