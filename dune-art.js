import { rect, line, glow, ramp } from './render.js'
import { deckY, groundY } from './dune-surface.js'
import { beaconFlashes } from './barrage.js'

const relics = {
  rib:[96,5,564,554], flag:[804,4,718,558], hull:[17,621,749,380], rock:[783,628,749,379]
}
const bluffs=[[44,62,668,372],[779,65,722,356],[2,568,717,389],[731,541,804,413]]
const cartons = [[45,500,419,204],[502,498,412,208],[916,518,487,187]]
// All distances in the plate are relative to the room. The same ship's
// funnel, pennant and anchor are visible again when the wreck is reached.
const ruins = {
  landfall:[['flag',115,93],['wreck',707,278],['anchor',929,64]],
  trench:[['rib',97,167],['anchor',338,71],['rib',659,206,-1],['flag',809,134]],
  sandRamp:[['hull',364,226]],
  scorched:[['rib',106,166],['rib',359,211,-1],['flag',743,154],['anchor',835,62]],
  pitchLocker:[['anchor',108,71],['rib',423,175,-1],['rib',810,213]],
  bellHatch:[['wreck',564,358],['hull',646,110]],
  chimePit:[['rib',88,159],['rib',476,186,-1]],
  spine:[['anchor',226,72],['flag',574,177],['rib',890,168,-1]],
  duneGate:[['hull',291,163],['flag',717,171]],
  boss:[['wreck',340,315]]
}

export function dunePlate(c,r,art) {
  const {ribs,salvage,ship}=art
  const surface=x=>groundY(r,x+r.x0)
  for(const [name,x,h,face=1] of ruins[r.id]) {
    c.save()
    c.translate(x,surface(x)+11)
    c.scale(face,1)
    if(name==='wreck') {
      const w=h*ship.width/ship.height
      // The painted steel has alpha 251–253. Seal it during the static bake
      // so sky cannot ghost through; open frames in the hull stay open.
      c.drawImage(ship,-w/2,-h,w,h)
      c.drawImage(ship,-w/2,-h,w,h)
    } else if(name==='anchor') {
      c.drawImage(salvage,1428,454,713,255,-1.4*h,-h,2.8*h,h)
    } else {
      const b=relics[name],w=b[2]*h/b[3]
      c.drawImage(ribs,...b,-w*.5,-h,w,h)
    }
    c.restore()
  }
  // The old salt trail runs between the stranded bow and the combat floor.
  if (r.id==='boss') c.drawImage(art.hillside,-8,137,315,115)
  // A light haze over the wrecks deepens towards the firing line. Platforms
  // and their landing edges are drawn afterwards, at full contrast.
  rect(c,ramp(c,0,0,0,251,'#34284900','#46375007','#48455b16','#2e2a432d'),0,0,r.width,288)
  for(const pit of r.pits) {
    const x=pit.x-r.x0
    rect(c,ramp(c,0,205,0,75,'#1b182600','#181425ba','#0a0b1c'),x,205,pit.w,85)
  }
  let n=r.index*3
  for (const s of r.platforms) {
    if(s.ground) continue
    const x=s.x-r.x0, w=s.w, y=s.y
    const suspended=r.pits.some(p=>s.x+w-12>p.x && s.x+12<p.x+p.w)
    const design=(n++ + Math.floor(x/153))%5
    if(suspended) {
      for (const px of [x+10,x+w-10]) {
        line(c,'#120e17',2.9,px,0,px,y+1)
        for (let k=0;k<y-6;k+=6) line(c,'#b78d62',.85,px-.6,k,px-.6,k+3)
        rect(c,'#281e26',px-2,y-7,5,9)
      }
      c.drawImage(salvage,14,274,2143,188,x-2,y-7,w+4,29)
    } else {
      const ground=Math.max(surface(x+2),surface(x+w*.5),surface(x+w-2))
      const h=ground-y+27
      if(design===4) {
        const span=w*1.27
        c.drawImage(ribs,...relics.rock,x-.25*w,y-6,span,h)
      } else {
        const margin=[0,0,.08,.05][design]*w
        const head=[5,9,5,10][design]
        c.drawImage(art.bluffs,...bluffs[design],x-margin,y-head,w+2*margin,h+head)
      }
    }
    line(c,'#492d23',3,x+1,y,x+w-1,y)
    line(c,'#ffe3a0',1.15,x+1,y-.54,x+w-1,y-.54)
    for(const px of [x+3,x+w-9]) rect(c,'#ffe89c',px,y-1.1,6,1.7)
  }
  for (const deck of r.platforms) if (deck.ground) bank(c,deck,r.x0,salvage)
}

