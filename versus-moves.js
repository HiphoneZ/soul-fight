import { playerMoves } from './duel-moves.js'
import { cast,styles } from './versus-roster.js'

// A frame is 1/60 s. Advance, withdrawal and contact all use arena pixels.
// "reach" measures from the attacker's centre to the defender's centre.
const strike=(start,live,recovery,reach,damage,options={})=>({
  start,end:start+live,duration:start+live+recovery,reach,damage,
  level:'mid',cue:'fist',push:9,...options
})
const leg={cue:'kick',heavy:true,push:17}
const ender={finish:true,push:32,cue:'punch'}
const force={level:'break',push:48,finish:true}
const low={level:'low',finish:true,low:true,push:24}
const rise={anti:true,push:31,cue:'hook'}
const lift={launch:true,push:8,cue:'heel'}
const blade={edge:true,cue:'twin',wind:'twinAir'}
const rod={edge:true,cue:'hook',wind:'swing'}
const sword={edge:true,cue:'cleave',wind:'saber'}
const grasp={level:'hold',pair:'throw',wind:'redWarn',cue:'boot'}
const base={
  jab:strike(6,4,11,59,6,{light:true}),
  hook:strike(7,4,13,65,7,{light:true,cue:'hook'}),
  smash:strike(10,6,18,76,10,ender),
  kick:strike(9,5,14,73,10,leg),
  heel:strike(10,6,17,78,11,{...leg,push:38,cue:'heel'}),
  drive:strike(10,6,16,66,9,{advance:35,light:true}),
  back:strike(13,5,20,75,12,{retreat:18,cue:'hook'}),
  knee:strike(13,6,20,62,12,{advance:43,cue:'heel'}),
  recoil:strike(13,6,21,77,11,lift),
  rise:strike(7,7,19,62,12,rise),
  sweep:strike(10,5,18,76,10,{...low,cue:'boot'}),
  air:strike(6,12,7,79,10,{level:'high',cue:'kick',push:14}),
  plunge:strike(8,12,7,66,10,{level:'high',cue:'hook',push:17}),
  step:strike(2,14,9,0,0,{level:'evade',wind:'dash'}),
  super:strike(14,7,25,82,0,{level:'break',pair:'special',advance:35,wind:'resonance'})
}

