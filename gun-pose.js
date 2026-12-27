import { surface } from './render.js'

// combat-sprites.webp includes the fists on every unarmed running pose. Cut
// those silhouettes only in the gun cache. Keep the original atlas for
// climbing, the prologues and the portrait badges. Coords are per 216×192 cell.
const poses = {
  0:[83,46,'M60 64L70 46L81 49L87 53L97 56L96 67L80 69H60Z M109 42L118 37H146V72H114L109 64Z'],
  2:[84,61,'M40 58H62L78 55L87 61L81 68L75 69L70 87L40 88Z M117 62L109 72L108 77L122 80L150 79V56Z'],
  3:[97,82,'M127 85L121 90L128 94L134 101L148 101V84Z'],
  4:[91,46,'M78 54L85 48L90 52L99 56L99 63L76 66Z M114 49L110 55L111 66L136 67V50Z'],
  6:[90,67,'M65 70L79 67L86 67L87 75L81 80H65Z M115 67L110 69L109 80L133 82L143 66Z'],
  7:[105,89,'M125 94L121 99L124 105L148 107V91Z'],
  22:[94,51,'M60 50L84 44L91 53L89 60L92 68L88 74L74 78L62 77Z M121 54L116 59L110 67L122 74L147 69V52Z'],
  25:[99,55,'M67 64L84 55L96 50L101 57L96 61L90 67L92 79L80 80Z M122 59L118 60L115 70L122 77L149 67V57Z'],
}

function segment(lin,lower) {
  const palette = lower ? ['#272438','#403b50','#69677a','#aaa5b1'] :
    lin ? ['#361d47','#613373','#884b8e','#c184bb'] : ['#8e4432','#c7774a','#eea669','#ffdda0']
  return surface(16,8,5,c=>{
    const shape=(fill,path)=>{
      c.fillStyle=fill
      c.fill(new Path2D(path))
    }
    shape('#120f1c','M0 4 Q0 1 3 .7 Q6 -.2 9 1 L14 1.7 Q16 2 16 4 Q16 6 14 6.5 L6 7.7 Q0 8 0 4')
    shape(palette[0],'M1 4 Q1 .3 8 1.4 L14 2.1 L15 4 L14 5.8 L6 7 Q1 7 1 4')
    shape(palette[1],'M1.5 4 Q1 .9 7 1.4 L13 2.1 L14 4 L10 5 L7 6 L3 5.4Z')
    shape(palette[2],'M2 3 Q3 .7 8 1.6 L12 2.2 L9 3.7 L5 4.5 L2 4Z')
    shape(palette[3],'M3 2.6 Q4 1 8 1.9 L6.6 2.6Z')
    if (lower) {
      for (const x of [5,8,11]) {
        shape('#151521',`M${x} 1 L${x+1} 1.2 l1 5 -.9 .2Z`)
        shape('#868296',`M${x-.5} 1.6 h.6 l.35 1.8h-.6Z`)
      }
      if (lin) shape('#54eff8','M6 1.5 L7 1.6 L8 5 L7 5.3Z')
    } else if (lin) {
      shape('#22182d','M6 1 L8 1 L9 7 L7 7Z')
      shape('#c5b8c8','M6.4 1.4 L7.7 1.8 L8 4 L7.2 4.5Z')
    } else {
      shape('#9e5239','M6 5 Q8 4 10 2.1 L9 4.9 L12.8 4.1 L9.5 6 L5 6.6Z')
      shape('#f3ad69','M8 5.2 L11 3 L13 3 L12 4.2Z')
      shape('#fad19a','M9 3 L10.5 2.1 L12.7 2.5 L11 3.1Z')
      shape('#5a2e2b','M9 6 L11 5.2 L13 5 L11 6Z')
    }
  })
}

function shoulder(lin) {
  return surface(24,18,1,c=>{
    const fill=(color,path)=>{
      c.fillStyle=color
      c.fill(new Path2D(path))
    }
    fill('#161421','M1 13L2 8L6 3L10 1H16L22 6L23 12L17 17L12 13L7 12L2 16Z')
    fill('#837c8a','M2 13L3 8L8 3L15 2L20 6L22 11L17 15L11 11H6Z')
    fill('#e4d7c9','M3 11L7 5L11 3H15L20 7L16 6L9 7Z M16 13L20 10L21 12L17 15Z')
    fill(lin?'#422959':'#143849','M4 10L8 5L15 4L19 8L16 13L11 10Z')
    fill(lin?'#9666a8':'#326274','M5 9L9 5L14 4L16 7L9 7Z')
    fill(lin?'#51f1fa':'#e4c78a',lin?'M8 9L11 8L15 9L16 11L11 10Z':'M8 6L12 7L13 5L12 8L14 10L11 8L9 9L10 7Z')
    fill('#211e2e','M17 12L19 9L21 10L19 13Z')
  })
}

