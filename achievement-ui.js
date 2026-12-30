import { roster, counterText } from './monster-profiles.js'
import { challenges } from './challenges.js'
import { remarks } from './achievement-notes.js'
import { ACHIEVEMENTS, activeAwards, categories } from './achievements.js'
import { artifacts } from './artifacts.js'
import { shipBlade } from './shipblade.js'
import { drawSurplus } from './armory-art.js'
import { bookProgress, bookSize, hiddenSize, beasts, byKind, tools, notes, prologueGear, vehicleGear, chaseTargets } from './field-guide.js'
import { portraitFrames, readArt } from './solo-art.js'
import { paintChasePortrait } from './chase-rig.js'
import { drawRailCart, railSheets, railSprite } from './rail-atlas.js'
import { locomotive } from './rail-gear.js'
import { prepareLocomotive } from './rail-engine.js'
import { surface } from './render.js'
import { stagesById } from './campaign.js'
import { playMedal } from './audio.js'

const $ = (id) => document.getElementById(id)
const tiers = { 铜: '青铜', 银: '白银', 金: '黄金', 双灯传说: '双灯传说' }
const emblems = {
  toss:'M18 2L23 6L18 11V8C12 7 8 10 7 15L4 14C5 7 11 4 18 5ZM1 16H6V21H1ZM7 17L12 14L16 17L22 13L23 16L16 22L12 19L8 22Z',
  kick:'M7 1H12V6H7ZM3 10L8 7L12 10L20 5L23 8L12 16L9 14L5 23H1L6 12L3 14L1 13ZM15 17L22 12V15L16 20ZM17 22L23 17V21Z',
  cross:'M8 2H16V8H22V16H16V22H8V16H2V8H8ZM11 4V10H5V12H13V4Z',
  door:'M2 22V2H22V22H19V5H5V22ZM7 7L17 5V23L7 21ZM9 13V15H12V13Z',
  blade:'M18 1L23 1L22 6L11 17L6 12ZM2 10L4 8L16 20L14 22L9 17L4 23L1 20L6 15Z',
  fire:'M12 1L16 10L19 6L22 14L17 21L12 23L7 22L2 17L4 8L8 13Z',
  duo:'M2 6H10V14H2ZM14 4H22V12H14ZM1 16H11V22H1ZM13 14H23V22H13Z',
  wind:'M2 6H16V2H21V9H2ZM4 11H23V14H4ZM2 16H19V22H14V19H2Z',
  flame: 'M12 1L15 10L18 6L21 14L18 20L14 22L15 17L11 13L9 19L10 22L4 18L3 13L7 7L8 11Z',
  blast: 'M2 3L10 8L13 1L15 9L22 5L18 13L23 16L15 17L14 23L9 17L1 19L6 13Z',
  steam: 'M2 12H22L18 20H6ZM8 22H16V21H8ZM5 10V6H7V2H9V7H7V10ZM11 10V5H13V1H15V6H13V10ZM17 10V6H19V3H21V7H19V10Z',
  bolt: 'M13 1H20L14 9H21L7 23L10 14H3Z',
  fist: 'M3 5H6V11H7V3H10V10H11V2H14V10H15V4H18V12H9V15H17V13H21V18H18V22H7V19H4Z',
  shield: 'M12 1L22 5L20 16L12 23L4 16L2 5ZM12 5L6 8L7 14L12 19Z',
  star: 'M12 1L15 8L23 9L17 15L19 23L12 19L5 23L7 15L1 9L9 8Z',
  skull: 'M6 2H18L22 7V15L18 17V22H15V19H13V22H11V19H9V22H6V17L2 15V7ZM6 9V13H10V10ZM18 9L14 10V13H18Z',
  beacon: 'M12 1L18 7H6ZM8 8H16V12L19 21H5L8 12ZM11 9V12H13V9ZM1 5L6 8V11L1 13ZM23 5V13L18 11V8Z',
  lock: 'M6 10V5L9 2H15L18 5V10H21V22H3V10ZM9 10H15V6L14 5H10L9 6ZM11 14V18H13V14Z'
}

const badge = (award, locked = false) => `<span class="medal${locked ? ' locked' : ''}" aria-hidden="true">
  <svg viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="${emblems[locked ? 'lock' : award.icon]}"/></svg></span>`