function bank(c,s,base,salvage) {
  const x=s.x-base
  const top=i=>deckY(s,s.x+i)
  c.save()
  c.beginPath()
  c.moveTo(x,289)
  for(let i=0;i<=s.w;i++) c.lineTo(x+i,top(i)-1.5)
  c.lineTo(x+s.w,289)
  c.closePath()
  c.clip()
  rect(c,'#45282a',x,195,s.w,98)
  // Paint matching sections once when baking the plate, never resample a
  // texture along the contour during play.
  for(let i=0;i<s.w;i+=3) {
    const start=(i+Math.round(base))%672
    const y=top(i+1)
    c.drawImage(salvage,36+start*3,56,11,168,x+i,y-4,3.6,88)
  }
  rect(c,ramp(c,0,241,0,47,'#35152400','#5c23324d','#100f239c'),x,241,s.w,47)
  c.restore()
  c.beginPath()
  c.moveTo(x,top(0))
  for(let i=1;i<=s.w;i++) c.lineTo(x+i,top(i))
  c.strokeStyle='#ffcf78'
  c.lineWidth=2.1;c.stroke()
  c.strokeStyle='#fff1bd';c.lineWidth=.78;c.stroke()
  for (let i=4;i<s.w-5;i+=7) {
    const y=top(i)+2+Math.sin(3*i)
    line(c,i%2?'#ffe9b1a1':'#8f4f32a6',.63,x+i,y,x+i+4,y+top(i+4)-top(i))
  }
}

// The rear and front tyres sample the painted crest, independent of the
// lower collision floor. Pivots are halfway between the axles at ground level.
const riderPoses=[
  [38,7,696,486,405,482], [810,4,686,491,1155,482],
  [70,504,660,517,405,1009], [815,500,682,522,1153,1009]
]
const crest=[186,184,180,177,172,167,166,162,161,162,161,162,162,162,163]
function ridgeY(x) {
  const u=Math.max(0,x/15),i=Math.floor(u)
  if (i>=crest.length-1) return crest.at(-1)
  return crest[i]+(crest[i+1]-crest[i])*(u-i)
}

