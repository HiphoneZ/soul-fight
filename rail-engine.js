import { surface, rect, line, ramp } from './render.js'

// A horizontal world axis preserves the side-scroller's collision plane.
// The two stations of the camera look along opposite sides of the same
// depth axis. Every unit of height is vertical, every three units behind
// the near sill recede one unit on screen.
export const recede=3
export const shellWidth=360
export const shellDepth=66
export const shellHeight=105
export const chassisHeight=32
export const engineLength=shellWidth+shellDepth
export const bearing=95
export const core=105.6
const tau=2*Math.PI

function rim(c,x,y,w,h,ink='#efb575'){
  rect(c,'#141021',x,y,w,h)
  rect(c,ink,x+1,y+1,w-2,h-2)
  rect(c,'#684c53',x+1,y+2,w-2,h-3)
  rect(c,'#2b2430',x+2,y+2,w-4,h-4)
}

function bolt(c,x,y){
  rect(c,'#241221',x-.85,y-.6,1.85,1.95)
  rect(c,'#ffc788',x-.58,y-.55,1.2,1.1)
}

function panel(c,x,y,w,h,paint,light='#f4ab67'){
  rect(c,'#180f1d',x,y,w,h)
  rect(c,light,x+.5,y+.5,w-1,h-1)
  rect(c,'#3b202a',x+1,y+1,w-1,h-1)
  rect(c,paint,x+1,y+1.4,w-2.3,h-3)
  for(const X of [x+2.6,x+w-3.4])for(const Y of [y+2.8,y+h-3.7])bolt(c,X,Y)
}

function grille(c,x,y,w,h){
  rim(c,x,y,w,h)
  for(let k=3;k<h-2;k+=3.2){
    rect(c,'#110e1c',x+3,y+k,w-6,2.7)
    rect(c,'#9b7470',x+3,y+k,w-6,.62)
  }
}

// Texture from a single steel panel only. Hull corners and joins are
// specified by the mesh, so perspective baked into a preview cannot leak out.
function steel(c,sheet,row,x,y,w,h){
  c.save()
  c.globalAlpha=.21
  c.drawImage(sheet,3,row,138,40,x,y,w,h)
  c.restore()
}

// Longitudinal sections of one heavy electric cab. Each named station is
// extruded across the SAME depth as the engine block. A raked windscreen
// changes position along x with height, never the angle of a cross-member.
const silhouette=[
  [0,-77],[10,-94],[26,-105],[219,-105],
  [232,-117],[269,-117],[275,-113],[302,-113],
  [316,-108],[318,-94],[311,-91],[330,-64],
  [350,-60],[364,-47],[364,-27],[352,-22],
  [361,-18],[367,-8],[367,0]
]
const windshield=10,headlamp=8
function poly(c,paint,points) {
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.closePath()
  c.fillStyle=paint
  c.fill()
}

function headlight(c,x,h) {
  panel(c,x,0,26,h,'#322536')
  for(let i=0;i<2;i++) {
    const left=x+3+i*10.4
    rect(c,'#130f21',left-1,1.8,11,10.7)
    rect(c,'#fe8127',left,2.6,9.3,9.2)
    rect(c,'#fff0a2',left+.62,3.2,8,7.6)
    for(let k=0;k<3;k++)line(c,'#fffde7',1.2,left+1,4.6+2.4*k,left+7.7,4.6+2.4*k)
  }
}

// Dimming follows the lamp housing's actual plane, including its rake.
export function dimHeadlights(c,light) {
  const [x,y]=silhouette[headlamp],[bx,by]=silhouette[headlamp+1]
  const dx=bx-x,dy=by-y,h=Math.hypot(dx,dy)
  c.save()
  c.translate(0,-chassisHeight)
  if(light<.18)rect(c,'#3e2939',305,-104,9,5)
  c.transform(1,-1/recede,dx/h,dy/h,x,y)
  for(const z of [6,34]) {
    const dark=Math.min(1,Math.max(0,(z===6?.36:.63)-light)*4)
    if(!dark)continue
    c.save()
    c.globalAlpha*=dark
    for(const left of [z+3,z+13.4]){
      rect(c,'#2c2535',left-.3,2.2,10,10)
      line(c,'#846069',1,left+.8,3.3,left+8,3.3)
    }
    rect(c,'#54313a',z===6?1:61,6,4,4)
    c.restore()
  }
  c.restore()
}

function glass(c,x,w,h) {
  rim(c,x,.3,w,h-.6,'#af7851')
  rect(c,ramp(c,x,0,w,h,'#0b0f22','#1c2744','#422c3a','#9c4d34'),x+2.4,2.8,w-5,h-5.4)
  for(let k=0;k<3;k++){
    const xx=x+4.5+k*5
    line(c,'#9faee346',k===1?3.2:.8,xx,3.3,xx+5.5,h-4)
  }
  line(c,'#0b0c1f',1.4,x+4,h-4,x+10,h-10,x+w-4,h-11)
  line(c,'#f7ba72',.9,x+3,h-3,x+w-3,h-3)
}

