import { officerNames } from './brawl-duel.js'
import { fighterFrame } from './solo-art.js'
import { floor } from './sectors.js'
import { glow, rect, line } from './render.js'

const heights={
  captain:[50,45,44,37,40,41,53,34,45,37,33,17,35,46,41,55,48,49,51,39],
  instructor:[44,41,43,34,32,41,46,32,43,34,30,14,30,42,38,50,39,38,42,30]
}
const pivots={
  captain:[.54,.51,.48,.48,.59,.35,.52,.32,.48,.49,.52,.50,.48,.38,.5,.45,.5,.54,.44,.45],
  instructor:[.53,.52,.5,.50,.58,.40,.49,.36,.54,.51,.49,.50,.54,.47,.45,.5,.50,.40,.45,.44]
}
const tint=e=>e.kind==='instructor'?'#74efff':'#ffbb59'
const limit=u=>Math.max(0,Math.min(u,1))

export function officerPose(c,e,i,x,y,face,flash=false) {
  const key=i>=16?'officer-steps'+(i-(e.kind==='captain'?16:12)):
    e.kind==='captain'?'pier-captain'+i:i<8?'ice-instructor'+i:'instructor-recoil'+(i-8)
  c.save()
  c.translate(x,y)
  c.scale(face,1)
  fighterFrame(c,key,0,0,heights[e.kind][i],pivots[e.kind][i],flash)
  c.restore()
}

// Local weapon anchors for the planted foot, the raised hand and the tip.
// Their positions differ strongly between the overarm swing and low lunge.
const weapons={
  captain:{4:[-21,21],5:[33,28],6:[6,49],7:[36,5],16:[10,44],17:[8,45],18:[28,47]},
  instructor:{4:[-16,9],5:[25,38],7:[38,19],17:[27,20],18:[9,23]}
}

function markFloor(c,s,x,y,face,tone,u) {
  const tip=s.end
  const k=limit((u-.5)*2)
  c.save()
  c.translate(x,y)
  c.scale(face,1)
  const edge=(tip-x)*face
  const ground=s.move==='smash'
  c.fillStyle=ground?'#ff9e3740':'#2dd7ff39'
  c.beginPath()
  c.moveTo(0,-1)
  c.lineTo(edge-5,-2.7)
  c.lineTo(edge+1,-1)
  c.lineTo(edge-3,1)
  c.lineTo(0,.9)
  c.fill()
  line(c,'#151827',1.7,0,-1,edge,-1)
  line(c,tone,.72,0,-1,edge,-1)
  for(let j=0;j<3;j++){
    const v=edge*(u+j)/3
    line(c,'#fff5df',.95,v-3,-3,v,-1)
  }
  const focus=ground?edge-12:edge-5
  glow(c,tone,focus,-1,12,3,.4+k*.42)
  if(ground){
    c.beginPath()
    c.ellipse(focus,-1,13-k*6,3.4-k,0,0,Math.PI*2)
    c.strokeStyle=k>.75?'#fff':tone
    c.lineWidth=.9
    c.stroke()
  }else{
    line(c,tone,1.25,edge-3,-4,edge,-1)
    if(s.move==='thrust')line(c,'#edffff',1.25,edge-6,-5,edge-2,-1)
  }
  c.restore()
}

function flashWeapon(c,e,s,i,feet,face,tone,u){
  const [dx,h]=weapons[e.kind][i]
  const x=e.x+face*dx,y=feet-h
  const radius=3+Math.sin(Math.PI*u)*2
  glow(c,tone,x,y,12,11,.75)
  line(c,tone,.95,x-radius,y+radius*.4,x+radius,y-radius*.4)
  line(c,'#fff',1.1,x-1,y-radius,x+1,y+radius)
  line(c,'#fff',1.2,x-2,y,x+2,y)
  if(s.move==='thrust' && i===18){
    const end=x+face*21
    line(c,'#4ff8ff99',2,x,y,end,y)
    line(c,'#ecffff',.85,x,y,end,y)
    line(c,'#ecffff',.9,end-4*face,y-2,end,y)
  }
}

