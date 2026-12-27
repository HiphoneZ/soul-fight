import { walkFrame } from './walk-art.js'
import { deckRun, runFighter } from './footwork.js'
import { footCycle } from './stride.js'
import { gorgeScene } from './chase-gorge.js'
import { line, rect, ramp, glow } from './render.js'
import { bubble, pavement, water, horizon, occupiedCarrier } from './chase-art.js'
import { label, oval, shade, enemyCar, polygon, sprite, truck } from './chase-rig.js'
import { bounded, smooth, carrierWidth, columnX, deckX, laneY } from './chase.js'

const ease=n=>smooth(bounded(n,0,1))
function cover(c,image,focus=.5) {
  const w=288*image.width/image.height
  c.drawImage(image,-(w-512)*focus,0,w,288)
}
function deck(c,y,industrial=true) {
  rect(c,ramp(c,0,y-8,0,295,'#827578','#18233a','#0d162a'),-10,y-8,535,295-y+8)
  for (let i=0;i<540;i+=32) {
    line(c,'#0b172895',.7,i,y-8,i+(i-250)*.15,y+22)
    rect(c,industrial?'#e4954e':'#918079',i,y+17,31,3)
    rect(c,'#26384a',i,y+21,31,7)
    if (industrial) for (let j=0;j<3;j++) polygon(c,'#13172d',i+j*9,y+17,i+j*9+5,y+17,i+j*9+3,y+20,i+j*9-2,y+20)
  }
  line(c,'#fbd49c',.8,0,y-8,512,y-8)
}
function streaks(c,t) {
  for (let i=0;i<36;i++) {
    const x=(i*173+t*(7+i%4))%550-20,y=243-((i*19+t*27)%226)
    rect(c,'#ffca76b0',x,y,.85,.9+i%3)
  }
}
function plume(c,x,y,t,width,height) {
  for (let i=0;i<15;i++) {
    const u=(t*1.3+i*.071)%1
    oval(c,'rgba(64,47,62,'+(.65*(1-u))+')',x+width*Math.sin(i*11)*u,y-u*height,8+u*14,5+12*u)
    glow(c,'#ff9624',x+Math.sin(i*5)*width*.45,y-u*height*.56,15,12,(1-u)*.44)
  }
}
function actor(c,a,key,x,y,h,face=1) {
  shade(c,x,y,h*.32)
  sprite(c,a,key,x,y,h,face)
}
function sprint(c,who,x,y,h,distance) {
  shade(c,x,y,h*.37)
  if (who==='lu' || who==='lin') {
    const scale=h/348
    c.save()
    c.translate(x,y)
    runFighter(c,who,distance/(scale*footCycle),false,scale)
    c.restore()
    return
  }
  const phase=distance/(h*(who==='coat'?1.09:1.04))
  walkFrame(c,who+'0',phase%1,x,y,h*(who==='coat'?1.16:1),h)
}
// Advance a stride by distance travelled. The feet stop with the actor
// even while the camera or a boat behind him continues moving.
function stride(c,x,y,h,distance,face=1,lantern=true) {
  const phase=distance/(h*(lantern ? .82 : .78))
  shade(c,x,y,h*.32)
  c.save()
  c.translate(x,y)
  c.scale(face,1)
  walkFrame(c,lantern?'stride4':'walk0',phase%1,0,0,h*(lantern ? .59 : .74),h)
  c.restore()
}