const timeLabel = (at) => new Date(at).toLocaleDateString('zh-CN')
const fullDate = (at) => new Date(at).toLocaleString('zh-CN', { hour12: false })
const total = ACHIEVEMENTS.length
const dateOf = (unlocked, { id }) => unlocked[id] ? unlocked[id].at : 0

function showToast(node, award, duration) {
  node.dataset.tier = award.tier
  node.style.setProperty('--duration', duration + 's')
  node.innerHTML = `${badge(award)}<div><small>成就解锁 · ${tiers[award.tier]}</small><b>${award.name}</b></div>`
  node.hidden = false
  playMedal(award.tier)
}

export function createNotices() {
  const queue = []
  const toast = $('achievementToast')
  const hold = $('artifactHold')
  let current
  let delay = 0

  function update(mode, game, dt) {
    const cue = game && game.artifactHold
    if (cue && mode === 'play') {
      if (hold.hidden) {
        const item = artifacts[cue.id]
        hold.querySelector('img').src = item.image
        hold.querySelector('b').textContent = item.name
        hold.hidden = false
      }
      hold.style.setProperty('--age', -cue.elapsed + 's')
      delay = 0.3
    } else if (!hold.hidden) hold.hidden = true

    const blocked = cue || document.hidden || !['play','home','story','duelResult','chaseResult','versusMenu'].includes(mode) ||
      mode === 'play' && game.info.mode==='chase' && (game.scene || game.run.m>=9120) ||
      mode === 'play' && (game.battlePrompt || game.showingFinale || game.entering && (game.info.finalBattle || game.director.silent(game)))
    if (blocked || delay > 0) {
      if (!blocked) delay -= dt
      toast.classList.add('suspended')
      return
    }
    toast.classList.remove('suspended')
    if (current) {
      current.remaining -= dt
      if (current.remaining <= 0) {
        toast.hidden = true
        current = null
        delay = 0.25
      }
    } else if (queue.length) {
      const duration = queue.length >= 3 ? 2.4 : 3.6
      current = { remaining: duration }
      showToast(toast, queue.shift(), duration)
    }
  }
  return { enqueue: (award) => queue.push(award), update }
}

export function updateBadges(archive) {
  const { unlocked } = archive.state
  const count = Object.keys(unlocked).length
  const unread = Object.values(unlocked).some((entry) => !entry.seen)
  const found = Object.values(archive.artifacts).some((entry) => !entry.read)
  $('awardCount').textContent = count + '/' + total
  $('openArchive').setAttribute('aria-label', `战地档案，已解锁 ${count} 项成就${unread || found ? '，有新内容' : ''}`)
  for (const id of ['openArchive', 'pauseArchive', 'awardTab', 'evidenceTab']) {
    const node = $(id)
    if (node) node.classList.toggle('unread', id === 'awardTab' ? unread : id === 'evidenceTab' ? found : unread || found)
  }
}

export function openArchive(archive, panel, initialTab='awardTab',focus) {
  panel('archive','战地档案','<nav class="archive-tabs" aria-label="档案分类"></nav><section id="collection"></section>')
  const tabs=document.querySelector('.archive-tabs')
  function tab(name,target) {
    const {picked,killed,found,main,hidden,total:progress}=bookProgress(archive.codex)
    const acquired=prologueGear.filter(card=>archive.state.unlocked[card.award]).length
    const carried=vehicleGear.filter(card=>archive.codex.weapons[card.id]?.picked>0).length
    const weaponCounts=[picked,acquired,carried]
    const list=[
      ['beastTab','怪物图鉴',killed,beasts.length],
      ['weaponTab','缴获武器',picked+acquired+carried,tools.length+prologueGear.length+vehicleGear.length],
      ['evidenceTab','战地证物',found,18],
      ['awardTab','战地成就',Object.keys(archive.state.unlocked).length,total]
    ]
    for(const [id,label,n,max] of list) {
      let button=$(id)
      if(!button){
        button=document.createElement('button')
        button.id=id
        button.innerHTML=label+' <small></small>'
        button.onclick=()=>tab(id,id==='weaponTab' && chaseTargets.includes(focus)?'guardSmg':undefined)
        tabs.append(button)
      }
      button.querySelector('small').textContent=n+'/'+max
      button.setAttribute('aria-pressed',id===name)
    }
    const preview=$('awardPreview')
    if (preview) preview.remove()
    if(name==='awardTab') showAwards(archive)
    else {
      const summary=`<div class="archive-summary">
        <b>主线图鉴　${main} / ${bookSize-hiddenSize}</b>
        <progress value="${main}" max="${bookSize-hiddenSize}" aria-label="主线图鉴"></progress>
        <span>隐藏档案　${hidden} / ${hiddenSize}</span>
        <b${progress===bookSize?' class="full-book"':''}>${progress===bookSize?'全收集':'合计'}　${progress} / ${bookSize}</b></div>`
      if(name==='evidenceTab') showEvidence(archive,summary)
      else showGuide(archive,name,target,tab,summary,weaponCounts)
    }
    updateBadges(archive)
  }
  tab(initialTab,focus)
}