function crossSection(c,art,dir,index) {
  const [x,y]=silhouette[index],[bx,by]=silhouette[index+1]
  const dx=bx-x,dy=by-y
  if(dx/recede+dir*dy<=0)return
  const w=shellDepth,h=Math.hypot(dx,dy)
  c.save()
  c.transform(dir,-1/recede,dx/h,dy/h,x,y)
  const top=dy<=0
  const base=top?['#eda469','#85474a','#512732']:['#844139','#4d252c','#271629']
  rect(c,ramp(c,0,0,0,h,...base),-.5,-.4,w+1,h+.8)
  if(index===2) {
    c.save()
    c.beginPath()
    c.rect(0,0,w,h)
    c.clip()
    c.transform(0,1,1,0,0,-x)
    roof(c,art)
    c.restore()
  } else if(index===headlamp){
    rect(c,'#422c30',0,0,w,h)
    for(const side of [6,34])headlight(c,side,h)
    for(const side of [1,61])rect(c,'#ffba43',side,6,4,4)
  } else if(index===windshield){
    rect(c,'#15132a',0,0,w,h)
    for(const side of [1,33])glass(c,side,32,h)
    line(c,'#ebb47a',1.4,33,2,33,h-1)
  } else if(index===4||index===0) {
    grille(c,2,.3,62,h-1)
    for(const z of [8,28,52])rect(c,'#c77641',z,h-4,4,1.4)
  } else if(index===6){
    panel(c,1,0,64,h,'#655461')
    grille(c,8,4,50,h-8)
  } else if(index===13) {
    for(const side of [0,33]){
      panel(c,side,0,33,h,ramp(c,0,0,0,h,'#c74e30','#771f24','#391b21'))
      steel(c,art.fittings,326,side+2,3,29,h-6)
    }
    for(const px of [1,52])grille(c,px,1,13,h-2)
    for(let x=19;x<52;x+=24)rect(c,'#ff7536',x,5,5,2)
  } else if(index>=15){
    if(index===16){
      for(let i=0;i<8;i++)line(c,'#eda238',3.4,i*8,h-.3,i*8+5,1)
    } else if(index===17){
      rect(c,'#261e2a',0,0,w,h)
      for(const z of [3,35])rect(c,'#bf4831',z,1,28,h-2)
    }
  } else {
    rect(c,'#d67142',0,1,66,.9)
    for(let j=4;j<66;j+=14)bolt(c,j,h*.55)
    if(index===12)for(const side of [0,33])panel(c,side,0,33,h,'#ae3326')
  }
  line(c,'#28121b',1.4,0,h,w,h)
  line(c,top?'#ffd990':'#d48142',.9,0,.14,w,.14)
  c.restore()
}

function cabSide(c) {
  // The side window follows the rake of the front glass. The deck below
  // carries the ladder, diagonal white bands and a step under the door.
  poly(c,'#1e1b29',[[211,-101],[232,-117],[269,-117],[276,-113],[302,-113],[316,-108],[318,-94],[310,-91],[333,-60],[272,-62],[265,-101]])
  poly(c,ramp(c,0,-116,0,19,'#ac4440','#662324','#36171f'),[[215,-104],[233,-116],[268,-116],[276,-108],[271,-99],[217,-99]])
  grille(c,234,-115,30,15)
  poly(c,ramp(c,0,-113,0,21,'#d79266','#73555a','#3d2834'),[[263,-94],[278,-111],[302,-113],[316,-107],[318,-95],[311,-92]])
  for(const x of [278,304,313])bolt(c,x,-97)
  rect(c,'#ff9b21',305,-104,9,5)
  rect(c,'#ffea7c',306,-103,7,2)
  poly(c,ramp(c,279,-92,32,25,'#090f1d','#182842','#573340'),[[274,-89],[307,-89],[326,-64],[274,-66]])
  for(const x of [281,287,296])line(c,'#84b7f64f',x===287?4:1,x,-88,x+12,-67)
  line(c,'#0c0d19',3,293,-90,302,-64)
  line(c,'#e19653',1.3,274,-67,326,-65)
  const steelFace=ramp(c,0,-63,0,51,'#c38b6e','#625665','#392e3f','#5a3b36')
  poly(c,'#1a1220',[[305,-65],[330,-65],[350,-60],[364,-47],[364,-27],[351,-20],[326,-19],[305,-29]])
  poly(c,steelFace,[[307,-63],[330,-63],[349,-58],[363,-46],[363,-28],[351,-22],[325,-24],[307,-31]])
  poly(c,ramp(c,0,-60,0,46,'#f46c41','#9e3329','#601d29'),[[317,-60],[331,-60],[347,-56],[359,-44],[359,-29],[347,-25],[342,-25],[333,-47]])
  line(c,'#ffc387',1.3,310,-63,330,-63,349,-58,363,-46)
  grille(c,308,-53,16,18)
  for(const [x,y]of [[310,-59],[320,-60],[330,-57],[351,-46],[354,-31],[335,-31]])bolt(c,x,y)
  poly(c,'#241624',[[307,-15],[324,-21],[352,-22],[362,-17],[367,-8],[367,0],[313,0]])
  poly(c,steelFace,[[310,-14],[324,-20],[352,-20],[360,-17],[365,-7],[365,-2],[315,-2]])
  line(c,'#ffc272',1,310,-14,324,-20,352,-20,360,-17)
  for(let i=0;i<6;i++){
    line(c,'#251623',3,321+i*6,-15,325+i*6,-5)
    line(c,'#eb8c42',1,323+i*6,-15,327+i*6,-5)
  }
}

