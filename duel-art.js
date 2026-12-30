import { runFighter, prepareRunners } from './footwork.js'
import { ringFrames, opponentPose, contactArt, paintClinch, brokenVisor } from './ring-craft.js'
import { duelScale } from './stride.js'
import { flurryCooldown } from './flurry.js'
import { atEntrance } from './challenges.js'
import { routeBuilding } from './entry-art.js'
import { fighterFrame, prepareAtlas, readArt } from './solo-art.js'
import { glow, line, rect, ramp, surface } from './render.js'
import { artifacts } from './artifacts.js'
import { drawSignature, fallen, prepareSix, drawSix, drawPursuit, drawThrow, techniqueFrame, techniquePose, drivePose, isTechnique, kneeLift } from './martial-art.js'

const ground=248
const clamp=(v,l,r)=>Math.max(l,Math.min(r,v))
const ease=x=>clamp(x,0,1)
const tau=2*Math.PI
const ice='#71ffef', gold='#ffc456', green='#9ef9bd'
const labels={lu:'陆骁',lin:'林汐',pilot:'秦望',staff:'秦望',anchor:'沈礁',mist:'凌霜'}
const tellColor={break:'#ff941f',throw:'#ff244b',white:'#c2e7ff',cyan:'#51f8ff',green}
const textFont=' "Microsoft YaHei", sans-serif'

export async function prepareDuel(info) {
  const sheets=['p4-act','p4-form','p4-'+info.skin,info.hero,
    'tech-'+info.hero,'aerial-strikes','flurry-'+info.hero,'toss-'+info.hero,'toss-rivals','chain-'+info.hero,'chain-rivals']
  if (info.hero==='lu') sheets.push('jab-lu','backfist-lu','combos-lu','wheel-lu','torrent-kick','torrent-lu','torrent-cross','torrent-rivals')
  if (info.skin==='anchor') sheets.push('p4-shen','anchor-press','anchor-open','breakfall')
  if (info.skin==='mist') sheets.push('mist-current')
  if (info.ending) sheets.push('skipper-palm','skipper-signal','breakfall')
  if (info.hero==='lin' || info.ending)
    sheets.push('spin-lin','spin-rivals','swallow-vault','swallow-strike','swallow-rivals','lin-counters','combos-lin','wheel-lin')
  if (info.ending) sheets.push('lin','chain-lin','tech-lin','flurry-lin','toss-lin','p4-staff','p4-lesson')
  const [scene,prize,coat]=await Promise.all([readArt('p4-'+info.art),readArt('artifact-'+info.artifact.toLowerCase()),
    info.ending ? readArt('pilot-change') : null,prepareRunners(),
    prepareSix(info.hero),info.ending && prepareSix('lin'), ...sheets.map(prepareAtlas)])
  const card=surface(96,96,3,c=>{
    c.imageSmoothingQuality='high'
    c.drawImage(prize,0,0,96,96)
  })
  // The honeycomb and its rim share one silhouette. Rasterise it with
  // the arena instead of tessellating 153 cells on the finishing hit.
  const shield=info.hero==='lu' ? surface(340,196,3,c=>{
    c.translate(170,104)
    bakeShield(c)
  }) : null
  return {scene,prize:card,coat,shield}
}

function words(c,text,x,y,size,color,align='center',slant=false) {
  c.font=(slant?'italic 900 ':'bold ')+size+'px'+textFont
  c.textAlign=align
  c.lineWidth=size>14?3.4:1.8
  c.strokeStyle='#080e22'
  c.strokeText(text,x,y)
  c.fillStyle=color
  c.fillText(text,x,y)
}

function ellipse(c,x,y,w,h,color,width=0) {
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,tau)
  if (width) {c.lineWidth=width;c.strokeStyle=color;c.stroke()}
  else {c.fillStyle=color;c.fill()}
}

function arena(c,d,scene,reduced) {
  const t=d.time
  c.drawImage(scene,-14,-8,540,304)
  rect(c,ramp(c,0,45,0,215,'#09152e30','#09182f44','#0309218c','#06132d26'),-14,-8,540,306)
  if (reduced) return
  const where=d.info.art
  if (where==='caisson') {
    for (const x of [15,495]) {
      glow(c,'#ee3627',x,101,39,60,0.54+0.22*Math.sin(t*3))
      glow(c,'#b13e23',x,244,41,8,0.45)
    }
    for (let i=1;i<=38;i++) {
      const u=(i*43+t*(11+i%4))%164
      const x=52+i*93%398+Math.sin(u*0.14+i)*2
      ellipse(c,x,188-u,0.64+i%3*0.36,0.8+i%3*0.42,'#aefaff80',0.35)
    }
  } else if (where==='weather') {
    glow(c,ice,447,116,73,39,0.47+0.16*Math.sin(t*6))
    for (let i=0;i<68;i++) {
      const u=(i*31+t*143)%133,x=129+(i*17)%259-u*0.063
      line(c,'#93eaff61',0.46,x,23+u,x-0.35,29+u)
    }
    for (const x of [0,512]) {
      const r=d.e.half?134:68
      for (let i=0;i<4;i++) glow(c,'#bab4ff',x+Math.cos(t+i*12)*24,195+i*12+Math.cos(t*2+i)*8,r,32+i*7,0.29)
    }
  } else {
    const beat=t%2.3
    if (beat<0.13 || beat>0.26 && beat<0.39 || beat>0.61 && beat<1.1) {
      glow(c,green,472,69,32,34,0.75)
      glow(c,'#fff09e',261,70,17,13,0.96)
      line(c,'#fff2a970',0.82,260,70,260+135*Math.sin(t),68)
    }
    glow(c,'#ffd464',133,108,97,54,0.24+Math.cos(t)*0.06)
    for (let i=0;i<16;i++) {
      const u=(i*1.13+t*0.85)%1
      const x=96+i*21+u*12,y=156+10*Math.sin(i)-Math.sin(u*Math.PI)*(i%4+4)
      line(c,'#e0ffffaa',0.65,x,y,x+1.2,y+0.5)
    }
  }
  for (let i=0;i<21;i++) {
    const x=(i*149)%507,y=230+i*9%22
    const w=4+Math.cos(i+t*3)*3
    line(c,'#c3f9ff59',0.48,x-w,y,x+w,y)
  }
}

