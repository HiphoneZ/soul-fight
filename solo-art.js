import { prepareWalker, walkFrame } from './walk-art.js'
import { flashSprite, lightSprite, surface } from './render.js'
import { fighterRegions } from './fighter-regions.js'

// Exclude the painted prop at the grip so one world-size blade can change
// hands without resizing along with a character or pose. Source atlas pixels.
const gripCuts = {
  breakfall6:[[1212,648],[1290,648],[1290,883],[1212,883]],
  // Neighbouring boots and hands overlap the rectangular crop in these sheets.
  'crosscut-lin6':[[429,1110],[444,1110],[444,1198],[429,1198]],
  'crosscut-lin7':[[430,884],[446,884],[446,1100],[430,1100]],
  'swallow-rivals4':[[416,540],[480,540],[480,691],[416,691]],
  'swallow-rivals5':[[424,695],[490,695],[490,840],[424,840]],
  'swallow-crew5':[[431,720],[452,720],[452,860],[431,860]],
  'p4-lesson0':[[530,99],[558,99],[558,230],[530,230]],
  'p4-lesson1':[[530,350],[561,350],[561,453],[530,453]],
  dao0:[[330,261],[477,141],[482,249],[357,298]],
  dao1:[[1137,215],[1325,215],[1325,310],[1137,310]],
  dao2:[[208,493],[400,493],[400,541],[210,616]],
  dao3:[[1113,757],[1290,762],[1290,886],[1090,830]],
  boarders0:[[302,33],[402,0],[492,0],[495,38],[336,81]],
  boarders1:[[1388,183],[1613,184],[1613,281],[1390,276]]
}

// Atlas gutters vary slightly between poses. Preserve the foot line even when
// a raised hand, ponytail or extended blade crosses the regular grid.
const art = {}
const prepared = new Set()
const regions = {
  ...fighterRegions,
  signature:[[33,45,1470,448],[456,594,618,373]],
  // Patrolling riflemen share the same uniform as the standing sniper.
  // The wider launcher needs its own pose to line up with the lob origin.
  line:[[66,50,397,444],[481,50,514,444],[60,535,395,461]],
  fire:[[82,43,562,649],[671,194,712,500]],
  tube:[[13,47,1216,1166]],
  patrol:[[15,42,370,366],[408,65,477,321],[887,42,420,365],[1309,54,464,359],
    [13,475,412,372],[438,472,441,377],[890,496,429,333],[1320,459,454,396]],
  armor:[[6,46,434,356],[444,11,439,410],[883,71,441,287],[1327,28,447,378],
    [9,448,422,421],[434,454,454,394],[889,569,437,194],[1331,563,443,212]],
  elite:[[0,0,442,427],[444,0,444,427],[906,0,420,427],[1364,0,404,427],
    [0,447,443,433],[444,447,444,433],[890,445,438,432],[1380,534,342,330]],
  parts:[[20,0,319,350],[430,3,220,326],[751,28,302,290],[1152,0,237,345],
    [0,352,359,350],[395,330,296,367],[765,344,254,365],[1055,405,393,241],
    [0,707,365,378],[379,698,331,388],[715,702,371,383],[1086,693,362,393]],
  // Store weapon poses separately. Extending the sprite never scales its wearer.
  dao:[[99,116,384,340],[670,140,656,317],[207,487,446,422],[767,572,524,328]],
  staff:[[229,180,388,340],[949,37,342,482],[162,557,478,362],[785,582,661,337]],
  boarders:[[187,0,416,505],[813,84,800,422],[49,521,657,418],[793,540,833,393]],
  sidearms:[[76,83,1634,230],[68,341,1646,251],[62,604,1649,251]],
  lu:[
    [62,33,242,290],[387,34,331,285],[766,31,296,287],[1109,0,291,319],
    [16,375,342,308],[392,457,320,228],[734,374,352,224],[1125,396,286,290],
    [22,743,302,315],[333,770,412,288],[748,711,324,346],[1096,782,352,276]
  ],
  lin:[
    [62,38,256,307],[384,45,332,298],[733,34,336,310],[1094,17,301,322],
    [16,373,345,325],[388,435,328,263],[720,368,362,244],[1116,392,283,305],
    [29,744,297,315],[365,735,380,324],[748,727,320,331],[1090,762,358,298]
  ],
  coast:[
    [0,45,874,404],[930,0,811,474],[12,535,866,285],[975,476,720,379]
  ],
  crew:[
    [4,1,267,310],[301,0,327,311],[632,1,277,308],[918,4,336,307],
    [15,314,267,311],[312,313,261,314],[615,310,269,314],[908,314,346,311],
    [8,628,260,309],[304,631,324,305],[631,628,246,309],[894,626,360,313],
    [0,942,264,312],[301,944,310,310],[615,943,282,311],[900,944,354,310]
  ]
}
const poseWidth={lu:306,lin:306,dao:354,staff:314,boarders:314,sidearms:242}
const named={
  coast:['raft','hatch','dagger','beacon'],
  patrol:['welder','glider','spider','lightblade','orbit','repair','escort','courier'],
  armor:['launcher','nest','turbine','battery','commander','redTank','missile','wing'],
  elite:['scorpion','scorpionOpen','symbiote','towerOpen','maglev','smelter','archon','bareCore'],
  parts:['fogBell','oilDrum','steelLock','core','iceRelay','quench','siegeMirror','welderGun',
    'prow','recorder','console','secret']
}
export const portraitFrames={
  'pier-captain':{w:1254,h:1254,poses:regions['pier-captain']},
  'ice-instructor':{w:1774,h:887,poses:regions['ice-instructor']},
  'p2-signature':{w:1536,h:1024,poses:regions.signature},
  'p2-line':{w:1536,h:1024,poses:regions.line},
  'chase-boarders':{w:1774,h:887,poses:[,,[952,17,335,400]]},
  'p4-anchor':{w:1448,h:1086,poses:regions['p4-anchor']},
  'p4-mist':{w:1448,h:1086,poses:regions['p4-mist']},
  'p4-pilot':{w:1448,h:1086,poses:regions['p4-pilot']},
  'p3-patrol':{w:1774,h:887,poses:regions.patrol},
  'p3-armor':{w:1774,h:887,poses:regions.armor},
  'p3-elite':{w:1774,h:887,poses:regions.elite},
  'p3-parts':{w:1448,h:1086,poses:regions.parts},
  'p2-crew':{w:1254,h:1254,poses:regions.crew},
  'p2-staff':{w:1671,h:941,poses:regions.staff},
  'p2-boarders':{w:1672,h:941,poses:regions.boarders}
}

