import { deckY } from './dune-surface.js'

// The room, the player and companion all hold the same platform object.
// Rotate the beam about its left bearing and project its length onto the
// floor. Positions of riders and supply mounts are measured along the beam.
export function hingedSpan(room) {
  const deck=room.platforms.find(p=>p.hinge)
  const {x,y,w:length}=deck
  const mounts=room.items.filter(item=>item.x>=x && item.x<=x+length &&
    item.y<=y && item.y>y-24).map(item=>({item,along:item.x-x,lift:y-item.y}))
  deck.heights=new Float64Array(length+1).fill(y)
  return {deck,x,y,length,angle:0,mounts}
}

export function tiltSpan(g,span,angle,heave=0) {
  const {deck,x,length,mounts}=span
  const y=span.y-heave
  if(span.angle===angle && y===deck.y)return
  const cos=Math.cos(angle),sin=Math.sin(angle)
  const width=Math.round(length*cos)
  for(const p of g.party) {
    if(!p.hp || !p.ground || p.x<x-5 || p.x>x+deck.w+5 ||
       Math.abs(p.y-deckY(deck,p.x))>.01)continue
    p.x=x+(p.x-x)*cos/Math.cos(span.angle)
    const i=Math.max(0,Math.min(width,Math.round(p.x-x)))
    p.y=y+i*length*sin/width
  }
  span.angle=angle
  deck.y=y
  deck.w=width
  for(let i=0;i<=width;i++)deck.heights[i]=y+i*length*sin/width
  for(const {item,along,lift} of mounts) {
    item.x=x+along*cos
    item.y=deckY(deck,item.x)-lift
  }
}

// Enemy projectiles crossing a metal deck stop on the visible surface.
// A player shooting under it keeps a clear horizontal line to the tool target.
export function strikesSpan(g,span,b,dt) {
  const s=span.deck
  if(!b.enemy || b.x<s.x || b.x>s.x+s.w)return false
  const before=b.y-b.vy*dt-deckY(s,b.x-b.vx*dt)
  const now=b.y-deckY(s,b.x)
  if((before<0)===(now<0))return false
  g.burst(b.x,deckY(s,b.x),5,b.bubble||b.geyser?'#93faff':'#ffdc9b')
  return true
}