// Atlas pose, screen height and hip anchor in a facing-right sprite.
const frames={
  ...ringFrames,
  lesson:[[98,.28],[119,.49],[129,.68],[97,.51],[92,.37],[98,.49]],
  lu:[[91,.55],[88,.39],[87,.43],[102,.47],[92,.36],[65,.41],[64,.41],[86,.46]],
  lin:[[89,.59],[87,.43],[87,.5],[96,.53],[91,.45],[65,.44],[64,.46],[86,.55]],
  anchor:[[105,.5],[103,.5],[98,.4],[94,.6],[82,.49],[104,.53],[77,.34],[83,.55],[101,.55],[99,.38],[104,.52],[88,.52]],
  mist:[[91,.55],[89,.49],[90,.41],[88,.43],[72,.57],[92,.48],[60,.38],[72,.47],[89,.57],[75,.41],[90,.55],[64,.52]],
  pilot:[[97,.54],[95,.53],[94,.46],[90,.47],[74,.55],[95,.54],[68,.47],[74,.47],[92,.56],[96,.42],[96,.57],[81,.54]],
  staff:[[96,.5],[94,.5],[92,.38],[112,.5],[68,.49],[95,.5],[72,.38],[71,.46],[111,.44],[95,.55],[93,.52],[94,.45]],
  act:[[93,.48],[92,.54],[69,.5],[96,.56],[91,.5],[91,.56],[72,.61],[89,.48],[99,.51],[90,.49],[93,.48],[91,.59]],
  form:[[69,.51],[74,.57],[63,.52],[91,.29],[68,.54],[72,.6],[65,.54],[90,.3],[90,.51],[87,.41],[100,.5],[63,.52]]
}
// Contact poses for I. A negative gap flips both bodies mid-vault. All
// artwork is drawn at its natural aspect ratio, with no painted speed trails.
const chainFrames={
  lu:[[87,.51],[78,.42],[84,.5],[84,.42],[91,.52],[92,.44],[80,.46],[92,.39],
      [73,.53],[104,.45],[91,.48],[82,.52],[75,.42],[70,.36],[79,.45],[87,.5]],
  lin:[[67,.5],[89,.50],[66,.34],[90,.57],[89,.33],[89,.39],[66,.53],[78,.30],
       [78,.5],[78,.49],[63,.39],[70,.56],[65,.37],[86,.55],[86,.4],[68,.49]]
}
const reactions={
  anchor:[0,84,101,55],shen:[3,84,101,55],mist:[6,72,85,49],
  pilot:[9,78,92,56],staff:[12,79,93,57]
}

function chainHero(c,skin,i,x,y,face) {
  const [height,pivot]=chainFrames[skin][i]
  c.save()
  c.translate(x,y)
  c.scale(face,1)
  fighterFrame(c,'chain-'+skin+i,0,0,height,pivot)
  c.restore()
}

function drawFinisher(c,d,{reaction,pose}) {
  const {p,e}=d
  const rival=e.skin==='anchor' && e.half?'shen':e.skin
  groundShadow(c,p.x,p.y)
  groundShadow(c,e.x,e.y)
  if (reaction===3) fallen(c,rival,3,e.x,ground-e.y-17,p.face,0,2.1,false)
  else {
    const sizes=reactions[rival]
    c.save()
    c.translate(e.x,ground-e.y)
    c.scale(p.face,1)
    fighterFrame(c,'chain-rivals'+(sizes[0]+reaction),0,0,sizes[reaction+1],reaction===1 ? .54 : .51)
    c.restore()
  }
  chainHero(c,p.skin,pose,p.x,ground-p.y,p.face)
}

function pose(c,skin,index,x,y,dir,flash=false,turn=0,stride=null) {
  if (skin==='chain-lu' || skin==='chain-lin') return chainHero(c,skin.slice(6),index,x,y,dir)
  if (isTechnique(skin)) {
    c.save()
    c.translate(x,y)
    c.scale(dir,1)
    techniqueFrame(c,skin,index,0,0,2.15,flash)
    c.restore()
    return
  }
  const [height,anchor]=frames[skin==='shen'?'anchor':skin][index]
  const key=skin==='lu' || skin==='lin' || Object.hasOwn(ringFrames,skin)?skin:'p4-'+skin
  c.save()
  c.translate(x,y)
  c.scale(dir,1)
  if (turn) {c.translate(0,-height*0.47);c.rotate(turn);c.translate(0,height*0.47)}
  if (stride!=null && index===0 && (skin==='lu' || skin==='lin')) runFighter(c,skin,stride,false,duelScale)
  else fighterFrame(c,key+index,0,0,height,anchor,flash,stride)
  c.restore()
}

const attacks={steel:2,cross:3,slide:6,anchor:2,reverse:3,grab:9,
  edge:2,slash:3,cut:6,dive:7,pierce:9,mist:3,
  old:2,palm:9,shoulder:3,mountain:9,toss:9,
  dot:2,echo:2,dash:2,staff:6,prism:6,columns:8}