function board(c,a,x,y,scale,t,u) {
  const back=x-57*scale,front=x+66*scale,roof=y-60*scale
  const approach=ease(u/.44),up=ease((u-.37)/.45),inside=ease((u-.75)/.2)
  const height=scale*31
  // Pull-out steps and two side hatches line up with the windows seen
  // through the glass after the crew has climbed in.
  const open=ease(u/.18)*(1-ease((u-.78)/.18))
  if (open>0) for (const door of [back,front]) {
    const w=scale*(door===back?27:18)
    const lip=y-20*scale
    rect(c,'#07111f',door-w/2,lip-31*scale*open,w,31*scale*open)
    line(c,'#efb667',1.7,door-w/2,lip-31*scale*open,door+w/2,lip-31*scale*open)
    for (let i=0;i<3;i++) {
      const py=lip+scale*i*6
      rect(c,'#14202c',door-w*.5,py,w*open,2*scale)
      rect(c,'#aab7b6',door-w*.5,py,w*open,.63*scale)
    }
  }
  if (u<.95) {
    const qx=back-scale*(53*(1-approach)+11*(1-up))
    const lx=front-scale*(93*(1-approach)+6*(1-up))
    c.save()
    c.globalAlpha=1-inside
    if (u<.38) {
      sprint(c,'runQin',qx,y,height,53*scale*approach)
      sprint(c,'lin',lx,y,height*.92,93*scale*approach)
    } else {
      sprite(c,a,'climb'+(Math.floor(up*5)%2),qx,y-20*scale*up,height)
      sprite(c,a,up<.5?'lin1':'landLin',lx,y-20*scale*up,height*.89)
    }
    c.restore()
  }
  const leap=ease((u-.18)/.64)
  const luX=x+scale*(-64+(deckX-64)*leap)
  const base=y-(y-roof)*leap-25*Math.sin(leap*Math.PI)
  const pose=u<.18?'lu':leap<.85?'lu1':leap<1?'landLu':'lu3'
  sprite(c,a,pose,luX,base,pose==='landLu'?height*.78:height)
}

function boat(c,a,x,y,w,rider,t,reach=false) {
  const h=w*.4
  c.save()
  c.translate(x,y+Math.sin(3*t)*1.38)
  c.rotate(Math.sin(2.5*t)*.017)
  oval(c,'#fff5c991',0,-h*.12,w*.54,h*.13)
  if (rider) sprite(c,a,rider,reach?w*.24:-w*.08,-h*.38,h*(reach ? .94 : 1.19),rider==='helan'?-1:1)
  sprite(c,a,'boat',0,0,h)
  for (let i=0;i<12;i++) {
    const u=(i*.08+t*1.3)%1
    rect(c,'#caeeffd7',-w*(.43+u*.37),-h*.2+Math.sin(i+t)*2,2+u*w*.12,.8)
  }
  c.restore()
}

