// Lu's flying kick, alternating punches and retreat. Coordinates are
// measured along the original facing, so both rails behave identically.
export const chainBeats=[10,31,36,41,46,50,54,58,62,73]
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi))
const mix=(a,b,t)=>a+(b-a)*t
function ease(t) {
  const u=clamp(t,0,1)
  return u*u*(3-2*u)
}

export function punchPath(dx,px,ex,left,right,scale,blocked) {
  // Work in forward coordinates. At a rail the kick draws the attacker
  // back just far enough to leave a whole body on the floor.
  const lo=dx>0?left:-right,hi=dx>0?right:-left
  const from=dx*px,enemy=dx*ex
  const foot=clamp(Math.max(from-3*scale,enemy-32*scale),lo,hi-32*scale)
  const contact=foot+32*scale
  const landing=blocked?contact:Math.min(hi,contact+20*scale)
  const exit=Math.max(lo,landing-40*scale)
  return {from,enemy,foot,contact,landing,exit,end:blocked?27:95,beats:chainBeats}
}

export function samplePunch(s) {
  const {dx,scale,foot,contact,landing,exit,frame:f}=s
  const enter=ease(f/10)
  const vault=ease((f-12)/14)
  const back=ease((f-(s.blocked?12:80))/13)
  const pivot=s.blocked?foot:mix(foot,landing-2*scale,vault)
  s.px=dx*mix(mix(s.from,pivot,enter),exit,back)
  s.ex=dx*mix(s.enemy,mix(contact,landing,ease((f-10)/12)),enter)
  s.lift=scale*(f<=10?12*ease((f-3)/7):
    s.blocked?12*(1-ease((f-10)/13)):
    f<26?12*(1-vault)+9*Math.sin(vault*Math.PI):
    f<94?8*Math.sin(Math.PI*ease((f-83)/11)):0)
  s.fall=s.blocked?0:ease((f-10)/12)
}