export function duneRescue(c,g,reduced) {
  const cleared=g.result==='win'
  const age=cleared?2:g.time-g.finale.startedAt
  const u=Math.min(age/.86,1)
  const x=163-222*(1-u)**1.65
  const rear=ridgeY(x-30),front=ridgeY(x+30)
  const y=(rear+front)/2
  const arriving=age<.59
  const raised=age>=beaconFlashes[0][0] && !cleared
  const pose=arriving?0:age<.82?1:raised?3:2
  const [sx,sy,w,h,axis,base]=riderPoses[pose]
  c.save()
  c.translate(g.bossRoom.x0,0)
  if (!reduced && age<1.25) {
    const stop=Math.min(1,(1.25-age)/.41)
    for(let i=0;i<31;i++) {
      const t=(age*2.6+i*.371)%1
      const px=x-30-t*(32+i*1.5)
      const py=ridgeY(px)-t*(1-t)*(12+i*(arriving?1:2.5))
      if (i%4===0) glow(c,'#ffc261',px,py,12+t*7,4+t*9,(1-t)*.54*stop)
      c.globalAlpha=(1-t)*stop
      rect(c,i%2?'#ffc861':'#fff2b7',px,py,1.2+t,.68)
      c.globalAlpha=1
    }
  }
  c.save()
  c.translate(x,y)
  c.rotate(Math.atan2(front-rear,60))
  glow(c,'#351a10',0,0,53,4,.88)
  for(const dx of [-30,30])glow(c,'#230e08',dx,-.5,15,2.4,.95)
  // A brief compression on the brakes, keeping both wheels on the sand.
  const dip=reduced?0:Math.sin(Math.max(0,Math.min(1,(age-.52)/.3))*Math.PI)
  c.scale(.151,.151-.006*dip)
  c.drawImage(g.image.extras.rider,sx,sy,w,h,sx-axis,sy-base,w,h)
  if (u<1 && !reduced) {
    // Three moving highlights on each rim keep the knobbly tyres readable.
    for(const hub of [-198,198]) {
      for(let i=0;i<3;i++){
        const a=x/14.7+i*2.094
        c.beginPath()
        c.arc(hub,-98,70,a,a+.6)
        c.strokeStyle='#fdd392ab'
        c.lineWidth=3
        c.stroke()
      }
    }
  }
  glow(c,'#ffdfa1',142,arriving?-284:-270,82,46,.64)
  c.restore()
  if (raised) {
    const lx=x+11,ly=y-62
    const pulse=beaconFlashes.some(([at,length])=>age>=at && age<at+length)
    const power=reduced ? .64:pulse?1:.24
    glow(c,'#ffea98',lx,ly,16,16,power)
    if (age>=beaconFlashes.at(-1)[0] && g.signaling) {
      for (const hero of g.party) {
        if (!hero.hp) continue
        const dx=hero.x-g.bossRoom.x0,dy=hero.y-18
        line(c,'#9dffe7ab',.85,lx,ly,dx,dy)
        glow(c,'#4affdc',dx,dy,13,13,.67)
      }
    }
  } else if (pose===2) glow(c,'#ffc454',x-10,y-43,11,11,.57)
  c.restore()
}

export function drawCover(c,room,art,t) {
  for(const box of room.covers) {
    const state=box.hp>2?0:box.hp?1:2
    const hit=t-box.hitAt
    const h=state===2?18:29
    const w=state===2?63:58
    const x=box.x+(hit<.13?Math.sin(hit*66)*1.4:0)
    glow(c,'#161124',x,box.y,30,6,.9)
    c.drawImage(art.salvage,...cartons[state],x-w/2,box.y+3-h,w,h)
    if (hit<.23) glow(c,'#ffc378',x,box.y-9,29,18,.61*(1-hit/.23))
    if (box.hp && box.hp<5 && hit<1) {
      rect(c,'#261f28',x-13,box.y-32,26,3)
      rect(c,'#ffbc40',x-12,box.y-31.4,box.hp*4.8,1.6)
    }
  }
}

export function sandTell(c,e,t,low) {
  const [start,end,height]=e.lane
  const x=Math.min(start,end),w=Math.abs(end-start)
  const y=248-height
  rect(c,ramp(c,0,y,0,height,'#ff724c00','#ff763323','#ff8d3294'),x,y,w,height)
  const dir=Math.sign(end-start)
  const advance=low?0:(t*72)%24
  for(let i=advance;i<w-10;i+=24) {
    const at=start+i*dir
    line(c,'#542b1a',2,at,237,at+6*dir,241,at,245)
    line(c,'#fff19b',1.17,at,236,at+6*dir,240,at,244)
  }
  line(c,'#ff9a45',1.4,x,247,x+w,247)
  for(let i=0;i<24;i++) {
    const f=(i*.713+(low?0:t*1.82))%1
    const dust=x+w*((i*.391+f*.031*dir+1)%1)
    rect(c,'#fdd580b0',dust,246-(1-f)*height*.76,1.6,1)
  }
}

export function sandWake(c,g,t) {
  for (const p of g.party) {
    if(!p.moving || !p.ground || !p.hp || p.y<205) continue
    for(let j=0;j<12;j++) {
      const q=(t*3.6+j*.786)%1
      const x=p.x-p.face*(6+(17+j)*q)
      c.fillStyle='rgba(254,205,127,'+(.68*(1-q))+')'
      c.fillRect(x,p.y-q*(12+j)+14*q*q,1.4+q,1)
    }
  }
}
