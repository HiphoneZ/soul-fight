import { rect, ramp, line, glow } from './render.js'
import { deckTop, steelFace } from './rail-gear.js'

function post(c,x,y,height){
  const z=y-height
  rect(c,'#121126',x-4,z,9,height)
  rect(c,'#935849',x-2,z,3,height)
  rect(c,'#edac70',x-2,z,1,height)
  for(let j=z+7;j<y-6;j+=19) {
    rect(c,'#221a2a',x-4,j,9,5)
    rect(c,'#9c6661',x-4,j,9,1)
    rect(c,'#dd9862',x,j+1,1,1)
  }
  rect(c,'#2b2232',x-8,y-8,17,8)
  rect(c,'#aa6852',x-8,y-8,17,1.3)
}

function marker(c,x,y,number) {
  post(c,x,y,82)
  rect(c,'#241924',x-7,y-85,15,28)
  rect(c,'#bd765d',x-6,y-84,13,26)
  rect(c,'#14162a',x-5,y-83,11,24)
  for(let j=0;j<2;j++){
    const cy=y-78+j*12
    rect(c,'#5f3442',x-3,cy-3,7,7)
    if(!j){
      rect(c,'#ff432b',x-3,cy-3,7,7)
      rect(c,'#ffe596',x-2,cy-2,4,3)
      glow(c,'#fc2414',x,cy,13,12,.79)
    }
    line(c,'#301e2c',1.8,x-6,cy-4,x+7,cy-4,x+8,cy-1)
  }
  rect(c,'#201629',x-9,y-52,19,19)
  rect(c,'#ffd069',x-8,y-51,17,17)
  c.fillStyle='#251c2c'
  c.font='900 11px monospace'
  c.textAlign='center'
  c.fillText(number,x+.5,y-38)
}

function gantry(c,x,base) {
  for(const offset of [0,37]){
    post(c,x+offset,base,106)
    line(c,'#2c1a2e',4,x+offset,base-103,x-10+offset,base-86,x+offset,base-65)
    line(c,'#e99c5a',1.2,x+offset,base-103,x-10+offset,base-86,x+offset,base-65)
  }
  for(let i=0;i<3;i++) {
    const at=base-i*27-23
    line(c,'#352236',3,x,at,x+38,at-25,x,at-25)
    line(c,'#ae6250',.8,x,at-1,x+37,at-26)
  }
  const y=base-108
  for(let j=0;j<8;j++){
    const ax=x-82+18*j
    line(c,'#22162a',3,ax,y,ax+8,y-9,ax+18,y)
    line(c,'#ac6250',.9,ax,y-1,ax+8,y-10,ax+18,y-1)
  }
  for(const top of [y-12,y]){
    rect(c,'#26172b',x-88,top,152,4)
    rect(c,'#de8c54',x-88,top,151,1.6)
  }
  for(const dx of [-67,-45])line(c,'#191626',1.5,x+dx,y,x+dx,y+26)
  rect(c,'#23182b',x-72,y+25,31,7)
  rect(c,'#dc5332',x-70,y+26,27,4)
  for(const dx of [-68,-47])rect(c,'#ffd475',x+dx,y+27,3,2)
  glow(c,'#ff8d32',x-56,y+31,21,12,.31)
  glow(c,'#ff5031',x+37,y-14,10,11,.72)
  rect(c,'#ffb76b',x+36,y-15,3,3)
}

function board(c,x,base) {
  for(const off of [6,84])post(c,x+off,base,77)
  const y=base-87
  rect(c,'#101120',x-1,y-1,93,31)
  rect(c,'#ad6e49',x,y,91,29)
  rect(c,'#172536',x+1,y+1,89,26)
  rect(c,'#2c6b75',x+1,y+2,89,4)
  rect(c,'#fff3c4',x+5,y+3,80,1)
  rect(c,'#f39847',x+3,y+24,85,1)
  c.font='bold 12px "Microsoft YaHei",sans-serif'
  c.fillStyle='#ffdf97'
  c.textAlign='center'
  c.fillText('海崖货运站',x+45,y+20)
  for(const dx of [4,83]){
    rect(c,'#e19c63',x+dx,y+11,3,3)
    rect(c,'#fae6a2',x+dx,y+11,2,1)
  }
}

// Rail hardware is fixed in world space, including on the final slow roll.
// Use the remaining travel in the same braking curve as the wheel odometer.
export function terminal(c,remain,close) {
  c.save()
  const right=remain
  if(close) {
    marker(c,290,238,'03')
    board(c,407,229)
    for(let i=0;i<11;i++) {
      const x=250+27*i
      rect(c,'#221c2a',x,206,3,28)
      rect(c,'#bb7651',x,206,1,28)
    }
    for(const row of [206,219]){
      rect(c,'#301928',245,row,270,3)
      rect(c,'#ea904b',245,row,270,1.3)
    }
  } else {
    gantry(c,133+right,214)
    marker(c,504+right,226,'03')
  }
  c.restore()
}

export function platform(c,base) {
  // The platform edge is in front of the stopped wheels.
  deckTop(c,0,base,512,false,6,1)
  const face=ramp(c,0,base,0,44,'#65393b','#2c1e2d','#130f21')
  rect(c,face,0,base,512,55)
  for(let j=0;j<16;j++) {
    const x=j*32
    rect(c,'#181526',x+2,base+9,29,24)
    rect(c,'#3e2a34',x+4,base+11,25,20)
    line(c,'#805043',2.1,x+4,base+12,x+16,base+28,x+28,base+12)
    for(const dx of [3,27])rect(c,'#d98650',x+dx,base+8,2,2)
    steelFace(c,'#141425',x,base+3,x+13,base+3,x+8,base+7,x-5,base+7)
    steelFace(c,'#dfa253',x+14,base+3,x+26,base+3,x+21,base+7,x+9,base+7)
    if(j%3===1) {
      rect(c,'#251526',x+7,base+14,18,5)
      rect(c,'#ffcb77',x+9,base+15,14,2)
      glow(c,'#ff8235',x+16,base+16,14,8,.4)
    }
  }
  rect(c,'#ffdc93',0,base,512,1.8)
  rect(c,'#864637',0,base+35,512,3)
}