function introScene(c,a,g,set,action,t,u,low) {
  const r=g.run
  if (set==='launch') {
    if (action==='fall') {
      cover(c,a.sky,.55+.42*u)
      const x=296+u*166,y=44+u*169
      for(const [xx,yy,h,who] of [[x,y,31,'redPod'],[x-115,y-46,44,'sealed']]){
        line(c,'#ffcc8d77',4,xx,yy-h*.65,xx-112,yy-h-129)
        line(c,'#fffcccaa',1.5,xx,yy-h*.85,xx-64,yy-h-78)
        glow(c,'#ffb43e',xx-3,yy-h,27,23,.86)
        sprite(c,a,who,xx,yy,h)
      }
      return [x-115,Math.max(82,y-96)]
    }
    const scan=action==='trail',enter=action==='boardPod'
    const boarding=scan?0:enter?u:1
    const go=scan||enter?0:ease((u-.22)*1.3)
    cover(c,a.sunrise,.5)
    const rail=196
    for(let j=0;j<13;j++){
      rect(c,'#212033',j*43,rail,4,37)
      rect(c,'#b56456',j*43,rail,2,37)
    }
    line(c,'#1d2031',5,-4,rail,516,rail)
    line(c,'#ffc691',1,-4,rail-2,516,rail-2)
    deck(c,228)
    if(scan) {
      const x=287-204*u,y=43+94*u
      line(c,'#ffd38f9e',3,x,y,x+105,y-48)
      glow(c,'#ffc385',x+9,y-3,17,10,.85)
      sprite(c,a,'redPod',x,y,18-8*u)
    }
    const x=385+go*72,y=229-276*go
    for(const foot of [319,416]){
      rect(c,'#0b182d',foot-6,182,15,58)
      for(let k=0;k<5;k++)rect(c,'#ffc542',foot-5,190+k*10,12,4)
    }
    if(go>0){
      glow(c,'#f98233',x,y+11,53,62,.94)
      line(c,'#fff6aa',9,x,y-12,x,y+63)
      plume(c,382,233,t,71,118)
    }
    if(boarding>=.97){
      sprite(c,a,'sealed',x+6,y,126,-1,129)
      if(!low)streaks(c,t)
      return [x,y-114]
    }
    sprite(c,a,'pod',x,y,126,-1)
    if(scan){
      actor(c,a,'lu',95,228,71)
      actor(c,a,'lin',164,228,69)
      if(u>.26)glow(c,'#51fbff',181,194,19,18,.86)
      return [95,154]
    }
    const l=ease(u/.75),a2=ease((u-.12)/.82)
    if(l<1)sprint(c,'lin',164+169*l,228-12*Math.sin(l*Math.PI),70,169*l)
    if(a2<1)sprint(c,'lu',95+240*a2,228-10*Math.sin(a2*Math.PI),71,240*a2)
    return [164+169*l,147]
  }
  if (set==='tower') {
    if (action==='light') {
      cover(c,a.tower,.47+u*.1)
      deck(c,226)
      rect(c,'#1f3440',240,162,60,58)
      for (let j=0;j<4;j++) rect(c,'#99ffdf',248+j*12,168,7,3)
      glow(c,'#32ff9e',273,171,33,26,.75)
      actor(c,a,'worker',321,224,73,-1)
      const d=ease((u-.42)*1.72)*136
      if (u<.42) actor(c,a,'signal',208,227,100)
      else stride(c,208-d,227,100,d,-1)
      return [208-d,125]
    }
    c.drawImage(a.sea,0,0,748,288)
    water(c,t,228)
    boat(c,a,60+u*308,236,132,'palm',t)
    glow(c,'#ff834e',453,211,16,35,.66)
    return [60+u*308,151]
  }
  if (set==='wharf') {
    const landed=action==='land'
    const p=landed?0:ease(u)
    cover(c,a.quay,.5+p*.2)
    const boatX=landed?4+u*101:105
    boat(c,a,boatX,178,84,'',t)
    deck(c,217)
    sprite(c,a,'redPod',223,212,71)
    sprite(c,a,landed && u<.52?'sealed':'pod',64,216-(landed?94*(1-ease(u*2.1)):0),67)
    if (landed) plume(c,60,212,t,12,40)
    const leaderX=409+p*216
    enemyCar(c,a,leaderX,222,133,p*20,!landed || u>=.84)
    if (landed && u<.84) sprint(c,'coat',262+u*165,215,58,u*165)
    if (p<.6) {
      actor(c,a,'shield',295+p*252,218,47,-1)
      actor(c,a,'ready',333+p*252,220,43)
    }
    const meet=landed?ease((u-.47)*2):1
    if (landed) {
      const qx=boatX+meet*58,qy=170+meet*57-29*Math.sin(meet*Math.PI)
      if (meet===0) sprite(c,a,'lantern',qx,qy,51)
      else stride(c,qx,qy,51,meet*58)
    } else {
      sprint(c,'runQin',163+p*290,227,51,p*290)
      sprite(c,a,'lamp',151+p*290,215+Math.sin(t*15),12)
    }
    if (!landed || u>.54) {
      if (landed) {
        actor(c,a,'landLu',77,229,39)
        actor(c,a,'landLin',120,233,36)
      } else {
        sprint(c,'lu',77+p*315,229,52,p*315)
        sprint(c,'lin',120+p*296,233,49,p*296)
      }
    }
    return [landed?101:170+p*288,157]
  }
  const title=set==='title',climb=action==='climb',vest=action==='vest',start=action==='ignition'
  const pull=title?ease(u):0
  // Across ignition (1.8 s) and the title (3 s), move exactly one road
  // tile. At the handoff, the lane marks meet the first frame at 98 km/h.
  const p=title ? .375+.625*u : start ? .375*u : 0
  const road=512*p*p*(.55+.45*p)
  const phase=title?road-512:road
  const clock=title?(u-1)*g.beat[0]:t
  const zoom=title?1.46-.46*pull:low?1.6:vest?2.32:start?2.08-.62*ease(u):2.08
  if (!title || u<.73) cover(c,a.quay,.5+(title ? .08+.36*u : start ? .08*u : 0))
  if (title) {
    c.save()
    c.globalAlpha=ease(u/.73)
    horizon(c,a,0,clock)
    c.restore()
  }
  pavement(c,a,phase,clock)
  const x=title?242-114*pull:230+(start?12*ease(u):0)
  const y=title?248-pull*35:248
  if (title) {
    const follow=ease((u-.3)/.7)
    enemyCar(c,a,570-follow*95,laneY(0),84,phase/7)
    for (let lane=0;lane<3;lane++) {
      const tx=624-(624-columnX[lane])*ease((u-.32-.055*lane)/.56)
      shade(c,tx,laneY(lane),carrierWidth*.49)
      occupiedCarrier(c,a,lane,tx,laneY(lane),phase/7.6,3)
    }
  }
  shade(c,x,y,zoom*78)
  const kit=vest && u<.36?'suit':vest && u<.68?'strap':'smg'
  truck(c,a,r,x,y,clock,{scale:zoom,spin:phase/12.9,state:title?'battle':climb?'empty':kit,
    crew:!climb || u>=.95,deploy:start?ease((u-.11)/.51):0})
  if (climb) {
    board(c,a,x,y,zoom,t,u)
    return [x+66*zoom-150*(1-ease(u/.44)),y-56*zoom]
  }
  if (vest) {
    glow(c,'#ffc256',x+(deckX-128)*zoom,y-79*zoom,44,31,.15+.14*Math.sin(u*4))
    return [x+51*zoom,y-78*zoom]
  }
  if (title) {
    c.save()
    c.globalAlpha=ease((1-u)/.16)
    rect(c,ramp(c,0,52,512,52,'#03132500','#061326ed','#061326ec','#06132600'),0,47,512,54)
    label(c,g.stage+'   /   '+[...g.info.name].join(' '),256,66,18,'#ffe3a0','center',900)
    label(c,'南堤抢修道　 · 　白礁港',256,89,8.6,'#effdff','center')
    c.restore()
  }
  return [x+99,y-91]
}