function rear(c,art) {
  const d=shellDepth
  c.beginPath()
  c.rect(0,-77,d,77)
  c.clip()
  rect(c,ramp(c,0,-105,0,105,'#b05c3f','#3e2532','#481c26','#171322'),0,-105,d,105)
  panel(c,0,-105,d,103,'#632c31')
  steel(c,art.fittings,372,2,-103,d-4,101)
  grille(c,9,-100,48,14)
  for(const x of [4,51]){
    panel(c,x,-82,11,60,'#3f3341')
    for(let y=-75;y<=-31;y+=7)rect(c,'#b16e47',x+2,y,7,2)
    rect(c,'#471722',x+1,-85,9,5)
    rect(c,'#ff4d21',x+2,-84,7,2.5)
    rect(c,'#ffdc8b',x+2.5,-84,6,1)
  }
  rim(c,18,-83,30,52,'#ac6844')
  grille(c,20,-44,26,12)
  for(const x of [7,37]) {
    panel(c,x,-19,24,16,'#6f423d')
    rect(c,'#1c1322',x+3,-15,17,7)
    rect(c,'#e59c25',x+6,-14,11,3)
  }
  line(c,'#ffba67',1,0,-105,d,-105)
}

function roof(c,art) {
  const w=shellWidth,d=shellDepth
  rect(c,ramp(c,0,0,0,d,'#513039','#8b5750','#3b2d38'),0,0,w,d)
  for(const [x,width]of [[0,46],[46,91],[137,73],[210,59],[269,55],[324,36]]) {
    panel(c,x,0,width,d,'#715052')
    for(let k=0;k<4;k++){
      const top=5+k*14
      rect(c,ramp(c,x,top,width,2,'#332d39','#73514d','#362330'),x+4,top,width-8,11)
      rect(c,'#d89a6c',x+5,top+10,width-11,1.5)
    }
  }
  grille(c,6,6,33,52)
  grille(c,215,12,48,45)
  for(const x of [175,296]) {
    panel(c,x-23,6,46,54,'#402937')
    c.save()
    c.translate(x,33)
    for(const [r,col]of [[20,'#ffc07e'],[19,'#211729'],[17,'#110e1b']]){
      c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=col;c.fill()
    }
    for(let i=0;i<12;i++){
      c.rotate(tau/12)
      line(c,'#695563',3.6,0,2,5,15)
      line(c,'#be9372',1.3,2,2,7,15)
    }
    rect(c,'#1a1525',-4,-4,8,8)
    rect(c,'#da8631',-2,-2,4,4)
    c.restore()
  }
  grille(c,331,8,23,49)
  for(const z of [1,63])line(c,'#ffd58a',1.6,0,z,w,z)
  for(const x of [1,46,137,210,269,324,359])line(c,'#ffce84',1.3,x,0,x,d)
  // Narrow recessed gutters behind the crane bearing.
  for(const y of [6,13,51,58]){
    line(c,'#241524',5.5,58,y,139,y)
    line(c,'#ba6a37',3.1,58,y,139,y)
    line(c,'#ffd082',1,58,y+.64,139,y+.64)
  }
}