const guideSheets={}
const sheetFor=name=>guideSheets[name] ||= readArt(name)

// Compose the irregular atlas regions once for both the list and the detail card.
const railPortraits={
  async railCart() {
    const iron=await sheetFor(railSheets.iron)
    return surface(80,61,7,c=>drawRailCart(c,{iron},40,25,60,true))
  },
  async railGuard() {
    const sentry=await sheetFor(railSheets.sentry)
    return surface(520,488,1,c=>{
      railSprite(c,{sentry},'sentry',0,142,7,370,475)
      railSprite(c,{sentry},'sentry',5,6,40,204,438)
    })
  },
  async dragon() {
    const [iron,engine,fittings]=await Promise.all([railSheets.iron,railSheets.engine,railSheets.fittings].map(sheetFor))
    const art={iron,engine,fittings}
    art.loco=prepareLocomotive(art)
    return surface(448,200,2,c=>locomotive(c,art,7,188,426,0,true,.42))
  }
}
const railCards={}
function paintGuideArt(root) {
  for (const canvas of root.querySelectorAll('canvas[data-dao]')) {
    const c=canvas.getContext('2d')
    c.setTransform(9,0,0,9,150,99)
    shipBlade(c,0,0,-0.11)
  }
  for (const canvas of root.querySelectorAll('canvas[data-smg]')) drawSurplus(canvas,'guardSmg')
  for (const canvas of root.querySelectorAll('canvas[data-rail-card]')) {
    const id=canvas.dataset.railCard
    railCards[id] ||= railPortraits[id]()
    railCards[id].then(art=>{
      canvas.width=art.width
      canvas.height=art.height
      canvas.getContext('2d').drawImage(art,0,0)
    })
  }
  for (const canvas of root.querySelectorAll('canvas[data-chase]')) {
    const name=canvas.dataset.chase==='falcon'?'falcon-lancer':'chase-falcon'
    sheetFor(name).then(image=>paintChasePortrait(canvas,image,canvas.dataset.chase))
  }
}

export function portrait(item,dim=false) {
  if (railPortraits[item.id]) return `<canvas class="guide-sprite${dim?' dim':''}" data-rail-card="${item.id}" aria-hidden="true"></canvas>`
  if (item.id==='guardSmg') return `<canvas class="guide-sprite${dim?' dim':''}" data-smg width="900" height="300" aria-hidden="true"></canvas>`
  if (item.id==='blackFalcon' || item.id==='deckGun') {
    const helicopter=item.id==='blackFalcon'
    return `<canvas class="guide-sprite${dim?' dim':''}" data-chase="${helicopter?'falcon':'gun'}"
      width="${helicopter?768:691}" height="${helicopter?240:247}" aria-hidden="true"></canvas>`
  }
  if (item.from) {
    const css='guide-sprite blade-art'+(dim?' dim':'')
    return item.id==='cleaver'
      ? `<canvas class="${css}" data-dao width="480" height="180" aria-hidden="true"></canvas>`
      : `<i class="${css} twin-art" aria-hidden="true"></i>`
  }
  if(!item.art || dim && item.code && item.code.startsWith('H')) return '<span class="sealed" aria-hidden="true">？</span>'
  const [src,w,h,i]=item.art
  const sheet = portraitFrames[src]
  const box = sheet && sheet.poses[i]
  const [x,y,frameW,frameH] = box || [i%w,Math.floor(i/w),1,1]
  const fullW=box?sheet.w:w, fullH=box?sheet.h:h
  const px=fullW>frameW?x*100/(fullW-frameW):50
  const py=fullH>frameH?y*100/(fullH-frameH):50
  const fit=w===1 && h===1?'contain':(100*fullW/frameW)+'% '+(100*fullH/frameH)+'%'
  const human=src==='p2-line' || src==='chase-boarders' || src==='pier-captain' || src==='ice-instructor'
  const gun=src==='p2-signature'
  const aspect=human || gun?`--frame-aspect:${frameW/frameH};`:''
  return `<i class="guide-sprite${dim?' dim':''}${human?' infantry':''}${gun?' main-gun':''}" style="${aspect}background-image:url(art/${src}.webp);background-position:${px}% ${py}%;background-size:${fit}"></i>`
}

