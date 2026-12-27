import { rect,line,ramp,glow } from './render.js'
import { fighterFrame } from './solo-art.js'
import { ease,mix,poly,oval,admiral,lamp,flash,deck,frame } from './story-stage.js'

// The stern hits the quay. The escort waits on the pier until the ramp
// spans it and pulls Lin inside before the shutters slide.
const boarding=[
  [16,60,520,368],[603,59,533,369],[1200,56,525,372],
  [67,493,435,367],[679,496,339,368],[1222,496,456,369]
]

function beam(c,x,y,length,slope,depth){
  c.save()
  c.translate(x,y)
  c.rotate(slope)
  const h=depth/2
  rect(c,'#1b1624',0,-h,length,depth)
  rect(c,'#814237',1,-h+2,length-2,depth-4)
  for(let j=1;j<length-12;j+=14){
    line(c,'#321d2b',3,j,-h+1,j+7,h-1,j+14,-h+1)
    line(c,'#c67747',.9,j,-h+1,j+7,h-1)
    oval(c,'#ac8067',j+7,h-1,1,1)
  }
  rect(c,'#d4925b',1,-h,length-2,1.8)
  rect(c,'#4e2a32',1,h-2.8,length-2,1)
  c.restore()
}

function shelter(c,t,low){
  // One hinge survives on the hoist. Its free end strikes the deck on
  // the slam cue, then rebounds against the snapped safety rail.
  const a=ease(t,.18,.59)
  const rebound=low?0:.06*Math.sin(Math.PI*ease(t,.59,.78))
  beam(c,7,190,130,-Math.PI/2,13)
  beam(c,-36,60,62,0,14)
  line(c,'#362133',3,9,61,64,-2)
  line(c,'#ab785c',.8,10,62,65,-2)
  beam(c,11,60,211,.046+.59*a-rebound,16)
  oval(c,'#160f24',12,60,7,7)
  oval(c,'#e7a667',12,60,4,4)
  oval(c,'#5d3631',12,60,2,2)
}

// A close foreground layer, in the same shot as the wharf. The travelling
// break begins in a pane and follows the pan until the rack leaves view.
export function watchGlass(c,t,low) {
  if(t>.89)return
  const pan=low?Number(t>.27):ease(t,.14,.56)
  const u=Math.max(0,t-.025)
  if(pan<1) {
    c.save()
    c.translate(-364*pan,0)
    const pane=ramp(c,22,20,205,169,'#afe7f498','#5cd9fe39','#1d546e66')
    poly(c,pane,-10,-4,345,-4,285,291,-10,291)
    line(c,'#f0fffe33',18,183,0,34,245)
    line(c,'#bcf4ff43',3,197,0,44,252)
    for(const x of [38,185,342]){
      const dx=x>200?-58:-28
      line(c,'#1c1726',11,x,-3,x+dx,293)
      line(c,'#783d33',7.7,x,-3,x+dx,293)
      line(c,'#ffa746',1.8,x-3,0,x+dx-3,293)
      for(let j=1;j<6;j++)oval(c,'#efad6b',x+dx*j/6,48.5*j,1.64,1.64)
    }
    line(c,'#182137',15,-2,191,304,168)
    line(c,'#965339',9,-2,190,304,167)
    line(c,'#ffc361',2,-2,186,304,163)
    for(let j=0;j<12;j++){
      const x=4+Math.sin(t)*2
      rect(c,ramp(c,0,15+j*13,0,13,'#664126','#fbc251','#fe8524','#8a402e'),-4,15+j*13,55+x,12)
      glow(c,'#ffe858',31,17+j*13,45,14,Math.max(0,.7-4*t))
    }
    if(t>=.025) {
      for(let j=0;j<16;j++){
        const a=2.4*j,span=(50+j%4*10)*ease(u,0,.052)
        const x=span*Math.cos(a),y=span*Math.sin(a)
        line(c,'#eeffffaf',1.04,139,48,139+x*.5,48+y*.5,139+x*.54-y*.09,48+y*.54+x*.09,139+x,48+y)
      }
      if(!low)glow(c,'#fff1d3',139,48,141,138,1-ease(u,.01,.17))
    }
    c.restore()
  }
  if(low || u===0)return
  for(let i=0;i<36;i++){
    const speed=55+i*5.2
    const x=139+speed*u*Math.sin(i*42)-95*pan
    const y=48+speed*u*Math.cos(i*7.166)+270*u*u
    if(y<0 || x<0)continue
    c.save()
    c.globalAlpha=1-ease(u,.41,.84)
    c.translate(x,y)
    c.rotate(i+7*u)
    poly(c,i%3?'#dffbffbd':'#ffca65ba',-4,-1,1,-6,3,1,-2,3)
    line(c,'#ffffffbc',.75,-4,-1,1,-6)
    c.restore()
  }
}