function selectPose(f,d) {
  const {move:m,hero}=f
  const lin=f.skin==='lin',i=lin?4:0
  const skin=f.skin==='anchor' && f.half?'shen':f.skin
  if (f.down || !f.hp) {
    if (f.y>4 || !f.hp && d.age<18) return hero?['act',i+1]:[skin,10]
    return hero?['act',i+2]:[skin,11]
  }
  if (f.stun && f.jabRecoil) return [skin,0]
  if (f.stun && (f.hit || f.crack || f.stun>4)) return hero?['act',i+1]:[skin,10]
  if (m && hero) {
    if (m.forwardOpener && !lin) return [skin,drivePose(m.age,m.start,m.end)]
    const tech=techniquePose(skin,m.name,m.age,m.start,m.end,m.fromPalm)
    if (tech) return tech
    if (m.name==='step') return ['form',i+2]
    if (m.name==='super') {
      if (m.age>=m.end+5) return [skin,7]
      const charge=m.age<m.start, miss=m.age>=m.end
      const frame=lin ? (charge?0:miss?6:2) : (charge?0:miss?2:1)
      return ['chain-'+skin,frame]
    }
    if (m.age<m.start*0.7) return f.y?['form',i+1]:m.level==='low'||m.anti?['form',i]:[skin,7]
    if (m.age>m.end+5) return f.y?['form',i+1]:[skin,0]
    return [skin,({jab:1,hook:2,kick:4,air:6,sweep:5,rise:3})[m.name]]
  }
  if (m) {
    if (m.name==='step') return [skin,1]
    const pose=opponentPose(skin,m)
    if(pose)return pose
    if (m.name==='columns') return [skin,9]
    if (m.age<m.start*0.82) return [skin,m.aerial?7:m.level==='low'?4:
      skin==='staff'?3:m.name==='pierce'?8:m.name==='grab'||m.name==='toss'?5:8]
    if (m.age>m.end+6) return [skin,m.aerial?4:1]
    return [skin,attacks[m.name]]
  }
  if (f.y) return hero?['form',i+1]:[skin,7]
  if (f.low) return hero?['form',i]:[skin,4]
  if (f.guard) return [skin,hero?7:5]
  return [skin,0]
}

function groundShadow(c,x,y=0) {
  ellipse(c,x,248,42-y*0.18,5.3,'#05091c99')
  if (y<5) ellipse(c,x,248,31,3.2,'#070b16b0')
}

function arc(c,x,y,r,a,b,color,width) {
  c.beginPath();c.arc(x,y,r,a,b)
  c.lineWidth=width;c.strokeStyle=color;c.stroke()
}

function actor(c,f,d,reduced) {
  const m=f.move, y=ground-f.y, t=d.time
  let x=f.x
  if (m && m.forwardOpener) {
    // Shorten the visible step when the opponent is already within reach.
    const gap=(d.e.x-f.x)*f.face
    const weight=Math.min(1,m.age/m.start,(m.duration-m.age)/(m.duration-m.end))
    x-=f.face*clamp((f.skin==='lin'?69:65)-gap,0,18)*weight
  }
  if (m && m.fromPalm) x-=f.face*18*ease(1-m.age/m.start)
  if (f.launch && f.launch.frame>0) {
    groundShadow(c,x,f.y)
    const kind=f.skin==='anchor' && f.half?'shen':f.skin
    fallen(c,kind,2,x,y-36,f.launch.dx,(f.launch.frame-14)*.018,2.1,f.hit>3)
    return
  }
  if(f.thrown && f.down>3){
    groundShadow(c,x)
    pose(c,'breakfall',3,x,ground,f.face,f.hit>3)
    return
  }
  const [skin,index]=selectPose(f,d)
  const telegraph=m && (tellColor[m.level] || tellColor[m.tell])
  const flashing=telegraph && m.age<m.start
  const blink=m && m.age<m.blink
  const recoil=f.stun && f.jabRecoil ? -.14*ease((16-f.stun)/5)*ease(f.stun/10) : 0
  const turn=recoil
  if(!blink)groundShadow(c,x,f.y)
  const stride=!m && !f.down && !f.stun && !f.y && f.hp && !f.low && f.walk?f.stride:null
  const sway=(stride==null && !m && !f.down && f.hp && !f.stun && !f.y)?0.9*(1+Math.sin(t*5+x*0.05)):0
  if (flashing) {
    const pulse=0.62+0.25*Math.cos(m.age*0.82)
    glow(c,telegraph,x,y-47,79,72,pulse)
    ellipse(c,x,247,49,7,telegraph,1.3)
  }
  if(!f.hero)contactArt(c,f,reduced)

  const bright=m && m.name==='super'
  if (bright || f.safe) glow(c,f.color,x,y-49,68,65,bright ? .16 : .2)
  if (d.info.art!=='reef' && !f.y && !reduced && !blink) {
    c.save()
    c.globalAlpha=0.15
    c.translate(0,ground*1.55);c.scale(1,-0.55)
    pose(c,skin,index,x,y,f.face,false,recoil,stride)
    c.restore()
  }
  c.save()
  if (blink) c.globalAlpha=0.11
  if (f.safe && !bright && !reduced) c.globalAlpha*=.87+.09*Math.sin(t*35)
  // Align the transparent margins in the original punch frames with the new sheets.
  const settle=[0,1,2,7].includes(index) && stride==null ? (skin==='lin'?4:skin==='lu'?1.9:0) : 0
  const hop=m && m.name==='knee'?2.15*kneeLift(m.age,m.start,m.end):-settle
  pose(c,skin,index,x,y-sway-hop,f.face,f.hit>3,turn,stride)
  c.restore()
  c.save()
  c.translate(x,y);c.scale(f.face,1)
  if (f.guard || f.block || bright && f.skin==='lu' && m.age<m.start) {
    const h=f.low?35:50, tone=bright?gold:'#8edfff'
    const r=f.low?33:46
    glow(c,tone,r-3,-h,10,37,f.block ? .42 : .16)
    arc(c,-5,-h,r,-1.13,1.13,tone+'b5',f.block?1.9:1.14)
    if (f.braced) for (let n=0;n<f.braced;n++) line(c,'#ff9949',1.6,r-9,-h+n*10,r,-h+n*10+5,r-6,-h+n*10+9)
  }
  if (flashing) {
    const low=m.level==='low'
    const high=m.level==='throw'
    const radius=8+6*(1-m.age/m.start)
    c.translate(low?18:26,low?-12:-59)
    glow(c,telegraph,0,0,27,27,0.82)
    arc(c,0,0,radius,-1.57,tau*m.age/m.start-1.57,'#fff3df',1.1)
    if (high) {
      line(c,'#fff4c8',2.6,-4,-4,0,1,4,-4)
      line(c,'#fff4c8',2.6,-4,2,0,7,4,2)
    } else line(c,'#fff4d1',1.8,-5,0,5,0)
  }
  c.restore()
  if (d.phase==='fight' && f.hero && f.cd) {
    rect(c,'#0c1b30',x-14,251,28,2)
    rect(c,ice,x-14,251,28*(1-f.cd/72),2)
  }
}