function sideWall(c,art,frontFacing) {
  const h=shellHeight
  c.save()
  poly(c,'#2d1e2a',[[0,0],...silhouette])
  c.clip()
  // This upright texture is the original true side elevation. Its blue
  // hub is at (650,453) in the source and (105.6,-57.8) in the model.
  c.drawImage(art.engine,122,742-5*h,5*shellWidth,5*h,0,-h,shellWidth,h)
  line(c,'#1b1423',3,0,0,shellWidth,0)
  line(c,'#e48a5c',1.2,0,-1.5,shellWidth,-1.5)
  line(c,'#ffcd74',1.2,26,-h,219,-h)
  for(const x of [0,shellWidth-5])panel(c,x,-h,5,h,'#533341')
  panel(c,2,-h,12,97,'#57313a')
  grille(c,14,-102,17,37)
  for(let k=0;k<7;k++)rect(c,'#eb9327',5,-86+10*k,6,3)
  cabSide(c)
  c.restore()
  c.beginPath()
  for(const point of silhouette)c.lineTo(...point)
  c.strokeStyle='#ffb15e'
  c.lineWidth=.91
  c.stroke()
  if(!frontFacing)line(c,'#ffbd65',1.5,0,-77,0,0)
}

function shoulder(c,x,y){
  const rim=(rise,rx,ry,paint)=>{
    c.beginPath()
    c.ellipse(x,y-rise,rx,ry,0,0,tau)
    c.fillStyle=paint
    c.fill()
  }
  for(let k=0;k<12;k++)rim(k,35,9,k===3?'#df8c42':'#241b26')
  for(let j=-3;j<4;j++)line(c,'#efa525',2.5,x+j*8-2,y+7-j*j*.25,x+j*8+2,y-j*j*.25)
  rim(12,35,9,'#ffc065')
  rim(12,33,8.5,'#9b674a')
  rim(12,25,6,'#190f1d')
  for(let k=0;k<16;k++){
    const a=k*tau/16
    bolt(c,x+29*Math.cos(a),y-12+7.4*Math.sin(a))
  }
}


// The vent housings use the same roof plane as the cab. Their short faces
// recede at the same rate irrespective of the end the camera looks at.
function block(c,dir,x,y,w,d,h,ink,plate) {
  const edge=dir>0?x+w:x
  c.save()
  c.transform(1,0,dir,-1/recede,x,y-h)
  rect(c,plate,0,0,w,d)
  for(let q=4;q<d-2;q+=4)line(c,'#33252a',2.4,3,q,w-3,q)
  line(c,'#ffe5a3',1.8,0,d,w,d)
  c.restore()
  c.save()
  c.transform(dir,-1/recede,0,1,edge,y-h)
  rect(c,ink,0,0,d,h)
  rect(c,'#2717219e',0,1,d,h-1)
  line(c,'#f1ad69',1,0,0,d,0)
  c.restore()
  rect(c,ink,x,y-h,w,h)
  line(c,'#f59950',1,x,y-h,x+w,y-h)
  line(c,'#281423',1,x,y,x+w,y)
  if(h>4){
    for(const i of [x+2.5,x+w-3])bolt(c,i,y-h+2.6)
    for(let k=5;k<w-5;k+=4)rect(c,'#301e2e',x+k,y-h+2,2.8,h-3)
  }
}

function bake(art,dir) {
  const frontFacing=dir>0
  const d=shellDepth,h=shellHeight
  return surface(engineLength+16,154,3,c=>{
    c.translate(4+(frontFacing?0:d),150)
    const order=silhouette.slice(0,-1).map((_,index)=>index)
    if(!frontFacing)order.reverse()
    for(const i of order)crossSection(c,art,dir,i)
    if(!frontFacing){
      c.save()
      c.transform(-1,-1/recede,0,1,0,0)
      rear(c,art)
      c.restore()
    }
    sideWall(c,art,frontFacing)
    if(!frontFacing){
      c.drawImage(art.fittings,3,3,221,187,-d/2-20,-76,42,35.55)
      c.drawImage(art.fittings,3,195,194,125,-d/2-17,-34,32,20.62)
    }
    block(c,dir,140,-h,33,12,6,'#65353a','#875756')
    block(c,dir,183+dir*13,-h-13/recede,28,31,9,'#733136','#9f6354')
    // Both rails are parallel to the sill, the returns go into depth.
    for(const [from,to]of [[27,58],[126,143]]){
      for(const dz of [5,d-4]){
        const x0=from+dir*dz,y0=-h-dz/recede
        line(c,'#31191c',3,x0,y0,x0,y0-11,x0+to-from,y0-11,x0+to-from,y0)
        line(c,'#ffb93b',1.7,x0,y0,x0,y0-11,x0+to-from,y0-11,x0+to-from,y0)
        line(c,'#ffefa0',.72,x0,y0-11,x0+to-from,y0-11)
      }
      if((from===27)!==frontFacing){
        line(c,'#251521',3,from+dir*5,-h-11-5/recede,from+dir*(d-4),-h-11-(d-4)/recede)
        line(c,'#ffbe39',1.6,from+dir*5,-h-11-5/recede,from+dir*(d-4),-h-11-(d-4)/recede)
      }
    }
    shoulder(c,bearing+dir*d/2,-h-d/(2*recede))
  })
}

export function prepareLocomotive(art) {
  return {nose:bake(art,1),work:bake(art,-1)}
}
