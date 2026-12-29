import { surface, flashSprite, rect, line, ramp } from './render.js'
import { walkways } from './prison-siege.js'

// All four sheets are local to the prison. Sample the transparent gutters
// once, at battle resolution, not at every arm rotation or for every soldier.
export function prepareSiege(extras){
  const {howitzer,loader,rig,gunCrew}=extras
  function cut(sheet,x,y,w,h,width,height,edge){
    return surface(width,height,4,c=>{
      c.imageSmoothingQuality='high'
      c.scale(width/w,height/h)
      c.translate(-x,-y)
      // The foot of the left leg and the right shoulder interlock in the atlas.
      if(edge){
        const end=edge==='left'?0:1254
        c.beginPath()
        c.moveTo(end,0)
        c.lineTo(636,0)
        c.lineTo(636,425)
        c.lineTo(588,489)
        c.lineTo(588,590)
        c.lineTo(end,590)
        c.clip()
      }
      c.drawImage(sheet,x,y,w,h,x,y,w,h)
    })
  }
  const gun={
    bore:extras.bore,
    receiver:cut(extras.nose,77,13,1045,545,64,34),
    bumper:cut(extras.nose,8,644,1182,656,76,42),
    leaves:[cut(extras.gateSheet,142,366,345,1220,43,119),cut(extras.gateSheet,487,366,343,1220,43,119)],
    block:cut(extras.barracks,0,110,1536,809,356,248),
    tube:cut(howitzer,3,3,1766,391,212,47),
    base:cut(howitzer,42,441,1688,446,178,47),
    body:cut(loader,0,17,634,570,104,93,'left'),
    legs:cut(loader,601,74,653,483,109,81,'right'),
    link:cut(loader,791,614,287,620,31,67),
    fist:cut(loader,114,623,378,607,35,56),
    gun:cut(rig,3,45,800,333,86,36),
    cart:cut(rig,805,0,731,413,70,40),
    shell:cut(rig,107,428,240,563,22,52),
    hook:cut(rig,491,418,320,586,24,44),
    drum:cut(rig,850,462,649,524,30,24),
    crew:{},
    deck:surface(512,248,3,catwalks)
  }
  const poses={
    captain:[605,0,341,504,31,46],push:[41,88,489,417,38,32],
    brake:[1126,93,328,413,27,34],aim:[593,515,329,487,23,34],
    pilot:[1073,547,330,456,24,33],brace:[100,603,382,398,29,30]
  }
  for(const [key,box] of Object.entries(poses)){
    const img=cut(gunCrew,...box)
    gun.crew[key]={img,hit:flashSprite(img),w:box[4],h:box[5]}
  }
  extras.siege=gun
}

function catwalks(c){
  for(const [x,y,w] of walkways){
    for(const side of [-1,1]){
      const post=x+(side===1?9:w-9)-(x>300 && side===-1?42:0)
      line(c,'#0e2138',3,post,y+4,post,0)
      line(c,'#51849b',1,post-.65,y+4,post-.65,0)
      for(let j=y-9;j>0;j-=31){
        rect(c,'#192b42',post-2.5,j,5,8)
        rect(c,'#74acb8',post-2,j,4,1)
      }
      line(c,'#142238',5,post,y+6,post+side*19,y+16,post+side*39,y+6)
      line(c,'#386481',2,post,y+5,post+side*19,y+15,post+side*39,y+5)
      rect(c,'#18293b',post-5,y-6,10,16)
      rect(c,'#de833e',post-3,y-4,6,4)
    }
    rect(c,'#09182e',x,y,w,10)
    rect(c,ramp(c,0,y,0,8,'#bce8fa','#4d8ea7','#19384e'),x+1,y+1,w-2,7)
    for(let j=x+4;j<x+w-10;j+=15){
      rect(c,'#0b2238',j,y+4,10,3)
      rect(c,'#53778c',j,y+6,9,1)
    }
    for(let j=x+3;j<x+w-6;j+=6){
      rect(c,'#c8edfa',j,y-1,6,1.5+Math.sin(j*34)*1.2)
      if(j%3)rect(c,'#83c8e485',j,y+1,1.4,4+Math.sin(j)*4)
    }
    line(c,'#ecfffb',1.5,x,y,x+w,y)
    for(const start of [x,x+w-22]){
      rect(c,'#132333',start,y+2,22,6)
      for(let j=0;j<3;j++)line(c,'#f6b454',3,start+2+j*7,y+7,start+5+j*7,y+2)
    }
  }
}