function fence(c,from,to,y) {
  for(let x=from;x<=to;x+=30){
    rect(c,'#17182d',x-2,y-29,5,29)
    rect(c,'#c2672a',x-1,y-28,2.5,26)
    rect(c,'#ffb755',x-1,y-27,.85,25)
    rect(c,'#172039',x-5,y-3,10,4)
    rect(c,'#737790',x-4,y-3,8,.9)
  }
  for(const z of [y-27,y-13]){
    line(c,'#2d1725',4.5,from-2,z,to+3,z)
    line(c,'#c76222',2.5,from-2,z,to+3,z)
    line(c,'#ffd16f',.85,from-2,z-1,to+3,z-1)
  }
}
function breakRail(c,t,low){
  fence(c,-12,168,186)
  // The near half bends around the last sound post. The other half is
  // ripped out of its shoes and falls past the end of the pier.
  const k=ease(t,.48,.72)
  c.save()
  c.translate(185,187)
  c.rotate(-1.32*k)
  c.scale(1-.49*k,1)
  fence(c,0,30,0)
  c.restore()
  const f=t-.48
  if(f<.51){
    const u=Math.max(f,0)
    c.save()
    c.translate(264+u*122,187+376*u*u-104*u)
    c.rotate(3.9*u)
    fence(c,-41,23,0)
    c.restore()
  }
  if(low || f<0 || f>.68)return
  if(f>.34){
    const s=f-.34
    for(let i=0;i<13;i++){
      const x=310+(i-6)*(1.1+11*s),y=201-s*(32+i*7%64)+263*s*s
      if(y<205)line(c,'#a3d5ffca',1.45,x,y,x+1,y+2.6)
    }
  }
  glow(c,'#ff5c28',258,169,93,48,.93*(1-ease(f,0,.24)))
  for(let j=0;j<35;j++){
    const dx=(j*79%223)-112,dy=(j*23%153)+50
    const x=263+dx*f, y=177-dy*f+342*f*f
    if(y<195)line(c,j%2?'#ffd272':'#fffdf9',1.2,x,y,x-dx*.046,y+(dy-684*f)*.046)
  }
}

// Position of the sill is shared by the sliding doors, the gangway
// and the escort. A fixed door image cannot carry a moving gangway.
function hatch(c,art,open){
  const edge=ramp(c,0,-61,0,62,'#ad8382','#5b485a','#31273f','#575161')
  poly(c,'#120f22',-61,-53,-52,-64,51,-64,61,-53,61,6,-61,6)
  poly(c,edge,-59,-52,-51,-62,50,-62,59,-52,59,4,-59,4)
  rect(c,'#210e1f',-54,-57,108,59)
  if(open>0){
    c.drawImage(art.port,185,229,151,65,-53,-56,106,56)
    glow(c,'#ff2a10',0,-19,53,36,.4)
  }
  const reveal=open*52
  if(reveal<52)for(const s of [-1,1]){
    c.save()
    c.beginPath()
    c.rect(-53,-56,106,56)
    c.clip()
    c.translate(s*reveal,0)
    const side=s===1
    c.drawImage(art.port,side?889:792,220,97,74,side?0:-53,-56,53,56)
    line(c,'#1c1328',1.8,0,-56,0,1)
    line(c,'#bb8765',.88,s,-55,s,-1)
    c.restore()
  }
  for(const s of [-1,1]){
    rect(c,'#221c28',s*56-1.7,-48,3.5,40)
    rect(c,'#ff6249',s*56-1,-47,2,30)
    glow(c,'#ff3a12',s*56,-33,9,32,.5)
    for(const y of [-52,-4])oval(c,'#edbd87',s*56,y,1.1,1.1)
    rect(c,'#f12d0a',s*29-10,-61,20,2.4)
    rect(c,'#ffd197',s*29-9,-60,18,1)
  }
  line(c,'#1b1829',4,-55,1,55,1)
  line(c,'#c07b6d',1.15,-55,.2,55,.2)
}