// Keep the chest facing the incoming hands. The launch pose leads into the
// first contact, then each blow rocks the torso before the final fall.
function airRecoil(c,a,e,rival) {
  const [row,,height]=reactions[rival]
  const elapsed=a.release?a.frame-a.release.at:0
  const punch=ease(a.age/5)
  const sway=Math.sin(Math.PI*punch)
  const fall=ease(elapsed/5)
  c.save()
  c.translate(e.x+a.dx*(4*sway+6*fall),ground-e.y-height*.46)
  c.scale(a.dx,1)
  c.rotate(-.36+.24*sway+.69*fall)
  fighterFrame(c,'chain-rivals'+(row+1),0,height*.5,height,.54)
  c.restore()
}

function paired(c,d,reduced) {
  const {p,e,toss,signatureMove,flurry:s}=d
  const rival=e.skin==='anchor' && e.half?'shen':e.skin
  groundShadow(c,p.x,p.y)
  groundShadow(c,e.x,e.y)
  if (d.pursuit) {
    const a=d.pursuit
    const low=a.release && a.enemyLift<9
    if(a.handFlurry && a.count && (!a.release || a.age<5))airRecoil(c,a,e,rival)
    else {
      const pose=low?3:a.release || a.handFlurry?2:1
      fallen(c,rival,pose,e.x,ground-e.y-(low?17:39),a.dx,a.release?0:-.16,2.1,e.hit>2)
    }
    drawPursuit(c,a,p.skin,p.color,p.x,ground-p.y,2.1,reduced)
    return
  }
  if (signatureMove) {
    drawSignature(c,signatureMove,rival,ground,()=>{
      if(signatureMove.reply && e.move)return actor(c,e,d,reduced)
      pose(c,rival,signatureMove.blocked?5:0,e.x,ground,e.face)
      if (signatureMove.blocked) {
        c.save()
        c.translate(e.x,ground-48)
        c.scale(e.face,1)
        arc(c,0,0,37,-1.06,1.06,signatureMove.frame>=10?'#fff':'#86d9ff',1.32)
        c.restore()
      }
    },null,reduced)
    return
  }
  if (toss) {
    drawThrow(c,toss,rival,ground,p.color,e.hit>4,reduced)
    return
  }
  const recoil=s.count && (s.release || s.age<4.5)
  pose(c,rival,s.guarded?5:recoil?10:0,e.x,ground,e.face,e.hit>1,0,
    !recoil && !s.guarded ? (s.count%2+s.age/8)*.5 : null)
  if (s.guarded) {
    c.save()
    c.translate(e.x,ground-e.y-50)
    c.scale(e.face,1)
    arc(c,-1,0,41,-1.06,1.06,s.age<2?'#fff':'#7ecaff',s.age<2?1.85:1.1)
    c.restore()
  }
  drawSix(c,s,p.skin,p.color,p.x,ground-p.y,2.1,reduced)
}

function columns(c,d,reduced) {
  for (const r of d.rings) {
    const k=d.e.move.age-r.when
    if (k< -26 || k>9) continue
    const x=r.x
    const beat=d.rings.indexOf(r)
    if(!reduced && k>=-12 && k<7){
      // Cast along the floor from the end of the staff. The painted ring
      // still covers only the actual 26-pixel half-width.
      const tip=d.e.x+d.e.face*24
      const advance=ease((k+12)/12)
      const end=tip+(x-tip)*advance
      line(c,'#56ffba80',2,tip,247,end,247)
      glow(c,'#abffdc',end,245,10,7,.7)
    }
    if (k<0) {
      const size=beat===2?16:6
      rect(c,'#06253b',x-size/2-2,218,size+4,6)
      rect(c,green,x-size/2,220,size,2)
      glow(c,green,x,246,34,13,0.45)
      ellipse(c,x,247,26,5,green,1.2)
      ellipse(c,x,247,1-k,1-k*0.21,'#fffdd6',1)
      line(c,'#b0ffbf7a',0.85,x,244,x,225+k)
    } else {
      c.save()
      c.globalAlpha=ease((9-k)/4)
      rect(c,ramp(c,x-26,0,52,0,'#1aff7100','#66ffa980','#f4ffe9','#66ffa99a','#1aff7100'),x-26,0,52,248)
      ellipse(c,x,247,26,6,'#fbffd5',1.6)
      glow(c,green,x,241,48,28,0.93)
      c.restore()
    }
  }
}

// Keep the shield on the impact point as the fighters separate, even on K.O.
function slamShield(c,image,x,age,reduced) {
  const spread=reduced ? .72 : ease(.25+age/12)
  const r=59+58*spread
  const h=53+46*spread
  c.save()
  c.translate(x,ground)
  c.globalAlpha=(reduced ? .62 : 1)*(1-ease((age-5)/18))
  c.scale(r/117,h/99)
  c.drawImage(image,-170,-104,340,196)
  c.restore()
}