function punctured(c,a,x,y,w,turn,spin=0) {
  // The rear sidewall stays collapsed after the skid, including in the
  // disembarkation shot. Only the intact front wheel still rolls.
  const scale=1-.21*turn
  enemyCar(c,a,x,y,w*scale,spin,turn<.94,turn<.58?1:2)
}

function puncture(c,a,u,t,low) {
  const x=308,y=228,w=357
  const tyreX=x-w*.245,tyreY=y-w*.12
  const collapse=ease((u-.1)/.41)
  shade(c,x,y,w*.53)
  if (u<.19) enemyCar(c,a,x,y,w,t*15)
  else punctured(c,a,x,y+2, w,0,t*12)
  const flash=Math.max(0,1-u*4)
  if (flash) {
    glow(c,'#ffe498',tyreX,tyreY,50,37,flash)
    glow(c,'#a6fbff',tyreX,tyreY,22,16,flash)
  }
  for (let j=0;j<24;j++) {
    const life=bounded(u*(1.1+j%5*.18),0,1)
    const xx=tyreX-(22+j%7*17)*life
    const yy=tyreY+18*collapse+life*(42*life-62*Math.cos(3.7*j))
    if (life===1 || yy>y+2) continue
    if (j%3) line(c,'#ffde87',1.1,xx,yy,xx-9*(1-life),yy+life*3)
    else polygon(c,'#201b28',xx,yy,xx-3,yy+3,xx+j%8,yy+6)
  }
  if (!low) for (let j=0;j<15;j++) {
    const p=(u*1.75+j*.09)%1
    const xx=tyreX-p*124
    oval(c,'rgba(216,225,226,'+(.37*(1-p)*collapse)+')',xx,y-4-15*p+Math.sin(j)*6,14+9*p,4+p*6)
  }
}