export function prepareGunPoses(atlas) {
  const frames={}
  for(const [key,[x,y,mask]] of Object.entries(poses)) {
    const body=surface(216,192,1,c=>{
      c.drawImage(atlas,key%6*216,Math.floor(key/6)*192,216,192,0,0,216,192)
      c.globalCompositeOperation='destination-out'
      c.fill(new Path2D(mask))
      // A clenched fist was painted over the jacket on these two stances.
      // Continue the leather side panel and belt beneath the new elbow.
      if (key==='0' || key==='4') {
        c.globalCompositeOperation='source-over'
        const lin=key==='4'
        c.fillStyle='#161826'
        c.fill(new Path2D(lin?'M88 49L104 55L106 64L89 66Z':'M83 45L98 53L99 65L85 66Z'))
        c.fillStyle=lin?'#342b43':'#20414a'
        c.fill(new Path2D(lin?'M89 51L103 56L104 62L91 64Z':'M85 47L97 54L97 62L87 64Z'))
        c.fillStyle=lin?'#55d5e4':'#749496'
        c.fillRect(lin?98:94,55,1,8)
        c.fillStyle='#816151'
        c.fillRect(lin?90:85,65,11,2)
      }
      if (key==='25') c.clearRect(116,74,20,5)
    })
    frames[key]={body,x:(x-105)/3,y:(y-126)/3}
  }
  // For steep aim, straighten the torso over the belt. Running legs still
  // advance; the leaning head no longer passes through the barrel.
  for (const [key,base,dx,dy] of [
    [2,0,-10,13],[22,0,-5,5],
    [6,4,-9,17],[25,4,-6,9]
  ]) {
    const upright=frames[base],waist=base===0?69:68
    const body=surface(216,192,1,c=>{
      const y=waist+dy
      c.drawImage(frames[key].body,0,y,216,192-y,0,y,216,192-y)
      c.drawImage(upright.body,0,0,216,waist+2,dx,dy,216,waist+2)
    })
    frames[key].upright={body,x:upright.x+dx/3,y:upright.y+dy/3}
  }
  // The articulated legs end at the belt. The two upper-body poses still
  // expose the same shoulder anchors to the weapon solver for every angle.
  for (const [key,waist] of [[22,78],[25,82]]) {
    for(const pose of [frames[key],frames[key].upright]) {
      const ctx=pose.body.getContext('2d')
      ctx.clearRect(0,waist,216,192-waist)
    }
  }
  // Lin's active suit needs a single cyan rim, independent of the
  // number of articulated arm, gun and muzzle pieces drawn that frame.
  for (const pose of [frames[4],frames[6],frames[6].upright,frames[7],frames[25],frames[25].upright]) {
    pose.cloak=surface(216,192,1,c=>{
      c.shadowColor='#5ffff3'
      c.shadowBlur=4
      c.drawImage(pose.body,0,0)
    })
  }
  for (const pilot of ['lu','lin']) frames[pilot]=[segment(pilot==='lin',false),segment(pilot==='lin',true),shoulder(pilot==='lin')]
  return frames
}

function limb(c,image,x,y,dx,dy,radius) {
  const length=Math.hypot(dx,dy)
  c.save()
  c.translate(x,y)
  c.rotate(Math.atan2(dy,dx))
  c.drawImage(image,-radius*.8,-radius,length+radius*1.6,radius*2)
  c.restore()
}

// The near hand wraps the grip, the far hand supports the front. Solve the
// elbow between the animated shoulder and each grip before painting the gun.
export function reach(c,segments,sx,sy,wx,wy,radius) {
  const dx=wx-sx,dy=wy-sy
  const length=Math.hypot(dx,dy)
  const bend=Math.sqrt(Math.max(1.2,54-length*length/4))/Math.max(length,1)
  const ex=sx+dx*.5-dy*bend,ey=sy+dy*.5+dx*bend
  limb(c,segments[0],sx,sy,ex-sx,ey-sy,radius)
  limb(c,segments[1],ex,ey,wx-ex,wy-ey,radius*.86)
}