function bakeShield(c) {
  const r=117,h=99
  c.save()
  glow(c,'#ffad23',0,-5,r*1.4,h*.9,.85)
  ellipse(c,0,0,r+11,10,'#ff9e3299',3)
  ellipse(c,0,0,r+11,10,'#fff4af',1)
  c.beginPath()
  c.moveTo(-r,0)
  for(let i=1;i<=8;i++) {
    const a=i*Math.PI/8
    c.lineTo(-r*Math.cos(a),-h*Math.sin(a))
  }
  c.fillStyle=ramp(c,0,-h,0,h,'#ffd86270','#ffac1917','#ffdd633b')
  c.fill()
  c.lineJoin='round'
  for (const [width,color] of [[7,'#ff941a36'],[3,'#ffad29'],[1.2,'#ffffca']]) {
    c.strokeStyle=color
    c.lineWidth=width
    c.stroke()
  }
  for(let i=0;i<=8;i+=2) {
    const a=i*Math.PI/8
    glow(c,'#ffdd65',r*Math.cos(a),-h*Math.sin(a),13,10,.88)
  }
  c.clip()
  // Draw three shared edges per cell to keep the honeycomb evenly lit.
  c.beginPath()
  const half=9*Math.sqrt(3)/2
  for(let row=0;row<9;row++) {
    const y=-13.5*row
    for(let col=-8;col<=8;col++) {
      const cx=(col+(row%2)*.5)*2*half
      c.moveTo(cx-half,y+4.5)
      c.lineTo(cx-half,y-4.5)
      c.lineTo(cx,y-9)
      c.lineTo(cx+half,y-4.5)
    }
  }
  c.strokeStyle=ramp(c,0,-h,0,h,'#fff9b4bc','#ffd1524d','#fff395a8')
  c.lineWidth=.78
  c.stroke()
  c.restore()
}

function effects(c,d,reduced) {
  brokenVisor(c,d,reduced)
  for (const {x,y,color,power,age} of d.effects) {
    const k=age/23
    c.save()
    c.globalAlpha=.77*(1-k)
    glow(c,color,x,y,power*1.42,power*1.12,.35)
    for (let i=0;i<(reduced?3:8);i++) {
      const a=i*2.4, radius=power*(.33+k*(2+i%3))
      const rx=Math.cos(a)*radius, ry=Math.sin(a)*radius*.76
      const fall=21*k*k
      line(c,i%2?color:'#fffde7',1.12*(1-k),x+rx,y+ry+fall,x+rx*1.27,y+ry*1.27+fall)
    }
    c.restore()
  }
}

const changeFrames=[
  [62,14,294,422,.55],[456,14,312,422,.5],[873,14,327,422,.5],
  [1248,20,513,416,.34],[16,457,395,425,.41],[421,495,440,387,.41],
  [886,550,412,244,.5],[1397,454,218,425,.5]
]
function changePose(c,sheet,i,x,y,h,angle=0,dir=1) {
  const [sx,sy,sw,sh,pivot]=changeFrames[i]
  const w=h*sw/sh
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(dir,1)
  c.drawImage(sheet,sx,sy,sw,sh,-pivot*w,-h,w,h)
  c.restore()
}

function lampRack(c,d,sheet,reduced) {
  // The lamp post exists before the first round, and keeps the coat even on a
  // direct retry of round two. The throw never draws a second copy on the hook.
  const swapping=d.phase==='switch', beat=d.lineAge/60
  const later=d.round===2
  const hung=later || swapping && (d.lineIndex>1 || d.lineIndex===1 && beat>=1.31)
  const t=reduced?0:d.time
  const x=462
  rect(c,'#101929',x-4,139,8,103)
  rect(c,'#956341',x-2.5,139,4.5,101)
  rect(c,'#eab45a',x-2.5,139,1,94)
  for(const y of [140,150,219,231]) {
    rect(c,'#0b1221',x-6,y,12,5)
    rect(c,'#b27c44',x-5,y+1,10,2)
  }
  rect(c,'#171929',x-14,235,28,7)
  line(c,'#d39850',1,x-12,235,x+12,235)
  for (const dx of [-12,12]) {
    line(c,'#32191b',4,x,161,x+dx,157,x+dx,153)
    line(c,'#e5aa65',1.7,x,160,x+dx,156,x+dx,153)
  }
  if(hung) {
    const swing=later || d.lineIndex!==1 || reduced ? .02*Math.sin(t*2) :
      -.26*Math.sin((beat-1.31)*8)*Math.exp(-2.8*(beat-1.31))
    c.save()
    c.translate(461,151)
    c.rotate(swing)
    changePose(c,sheet,7,0,70,72)
    c.restore()
  }
  // The warm rack lamp stays on the pier. The green staff is lifted out.
  rect(c,'#261e22',x-7,122,14,18)
  rect(c,'#ffae44',x-5,124,10,13)
  rect(c,'#fff4b6',x-3,125,6,11)
  rect(c,'#222131',x-9,121,18,3)
  glow(c,'#ffbc55',x,131,29,38,.59+Math.sin(t*3.6)*.07)
  if (later || (swapping && (d.lineIndex>1 || d.lineIndex===1 && beat>=2.61))) return
  const grab=swapping && d.lineIndex===1?ease((beat-2.3)/.31):0
  c.save()
  c.translate(432-15*grab,240-14*grab)
  c.rotate(.10+.16*grab)
  signalCane(c)
  c.restore()
}

function signalCane(c) {
  line(c,'#18101c',4.2,0,0,0,-78)
  line(c,'#b77027',2.6,0,0,0,-78)
  line(c,'#ffe083',.75,-.7,0,-.7,-78)
  rect(c,'#28221d',-6,-94,12,18)
  rect(c,'#67e697',-4,-91,8,12)
  rect(c,'#e6ffcf',-2,-90,4,10)
  for(const y of [-94,-78,-73,-7]) rect(c,'#dc9d47',-5,y,10,2)
  glow(c,'#5dfda8',0,-85,19,21,.58)
}