function interception(c,a,g,action,t,u,low) {
  const r=g.run
  cover(c,a.port,.4+Math.min(.6,t*.05))
  if (action==='lower' || action==='depart') {
    const p=action==='depart'?ease(u):0
    pavement(c,a,423,t)
    deck(c,242)
    punctured(c,a,409,218,181,1)
    truck(c,a,r,76,225,t,{scale:1.55,crew:false})
    if (!p) sprint(c,'coat',409+Math.min(165,t*104),221,50,Math.min(165,t*104))
    if (p>0 && p<1) {
      sprint(c,'lin',115+p*99,242,73,p*99)
      shade(c,202+p*80,244,27)
      deckRun(c,202+p*80,244,81,p*80/(81*footCycle/342))
    } else {
      actor(c,a,'lin',115+p*99,242,73)
      actor(c,a,u<.5 && action==='lower'?'smg':'standLu',202+p*80,244,81)
    }
    if (r.vest) line(c,'#dad5bf',1,205+p*80,198,213+p*80,192)
    if (action==='lower') actor(c,a,'lowerGun',260,244,86,-1)
    else stride(c,260+p*205,244,86,p*205)
    return [265+p*205,153]
  }
  if (action==='steady') {
    const zoom=low?2.4:4.28
    truck(c,a,r,247-66*zoom+12*ease(u),146+44*zoom,t,{scale:zoom,spin:t*26,state:'stowed'})
    return [262,106]
  }
  if (action==='puncture') {
    pavement(c,a,t*150,t)
    puncture(c,a,u,t,low)
    return [155,148]
  }
  if (action==='round') {
    pavement(c,a,t*174,t)
    const x=102,y=222,limo=410,w=186
    shade(c,limo,224,w*.52)
    enemyCar(c,a,limo,224,w,t*37)
    shade(c,x,y,97)
    truck(c,a,r,x,y,t,{scale:1.28,spin:t*31,state:'stowed'})
    const rx=x-9,ry=y-76.8
    const recoil=Math.max(0,1-u*2)
    sprite(c,a,u<.53?'sight3':'sight2',rx-2*recoil,ry,31)
    const sx=rx+15,sy=ry-18
    const tx=limo-w*.245,ty=224-w*.12
    const px=sx+(tx-sx)*u,py=sy+(ty-sy)*u
    if (u<.23) {
      glow(c,'#ffbb5f',sx,sy,29,19,1-u*4)
      polygon(c,'#fffad2',sx,sy-4,sx+25,sy+8,sx,sy+3)
    }
    line(c,'#99f5ff',1.2,px-(tx-sx)*.1,py-(ty-sy)*.1,px,py)
    glow(c,'#75ffff',px,py,10,7,.94)
    oval(c,'#ffffff',px,py,3.3,1.65)
    return [x-59,y-74]
  }
  const slide=action==='swerve'
  const p=slide?ease(u):1
  const stop=slide?0:ease(u*1.72)
  const turn=smooth(bounded(p*1.42,0,1))
  const road=slide?423*(2*u-u*u):423
  pavement(c,a,road,t)
  const cx=360+55*Math.sin(p*3)-9*p,cy=178+44*p
  const width=159+57*p
  const dx=low?0:Math.sin(p*13)*4*(1-stop)
  for (let k=0;k<2;k++) {
    const start=cx-55+k*84
    line(c,'#111324a3',4,start,cy-2,start-76*p,cy-6,start-218*p,cy-20)
  }
  shade(c,cx,cy,width*.39)
  punctured(c,a,cx+dx,cy,width,turn)
  const drift=(1-stop)*Math.sin((p*.8+.08)*Math.PI)
  for (let j=0;j<20;j++) {
    const phase=(t*1.5+j*.043)%1
    const px=cx-55-phase*99
    oval(c,'rgba(203,225,230,'+(.42*drift*(1-phase))+')',px,cy-6-17*phase+7*Math.sin(j),13+24*phase,4+phase*7)
    if (j%3===0) line(c,'rgba(254,195,73,'+drift+')',.9,px,cy-2,px-12,cy-5)
  }
  const x=-98+222*p+16*stop
  shade(c,x,242,93)
  truck(c,a,r,x,242,t,{scale:1.26,spin:road/11,tilt:.044*drift,state:'strap'})
  return [x,128]
}

function gate(c,a,y,open) {
  const level=200-open*37
  sprite(c,a,'lock',467,214,76,1,110)
  for (const x of [430,503]) {
    glow(c,open>.7?'#7effc2':'#ff684a',x,143,9,8,.85)
    line(c,'#102531',.9,x,156,x,level)
  }
  sprite(c,a,'span',467,level+6,10,1,73)
  sprite(c,a,'winch',194,y,35)
  glow(c,open>.7?'#71ffb6':'#ffa053',203,y-22,7,7,.7)
}

