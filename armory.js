import { play } from './audio.js'
import { chooseGun, takeGun } from './brawl.js'
import { prologueGear } from './field-guide.js'
import { portrait } from './achievement-ui.js'
import { drawSurplus } from './armory-art.js'

// The numbers belong to the enemy's requisition slips, not the combat formulas.
const stock = [
  ['hunter', '猎手步枪', '精良', 92, 48],
  ['drum', '转盘轻机枪', '精良', 86, 34],
  ['folding', '折托冲锋枪', '精良', 57, 83],
  ['double', '双管猎枪', '优良', 95, 32],
  ['carbine', '巡逻卡宾枪', '优良', 72, 71],
  ['pump', '泵动霰弹枪', '优良', 89, 43],
  ['revolver', '老式左轮', '普通', 77, 54],
  ['sidearm', '制式手枪', '普通', 43, 88]
]
const advice = {
  lu: [
    ['押运员的便签', '哥们儿，你手里这把挺好。可箱底那两种弹，只有第一把能量步枪吃得下。'],
    ['押运单背面', '紫字，史诗级，还白送！隔壁班长打了三年申请，你倒好，往回放了两次。'],
    ['策划的小字批注', '实话说了吧，能量步枪是我亲儿子。后面那一路的 S 弹、R 弹，全是给它留的。'],
    ['秦望挤进了旁白', '不听老人言，吃亏在眼前。陆骁，劝劝屏幕前那位。船都开走两班了！'],
    ['策划跳上了押运车', '哼，今天你拿也得拿，不拿也得拿！能量步枪我塞你怀里了。车，开走！']
  ],
  lin: [
    ['军械库自动终端', '检索完毕。能同时兼容 S 弹和 R 弹的只有能量手枪。已为您贴心地排在第一位。'],
    ['军械库自动终端', '您刚刚绕开了全库唯一的史诗装备。请问，是紫色还不够紫吗？'],
    ['终端切到了人工', '林小姐，您下一关举着能量手枪的出场照都拍好了。重拍得从我工资里扣。'],
    ['值班员捂住了话筒', '她又没选！谁给玩家做了九个按钮？……喂？您还听得见啊？'],
    ['终端恢复了自信', '检测到选择困难。已替您把能量手枪塞进枪套。感谢您自愿配合，投诉键已拆除。']
  ]
}
const $ = id => document.getElementById(id)
const mainArt = gun => `<span class="issue-art issue-${gun.id}">${portrait(gun)}</span>`

export function showArmory(g, panel, resume) {
  const scene = g.brawl.sequence
  const lin = g.brawl.lin
  const gun = prologueGear.find(item => item.id === (lin ? 'pistol' : 'rifle'))
  const origin = lin ? '冰牢军械库' : '军备栈桥'
  const mark = lin ? '库存清单' : '押运清单'
  const issuer = lin ? '黑潮军械库' : '黑潮军火押运车'
  const serial = lin ? '05 / VAULT' : '01 / CARGO'
  panel('armory', '缴获主枪', `
    <div class="issue-meta"><span>${serial}　·　${origin}</span><b>${mark}　/　限领一件</b></div>
    <div id="issueRack" role="group" aria-label="选择缴获的枪械">
      <button data-slot="0" data-grade="史诗">
        <span class="issue-line"><i>1</i>史诗</span>
        ${mainArt(gun)}
        <strong>${gun.name}</strong>
        <span class="issue-stats">威力 ${lin ? 81 : 84}　操控 ${lin ? 96 : 91}</span>
        <span class="issue-power">可装 S 散射弹<br>或 R 速射弹</span>
        <span class="issue-sign">${gun.hero}　·　专属</span>
      </button>
      ${stock.map(([id,name,grade,power,handling],i) => `<button data-slot="${i+1}" data-grade="${grade}">
        <span class="issue-line"><i>${i+2}</i>${grade}</span>
        <span class="issue-art"><canvas width="900" height="300" data-model="${id}" aria-hidden="true"></canvas></span>
        <strong>${name}</strong>
        <span class="issue-stats">威力 ${power}　操控 ${handling}</span>
      </button>`).join('')}
    </div>
    <div class="issue-foot"><b>${issuer}</b><span>方向键选枪　J / 回车领取　数字 1–9 直选　Esc 暂停</span></div>
    <div id="issueReply" role="alertdialog" aria-modal="true" aria-labelledby="issueSpeaker" aria-describedby="issueLine" hidden></div>`)
  const rack = $('issueRack')
  const reply = $('issueReply')
  const cards = Array.from(rack.children)
  function collect() {
    $('content').replaceChildren()
    resume()
  }
  for (const canvas of rack.querySelectorAll('canvas')) drawSurplus(canvas, canvas.dataset.model)
  function back() {
    scene.phase = 'offer'
    reply.hidden = true
    reply.replaceChildren()
    for (const card of cards) card.disabled = false
    cards[scene.slot].focus()
    play('ping')
  }
  function persuade() {
    const forced = scene.phase === 'forced'
    const [speaker, line] = advice[g.p.pilot][scene.refusals-1]
    for (const card of cards) card.disabled = true
    reply.innerHTML = `<section class="issue-message${forced ? ' issued' : ''}">
      <div class="issue-meta"><span>第 ${scene.refusals} 次申请　·　${stock[scene.slot-1][1]}</span>
        <b>${forced ? '强制发放' : '申请退回'}</b></div>
      <div class="issue-letter">
        <div>${mainArt(gun)}<strong>${gun.name}</strong></div>
        <div><b id="issueSpeaker">${speaker}</b><p id="issueLine">${line}</p></div>
      </div>
      <div class="issue-actions">
        ${forced ? '' : '<button id="issueBack">我再挑挑</button>'}
        <button id="issueTake">${forced ? lin ? '“自愿”收下' : '行行行，拿了' : '就拿' + gun.name}</button>
      </div>
    </section>`
    reply.hidden = false
    if (!forced) $('issueBack').onclick = back
    $('issueTake').onclick = () => {
      takeGun(g)
      collect()
    }
    reply.querySelector('button').focus()
  }
  cards.forEach((card, i) => {
    card.onclick = () => {
      chooseGun(g,i)
      if (scene.phase === 'take') collect()
      else persuade()
    }
  })
  cards[scene.slot].focus()
}

export function armoryKey(event, pause) {
  const code = event.code
  const reply = !$('issueReply').hidden
  const keys = { ArrowLeft:'left',KeyA:'left', ArrowRight:'right',KeyD:'right',
    ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down' }
  const direction = keys[code]
  const digit = /^(Digit|Numpad)[1-9]$/.test(code)
  const confirm = ['Enter','NumpadEnter','Space','KeyJ'].includes(code)
  if (!confirm && !digit && !direction && code !== 'Escape' && code !== 'KeyP') return
  event.preventDefault()
  if (event.repeat) return
  const buttons = [...$(reply ? 'issueReply' : 'issueRack').querySelectorAll('button')]
  const i = Math.max(0, buttons.indexOf(document.activeElement))
  if (confirm) return buttons[i].click()
  if (code === 'Escape' || code === 'KeyP') return reply ? buttons[0].click() : pause()
  if (digit) {
    if (!reply) buttons[Number(code.at(-1))-1].click()
    return
  }
  let next = i
  if (reply) next = (i+1) % buttons.length
  else if (direction === 'right') next = i%4===0 && i ? 0 : i+1
  else if (direction === 'left') next = i===0 ? 4 : i===5 ? 0 : i-1
  else if (i) next = i<=4 ? i+4 : i-4
  else next = direction === 'up' ? 1 : 5
  buttons[next].focus()
  play('ping')
}