function keyboardGrid(grid,select) {
  const cards=[...grid.children]
  cards.forEach((card,i)=>{
    card.onclick=()=>select(i,true)
    card.onkeydown=(event)=>{
      const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length
      const targets={ArrowUp:i-columns,ArrowDown:i+columns,ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:cards.length-1}
      if(!Object.hasOwn(targets,event.key))return
      event.preventDefault()
      const next=Math.max(0,Math.min(cards.length-1,targets[event.key]))
      select(next,false)
      cards[next].focus()
    }
  })
}
function markSelection(grid,index) {
  for (const [i,card] of [...grid.children].entries()) {
    card.setAttribute('aria-pressed',i===index)
    card.tabIndex=i===index?0:-1
  }
}

// Keep names and short equipment terms together without balancing whole lines.
function guideText(text) {
  return text.replace(/陆骁和林汐|两根接地桩|靠近残骸的人|气动推枪|铜雾钟|喷火枪|风暴长桥|货柜号|电弧链枪|液氮冻枪|切割焊枪|两响|腐蚀酸液枪|S \+ J|两响/g,
    term=>`<span class="phrase">${term}</span>`)
}
const aimIcon='<circle cx="12" cy="12" r="8"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>'
const keyIcon='<path d="M9 12a6 6 0 1 1 3 3L5 22H2v-4z"/><circle cx="16" cy="8" r="1.4"/>'
function tacticRow(icon,label,text) {
  return `<div class="move"><b><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon}</svg>${label}</b>
    <div>${guideText(text)}</div></div>`
}
function monsterFacts(item,record,weapons) {
  const duel=item.code.startsWith('H')
  const won=record && record.kills>0
  const known=duel ? won : Boolean(record)
  const fact=(label,text)=>`<div class="fact"><b>${label}</b><div>${text}</div></div>`
  const rank=won && duel ? (item.id==='duel3'?'友军切磋':'战地回溯') : item.rank
  const details=won ? `<div>${duel?'体力':'耐久'} <b>${item.hp}</b><em></em>${monsterStatus(item,record)}</div>`
    : `<div>${known?'已遭遇':'未遭遇'}</div>`
  let facts='', moves=''
  if (known) {
    facts=fact('阵营',item.unit.replaceAll(' › ','<i>›</i>'))+fact('职责',guideText(item.duty))
    if (duel) facts+=fact('获赠',artifacts[challenges.find(c=>c.id===item.id).artifact].name)
    if (won && item.tactic) {
      moves=`<div class="moves">${tacticRow(aimIcon,'打法',item.tactic)}
        ${item.rank==='首领'?tacticRow(keyIcon,'隐藏破招',counterText(item,weapons)):''}</div>`
    } else if (!won) {
      facts+='<small>击败后补全档案。</small>'
    }
  } else facts='<small>尚未遭遇，档案暂未解锁。</small>'
  return `<div class="head">
    <div class="profile"><span>${rank}</span><h3>${known?item.name:'？？？'}</h3>${details}</div>
    <div class="visual" data-img="${item.id}">${portrait(item,!won)}</div>
  </div><div class="facts">${facts}</div>${moves}`
}
function monsterStatus(item,record) {
  const duel=item.code.startsWith('H')
  if (!record || duel && !record.kills) return '未遭遇'
  if (!record.kills) return '已遭遇'
  const action=duel?'获胜':item.id==='blackFalcon'?'击落':item.id==='railCart'?'击毁':'击杀'
  return action+' '+record.kills+' 次'
}