function changeMaster(c,d,sheet) {
  const i=d.lineIndex,t=d.lineAge/60
  const start=d.finishPosition?d.finishPosition.ex:d.e.x
  const u=i?1:ease((t-1.05)/1.87)
  const lift=Math.sin(u*Math.PI)*15
  const x=start+(372-start)*u
  c.save()
  c.translate(0,-lift)
  groundShadow(c,x)
  if(i===0) {
    if(t<.23)pose(c,'skipper-palm',7,x,248,d.e.face)
    else if(t<1.05)changePose(c,sheet,0,x,248,96+1.4*Math.sin(12*t),0,d.e.face)
    else if(u<1)pose(c,'pilot',0,x,248,Math.sign(372-start)||1,false,0,Math.abs(x-start)/54)
    else changePose(c,sheet,t<3.06?1:2,x,248,97)
  } else if(i===1 && t<2.61) {
    const poseId=t<.41?2:t<.88?3:t<1.95?4:5
    changePose(c,sheet,poseId,x,248,poseId===5?88:97)
    if(t>=.88 && t<1.31) {
      const a=(t-.88)/.43
      changePose(c,sheet,6,432+29*a,209-24*Math.sin(a*Math.PI)-9*a,42+.6*a,a*1.23-.42)
    }
  } else {
    pose(c,'staff',i===1?8:i===2?9:t<.62?8:0,x,248,-1)
  }
  c.restore()
  return x
}

// The master stumbles on the side he was struck from. Use the very same
// marks during the conversation, leaving room for Lu to come back on foot.
function reunion(p,e){
  const dir=p.face
  const margin=x=>dir>0?x:512-x
  const lin=margin(clamp(margin(p.x)-32,162,244))
  const qin=margin(clamp(margin(e.x)+68,295,410))
  return {lin,qin,lu:lin-dir*102}
}

function theatre(c,d,coat) {
  const {info,p,e,phase,age,lineIndex:i,lineAge}=d
  const skin=e.skin==='anchor'?'shen':e.skin
  const beat=lineAge/60
  if(phase==='ko' && d.finishPosition){
    const g=d.finishPosition
    const k=ease((age-g.at)/Math.max(1,64-g.at))
    const u=k*k*(3-2*k)
    const x=g.p+(g.px-g.p)*u
    const z=g.e+(g.ex-g.e)*ease(k*3)
    groundShadow(c,x)
    groundShadow(c,z)
    pose(c,skin,11,z,248,-g.dir)
    pose(c,p.skin,0,x,248,g.dir,false,0,k===1?null:-Math.abs(g.p-x)/58)
    return [x,z]
  }
  if (phase==='intro' || phase==='outro' || phase==='prize' || phase==='result') {
    const after=phase!=='intro'
    const leader=after && info.ending
    const back=after && !leader && d.finishPosition
    const dir=back?back.dir:leader?p.face:1
    const group=leader && reunion(p,e)
    const x=back?back.px:leader?group.lin:133, y=back?back.ex:leader?group.qin:382
    const hum=0.85*(Math.sin(d.time*4)+1)
    groundShadow(c,x)
    groundShadow(c,y)
    const arrival=phase==='outro' && i===5?ease(beat/.86):1
    const tx=leader?group.lu-(1-arrival)*dir*235:81
    if (leader && (i>=5 || phase!=='outro')) {
      groundShadow(c,tx)
      if(arrival<1)pose(c,'lu',0,tx,248,dir,false,0,arrival*235/58)
      else pose(c,'act',3,tx,248,dir)
    }
    if (leader && i===2) pose(c,'act',7,x,248,dir)
    else if (info.ending && !after && i===2) pose(c,'act',3,x,248,1)
    else if (!after && i===d.script.intro.length-1 && !info.ending)
      pose(c,'form',p.skin==='lu'?8:6,x,248,1)
    else pose(c,p.skin,0,x,248-hum,dir)
    const down=after && (leader?i<6:i===0)
    const point=info.ending && !after && i===1
    const enemy=after?skin:e.skin
    if (leader) pose(c,'lesson',i<2?4:5,y,248-hum,-dir)
    else pose(c,enemy,down?11:point?9:0,y,248-hum,-dir)
    if (after && info.id==='duel1') {
      const u=d.time%2
      if (u<0.14 || u>0.3 && u<0.44 || u>0.7 && u<1.25) glow(c,gold,x+17*dir,200,19,19,0.91)
    }
    if (info.ending && phase==='intro' && i===3) glow(c,green,y,192,63,63,0.42)
    return [leader && d.line && d.line[0]==='陆骁'?tx:x,y]
  }
  if (phase==='switch') {
    const intro=i<2
    const k=i===2?ease(beat/.58):i===3?1:0
    const u=i===2?ease((beat-.84)/.66):i===3?1:0
    const from=d.finishPosition?d.finishPosition.px:p.x
    const retreat=i?1:ease((beat-.33)/1.74)
    const a=from+(154-from)*retreat-87*u,b=34+63*k+63*u
    const masterX=changeMaster(c,d,coat)
    if(!u || u===1)groundShadow(c,a)
    if(!retreat)pose(c,'lu',0,a,248,p.face)
    else if(retreat<1)pose(c,'lu',0,a,248,Math.sign(154-from)||1,false,0,Math.abs(a-from)/58)
    else if (intro) pose(c,'act',3,a,248,1)
    else {
      groundShadow(c,b)
      if (u===1) {
        pose(c,'act',3,a,248,1)
        pose(c,'lin',0,b,248,1)
      } else if (u>0) {
        c.save()
        c.translate(0,-14*Math.sin(u*Math.PI))
        groundShadow(c,a)
        pose(c,'lu',0,a,248,-1,false,0,1.32*u)
        c.restore()
        pose(c,'lin',0,b,248,1,false,0,1.1*u)
      } else {
        pose(c,'act',10,a,248,-1)
        if (k<.67) pose(c,'lin',0,b,248,1,false,0,k)
        else pose(c,'act',11,b,248-7*Math.sin(k*Math.PI),1)
        if (k>.94) glow(c,gold,120,162,15,15,.88*ease((.84-beat)*5))
      }
    }
    return [i>=2?b:a,masterX]
  }
  if (phase==='ko' && e.skin==='staff' && !e.hp) {
    const k=ease((age-3)/21)
    const group=reunion(p,e)
    const x=e.x+(group.qin-e.x)*(1-(1-k)*(1-k))
    const retreat=ease((age-31)/35)
    const tx=p.x+(group.lin-p.x)*retreat
    const y=248-p.y*(1-k*k)
    groundShadow(c,tx,p.y*(1-k))
    groundShadow(c,x)
    if (k<0.61) pose(c,'staff',10,x,248,e.face,e.hit>4)
    else pose(c,'lesson',4,x,248,-e.face)
    if (k<0.35) pose(c,'lin',6,p.x,y,p.face)
    else if (age<31) pose(c,'act',6,p.x,y,p.face)
    else pose(c,'lin',0,tx,248,p.face,false,0,retreat===1?null:(tx-p.x)*p.face/58)
    return [tx,x]
  }
  if (phase==='catch' || phase==='trick') {
    groundShadow(c,p.x,p.y);groundShadow(c,e.x)
    if(phase==='catch' || age<31){
      // Plant the staff while Qin has both hands free for the throw.
      // The lamp stays at his rear foot until he retrieves it.
      c.save()
      const pull=phase==='trick'?ease((age-24)/7):0
      c.translate(e.x-e.face*28*(1-pull),202-7*Math.sin(Math.PI*pull))
      c.rotate(e.face*(Math.PI*pull-(1-pull)*.12))
      c.translate(0,46)
      signalCane(c)
      c.restore()
    }
    if (phase==='catch') {
      pose(c,'lin',age<8?4:1,p.x,248,p.face)
      pose(c,'staff',5,e.x,248,e.face)
      glow(c,green,e.x,185,55,53,0.75)
    } else {
      if (age<31) {
        const frame=age<10?0:age<21?1:2
        pose(c,'lesson',frame,e.x,248,e.face)
        return [p.x,e.x]
      }
      if (age<40) {
        // Continue from the composite over-shoulder pose, whose hands are
        // only twenty pixels above the floor when the two sprites separate.
        const t=ease((age-31)/9)
        const dir=d.catchStart.dir
        pose(c,'breakfall',6,p.x,220+7*t+15*t*t,dir,false,-.73*t)
      }
      else if (age<53) pose(c,'breakfall',7,p.x,248,d.catchStart.dir)
      else if (age<66) pose(c,'act',6,p.x,248,p.face)
      else if (age<161) pose(c,'act',9,p.x,248,p.face)
      else {
        pose(c,'lin',6,p.x,248-p.y,p.face)
        glow(c,ice,p.x+45*p.face,221-p.y,15,12,.27)
      }
      if (age<138) pose(c,'staff',age<58?9:0,e.x,248,e.face)
      else {
        pose(c,'lesson',3,e.x,248,e.face)
        words(c,'?',e.x,128,28,gold,'center',true)
      }
    }
    return [p.x,e.x]
  }
}

