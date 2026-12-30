import { cast,squares,levels,halls,keysGuide,rollStyle,skillLabels } from './versus-roster.js'
import { Bout,pad } from './versus-match.js'
import { Computer } from './versus-ai.js'
import { Feedback,loadMenuArt,loadArena,paintMatch } from './versus-art.js'
import { fitBattleCanvas } from './render.js'
import { play,setStageAudio,setMusic,pauseMusic,musicVolume,setMusicVolume,unlock,stageAmbience } from './audio.js'
import { score } from './score.js'

// 《格斗角色平衡设计与自动化对战评估方案》第六节
const balanceRules=[
  '不许让任何一套打法在面对特定对手时失去可行的取胜手段。',
  '不许出现无限连击，也不许靠反复挑空形成死循环。',
  '不许用一套无法中断的连段直接击败正常满血的对手。',
  '不许靠反复使用同一招稳定击败所有对手。',
  '不许让远距离角色永久封锁近战角色。',
  '不许让墙角的连续压制困住对手，使其完全无法脱身。',
  '不许让高收益攻击缺少与收益相称的距离限制、资源消耗或收招风险。',
  '不许让强力特殊能力缺少可识别的应对信号或切实可行的应对手段。',
  '不许让任何难度的电脑直接读取玩家当前按键。',
  '不许在调参后漏查受影响角色与其余任何一套打法的对局，也不许漏记调整前后的对比证据。'
]

const seed=()=>Math.floor(Math.random()*4294967296)
const name=id=>id==='random'?'随机':cast[id].name
const short=id=>id==='pilot'?'秦望 · 拳架':id==='staff'?'秦望 · 灯杖':name(id)
const slot=id=>squares.indexOf(id==='staff'?'pilot':id)
const cursor=(n,count)=>((n%count)+count)%count
const player=i=>i?'CPU':'1P'
const keymap={KeyA:'a',KeyD:'d',KeyS:'s',KeyW:'w',KeyJ:'j',KeyK:'k',KeyI:'i',KeyL:'l',
  ArrowLeft:'a',ArrowRight:'d',ArrowDown:'s',ArrowUp:'w',Space:'w'}
const numbers=n=>'0'+(n+1)
const btn=(doWhat,caption,cls='')=>'<button type="button" class="'+cls+'" data-vs="'+doWhat+'">'+caption+'</button>'
const ink=(id,side=0)=>{
  const i=cast[id].art
  const flip=!!side!==(id==='helan')?-1:1
  return '<span class="vs-photo" aria-hidden="true" style="--u:'+i%3*50+'%;--v:'+Math.floor(i/3)*50+'%;--flip:'+flip+'"></span>'
}
function portrait(id,i,editing){
  const f=cast[id],stats=f.stars.map((n,j)=>'<div><span>'+skillLabels[j]+'</span><b aria-label="'+n+' 星">'+
    [1,2,3,4,5].map(s=>'<i'+(s<=n?' class="lit"':'')+'></i>').join('')+'</b></div>').join('')
  return '<section class="vs-player vs-side'+i+(editing?' editing':'')+'" aria-label="'+player(i)+' '+f.name+'">'+
    '<div class="vs-illustration">'+ink(id,i)+'</div><span class="vs-id">'+player(i)+'</span>'+
    '<div class="vs-meta"><div class="vs-name"><strong>'+f.name+'</strong><span>'+f.style+'</span></div>'+
    '<div class="vs-stats">'+stats+'</div><p class="vs-line">'+f.summary+'</p></div></section>'
}

const touch=matchMedia('(pointer:coarse)')
const buttons={A:'←',D:'→',W:'↑',S:'↓',J:'主攻',K:'腿',L:'闪避',I:'必杀'}
const touchText=s=>s.replace('W 可替换为空格。','').replace(' / 空格','')
  .replace(/[ADWSJKLI]/g,key=>buttons[key])