function traceStrike(c,e,s,feet,age,tone){
  const heavy=s.move==='smash'
  const length=(s.end-e.x)*e.face-(heavy?12:9)
  c.save()
  c.translate(e.x,feet)
  c.scale(e.face,1)
  const u=limit((age+.04)/.09)
  c.globalAlpha=limit(1-age/(heavy?.21:.14))
  c.beginPath()
  if(heavy){
    c.moveTo(9,-48)
    c.bezierCurveTo(36,-47,45,-20,length,-3)
    c.quadraticCurveTo(39,-24,9,-48)
  }else{
    const high=s.move==='cut'
    const y=high?-36:-20
    c.moveTo(6,-16)
    c.quadraticCurveTo(18,-24,length+2,y)
    c.quadraticCurveTo(17,-18,6,-16)
  }
  c.fillStyle=tone+'98'
  c.fill()
  c.strokeStyle=tone
  c.lineWidth=.84
  c.stroke()
  if(heavy && age>=0) {
    const r=10+u*18
    c.beginPath()
    c.ellipse(length,-1,r,r*.2,0,0,Math.PI*2)
    c.lineWidth=1
    c.strokeStyle='#ffd992'
    c.stroke()
  }
  c.restore()
}

export function drawOfficer(c,e,time) {
  const {x,y,face,swing:s}=e
  const feet=y+14
  const tone=tint(e)
  const down=time<e.downUntil
  let i=e.duelPose
  if(e.launch)i=e.launch.frame<11?9:10
  else if(time-e.hurtAt<.19&&!down)i=8
  if(e.blocking && !down){
    glow(c,'#62d3ff',x+face*9,feet-25,15,20,.44)
    c.beginPath()
    c.ellipse(x,feet-24,17,20,0,face===1?-1:Math.PI-1,face===1?1:Math.PI+1)
    c.strokeStyle=time-e.guardHit<.18?'#fff':'#6ddeff'
    c.lineWidth=1.1
    c.stroke()
  }
  if(s)markFloor(c,s,x,feet,face,tone,limit((time-s.at)/s.duration))
  officerPose(c,e,i,x,feet,face,e.hit>.025)
  if(s) {
    flashWeapon(c,e,s,i,feet,face,tone,limit((time-s.at)/s.duration))
    if(s.due-time<.04)traceStrike(c,e,s,feet,time-s.due,tone)
  }else if(e.stroke && time-e.struckAt<.21 && e.hurtAt<e.struckAt){
    traceStrike(c,e,e.stroke,feet,time-e.struckAt,tone)
  }
}

export function officerBar(c,d,t) {
  if(!d || d.phase==='won')return
  const {enemy:e,phase,at}=d
  const open=t<e.openedUntil && e.hurtAt<e.struckAt && phase==='fight'
  const fraction=phase==='enter'?limit((t-at)*1.7):e.hp/e.max
  const color=tint(e)
  c.save()
  rect(c,'#070f20ef',158,35,196,24)
  rect(c,'#252438',164,50,184,5)
  rect(c,color,164,50,184*fraction,5)
  for(let i=1;i<4;i++)rect(c,'#091529aa',164+i*46,50,.8,5)
  c.font='bold 10px "Microsoft YaHei", sans-serif'
  c.textAlign='left'
  c.fillStyle='#fff7ed'
  c.fillText(officerNames[e.kind],164,46)
  c.textAlign='right'
  c.fillStyle=open?'#9affce':color
  c.fillText(phase==='ko'?'K.O.':phase==='enter'?'单挑':open?'反击！':e.blocking?'架防':e.secondBlade?'还有一刀':e.swing?({smash:'重抡',jab:'平刺',cut:'斜斩',thrust:'反手突刺',reply:'挡反'})[e.swing.move]:'',348,46)
  c.restore()
}