function dialogue(c,d,coords) {
  const cue=d.line
  if (!cue || d.radioCall) return
  const [name,text]=cue
  const player=['陆骁','林汐'].includes(name)
  const tone=player?name==='陆骁'?gold:ice:d.info.color
  const x=coords?coords[Number(!player)]:d.e.x-d.camera
  const mid=d.phase==='fight'
  const chars=Array.from(text)
  const width=mid?232:221
  const left=clamp(x-width/2,10,502-width)
  const y=mid?48:64
  c.font='bold 9.3px'+textFont
  const lines=[text]
  if (c.measureText(text).width>width-20) {
    const middle=Math.ceil(chars.length/2)
    let split=middle
    for (let delta=0;delta<=5;delta++) {
      const at=[middle+delta,middle-delta].find(k=>'，。！、？'.includes(chars[k-1]) &&
        k>0 && k<chars.length && Math.max(k,chars.length-k)*9.3<=width-19)
      if (at) {split=at;break}
    }
    while ('，。！？、」…'.includes(chars[split])) split++
    lines[0]=chars.slice(0,split).join('')
    lines.push(chars.slice(split).join(''))
  }
  const h=22+lines.length*13
  rect(c,'#060f24f2',left,y,width,h)
  rect(c,tone,left,y,2,h)
  rect(c,tone,left,y,width,0.7)
  const tail=clamp(x,left+9,left+width-9)
  c.fillStyle=tone
  c.beginPath();c.moveTo(tail-5,y+h);c.lineTo(tail,y+h+5);c.lineTo(tail+5,y+h);c.fill()
  words(c,name,left+9,y+12,9,tone,'left')
  for (let i=0;i<lines.length;i++) words(c,lines[i],left+9,y+25+13*i,9.3,'#fff4e4','left')
}

function gauge(c,f,name,reduced,t) {
  const right=!f.hero
  const color=f.color
  const x=right?468:20, direction=right?-1:1
  const full=f.charge===100
  const align=right?'right':'left'
  c.save()
  c.translate(x,0);c.scale(direction,1)
  rect(c,'#091426',-4,9,195,33)
  rect(c,'#ccd4cd',-1,13,189,12)
  rect(c,'#451926',0,14,187,10)
  rect(c,'#c2434d',0,14,187*f.red/f.max,10)
  rect(c,ramp(c,0,14,0,10,'#ffffdd',color,color),0,14,187*f.hp/f.max,10)
  for (let i=1;i<10;i++) rect(c,'#0710247a',18.7*i,14,0.61,10)
  rect(c,'#071426ee',-3,262,194,16)
  rect(c,'#2f4255',0,265,187,10)
  if (full) glow(c,color,93,270,145,19,reduced?0.45:0.5+0.2*Math.sin(t*15))
  rect(c,color,0,265,187*f.charge/100,10)
  for(let i=1;i<10;i++) rect(c,'#121c34a6',i*18.7,265,1,10)
  c.restore()
  words(c,name,x,37,9.8,color,align)
  const end=x+direction*185
  words(c,Math.ceil(f.hp)+' / '+f.max,end,37,8.7,'#fffbda',right?'left':'right')
  words(c,full?right?'反击步就绪':'I  必杀就绪':'气  '+f.charge,x+direction*94,273.4,9,'white')
}