function showGuide(archive,tab,focus,navigate,summary,[gunCount,gearCount,vehicleCount]) {
  const {monsters,weapons}=archive.codex
  const isTool=tab==='weaponTab'
  const unlocked=archive.state.unlocked
  const gear=prologueGear.find(card=>card.id===focus)
  const vehicleCard=vehicleGear.find(card=>card.id===focus)
  const target=vehicleCard || gear || focus && (isTool ? notes : byKind).get(focus)
  const filters=isTool?['元素武器','序幕缴获','车载缴获']:['全部','小怪','头目','精英','首领']
  const counts=[gunCount+'/'+tools.length,gearCount+'/'+prologueGear.length,vehicleCount+'/'+vehicleGear.length]
  const heading=filters.map((rank,i)=>{
    const count=isTool?'　'+counts[i]:''
    return `<button data-rank="${rank}">${rank}${count}</button>`
  }).join('')+(isTool?'<span>仅元素武器计入全收集</span>':'<span class="unit-order"></span>')
  $('collection').innerHTML=summary+`<div class="archive-filters guide-filters">${heading}</div>
    <div class="archive-body guide-body${isTool?'':' bestiary'}"><div id="fieldGrid" role="group" aria-label="图鉴目录"></div>
    <article id="fieldInfo" aria-live="polite"></article></div>`
  const grid=$('fieldGrid'),info=$('fieldInfo')
  function linkTo(tab,id,label) {
    const link=document.createElement('button')
    link.type='button'
    link.textContent=label+' ↗'
    link.onclick=()=>navigate(tab,id)
    const parent=isTool?info:info.querySelector('.profile')
    parent.append(link)
  }
  function known(item) {
    if (item.award) return Boolean(unlocked[item.award])
    if(isTool) return weapons[item.id] && weapons[item.id].picked>0
    if (item.code.startsWith('H')) return complete(item)
    return Boolean(monsters[item.id])
  }
  function complete(item) {
    return isTool?known(item):Boolean(monsters[item.id] && monsters[item.id].kills>0)
  }
  function cardName(item) {
    if (!known(item)) return '？？？'
    return item.id==='blackFalcon' ? '武直「黑隼」' : item.name
  }
  function cardStatus(item) {
    if (isTool) return known(item) ? item.stage : '尚未缴获'
    return monsterStatus(item,monsters[item.id])
  }
  function show(rank,selected) {
    for(const button of document.querySelectorAll('[data-rank]')) button.setAttribute('aria-pressed',button.dataset.rank===rank)
    const prologue=rank==='序幕缴获'
    const vehicle=rank==='车载缴获'
    const list=vehicle?vehicleGear:prologue?prologueGear:isTool?tools:roster.filter(b=>rank==='全部'||b.rank===rank)
    const items=isTool?[...list].sort((a,b)=>Number(complete(b))-Number(complete(a))||Number(known(b))-Number(known(a))):list
    if(!isTool) document.querySelector('.unit-order').textContent='按所属单位排序　'+items.length+' 份档案'
    grid.classList.toggle('tools',isTool)
    grid.classList.toggle('prologue',prologue)
    grid.classList.toggle('vehicle',vehicle)
    grid.innerHTML=items.map(item=>`<button data-id="${item.id}"${item.id==='duel3' && complete(item)?' class="mentor"':''}>
      ${portrait(item,!complete(item))}<b>${cardName(item)}</b>
      <small>${cardStatus(item)}</small>
      </button>`).join('')
    paintGuideArt(grid)
    function choose(index) {
      markSelection(grid,index)
      const item=items[index]
      const record=(isTool?weapons:monsters)[item.id]
      info.classList.toggle('mentor',item.id==='duel3' && complete(item))
      info.scrollTop=0
      if(!isTool) {
        info.classList.toggle('plain',!item.tactic || !complete(item))
        info.innerHTML=monsterFacts(item,record,weapons)
        paintGuideArt(info)
        if(!complete(item)) return
        if (chaseTargets.includes(item.id)) {
          for (const card of vehicleGear) {
            if (weapons[card.id]?.picked) linkTo('weaponTab',card.id,card.name)
          }
          const missing=vehicleGear.find(card=>!weapons[card.id]?.picked)
          if (missing) linkTo('weaponTab',missing.id,'车载缴获')
        }
        const prize=prologueGear.find(b=>b.from===item.id)
        if (prize) linkTo('weaponTab',prize.id,unlocked[prize.award]?prize.name:'序幕缴获')
        if(item.tool) {
          const gun=notes.get(item.tool)
          const note=weapons[item.tool]
          linkTo('weaponTab',item.tool,note && note.picked?gun.name:'缴获武器')
        }
        return
      }
      info.innerHTML=`<div class="guide-picture">${portrait(item,!complete(item))}</div>
        <small>${rank}</small><h3>${known(item)?item.name:'？？？'}</h3>`
      paintGuideArt(info)
      if(!complete(item)) {
        let hint='尚未遭遇'
        if (vehicle) hint=item.stage+' · '+item.unlock
        else if (prologue) hint=item.stage+(item.from?' · 第 6 区 夺刃后解锁。':' · 第 10 区 破箱缴枪后解锁。')
        else hint='尚未缴获'
        info.insertAdjacentHTML('beforeend','<p>'+hint+'</p>')
        return
      }
      if (vehicle) {
        info.insertAdjacentHTML('beforeend',`<b>${item.source}</b><p>${item.tip}</p>
          <ul class="guide-notes"><li class="solved">供弹　${item.ammo}</li>
          <li class="solved">火力　${item.fire}</li>
          <li class="solved">前射 J　向上 W + J　左上 A + W + J</li></ul>`)
        if (item.id==='guardSmg') {
          const picture=info.querySelector('.guide-picture')
          const toggle=document.createElement('button')
          toggle.type='button'
          toggle.textContent='查看近卫红标款'
          let red=false
          toggle.onclick=()=>{
            red=!red
            drawSurplus(picture.querySelector('canvas'),red?'guardSmgRed':'guardSmg')
            toggle.textContent=red?'查看随车黄标款':'查看近卫红标款'
          }
          picture.append(toggle)
        }
        for (const id of chaseTargets) if (monsters[id]) {
          linkTo('beastTab',id,id==='blackFalcon'?'黑隼':byKind.get(id).name)
        }
      } else if(prologue && !item.from) {
        info.insertAdjacentHTML('beforeend',`<b>${item.hero} · ${item.stage} · 第 10 区</b>
          <p>${item.tip}</p>
          <ul class="guide-notes"><li class="solved">来源　${item.source}</li>
          <li class="legendary">型号　${item.model} · 传说</li>
          <li class="solved">主枪　弹容量无限 · J 八向射击</li>
          <li class="solved">强化　S 散射 · R 速射</li></ul>`)
      } else if(prologue) {
        const source=byKind.get(item.from)
        info.insertAdjacentHTML('beforeend',`<b>${item.hero} · ${item.stage} · 第 6 区</b>
          <p>${item.tip}</p>
          <ul class="guide-notes"><li class="solved">横斩距离　${item.reach} px</li>
          <li class="solved">J 三连　${item.chain}　·　I　${item.finisher}</li></ul>
          <button type="button">来源　${source.name} ↗</button>`)
        info.querySelector('button').onclick=()=>navigate('beastTab',item.from)
      } else {
        const slots=['puzzle','elite','egg'].map((key,i)=>item[key]?
          `<li class="${record[key]?'solved':''}">${['考题','精英','首领'][i]}　${record[key]?item[key]:'未验证'}</li>`:'').join('')+
          Object.entries(item.uses).filter(([key])=>record[key]).map(([,note])=>`<li class="solved">${note}</li>`).join('')
        info.insertAdjacentHTML('beforeend',`<b>弹量 ${item.maxAmmo}　·　缴获 ${record.picked}　·　破防 ${record.breaks}</b>
          <p>${item.tip}</p><ul class="guide-notes">${slots}</ul>`)
        for(const b of beasts.filter(b=>b.tool===item.id && monsters[b.id])) linkTo('beastTab',b.id,b.name)
      }
    }
    keyboardGrid(grid,choose)
    const selectedIndex=selected ? items.findIndex(item=>item.id===selected.id) : 0
    choose(selectedIndex)
    grid.scrollTop=0
    if (selected) grid.children[selectedIndex].focus()
  }
  for(const button of document.querySelectorAll('[data-rank]'))button.onclick=()=>show(button.dataset.rank)
  const start=vehicleCard || !target && vehicleCount && !gunCount ? '车载缴获' :
    gear || !target && gearCount && !gunCount ? '序幕缴获' : '元素武器'
  show(isTool?start:target?target.rank:'全部',target)
}

