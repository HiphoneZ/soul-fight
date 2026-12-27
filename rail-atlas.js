import { rect } from './render.js'

export const railSheets={
  fittings:'rail-fittings',dusk:'rail-dusk',
  pilots:'story-pilots',leap:'rail-leap',rescue:'rail-rescue',latch:'rail-latch',
  transit:'rail-transit',grip:'rail-grip',shipping:'dawn-fleet',
  sentry:'rail-guard',coach:'rail-wagons',iron:'rail-rig',engine:'rail-dragon',kit:'rail-station',horizon:'rail-land'
}
const atlas={
  shipping:[[87,47,880,277],[1065,45,859,278],[269,359,548,314],[1168,364,651,316]],
  transit:[[15,184,1222,427],[16,780,1224,305],[17,780,811,305]],
  sentry:[[16,77,370,475],[396,74,402,476],[787,110,462,441],[43,645,356,559],[423,728,431,476],[913,641,285,559]],
  coach:[[42,74,1174,245],[31,372,1194,251],[34,677,1187,254],[35,987,1186,243]],
  iron:[[16,76,595,200],[804,24,272,271],[29,356,569,230],[656,350,569,239],
    [12,715,603,158],[766,635,348,292],[29,970,568,258],[675,955,549,279]],
  engine:[[10,70,1971,673]],
  kit:[[44,35,331,351],[443,60,367,299],[842,70,400,288],[30,454,343,327],
    [427,420,412,355],[951,410,197,397],[110,808,195,433],[396,928,461,182],[874,846,341,387]],
  horizon:[[12,6,523,994],[498,17,970,317],[488,389,1024,223],[509,699,1009,304]]
}
export function railSprite(c,art,key,i,x,y,w,h,flip=false) {
  const [sx,sy,sw,sh]=atlas[key][i]
  if(flip) {
    c.save()
    c.translate(x+w,y)
    c.scale(-1,1)
    c.drawImage(art[key],sx,sy,sw,sh,0,0,w,h)
    c.restore()
  } else c.drawImage(art[key],sx,sy,sw,sh,x,y,w,h)
}

// The field guide and the combat sprite share the same gun, mount and bogie.
export function drawRailCart(c,art,x,y,railY,flip) {
  railSprite(c,art,'iron',0,x-38,railY-22,76,22)
  const deck=railY-25
  for(const dx of [-22,12]){
    rect(c,'#171421',x+dx,deck+3,10,5)
    rect(c,'#86554e',x+dx+1,deck+3,8,3)
  }
  rect(c,'#171421',x-37,deck-1,74,6)
  rect(c,'#8c6244',x-36,deck,72,1)
  rect(c,'#573341',x-35,deck+1,70,2)
  for(let i=-31;i<=31;i+=10)rect(c,'#e1a96b',x+i,deck+1,1,1)
  railSprite(c,art,'iron',7,x-39,y-24,78,36,flip)
}

export function railLabel(c,text,x,y,color='#ffe391') {
  c.save()
  c.font='bold 9px "Microsoft YaHei",sans-serif'
  c.textAlign='center'
  c.textBaseline='middle'
  const w=Math.ceil(c.measureText(text).width)+10
  rect(c,'#040e1dE8',x-w/2,y-7,w,14)
  rect(c,color,x-w/2,y-7,1.6,14)
  c.fillStyle=color
  c.fillText(text,x,y+.1)
  c.restore()
}
