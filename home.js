import { score } from './score.js'
import { stages } from './campaign.js'
import { musicVolume, pauseMusic, setMusic, setMusicVolume, soundOn } from './audio.js'

const $ = id => document.getElementById(id)

export function storyProgress(done, checkpoint) {
  const complete = done === stages.length
  const fresh = !done && !checkpoint
  const info = stages[complete ? 0 : done]
  const chapter = info.chapter.title
  const chapterName = done < 4 ? '第一章' : chapter.split(' · ')[0]
  $('start').querySelector('b').textContent = complete ? '再次挑战' : fresh ? '开始剧情' : '继续剧情'
  $('start').querySelector('small').textContent = complete ? '从第 1 关重新出发' :
    fresh ? chapter : '第 ' + (done + 1) + ' 关 · ' + info.name
  $('progress').textContent = complete ? '全关卡已通关' :
    fresh ? chapter : chapterName + ' · ' + info.name
  $('home').style.setProperty('--vista', 'url("art/' + (fresh ? 'story-harbor' : info.art) + '.webp")')
}

export function switchMenu(story) {
  $('modes').inert = story
  $('campaign').inert = !story
  $('chooseStory').setAttribute('aria-expanded', String(story))
  $(story ? 'campaign' : 'modes').querySelector('button:enabled').focus({ preventScroll: true })
}

export function menuKey(event) {
  const story = !$('campaign').inert
  const nav = $(story ? 'campaign' : 'modes')
  const buttons = [...nav.querySelectorAll('button:enabled')]
  const active = document.activeElement
  const key = event.key
  if (event.isComposing) return
  if (key === 'Escape' && story) {
    event.preventDefault()
    switchMenu(false)
  } else if (key === 'Enter' || key === ' ') {
    if (event.repeat) event.preventDefault()
    else if (key === 'Enter' && active.tagName !== 'BUTTON' && buttons.length) {
      event.preventDefault()
      buttons[0].click()
    }
  } else if (['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(key) && buttons.length) {
    event.preventDefault()
    const index = buttons.indexOf(active)
    const step = key === 'ArrowDown' || key === 'ArrowRight' ? 1 : -1
    const rows = [...nav.children]
    if (story && index >= 0 && (key === 'ArrowDown' || key === 'ArrowUp')) {
      const row = rows.findIndex(element => element.contains(active))
      const next = rows[(row + step + rows.length) % rows.length]
      const button = buttons.find(element => next.contains(element))
      if (button) return button.focus()
    }
    buttons[index < 0 ? 0 : (index + step + buttons.length) % buttons.length].focus()
  }
}

const catalog = [
  ['主菜单',score.menu], ['剧情',score.beacon], ['剧情',score.harbor],
  ...stages.map(info => [info.name, info.music]),
  ...stages.filter(info => info.bossMusic).map(info => [info.name + ' · 首领', info.bossMusic]),
  ['熔岩核心',score.paperTiger], ['熔岩核心',score.paperTigerRush],
  ['格斗',score.duel1], ['格斗',score.duel2], ['格斗',score.duel3]
]
const paintings = [
  ['序章 · 两短一长','gallery-signal'], ['序章 · 塔窗','gallery-tower'],
  ['第二章 · 灯灭以后','escape'], ['第三章 · 接住了','gallery-crossing'],
  ['第四章 · 黑潮之上','gallery-flagship'], ['终章 · 灯还亮着','gallery-return'],
  ['铁道截击 · 海崖与跨海段','gallery-coast']
]

export function openGallery(panel) {
  panel('gallery','艺术长廊',`
    <nav class="gallery-tabs" aria-label="作品类别">
      <button id="songs" aria-pressed="true">音乐集</button>
      <button id="paintings" aria-pressed="false">原画集</button>
    </nav>
    <section id="album">
      <div class="player">
        <button id="listen"></button>
        <label>音量 <input id="level" type="range" value="${musicVolume}" min="0" max="100"></label>
        <span id="nowPlaying" role="status"></span>
      </div>
      <div class="tracks">${catalog.map(([scene, track], i) =>
        `<button data-song="${i}" aria-pressed="false"><i>▶</i>${track.name}<span>${scene}</span></button>`).join('')}</div>
    </section>
    <section id="prints" hidden>
      <p>原画包含剧情内容</p>
      <div class="prints">${paintings.map(([title, file]) =>
        `<button><img loading="lazy" src="art/${file}.webp" alt="">${title}</button>`).join('')}</div>
    </section>
    <button id="viewPrint" aria-label="返回原画集" hidden><img alt=""><span></span></button>`)
  let current = null
  const tracks = $('album').querySelectorAll('[data-song]')
  function refresh() {
    $('listen').textContent = soundOn() ? '静音' : '开启声音'
    $('nowPlaying').textContent = !soundOn() || !musicVolume ? '已静音' :
      current ? '循环播放 · ' + catalog[current.dataset.song][1].name : '选择曲目试听'
    for (const item of tracks) {
      item.setAttribute('aria-pressed',String(item === current))
      item.firstChild.textContent = item === current ? 'Ⅱ' : '▶'
    }
  }
  for (const item of tracks) item.onclick = () => {
    if (current === item) {
      pauseMusic()
      current = null
    } else {
      const track = catalog[item.dataset.song][1]
      setMusic(track,track)
      current = item
    }
    refresh()
  }
  $('listen').onclick = () => { $('sound').click(); refresh() }
  $('level').oninput = event => { setMusicVolume(event.target.valueAsNumber); refresh() }
  refresh()
  for (const tab of [$('songs'),$('paintings')]) tab.onclick = () => {
    const music = tab === $('songs')
    $('songs').setAttribute('aria-pressed',String(music))
    $('paintings').setAttribute('aria-pressed',String(!music))
    $('album').hidden = !music
    $('prints').hidden = music
    if (!music) {
      current = null
      setMusic(score.menu)
      refresh()
    }
  }
  const view = $('viewPrint')
  for (const button of $('prints').querySelectorAll('button')) button.onclick = () => {
    view.querySelector('img').src = button.querySelector('img').src
    view.querySelector('span').textContent = button.textContent + '　·　返回原画集'
    $('prints').hidden = true
    $('songs').parentElement.hidden = true
    view.hidden = false
    view.focus()
    view.onclick = () => {
      view.hidden = true
      $('songs').parentElement.hidden = false
      $('prints').hidden = false
      button.focus()
    }
  }
}