function showAwards(archive) {
  const { unlocked } = archive.state
  const earnedCategories = categories.filter(category => ACHIEVEMENTS.some(item => item.category === category && unlocked[item.id]))
  const count = Object.keys(unlocked).length
  const chips = Object.keys(tiers).map((tier) => {
    const items = ACHIEVEMENTS.filter((item) => item.tier === tier)
    const label = tier === '双灯传说' ? '传说' : tier
    return `<span data-tier="${tier}">${label} ${items.filter((item) => unlocked[item.id]).length}/${items.length}</span>`
  }).join('')
  $('collection').innerHTML = `
    <div class="archive-summary">
      <progress value="${count}" max="${total}" aria-label="成就总完成度"></progress>
      <b>${Math.round(100 * count / total)}%</b>${chips}
    </div>
    <div class="archive-filters">
      <select aria-label="成就分类" id="category"><option value="">全部分类</option>
        ${earnedCategories.map((category) => `<option>${category}</option>`).join('')}</select>
      <select aria-label="解锁状态" id="availability">
        <option value="all">全部状态</option><option value="active">本期开放</option>
        <option value="unlocked">已解锁</option><option value="locked">未解锁</option></select>
      <select aria-label="排列方式" id="order">
        <option value="earned">已解锁置顶</option><option value="number">档案顺序</option><option value="latest">最新解锁</option></select>
      <span>本期开放 ${activeAwards.size} 项</span>
    </div>
    <div class="archive-body">
      <div id="awardGrid" role="group" aria-label="成就列表，方向键浏览，回车查看"></div>
      <article id="awardInfo" aria-live="polite"></article>
    </div>`
  const grid = $('awardGrid')
  const info = $('awardInfo')
  function select(item, read) {
    const entry = unlocked[item.id]
    for (const card of grid.children) {
      const selected = card.dataset.code === item.code
      card.setAttribute('aria-pressed', selected)
      card.tabIndex = selected ? 0 : -1
    }
    function markRead() {
      if (entry.seen) return
      archive.read(item.id)
      grid.querySelector('[data-code="' + item.code + '"]').classList.remove('unread')
    }
    if (read && entry) markRead()
    info.dataset.tier = item.tier
    info.innerHTML = `${badge(item, !entry)}
      <div class="award-tag">${tiers[item.tier]}${entry ? ' · ' + item.category : ''}</div>
      <h3>${entry ? item.name : '？？？'}</h3>`
    if (!entry) {
      info.insertAdjacentHTML('beforeend', `<p>${item.active ? '尚未解锁' : '后续开放'}</p>`)
      return
    }
    const place = item.id === 'read_versus_plan' ? '独立格斗' : entry.stage === 'menu' ? '主菜单' : stagesById.get(entry.stage).name
    info.insertAdjacentHTML('beforeend', `<p>${item.desc}</p>
      <div class="award-note">${remarks[item.id]}</div>
      <div class="award-time">${fullDate(entry.at)} · ${place}</div>
      <button id="replayMedal">▷ 重播解锁特效</button>`)
    $('replayMedal').onclick = () => {
      markRead()
      const previous = $('awardPreview')
      if (previous) previous.remove()
      const preview = document.createElement('div')
      preview.id = 'awardPreview'
      preview.className = 'medal-toast'
      $('overlay').append(preview)
      showToast(preview, item, 3.6)
      setTimeout(() => preview.remove(), 3600)
    }
  }
  function refresh() {
    const filter = $('availability').value
    const categorySelect = $('category')
    categorySelect.disabled = filter === 'locked' || !earnedCategories.length
    if (categorySelect.disabled) categorySelect.value = ''
    const category = categorySelect.value
    const order = $('order').value
    const items = ACHIEVEMENTS.filter((item) => (!category || (unlocked[item.id] && category === item.category)) &&
      (filter === 'all' || (filter === 'active' ? item.active : Boolean(unlocked[item.id]) === (filter === 'unlocked'))))
    if (order === 'latest') items.sort((a, b) => dateOf(unlocked, b) - dateOf(unlocked, a))
    if (order === 'earned') items.sort((a, b) => Number(Boolean(unlocked[b.id])) - Number(Boolean(unlocked[a.id])) ||
      Number(b.active) - Number(a.active))
    grid.innerHTML = items.map((item) => {
      const entry = unlocked[item.id]
      return `<button data-tier="${item.tier}" data-code="${item.code}" class="award-card${entry && !entry.seen ? ' unread' : ''}">
        ${badge(item, !entry)}<span><b>${entry ? item.name : '？？？'}</b>
        <small>${tiers[item.tier]} · ${entry ? '<time>' + timeLabel(entry.at) + '</time>' : '未解锁'}</small></span></button>`
    }).join('')
    grid.scrollTop = 0
    if (!items.length) {
      info.replaceChildren()
      grid.innerHTML = '<p>当前筛选下没有成就</p>'
      return
    }
    for (const [i, card] of [...grid.children].entries()) {
      card.onclick = () => select(items[i], true)
      card.onkeydown = (event) => {
        const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length
        const targets = { ArrowUp: i - columns, ArrowDown: i + columns, ArrowLeft: i - 1,
          ArrowRight: i + 1, Home: 0, End: items.length - 1 }
        if (!Object.hasOwn(targets, event.key)) return
        event.preventDefault()
        const next = Math.max(0, Math.min(items.length - 1, targets[event.key]))
        select(items[next], false)
        grid.children[next].focus()
      }
    }
    select(items[0], false)
  }
  for (const id of ['category', 'availability', 'order']) $(id).onchange = refresh
  refresh()
}