// Match cuts on the wrist and eyeline. Keep the cape on the seaward side
// and leave the opposite half of the frame open for the reply.
const reverseShots={
  askAgain:['defy',0,1], three:['listen',0,1],
  channel:['listen',0,.55],ships:['question',.55,1],
  rescue:['grip',0,.32],lost:['grip',.32,.67],late:['openHand',.67,1],
  order:['argue',0,1],dissent:['listen',0,.55],who:['question',.55,1],
  wrong:['question',0,1],kill:['resolute',0,1],
  refuse:['decline',0,.45],forgive:['listen',.45,1],
  return:['defy',0,.45],vow:['argue',.45,1]
}
function pierClose(c,a,g,action,t,u,low) {
  const [pose,start,end]=reverseShots[action]
  const q=g.beat[3]==='qin'
  const move=low?0:start+(end-start)*ease(u)
  const memory=action==='rescue'||action==='lost'||action==='late'
  c.save()
  c.translate(q?-86:-176,-42)
  c.scale(1.54,1.41)
  cover(c,a.pier,q?.26:.72)
  water(c,t,209)
  c.restore()
  rect(c,ramp(c,0,0,0,267,'#0c113455','#29345c37','#05112bdf'),0,0,512,268)
  glow(c,'#ff9754',q?138:350,142,133,150,.43)
  if(!low) for(let j=0;j<16;j++) {
    const x=(j*113+15*t)%524,y=204+Math.cos(j*37+t*.85)*39
    oval(c,'#ffe2a168',x,y,1.3+j%4*.64,.41)
  }
  const breath=low?0:1.14*Math.sin(t*2.6)
  const h=232+move*12
  // When he says "再掉头", the hand hesitates. By "晚了" it is empty.
  const key=action==='lost' && u>.31 || action==='late' && u<.21 ? 'loosen' : pose
  const x=(q?115:385)+(q?1:-1)*move*9
  sprite(c,a,key,x,270+breath,h)
  if(memory) glow(c,'#ffb453',x-82,187,36,45,key==='grip'?.21:.11)
  return [q?350:157,116]
}

function harborScene(c,a,g,action,t,u,low) {
  if (reverseShots[action]) return pierClose(c,a,g,action,t,u,low)
  const i=g.index
  const list=['ask','askAgain','pause','three','why','channel','ships','rescue','lost','late',
    'order','dissent','who','silence','another','wrong','armor','judge','kill','refuse','forgive','return','vow','heard']
  const close=list.includes(action)
  const y=229
  const returning=action==='sign'
  const closeup=close?1.25+.11*Math.sin(Math.PI*(i-4+u)/24):1
  const zoom=low?1:closeup
  const center=close?241:256
  const anchorX=x=>256+(x-center)*zoom
  const anchorY=y=>158+(y-158)*zoom
  const qx=action==='arrive'?58+ease(u)*112:action==='castOff'?170+ease(u/.62)*68:
    i>=32?238:170
  const hx=action==='why'?316-18*ease(u):i>=8?298:316
  const boyAtSea=i>=28 && !returning
  const opened=action==='gate'?ease(u):i>30?1:0
  c.save()
  c.translate(256,158)
  c.scale(zoom,zoom)
  c.translate(-center,-158)
  cover(c,a.pier,.5)
  water(c,t,209)
  glow(c,'#ffcb70',32,84,15,11,.55+.22*Math.sin(t*2))
  for (let j=0;j<5;j++) {
    const w=3+Math.sin(t*3+j)
    const x=405-t*1.8-j*10,dy=52-6*Math.sin(t*.38+j)
    line(c,'#28314e9c',.7,x-w,dy-2,x,dy,x+w,dy-2)
  }
  if (boyAtSea) {
    const bx=465+Math.sin(t)*2
    sprite(c,a,'boat',bx+14,184,7)
    if (action!=='save' || u<.45) {
      sprite(c,a,'sailor',bx,186,12)
      oval(c,'#417b98',bx,184,6,1.9)
      glow(c,'#ffb639',bx+3,176,9,8,.5+.47*Math.sin(t*5))
    }
  }
  const currentBoat=i>=36
  const stepping=action==='aboard'?ease(u):i>=33?1:0
  gate(c,a,y,opened)
  if (!currentBoat) {
    boat(c,a,372,219,93,'',t)
    sprite(c,a,'bollard',266,y+3,21)
    if (i<=35) {
      const release=action==='castOff'?ease((u-.78)/.22):i>31?1:0
      line(c,'#714027',2,265-15*release,218-5*release,304,221,346,208)
      line(c,'#efb668',.9,265-15*release,217-5*release,304,220,346,207)
    }
  }
  if (returning) {
    // Keep the book and pen above the bollard, then bring both pupils in.
    sprite(c,a,'bollard',217,234,25)
    actor(c,a,'journal',221,230,77)
    sprite(c,a,'lamp',279,227,22)
    glow(c,'#ffbf4e',279,219,24,19,.85)
    const p=ease((u-.22)/.62)
    if (p<1) sprint(c,'lin',-28+171*p,230,80,171*p)
    else actor(c,a,'lin',143,230,80)
    if (p<1) {
      shade(c,532-213*p,231,28)
      deckRun(c,532-213*p,231,87,213*p/(87*footCycle/342),-1)
    } else actor(c,a,'standLu',319,231,87,-1)
    c.restore()
    return [256,122]
  }
  let q='qin'
  if (['channel','ships','who','wrong','refuse','forgive','heard','yes'].includes(action)) q='palm'
  if (action==='gate') q='lever'
  if (action==='castOff') q=u<.8?'bend':'rope'
  if (action==='lamp') q='lowerLamp'
  if (currentBoat) q='qin'
  const qHeight=['rope','bend','lowerLamp'].includes(q)?82:101
  if (action==='arrive') stride(c,qx,y,qHeight,qx-58)
  else if (action==='castOff' && u<.62) stride(c,qx,y,101,qx-170,1,false)
  else actor(c,a,q,qx,y,qHeight)
  if (action!=='arrive' && action!=='lamp') {
    sprite(c,a,'lamp',215,y+1,23)
    glow(c,'#ffb248',215,y-10,25,27,.65+.08*Math.cos(t*5))
  }
  if (i>=20) {
    const drop=action==='armor'?ease((u-.61)*2.6):1
    if (drop>0) {
      const x=hx+8+35*drop,py=149+80*drop
      c.save()
      c.translate(x,py)
      c.rotate((drop-1)*2)
      sprite(c,a,'pauldron',0,0,11)
      c.restore()
    }
  }
  if (currentBoat) {
    const rescue=action==='save'
    const sail=rescue?1:ease(u)
    const x=372+82*sail+(rescue?ease((u-.45)/.55)*86:0)
    const scale=93-53*sail
    boat(c,a,x,219-31*sail,scale,rescue && u<.65?'reach':'away',t,rescue)
    if (rescue && u>=.45) sprite(c,a,'sailor',x+10,183-ease((u-.45)*5)*4,12)
    c.restore()
    return [x,152]
  }
  const character=['why','order','vow','distress'].includes(action)?'point':
    ['rescue','lost','late'].includes(action)?'regret':action==='wrists'?'cuffs':
    ['judge','kill'].includes(action)?'judge':stepping>.5?'away':i>=21 || action==='armor' && u>.61?'unarmored':'helan'
  const bx=hx+stepping*(365-hx)
  const by=y-stepping*26-Math.sin(stepping*Math.PI)*17
  const face=action==='distress'?-1:1
  actor(c,a,character,bx,by,105-43*stepping,face)
  if (stepping>.5) {
    // The outside pontoon covers the passenger's boots.
    c.save()
    c.beginPath()
    c.rect(326,199,94,20)
    c.clip()
    boat(c,a,372,219,93,'',t)
    c.restore()
  }
  c.restore()
  return g.beat[3]==='qin'?[anchorX(qx),anchorY(y-qHeight)]:[anchorX(bx),anchorY(by-105+stepping*43)]
}