const hero=(skin)=>{
  const table={...base}
  const lin=skin==='lin'
  for(const [name,spec] of Object.entries(playerMoves[skin])){
    if(name==='super'||name==='step')continue
    const old=base[name]
    table[name]={...old,...spec,level:old.level,name,
      damage:Math.max(4,spec.damage-(name==='recoil'?3:name==='smash'?2:0))}
  }
  table.jab.reach=lin?56:55
  table.knee.advance=lin?44:42
  if(!lin){
    table.jab.start++
    table.jab.end++
    table.jab.duration+=2
    table.hook.damage--
    table.kick.damage--
    table.rise.damage--
    table.recoil.damage--
  }
  table.recoil.push=9
  table.back={...table.back,retreat:lin?16:24,returning:lin?20:27,cue:'punch'}
  table.knee.cue='kick'
  table.rise.reach=lin?60:58
  // Ring rivals can be out-ranged, so fast entrants pay for a miss.
  for(const name of ['drive','knee','recoil','rise','sweep']){
    const a=table[name]
    a.damage-=name==='drive'?3:2
    const extra=name==='drive'?3:name==='recoil'?4:1
    a.start+=extra
    a.end+=extra
    a.duration+=extra+(name==='drive'?7:4)
  }
  table.recoil.reach=lin?73:75
  table.drive.push=5
  table.drive.advance=lin?29:25
  table.drive.duration+=3
  table.plunge.cue='punch'
  table.super={...base.super,advance:lin?39:34,reach:lin?74:76,start:16}
  table.toss=strike(9,4,22,62,18,{...grasp,pair:'toss',defendable:true})
  for(const button of ['j','k'])table['flurry'+button]=strike(9,4,21,83,0,
    {pair:'flurry',button,wind:'rush',advance:19})
  table.signature=strike(13,4,25,68,0,{pair:'signature',level:'high',wind:'rush',advance:21,cue:'kick'})
  return table
}
const variants={
  lu:hero('lu'),lin:hero('lin'),
  captain:{
    jab:strike(5,4,11,62,7,{...rod,light:true}),
    hook:strike(7,4,14,86,7,{...rod,light:true}),
    smash:strike(13,6,23,97,13,{...rod,...ender}),
    drive:strike(11,5,20,115,13,{...rod,tip:70,push:42,advance:16,brace:true}),
    back:strike(14,5,21,111,12,{...rod,tip:66,push:39,retreat:19,brace:true}),
    knee:strike(26,6,28,99,17,{...rod,...force,advance:31,cue:'punch'}),
    recoil:strike(15,5,23,86,11,{...rod,...lift,anti:true}),
    rise:strike(8,7,20,85,13,{...rod,...rise}),
    sweep:strike(14,6,22,106,11,{...rod,...low,tip:66}),
    plunge:strike(10,9,11,82,12,{...rod,level:'high'}),
    super:strike(18,7,28,104,0,{...rod,level:'break',pair:'special',advance:19,wind:'resonance'})
  },
  instructor:{
    jab:strike(5,3,13,59,5,{...blade,light:true}),
    hook:strike(5,4,13,63,6,{...blade,light:true,cue:'backhand',advance:5}),
    smash:strike(9,5,19,78,10,{...blade,...ender,cue:'scissor',advance:12}),
    drive:strike(11,4,21,60,5,{...blade,light:true,advance:42}),
    back:strike(11,5,14,64,10,{...blade,retreat:16,returning:7}),
    withdraw:strike(3,6,6,0,0,{level:'feint',retreat:43,wind:'dash'}),
    delayed:strike(10,5,23,78,11,{...blade,...low,advance:21,cue:'backhand'}),
    knee:strike(15,6,19,66,12,{...leg,advance:55}),
    recoil:strike(11,5,19,68,10,{...blade,...lift,cue:'scissor'}),
    rise:strike(7,6,19,64,11,{...blade,...rise,cue:'scissor'}),
    sweep:strike(9,5,17,76,10,{...blade,...low,cue:'backhand'}),
    plunge:strike(8,13,9,67,12,{...blade,level:'high'}),
    super:strike(14,8,25,75,0,{...blade,level:'break',pair:'special',advance:42,wind:'resonance'})
  },
  anchor:{
    jab:strike(6,5,11,64,8,{light:true}),
    hook:strike(9,5,14,68,9,{light:true,cue:'hook'}),
    smash:strike(12,6,23,72,14,ender),
    drive:strike(16,10,24,62,13,{advance:101,armor:1,brake:25,cue:'punch',wind:'rush',push:25}),
    back:strike(14,5,27,62,21,{...grasp,advance:16}),
    knee:strike(15,10,23,70,12,{...low,advance:96,cue:'boot'}),
    recoil:strike(23,7,26,78,18,{...force,anti:true,cue:'punch',advance:18}),
    rise:strike(7,10,24,76,19,{...grasp,anti:true,level:'sky'}),
    kick:strike(10,6,13,76,12,leg),
    plunge:strike(12,12,13,70,15,{level:'high',cue:'punch',finish:true}),
    super:strike(13,6,28,62,0,{...grasp,pair:'special',advance:41,wind:'resonance'})
  },
  mist:{
    jab:strike(5,4,10,60,6,{...blade,light:true}),
    hook:strike(6,4,13,66,6,{...blade,light:true,cue:'backhand'}),
    smash:strike(9,6,18,75,10,{...blade,...low,cue:'scissor'}),
    sweep:strike(9,6,18,79,10,{...low,...blade,cue:'backhand'}),
    drive:strike(11,7,17,74,12,{...blade,advance:84,push:23}),
    back:strike(32,5,21,78,16,{...blade,phase:'through',push:30,wind:'cloak'}),
    recoil:strike(33,5,21,81,16,{...blade,phase:'decoy',push:27,wind:'cloak'}),
    knee:strike(20,8,19,65,13,{...blade,level:'high',advance:74,leap:58,cue:'scissor'}),
    rise:strike(8,6,18,68,12,{...blade,...rise,cue:'backhand'}),
    plunge:strike(7,12,9,66,11,{...blade,level:'high'}),
    super:strike(14,7,22,77,0,{...blade,level:'break',pair:'special',advance:48,wind:'resonance'})
  },
  pilot:{
    jab:strike(6,4,11,62,7,{light:true}),
    hook:strike(8,5,13,64,8,{light:true,cue:'hook'}),
    smash:strike(11,6,19,67,12,ender),
    drive:strike(16,9,24,57,15,{armor:1,brake:25,advance:83,cue:'punch',wind:'rush',push:38}),
    back:strike(3,17,23,68,19,{level:'counter',cue:'hook',wind:'swing'}),
    knee:strike(21,6,24,72,15,{...force,advance:32,cue:'punch'}),
    recoil:strike(16,5,27,55,17,{...grasp,advance:16}),
    rise:strike(7,8,17,66,12,{...rise,airArmor:1}),
    super:strike(14,8,26,71,0,{level:'break',pair:'special',advance:47,wind:'resonance'})
  },
  staff:{
    jab:strike(7,4,11,81,6,{...rod,light:true}),
    hook:strike(7,4,14,88,6,{...rod,light:true}),
    smash:strike(21,6,21,0,17,{level:'signal',ring:31,cue:'arcShot',wind:'beaconTone'}),
    drive:strike(11,5,19,92,8,{...rod,light:true,tip:60,advance:25}),
    back:strike(27,6,23,0,15,{level:'signal',retreat:9,ring:28,cue:'arcShot',wind:'beaconTone'}),
    knee:strike(15,6,20,92,11,{...low,...rod,advance:23}),
    recoil:strike(22,6,23,94,15,{...rod,...force,advance:12}),
    rise:strike(9,7,21,78,11,{...rod,...rise}),
    plunge:strike(9,10,9,85,11,{...rod,level:'high'}),
    super:strike(24,51,22,0,17,{level:'signal',retreat:24,ring:32,wind:'resonance',cue:'arcShot'})
  },
  helan:{
    jab:strike(6,4,11,68,8,{light:true,cue:'hook'}),
    hook:strike(8,5,15,79,8,{...sword,light:true,cue:'dao'}),
    smash:strike(13,6,24,103,13,{...sword,...ender,cue:'cleave',heat:18}),
    drive:strike(13,7,22,114,16,{...sword,tip:65,advance:34,heat:24,push:40}),
    back:strike(19,18,23,0,4,{level:'burst',heat:40,wind:'latch'}),
    knee:strike(15,9,21,69,14,{advance:101,armor:1,brake:22,heat:34,push:26,cue:'punch',wind:'rush'}),
    followcut:strike(13,7,23,102,11,{...sword,...force,advance:16,heat:11}),
    recoil:strike(7,20,13,0,0,{level:'vent',wind:'steamRelease'}),
    rise:strike(10,8,21,88,14,{...sword,...rise,cue:'dao',heat:19}),
    sweep:strike(14,6,24,99,12,{...sword,...low,heat:18}),
    plunge:strike(12,10,12,90,14,{...sword,level:'high',heat:19}),
    super:strike(14,7,24,106,0,{...sword,level:'break',advance:41,pair:'special',heat:55,wind:'resonance'})
  }
}
const names={jab:'轻击',hook:'二段',smash:'收势',kick:'重腿',heel:'追踢',drive:'突进',back:'回身',
  knee:'进击',recoil:'挑踢',rise:'对空',sweep:'扫腿',air:'跳踢',plunge:'跳击',step:'闪避',toss:'后投',
  withdraw:'回锋',delayed:'抹踝',flurryj:'凌空连环拳',flurryk:'凌空连环踢',signature:'日字冲拳'}
