import { mechanicalSound } from './audio.js'
import { applyEnemyHit } from './combat.js'
import { expressLine } from './rail-route.js'

const light=['guard','runner','sniper','lobber','shield','air','welder','lightblade']
export function drivenOff(g,e,from,to) {
  if(!light.includes(e.kind))return false
  const r=g.room
  if(r.id==='coastalTrack') {
    e.pushedBy=g.p
    e.pushedAt=g.time
    e.onLane=to>r.x0+expressLine.left && to<r.x0+expressLine.right && Math.abs(to-from)>18
    if(e.onLane && e.y<195) {
      const ledge=r.platforms.find(s=>!s.ground && from>=s.x && from<=s.x+s.w && Math.abs(s.y-14-e.y)<20)
      if(ledge && (to<ledge.x || to>ledge.x+ledge.w)){
        e.knockback={start:from,end:to,at:g.time,down:234,base:e.y}
        return true
      }
      e.onLane=false
    }
  }
  if(!r.cars.length)return false
  const edge=r.pits.find(p=>Math.max(from,to)>p.x+6 && Math.min(from,to)<p.x+p.w-6)
  if(!edge)return false
  const landing=r.platforms.find(s=>s.ground && to>s.x+5 && to<s.x+s.w-5 && s.y>e.y)
  e.locked=false
  if(landing) {
    e.knockback={start:from,end:to,at:g.time,down:landing.y-14,base:e.y}
    return true
  }
  const below=r.platforms.find(s=>s.ground && to>=s.x && to<s.x+s.w)
  if(below) {
    e.knockback={start:from,end:from<edge.x?edge.x-12:edge.x+edge.w+12,at:g.time}
    return true
  }
  e.x=edge.x+edge.w*.5
  g.effects.push({kind:'fall',enemy:e,at:g.time,life:.79,train:true})
  applyEnemyHit(g,e,{kind:'environment',owner:g.p,weapon:'air',damage:e.hp,x:e.x,y:e.y,sourceX:from})
  g.emit('pitKill',{})
  return true
}

// The very front and the tail slope down below the window line. A jump
// that only clears the tip can still meet a following carriage.
function crosses(train,x,feet) {
  const offset=x-train.x
  const tip=Math.min(offset,expressLine.length-offset)
  if(x<train.left || x>train.right || tip<5)return false
  return feet>expressLine.roof+Math.max(0,1-tip/91)*53
}

function fastLine(g) {
  const {time:t,rail:a,room:r}=g
  const {left,right,speed,warning,length}=expressLine
  if(!a.traffic && g.p.x>=r.x0+71) {
    a.traffic={at:t,x:r.x0+right,left:r.x0+left,right:r.x0+right,hit:new Set(),
      clearAt:t+warning+(right-left+length)/speed}
    mechanicalSound('whistle',.78)
  }
  const train=a.traffic
  if(!train || t>=train.clearAt)return
  const rolling=t-train.at-warning
  if(rolling<0)return
  if(!train.sounded) {
    train.sounded=true
    mechanicalSound('pass',.41)
  }
  train.x=train.right-rolling*speed
  for(const p of g.party)if(p.hp && crosses(train,p.x,p.y) && !train.hit.has(p)) {
    train.hit.add(p)
    g.hurt(p,{source:train})
  }
  for(const e of g.enemies) {
    if(e.hp<=0 || e.origin>=r.x1 || !light.includes(e.kind) || !crosses(train,e.x,e.y+14))continue
    const owned=e.pushedBy && t-e.pushedAt<2.5 && e.onLane
    applyEnemyHit(g,e,{kind:'environment',owner:owned?e.pushedBy:null,weapon:owned?'air':null,uncredited:!owned,damage:e.hp,x:e.x,y:e.y})
    if(owned)g.emit('pitKill',{})
  }
}

export function railTraffic(g) {
  const {rail:a,room:r,challenge:s,time:t}=g
  const age=t-s.at
  if(r.id==='rustYard') {
    if(age>.42 && !a.departureHorn) {
      a.departureHorn=t
      mechanicalSound('whistle',-.51)
    }
    if(age>1.01 && !a.called) {
      a.called=t
      g.director.radio(g,'qin','穿云天梯在三十公里外的海崖，靠走赶不上落潮！黑潮的能源专列正走三号轨——去站台截车！',4.5)
    }
  }
  if(a.called && !a.response && t-a.called>=4.52) {
    a.response=t
    g.say(g.p.pilot,'借黑潮的车去拆黑潮的塔？这趟便车咱们搭定了！',g.p,2.75)
  }
  if(r.id==='signalBox' && !s.opened && g.p.x>r.x0+222) {
    s.opened=true
    s.openedAt=t
    mechanicalSound('pass',.55)
    g.spawnFromPort('door','guard')
  }
  if(r.id==='coastalTrack')fastLine(g)
  if(r.id==='departure' && g.gate && g.gate.next>1 && !a.warningAt)a.warningAt=t
  if(r.id==='escortGate') {
    if(!a.tunnel && g.gate && g.gate.next>=2) {
      a.tunnel=t
      mechanicalSound('pass',-.4)
    }
    if(!g.gate && !a.exit) {
      a.exit=t
      mechanicalSound('whistle',-.6)
    }
  }
}