export function paintScene(c,g,low) {
  const [,set,action,pilot,text]=g.beat
  const t=g.poseTime/120,u=g.fraction
  const [x,y]=set==='gorge'?gorgeScene(c,g.art,g,action,t,u,low):g.phase==='intro'?introScene(c,g.art,g,set,action,t,u,low):
    set==='handoff' || g.phase==='intercept'?interception(c,g.art,g,action,t,u,low):
      harborScene(c,g.art,g,action,t,u,low)
  if (set==='title') c.globalAlpha=ease((1-u)/.16)
  if (set!=='gorge') rect(c,ramp(c,0,0,0,288,'#060e26a8','#10112800','#10152900','#00091da9'),0,0,512,288)
  if (text && !g.radioCall) {
    const top=bounded(y-21,32,131)
    if (reverseShots[action] && g.phase==='meeting') bubble(c,pilot,text,x,top,pilot==='qin'?x-147:x+147,y+15,true)
    else bubble(c,pilot,text,x,top,x,y-3,true)
  }
  if(set==='launch') {
    if(g.hold)rect(c,'#ffcc6a',376,283,123*g.hold/120,1.4)
    return
  }
  label(c,set==='gorge' && g.phase==='approach'?'白礁山口　 · 　飞越山谷':g.phase==='meeting'?'南堤会面　 · 　准许离队':g.phase==='intro'?'白礁南堤　 · 　破晓':'雾口渡台　 · 　最后一枪',
    12,276,8.2,'#f4cf88')
  label(c,'Enter  继续    ·    长按跳过本段',499,276,7.8,'#b7c4d3','right')
  if (g.hold) rect(c,'#ffcc6a',376,283,123*g.hold/120,1.4)
}