function guideRow([cmd,move,detail]){
  if(touch.matches){
    cmd=touchText(cmd)
    detail=touchText(detail)
  }
  return '<div class="vs-row"><b>'+cmd+'</b><strong>'+move+'</strong><span>'+detail+'</span></div>'
}
function commandList(id){
  const p=cast[id]
  const extra=id==='lu'||id==='lin'?[
    ['前 + W + K','凌空连环踢','与六连拳掌、自动追击共用 15 秒冷却。'],
    ['挑空后 W + J / K','空中追击','可再点两次 J 或 K 混追。带前方向起手可自动追击六次。'],
    ['A + D + J',id==='lu'?'撼山背摔':'回燕引摔','贴身把人摔到身后。对方格挡时抓不住。']
  ]:[]
  return [...p.moves,...extra,['满气 I',p.super,p.finisher]].map(guideRow).join('')+
    '<p class="vs-weak"><strong>对手怎么破</strong>　'+p.answer+'</p>'
}
function choices(items,selected,side=''){
  return '<nav class="vs-choices '+side+'">'+items.map(([action,title],i)=>btn(action,title,selected===i?'on':'')).join('')+'</nav>'
}

function silenceKeys(v){
  v.held.clear()
  v.taps=0
  v.acc=0
}

// Campaign state and the hidden duel director do not enter this controller.
// Choosing a side, winning a set or quitting changes only this menu session.
export class Versus{
  constructor(host,exit,controls,readPlan){
    this.readPlan=readPlan
    this.host=host
    this.exit=exit
    this.controls=controls
    this.ids=['lu','lin']
    this.level=1
    this.hall=0
    this.held=new Map()
    this.panel=null
    this.request=0
    this.audioButton=document.getElementById('sound')
    this.displayButton=document.getElementById('fullscreen')
    const toolLabels=()=>{
      if(this.panel!=='pause')return
      this.layer.querySelector('[data-vs="audio"]').textContent=this.audioButton.title
      if(document.fullscreenEnabled)this.layer.querySelector('[data-vs="display"]').textContent=this.displayButton.title
    }
    this.audioButton.addEventListener('click',toolLabels)
    document.addEventListener('fullscreenchange',toolLabels)
    this.size=new ResizeObserver(()=>{this.dirty=true})
    this.host.addEventListener('click',e=>{
      const target=e.target.closest('[data-vs]')
      if(target)this.action(target.dataset.vs)
    })
    this.host.addEventListener('pointerover',e=>{
      const target=e.target.closest('[data-slot]')
      if(e.pointerType==='mouse'&&target&&!this.panel)this.preview(+target.dataset.slot)
    })
    this.host.addEventListener('input',e=>{
      if(e.target.id!=='vsVolume')return
      setMusicVolume(e.target.valueAsNumber)
      this.layer.querySelector('output').value=musicVolume+'%'
    })
  }
  async prepare(){
    this.art=await loadMenuArt()
    this.host.style.setProperty('--vs-sheet','url("'+this.art.portraits.src+'")')
  }
  open(){
    this.host.innerHTML='<canvas id="versusCanvas" aria-label="格斗擂台" hidden></canvas><div class="vs-menu"></div><div class="vs-layer" hidden></div>'
    this.canvas=this.host.querySelector('canvas')
    this.ctx=this.canvas.getContext('2d')
    this.size.observe(this.canvas)
    this.dirty=true
    this.menu=this.host.querySelector('.vs-menu')
    this.layer=this.host.querySelector('.vs-layer')
    this.pick(0)
  }
  focus(){
    this.host.focus({preventScroll:true})
  }
  music(){
    const id=halls[this.hall].music
    setStageAudio(id)
    setMusic(score[id],score[id])
  }
  pick(side){
    this.request++
    silenceKeys(this)
    this.phase='pick'
    this.game=this.assets=this.bot=null
    this.menu.inert=false
    this.panel=null
    this.side=side
    this.highlight=slot(this.ids[Math.min(side,1)])
    this.setting=0
    this.layer.hidden=this.canvas.hidden=true
    this.menu.hidden=false
    this.controls(false)
    this.focus()
    setStageAudio()
    setMusic(score.menu)
    this.refresh()
  }
  previewIds(){
    const list=this.ids.slice()
    if(this.side<2){
      const id=squares[this.highlight]
      if(id!=='random')list[this.side]=id==='pilot'&&this.ids[this.side]==='staff'?'staff':id
    }
    return list
  }
  preview(index){
    if(this.side>1||this.highlight===index||this.phase!=='pick')return
    this.highlight=index
    for(const el of this.menu.querySelectorAll('[data-slot]'))el.classList.toggle('active',+el.dataset.slot===index)
    this.wings()
    play('clearTick')
  }
  wings(){
    const ids=this.previewIds()
    for(let i=0;i<2;i++)this.menu.querySelector('.vs-wing'+i).innerHTML=portrait(ids[i],i,i===this.side)
    const sub=this.menu.querySelector('.vs-motto')
    if(sub)sub.textContent=this.highlight===4?'八人等概率，秦望再随机选架势':cast[ids[this.side]].line
  }
  grid(){
    const id=this.side
    return '<div class="vs-stage-title"><i></i><strong>'+(id?'选择电脑对手':'选择出战角色')+'</strong><i></i></div>'+
      '<div class="vs-grid">'+squares.map((who,i)=>{
        const pinned=id===1&&i===slot(this.ids[0])
        const avatar=who==='pilot'&&this.ids[id]==='staff'?'staff':who
        return '<button type="button" aria-label="'+name(who)+'" data-slot="'+i+'" data-vs="select-'+i+'" class="vs-tile'+
          (this.highlight===i?' active':'')+(pinned?' chosen':'')+'">'+
          (who==='random'?'<strong>?</strong>':ink(avatar))+'<span class="vs-tile-name">'+name(who)+'</span>'+
          (pinned?'<i>1P</i>':'')+'</button>'
      }).join('')+'</div><div class="vs-motto"></div>'
  }
  settings(){
    const diff=levels[this.level]
    return '<div class="vs-stage-title"><i></i><strong>对战设定</strong><i></i></div>'+
      '<div class="vs-option'+(this.setting===0?' current':'')+'"><b>电脑难度</b>'+
      choices(levels.map((d,i)=>['level-'+i,d.name]),this.level)+
      '<div class="vs-hint">'+diff.note+'</div></div>'+
      '<div class="vs-option'+(this.setting===1?' current':'')+'"><b>擂台</b><div class="vs-locations">'+
      halls.map((h,i)=>btn('hall-'+i,'<img alt="" src="'+this.art.backdrops[i].src+'"><span>'+h.name+'</span>',i===this.hall?'on':'')).join('')+
      '</div></div><p class="vs-rule">每局 60 秒　·　双方 100 HP　·　三局两胜</p>'+
      btn('fight','开始对战 <small>J</small>','vs-go')
  }
  refresh(){
    const ready=this.side===2
    this.menu.style.setProperty('--active',this.side===1?'var(--ice)':'var(--gold)')
    this.menu.innerHTML='<div class="vs-back" style="background-image:url(&quot;'+this.art.backdrops[this.hall].src+'&quot;)"></div>'+
      '<div class="vs-heading">'+btn('back',this.side?'‹ 上一步':'‹ 主菜单')+
      '<div><span>SOUL FIGHT</span><strong>独立格斗</strong></div>'+
      '<nav>'+btn('plan','策划笔记 <small>B</small>')+btn('guide','出招表 <small>Q</small>')+'</nav></div>'+
      '<div class="vs-wing0"></div><div class="vs-wing1"></div>'+
      '<div class="vs-center'+(ready?' vs-config':'')+'">'+(ready?this.settings():this.grid())+'</div>'+
      '<div class="vs-nav"><span>'+(ready?'↑ ↓ 切换项目　← → 选择':'W A S D / 方向键　选择')+'</span>'+
      '<div>'+['出战','对手','设定'].map((v,i)=>'<b class="'+(i===this.side?'here':i<this.side?'done':'')+'">'+numbers(i)+' '+v+'</b>').join('')+'</div>'+
      '<span>J / Enter　'+(ready?'开战':'确定')+'　　K　返回</span></div>'
    this.wings()
  }
  select(index){
    const id=squares[index]
    if(id==='pilot'){
      this.stance=this.ids[this.side]==='staff'?1:0
      this.showStance()
    }else this.confirm(id==='random'?rollStyle():id)
  }
  confirm(id){
    this.ids[this.side]=id
    play('latch')
    this.pick(this.side+1)
  }
  showStance(){
    const items=['pilot','staff'].map((id,i)=>btn('stance-'+i,ink(id,this.side)+
      '<strong>'+cast[id].style+'</strong><span>'+cast[id].summary+'</span>',i===this.stance?'on':'')).join('')
    this.pop('stance','<h3>秦望 <em>选择架势</em></h3><div class="vs-stance">'+items+'</div>'+
      '<p>对战开始后，整场保持同一架势。</p>'+btn('back','返回选人'),'stance')
  }
  pop(panel,html,skin=''){
    this.panel=panel
    this.controls(false)
    silenceKeys(this)
    this.layer.hidden=false
    this.layer.innerHTML='<div class="vs-dialog vs-dialog-'+skin+'" role="dialog" aria-modal="true">'+html+'</div>'
    const dialog=this.layer.firstElementChild
    dialog.setAttribute('aria-label',dialog.querySelector('h3,strong').textContent)
    this.menu.inert=true
    this.focus()
  }
  dismiss(){
    this.panel=null
    this.layer.hidden=true
    this.layer.replaceChildren()
    this.menu.inert=false
    this.focus()
    silenceKeys(this)
    if(this.phase!=='pick'){
      this.music()
      this.controls(true)
    }
  }
  plan(){
    this.pop('plan','<div class="vs-booktop"><h3>策划笔记</h3>'+btn('back',touch.matches?'返回':'返回　K')+'</div>'+
      '<h4>十条平衡底线</h4><ol class="vs-manual vs-rules">'+
      balanceRules.map(rule=>'<li>'+rule.replace('不许','<b>不许</b>')+'</li>').join('')+'</ol>','plan')
    this.readPlan()
  }
  guide(tab){
    if(this.panel!=='guide'){
      this.previous=this.panel
      this.book=this.phase==='pick'?this.previewIds():this.ids.slice()
      if(this.phase!=='pick')pauseMusic()
    }
    this.tab=tab
    const shortcuts=['通用操作',...this.book.map((id,i)=>player(i)+' · '+short(id))]
    const intro=tab===0?'向对方为前，远离对方为后。左右换边时，前后方向随之互换。':
      cast[this.book[tab-1]].style+'　·　'+cast[this.book[tab-1]].line
    this.pop('guide','<div class="vs-booktop"><h3>出招表</h3>'+btn('back',touch.matches?'返回':'返回　K')+'</div>'+
      choices(shortcuts.map((n,i)=>['guide-'+i,n]),tab)+
      '<p class="vs-tip">'+intro+'</p><div class="vs-manual">'+
      (tab===0?keysGuide.map(guideRow).join(''):commandList(this.book[tab-1]))+'</div>','guide')
  }
  help(){
    if(this.panel==='guide')return this.back()
    if(this.panel==='pause')return this.guide(1)
    if(!this.panel&&(this.phase==='pick'||this.phase==='fight'||this.phase==='ready'))
      this.guide(this.phase==='pick'&&this.side===1?2:1)
  }
  pause(){
    if(this.panel||!['ready','fight','finish'].includes(this.phase))return
    pauseMusic()
    this.option=0
    this.pauseCard()
  }
  pauseCard(){
    const id=halls[this.hall].music
    this.options=[['resume','继续对战'],['guide','查看招式'],['reset','重新选人'],['quit','返回主菜单']]
    const display=document.fullscreenEnabled?btn('display',this.displayButton.title):''
    this.pop('pause','<div class="vs-tools">'+btn('audio',this.audioButton.title)+'<h3>对战暂停</h3>'+display+'</div><p>'+halls[this.hall].name+'　·　'+this.levelName+'　·　第 '+this.round+' 局</p>'+
      '<label class="vs-volume">♫ '+score[id].name+'<input type="range" min="0" max="100" value="'+musicVolume+'" id="vsVolume" aria-label="背景音乐音量"><output>'+musicVolume+'%</output></label>'+
      choices(this.options,this.option,'vs-stack'),'pause')
  }
  results(){
    const won=this.wins[0]===2,hero=this.ids[0],cpu=this.ids[1]
    const tally=this.record[0],side=won?0:1,id=this.ids[side]
    this.option=0
    this.options=[['rematch','再战一场'],['reset','重新选人'],['quit','返回主菜单']]
    pauseMusic()
    this.pop('result','<div class="vs-winner '+(won?'won':'lost')+'">'+ink(id,1)+
      '<strong>'+(won?'胜利':'惜败')+'</strong><b>'+this.wins[0]+' : '+this.wins[1]+'</b><div>'+short(hero)+'　对　'+short(cpu)+'</div>'+
      '<span>'+this.levelName+'　·　'+halls[this.hall].name+(this.draws?'　·　'+this.draws+' 平':'')+'</span></div>'+
      '<div class="vs-summary"><span>命中 <b>'+tally.hits+'</b></span><span>最高连击 <b>'+tally.chain+'</b></span><span>格挡 <b>'+tally.guards+'</b></span></div>'+
      choices(this.options,this.option),'result')
  }