function hud(c,d,reduced) {
  const {p,e,phase,age,info}=d
  gauge(c,p,labels[p.skin],reduced,d.time)
  gauge(c,e,info.name,reduced,d.time)
  words(c,'R'+d.round,245,28,17,'#ffd674','center',true)
  words(c,info.venue,245,39,8.3,'#fff3cd')
  if (phase==='fight') {
    const dash=p.cd?'L  '+(p.cd/60).toFixed(1):'L  闪避'
    words(c,dash,245,274,9.2,p.cd?'#e0dece':ice)
    const hitY=d.finisher || d.signatureMove?78:d.flurry?62:d.toss?81:d.halfLine?117:87
    if (p.comboTime && p.combo>=2) words(c,p.combo+' HITS!',28,hitY,15.5,gold,'left',true)
    if (e.comboTime && e.combo>=2) words(c,e.combo+' HITS!',483,hitY,15.5,'#ffb891','right',true)
    if (d.flurryWait && (!d.halfLine || d.toss || d.signatureMove)) {
      rect(c,'#091326de',16,45,105,14)
      words(c,'六连 / 空追   '+Math.ceil(d.flurryWait/60)+' 秒',68,55,8.6,p.color)
      rect(c,p.color,17,59,103*(1-d.flurryWait/(flurryCooldown*60)),1)
    }
  }
  const ready=phase==='ready'||phase==='fight' && age<20 && !d.signatureMove
  const ko=phase==='ko'
  if (ready || ko || phase==='fight' && d.bannerTime) {
    const title=ko?'K.O.!':ready?phase==='ready'?'ROUND '+d.round:'FIGHT!':d.bannerText
    const y=ready || ko?126:d.paired?66:d.halfLine?129:85
    const tone=ko?'#ff9a56':ready?'#ffdd6c':d.bannerColor
    const w=ko?76:ready?106:93
    rect(c,ramp(c,256-w,0,w*2,0,'#0a152400','#0c1029c9','#0c1029c9','#0a152400'),256-w,y-25,w*2,33)
    words(c,title,256,y,ko?32:ready?25:16,tone,'center',true)
  }
  if (d.canAdvanceLine)
    words(c,'J / K  下一句       Enter  跳过对白',256,141,8.6,'#fffae9')
}

export function paintDuel(c,d,assets,reduced) {
  c.save()
  c.imageSmoothingEnabled=true
  c.lineJoin='round'
  const scene=['intro','switch','outro','prize','result'].includes(d.phase)
  c.save()
  if (!scene) c.translate(-d.camera,0)
  if (!reduced && (d.finisher || d.signatureMove && !d.signatureMove.blocked)) {
    const anim=d.finisher || d.signatureMove
    const end=d.finisher?anim.keys.at(-1).at:anim.end
    const push=d.finisher ? .13 : anim.lin ? .085 : .23
    const zoom=1+push*ease(Math.min(anim.frame/12,(end-anim.frame)/14))
    const x=(d.p.x+d.e.x)/2
    c.translate(x,ground)
    c.scale(zoom,zoom)
    c.translate(-x,-ground)
  }
  if (!reduced && d.shake>.1) {
    const strength=d.finisher || d.signatureMove?Math.min(2.6,d.shake):d.shake
    c.translate(Math.sin(d.time*187)*strength,Math.cos(d.time*211)*strength*.48)
  }
  arena(c,d,assets.scene,reduced)
  if (assets.coat) lampRack(c,d,assets.coat,reduced)
  const coords=theatre(c,d,assets.coat)
  if (!coords) {
    columns(c,d,reduced)
    const slam=d.effects.find(fx=>fx.slamFrame)
    if (slam) slamShield(c,assets.shield,slam.x,slam.age,reduced)
    if (d.finisher) drawFinisher(c,d,d.finisher.keys[d.finisher.index])
    else if (slam && d.phase==='ko' && d.age<18) drawFinisher(c,d,slam.slamFrame)
    else if (d.clinch) paintClinch(c,d,pose,groundShadow)
    else if (d.paired) paired(c,d,reduced)
    else if (d.p.move || !d.e.move) {actor(c,d.e,d,reduced);actor(c,d.p,d,reduced)}
    else {actor(c,d.p,d,reduced);actor(c,d.e,d,reduced)}
  }
  effects(c,d,reduced)
  c.restore()
  hud(c,d,reduced)
  dialogue(c,d,coords)
  if (d.phase==='prize') {
    const k=ease(d.age/26)
    const w=96*k
    rect(c,'#071327bc',0,0,512,288)
    glow(c,gold,256,131,120,116,0.68)
    c.drawImage(assets.prize,256-w/2,130-w/2,w,w)
    words(c,'战地证物   ·   '+d.info.artifact,256,71,11,gold)
    words(c,artifacts[d.info.artifact].name,256,205,15,'#fff5cd')
  }
  c.restore()
}

export function drawEntrance(c,g) {
  const r=g.sideRoute
  if (g.room.id!==r.room || g.gate) return
  const x=g.room.x0+r.x,y=r.y
  const lit=atEntrance(g)
  const color=r.color
  routeBuilding(c,g.stageId,x,y,color)
  if (lit) glow(c,color,x,y-24,36,36,.32)
  if (lit) {
    rect(c,'#091528e8',x-49,y-94,98,17)
    words(c,'W + E   '+r.venue,x,y-82,9,color)
  }
}

// Shared arena painting and calibrated sprite pivots. The independent
// matches have their own rules and never enter the story director.
export { arena as ringScene, pose as ringPose, selectPose as ringFrame, chainHero }