function rampOut(c,sill,extended){
  if(extended===0)return
  const l=sill-50,r=sill+50
  const dx=extended*84,dy=extended*23
  poly(c,'#141526',l,172,r,172,r-dx,177+dy,l-dx,177+dy)
  poly(c,ramp(c,0,172,0,dy,'#3d2d40','#926065','#534959'),l,172,r,172,r-dx,172+dy,l-dx,172+dy)
  for(let j=1;j<=7*extended;j++){
    const y=172+j*23/7
    line(c,'#362337',1.3,l-j*12,y,r-j*12,y)
    line(c,'#d7a779',.7,l-j*12,y-.8,r-j*12,y-.8)
  }
  for(const x of [l+3,r-3]){
    line(c,'#161327',4.5,x,172,x-dx,172+dy)
    line(c,'#ffbd51',2,x,172,x-dx,172+dy)
    for(let j=0;j<6*extended;j++)line(c,'#fffee6',1.4,x-j*14,172+j*23/6,x-j*14-5,173.36+j*23/6)
  }
  line(c,'#ffab51',1.1,l-dx,172+dy,r-dx,172+dy)
}
function blockPursuit(c,t) {
  for(const staff of [true,false]){
    const walk=staff?ease(t,.6,1.38):ease(t,.28,1.24)
    const x=staff?mix(218,170,walk):mix(173,131,walk)
    const y=staff?196:199
    const stride=walk>0&&walk<1 ? walk*1.32%1 : null
    c.save()
    c.translate(x,y)
    oval(c,'#20172dad',0,-.75,23,3)
    c.scale(-1,1)
    if(staff)fighterFrame(c,'staff0',0,0,63,.39,false,stride)
    else fighterFrame(c,'crew0',0,0,61,.5,false,stride)
    c.restore()
  }
}

export function assault(c,art,i,t,time,low) {
  const age=i===4?t:4
  const arrival=ease(age,.02,.7)
  const away=i===8?ease(t,.42,3.15):i===9?1:0
  const x=212+319*(1-arrival)+away*365
  const open=ease(age,.51,.83)*(i===8?1-ease(t,.17,.45):i===9?0:1)
  const bridge=ease(age,.65,.89)*(i===8?1-ease(t,0,.22):i===9?0:1)
  const sill=x+122
  if(x<514) {
    const drift=.51*Math.sin(time*2)*(1-bridge)
    c.save()
    c.translate(0,drift)
    glow(c,'#00dcff',x+6,153,45,25,.53)
    oval(c,'#06132dcd',x+163,190,163,4)
    for(let j=0;j<9;j++) {
      const phase=time*2.1+j
      const cx=x+30+(j*49%260)+12*Math.sin(phase)
      rect(c,j%3?'#88caff9f':'#fbc18c92',cx,190+j*1.5,21+.17*j*j,.65)
    }
    c.drawImage(art.port,629,66,599,255,x,48.3,331,140.9)
    c.save()
    c.translate(sill,172)
    hatch(c,art,open)
    c.restore()
    // The admiral stands on a walkway bolted above the side door.
    const stop=x+198
    rect(c,'#1c1524',stop-20,107,42,6)
    rect(c,'#68444c',stop-19,108,40,2)
    rect(c,'#fdc381',stop-19,107,40,1)
    for(let j=0;j<5;j++)rect(c,'#eb8252',stop-17+j*8,111,3,1)
    oval(c,'#120e22ab',stop,106.7,19,1.25)
    admiral(c,art,i===5?7:3,stop,107.8,67)
    c.restore()
  }
  // The piles carry the cross-beams below the bottom of the frame.
  for(const post of [22,140,264]){
    rect(c,ramp(c,post-8,0,16,0,'#150f22','#464354','#1c2139','#141427'),post-8,216,16,78)
    for(const band of [226,267,275]){
      rect(c,'#12162a',post-10,band,20,5)
      rect(c,'#705254',post-10,band,20,1.5)
    }
  }
  deck(c,time,-32,198,320,true)
  breakRail(c,age,low)
  shelter(c,age,low)
  rampOut(c,sill,bridge)
  if(i<8 || (i===8 && open>0)) {
    const walk=ease(age,.89,2.55)
    const inside=i===8?ease(t,0,.17):0
    const foot=195-23*walk-4*inside
    const px=mix(250,334,walk)
    const pose=i===7?2:i===6?1:walk<1?Math.floor(walk*9)%2:0
    const size=66-12*walk-12*inside
    c.save()
    if(i===8){
      c.beginPath()
      c.rect(sill-52*open,116,104*open,56)
      c.clip()
    }
    oval(c,'#170f1fbc',px,foot,44-walk*9,2.3)
    frame(c,art.board,boarding[pose],px,foot,size)
    // The raised wrist is just above the forehead on the last pose.
    if(i===7)lamp(c,px+6,foot-size*.89,'#71ffff',flash(t-.19),1.37)
    c.restore()
  }
  blockPursuit(c,age)
  const run=ease(age,.27,1.33)
  const hx=-34+run*96
  const pose=run>=1?5:3+Math.floor(run*9)%2
  if(i!==9){
    oval(c,'#2114239a',hx,199,36,3)
    frame(c,art.board,boarding[pose],hx,199,74)
  }
  if(away>0 && away<1) {
    glow(c,'#52efff',x-9,161,78,26,.56)
    for(let j=0;j<11;j++){
      const age=(time*1.38+j/11)%1
      const px=x+9-age*170
      if(px<298)continue
      line(c,'#b9ebffa6',1,px,195+6*age,px+36,195+4*age)
    }
  }
}