  async begin(again=false){
    this.wins=[0,0]
    this.record=[{hits:0,guards:0,chain:0},{hits:0,guards:0,chain:0}]
    this.draws=0
    this.round=1
    this.levelName=levels[this.level].name
    this.menu.hidden=true
    this.phase='loading'
    const token=++this.request
    if(!again){
      this.pop('loading','<h3>准备擂台</h3><p>'+short(this.ids[0])+'　VS　'+short(this.ids[1])+'</p>'+
        '<div class="vs-load"></div>'+btn('back','取消'))
      try{
        const assets=await loadArena(this.ids,this.hall)
        if(this.request!==token)return
        this.assets=assets
      }catch(error){
        if(this.request!==token)return
        console.error(error)
        this.pop('failure','<h3>擂台载入失败</h3><p>请检查游戏资源或重新载入。</p>'+btn('fight','重试','vs-go')+btn('back','返回设定'))
        return
      }
    }
    this.canvas.hidden=false
    this.newRound()
    this.dismiss()
    if(document.hidden)this.pause()
  }
  newRound(){
    this.phase='ready'
    this.elapsed=0
    this.fx=new Feedback()
    this.game=new Bout(...this.ids,{emit:this.fx.cue.bind(this.fx),sound:(cue,guarded=false)=>play(cue,0,guarded)})
    this.bot=new Computer(this.level,seed())
    this.announced=false
    silenceKeys(this)
    play('clearTick')
  }
  scoreRound(){
    const {winner}=this.game.result
    if(winner===-1)this.draws++
    else this.wins[winner]++
    for(const [i,stats]of this.fx.tally.entries()){
      const all=this.record[i]
      all.hits+=stats.hits
      all.guards+=stats.guards
      all.chain=Math.max(stats.chain,all.chain)
    }
    this.phase='finish'
    this.elapsed=0
    this.landing=null
    silenceKeys(this)
    play(winner===0?'win':winner===1?'lost':'metalDoor')
  }
  settle(dt){
    if(this.elapsed<.19)return
    const g=this.game
    if(!this.landing){
      g.pairing=null
      g.shots.length=0
      const [a,b]=g.fighters
      const dir=Math.sign(b.x-a.x)||a.face
      const mid=Math.max(83,Math.min(429,(a.x+b.x)/2))
      this.landing=g.fighters.map((f,i)=>{
        f.face=i?-dir:dir
        f.move=f.launch=null
        f.hit=f.walk=f.stun=f.block=f.crack=f.safe=f.cooling=0
        f.guard=f.low=false
        const goal=Math.abs(a.x-b.x)<88?mid-f.face*46:f.x
        return {from:f.x,goal,y:f.y}
      })
    }
    const u=Math.min(1,(this.elapsed-.19)/.38)
    for(let i=0;i<2;i++){
      const f=g.fighters[i],s=this.landing[i]
      f.x=s.from+(s.goal-s.from)*u*(2-u)
      f.y=s.y*(1-u*u)
      f.red=Math.max(f.hp,f.red-dt*53)
    }
  }
  frame(dt,reduced){
    if(this.panel||this.phase==='pick'||this.phase==='loading')return
    this.elapsed+=dt
    stageAmbience()
    if(this.phase==='ready'){
      if(this.elapsed>.83&&!this.announced){play('rush');this.announced=true}
      if(this.elapsed>=1.38){
        this.phase='fight'
        this.elapsed=0
        this.taps=0
        this.focus()
      }
    }else if(this.phase==='finish'){
      this.settle(dt)
      if(this.elapsed>=1.68){
        if(this.wins.includes(2))return this.results()
        this.round++
        this.newRound()
      }
    }else{
      this.acc+=dt
      let bits=0
      for(const b of this.held.values())bits|=b
      while(this.acc>=1/120){
        const reply=this.bot.input(this.game,1)
        this.game.step(bits,reply,this.taps)
        this.taps=0
        this.acc-=1/120
        if(this.game.result){this.scoreRound();break}
      }
    }
    this.fx.age(dt,this.game)
    if(this.dirty||this.dpr!==devicePixelRatio){
      this.dpr=devicePixelRatio
      this.dirty=false
      fitBattleCanvas(this.ctx,true,this.dpr)
    }
    paintMatch(this.ctx,this,reduced)
  }
  leave(){
    this.request++
    silenceKeys(this)
    this.menu.inert=false
    this.layer.hidden=true
    this.game=this.assets=this.bot=null
    this.controls(false)
    this.size.disconnect()
    this.phase='closed'
    this.panel=null
    this.host.replaceChildren()
    this.exit()
  }
  back(){
    if(this.panel==='guide'){
      if(this.previous==='pause')return this.pauseCard()
      return this.dismiss()
    }
    if(this.panel==='plan'||this.panel==='stance'||this.panel==='pause')return this.dismiss()
    if(this.panel==='result')return this.pick(0)
    if(this.panel==='failure'||this.panel==='loading')return this.pick(2)
    if(this.phase!=='pick')return this.pause()
    if(this.side)return this.pick(this.side-1)
    this.leave()
  }
  action(value){
    const [verb,n]=value.split('-'),i=Number(n)
    unlock()
    if(verb!=='quit'&&verb!=='select'&&verb!=='stance')play('clearTick')
    switch(verb){
      case 'back':return this.back()
      case 'plan':return this.plan()
      case 'select':return this.select(i)
      case 'stance':return this.confirm(i?'staff':'pilot')
      case 'level':this.level=i;this.setting=0;this.refresh();this.focus();return
      case 'hall':this.hall=i;this.setting=1;this.refresh();this.focus();return
      case 'fight':return this.begin()
      case 'resume':return this.dismiss()
      case 'audio':return this.audioButton.click()
      case 'display':return this.displayButton.click()
      case 'rematch':return this.begin(true)
      case 'reset':return this.pick(0)
      case 'quit':return this.leave()
      case 'guide':return this.guide(n===undefined?this.phase==='pick'&&this.side===1?2:1:i)
    }
  }
  button(id,key,on){
    if(!on){this.held.delete(id);return}
    if(this.panel||this.phase!=='fight'&&this.phase!=='ready')return
    const b=pad[key]
    if(b){
      this.held.set(id,b)
      this.taps|=b
    }
  }
  key(e){
    const code=e.code
    if(e.type==='keyup'){this.held.delete(code);return}
    if(e.isComposing || e.ctrlKey || e.altKey || e.metaKey)return
    if(code==='Tab'){
      if(this.panel){
        const items=this.layer.querySelectorAll('button,input')
        const first=items[0],last=items[items.length-1]
        if(!this.layer.contains(e.target)||e.target===(e.shiftKey?first:last)){
          e.preventDefault()
          ;(e.shiftKey?last:first).focus({preventScroll:true})
        }
      }
      return
    }
    const btn=document.activeElement.closest('button,input')
    if(btn&&['Space','Enter'].includes(code))return
    if(btn&&btn.id==='vsVolume'&&code.startsWith('Arrow'))return
    const k=keymap[code]
    const x=k==='a'?-1:k==='d'?1:0,y=k==='w'&&code!=='Space'?-1:k==='s'?1:0
    const ok=k==='j'||code==='Enter'||code==='Space'
    if(code==='KeyB'&&this.phase==='pick'&&(!this.panel||this.panel==='plan')){
      e.preventDefault()
      if(!e.repeat)this.action(this.panel?'back':'plan')
      return
    }
    if(!(k||ok||code==='Escape'||code==='KeyP'||code==='KeyQ'))return
    e.preventDefault()
    if(e.repeat)return
    unlock()
    if(code==='Escape')return this.back()
    if(code==='KeyP'){
      if(this.panel==='pause')return this.dismiss()
      return this.pause()
    }
    if(code==='KeyQ')return this.help()
    if(!this.panel&&this.phase!=='pick'){
      if(code==='Enter'){
        if(this.phase==='ready')this.elapsed=1.36
        else if(this.phase==='finish'&&this.elapsed>.58)this.elapsed=1.67
      }else this.button(code,k,true)
      return
    }
    if(k==='k')return this.back()
    if(this.panel==='loading')return
    if(this.panel==='failure'){if(ok)this.begin();return}
    if(this.panel==='guide'||this.panel==='plan'){
      if(x&&this.panel==='guide')return this.guide(cursor(this.tab+x,3))
      if(y)this.layer.querySelector('.vs-manual').scrollBy(0,85*y)
      if(ok)this.back()
      return
    }
    if(this.panel==='stance'){
      if(x||y){this.stance=1-this.stance;this.showStance();play('clearTick')}
      if(ok)this.confirm(this.stance?'staff':'pilot')
      return
    }
    if(this.panel){
      if(x||y){
        this.option=cursor(this.option+(x||y),this.options.length)
        this.layer.querySelectorAll('.vs-choices button').forEach((el,i)=>el.classList.toggle('on',i===this.option))
        play('clearTick')
      }
      if(ok)this.action(this.options[this.option][0])
      return
    }
    if(this.side<2){
      if(x||y){
        const col=cursor(this.highlight%3+x,3),row=cursor(Math.floor(this.highlight/3)+y,3)
        this.preview(row*3+col)
        this.focus()
      }
      if(ok)this.select(this.highlight)
      return
    }
    if(x||y){
      if(y)this.setting=1-this.setting
      else if(this.setting===1)this.hall=cursor(this.hall+x,halls.length)
      else this.level=cursor(this.level+x,levels.length)
      play('clearTick')
      this.refresh()
      this.focus()
    }
    if(ok)this.begin()
  }
}