const labels={
  lu:{drive:'弓步直拳',back:'回身鞭拳',recoil:'旋身挑踢',rise:'上勾拳',toss:'撼山背摔'},
  lin:{drive:'疾进穿掌',back:'撤步回鞭',recoil:'燕旋挑踢',rise:'沉身上勾拳',flurryj:'凌空连环掌',signature:'燕落千钧',toss:'回燕引摔'},
  captain:{drive:'截港平刺',back:'退步点棍',knee:'砸闸',rise:'撩棍',sweep:'横扫'},
  instructor:{drive:'近身抢刺',hook:'追刃',smash:'交叉斩',back:'回刃',rise:'双刃上挑'},
  anchor:{drive:'深海破浪',back:'铁臂擒抱',knee:'水压滑铲',recoil:'重锚拳',rise:'凌空捕捉'},
  mist:{drive:'寒霜穿刺',back:'灰雾绕背',recoil:'雾中虚影',knee:'跃空下劈',rise:'雾刃上挑'},
  pilot:{drive:'铁山靠',back:'借力反摔',recoil:'过肩摔',knee:'开山掌',rise:'托天掌'},
  staff:{jab:'短点',hook:'回点',smash:'两短一长',drive:'送灯',back:'引航灯',knee:'扫潮',rise:'引灯上挑'},
  helan:{drive:'破浪横斩',back:'臂炮点射',knee:'过载冲锋',followcut:'赤刃追斩',recoil:'开甲散热',rise:'赤刃上撩'}
}
export const moves={}
for(const id of styles){
  const table=moves[id]={}
  for(const [name,s] of Object.entries({...base,...variants[id]})){
    const title=name==='super'?cast[id].super:labels[id][name]||names[name]
    table[name]={...s,name,title}
  }
}