const tiles = {
  rescue:[4,2,'runner0','runner1','runner2','runner3','diver0','diver1','diver2','diver3'],
  works:[4,3,'shutter','heatValve','chain','mirror','magnetHook','pipe','ballast','rod','armory','med','lamp','tug'],
  gear:[2,3,'arcGun','cryoGun','acidGun','airGun'],
  infantry:[4,2,'arc','cryo','acid','air','searchlight','mine','carrier','weather'],
  motors:[4,2,'sentry','frostVan','driller','tesla','magnet','naked','diver','prism']
}
export async function readArt(name) {
  const image = new Image()
  image.src = 'art/'+name+'.webp'
  await image.decode()
  return image
}

export async function prepareAtlas(name) {
  // The keyed frames already outlive individual games. Reuse them without
  // keeping the much larger source sheet or rebuilding its lit silhouettes.
  if (prepared.has(name)) return
  const fullName=Object.hasOwn(fighterRegions,name)
  // Hero-only moves never use the white damage flash. Keep one canvas per pose.
  const heroMove=name==='chest-kicks' || /^(burst|twin|chain|spin|torrent|swallow|wheel|combos|jab|backfist|steel|crosscut|aerial)-/.test(name)
  const image=await readArt(fullName?name:(named[name] && name!=='coast'?'p3-':'p2-')+name)
  const poses = regions[name]
  const store = (key,x,y,w,h) => {
    const k = Math.min(1,(poseWidth[name] || (fullName?340:poses?182:230))/Math.max(w,h))
    const frame = surface(Math.round(w*k),Math.round(h*k),1,(c)=>{
      c.imageSmoothingQuality = 'high'
      const cut=gripCuts[key]
      if (cut) {
        c.beginPath()
        c.rect(0,0,c.canvas.width,c.canvas.height)
        const [first,...rest]=cut
        c.moveTo((first[0]-x)*c.canvas.width/w,(first[1]-y)*c.canvas.height/h)
        for (const [px,py] of rest) c.lineTo((px-x)*c.canvas.width/w,(py-y)*c.canvas.height/h)
        c.closePath()
        c.clip('evenodd')
      }
      c.drawImage(image,x,y,w,h,0,0,c.canvas.width,c.canvas.height)
    })
    const normal = poses || name==='infantry' || name==='motors' ? lightSprite(frame) : frame
    prepareWalker(key,normal)
    art[key] = {normal, hit:heroMove?normal:flashSprite(normal)}
  }
  if (poses) {
    poses.forEach((box,i) => store(named[name]?named[name][i]:name+i,...box))
  } else {
    const [cols,rows,...keys]=tiles[name]
    const width=image.width/cols, height=image.height/rows
    keys.forEach((key,i) => store(key, Math.round(i%cols*width), Math.round(Math.floor(i/cols)*height),
      Math.floor(width), Math.floor(height)))
  }
  prepared.add(name)
}

export function piece(c,key,x,y,w,h,flash=false,stride=null) {
  if (!flash && stride!==null) return walkFrame(c,key,stride,x,y+h/2,w,h)
  c.drawImage(flash?art[key].hit:art[key].normal,x-w/2,y-h/2,w,h)
}

// The compact pistol is much taller relative to its length than Lu's rifle.
// Keep the same profiles when they leave the crate and appear in a hero's hands.
export function drawMainGun(c,pilot,x,y,width) {
  const index=pilot==='lin'?1:0
  const [,,w,h]=regions.signature[index]
  piece(c,'signature'+index,x,y,width,width*h/w)
}

export function fighterFrame(c,key,x,y,height,anchor=0.5,hit=false,stride=null) {
  const frame=hit?art[key].hit:art[key].normal
  const w=height*frame.width/frame.height
  if (!hit && stride!==null) return walkFrame(c,key,stride,x+(.5-anchor)*w,y,w,height)
  c.drawImage(frame,x-anchor*w,y-height,w,height)
}