function showEvidence(archive,summary) {
  const themes=['过去','当下','人物']
  const colors=['#e8b35a','#ff7969','#7af2cc']
  $('collection').innerHTML=summary+`<div class="evidence">
    <div id="evidenceGrid" role="group" aria-label="战地证物目录"></div>
    <article id="fileText" aria-live="polite"><h3>战地证物</h3>
      <p>选择左侧的证物，阅读正文与批注。</p></article></div>`
  const grid=$('evidenceGrid')
  const items=Array.from({length:18},(_,i)=>'C'+String(i+1).padStart(2,'0'))
  grid.innerHTML=items.map((id,i)=>{
    const record=archive.artifacts[id]
    const group=Math.floor(i/6)
    return `<button data-id="${id}" style="--ink:${colors[group]}" class="${record&&!record.read?'unread':''}">
      ${record?`<img src="${artifacts[id].image}" alt="">`:'<span class="sealed">？</span>'}
      <small>${themes[group]} · ${record ? artifacts[id].shortName : '未发现'}</small></button>`
  }).join('')
  function show(i,read) {
    const id=items[i],item=artifacts[id],record=archive.artifacts[id]
    const article=$('fileText')
    markSelection(grid,i)
    article.scrollTop=0
    if(!record || !read && !record.read) {
      article.innerHTML=`<h3>${item.trail} · ${record ? item.shortName : '未发现'}</h3><p>${record?'按回车或点击证物阅读。':'探索关卡，寻找这件证物。'}</p>`
      return
    }
    grid.children[i].classList.remove('unread')
    archive.read(id)
    article.innerHTML=`<button id="artifactCard" aria-label="放大证物"><img src="${item.image}" alt="${item.name}"></button>
      <small>${item.origin}</small><h3>${item.name}</h3>
      <b>${item.date}</b><p>${item.text}</p><blockquote>${item.note}</blockquote>
      <button id="zoomArtifact" aria-expanded="false">查看原图</button>`
    $('artifactCard').onclick=$('zoomArtifact').onclick=()=>{
      const enlarged=$('artifactCard').classList.toggle('enlarged')
      $('zoomArtifact').textContent=enlarged?'收起原图':'查看原图'
      $('zoomArtifact').setAttribute('aria-expanded',enlarged)
      $('artifactCard').setAttribute('aria-label',enlarged?'收起原图':'放大证物')
      if (enlarged) $('artifactCard').focus({preventScroll:true})
    }
  }
  keyboardGrid(grid,show)
  const first=items.findIndex(id=>archive.artifacts[id])
  if(first>=0) show(first,false)
  else markSelection(grid,0)
}
