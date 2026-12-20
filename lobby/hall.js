import {games} from './games.js'
import {secrets,groups} from './techniques.js'
const get=id=>document.getElementById(id)
const copyOf=id=>get(id).content.firstElementChild.cloneNode(true)
const el=(name,text)=>{
  const node=document.createElement(name)
  if(text!==undefined)node.textContent=text
  return node
}
const host=get('games'),theater=get('theater'),moves=get('moves')
const mainVideo=theater.querySelector('video'),lesson=moves.querySelector('video')
const startLesson=moves.querySelector('.play-move')

function stopMovie(video) {
  video.pause()
  video.removeAttribute('src')
  video.removeAttribute('poster')
  video.load()
}
function play(video){
  if(video.ended)video.currentTime=0
  video.play().catch(error=>{
    if(error.name==='AbortError')return
    console.warn('请使用播放器的播放按钮',error.message)
    if(video===lesson)startLesson.hidden=false
  })
}
function setMovie(video,url,poster,label){
  video.pause()
  video.setAttribute('aria-label',label)
  video.poster=poster
  video.src=url
  video.load()
}
for(const dialog of document.querySelectorAll('dialog')){
  dialog.querySelector('.close').onclick=()=>dialog.close()
  let outside=false
  dialog.addEventListener('pointerdown',e=>{outside=e.target===dialog})
  dialog.addEventListener('click',e=>{
    if(e.target===dialog&&outside)dialog.close()
    outside=false
  })
  dialog.addEventListener('close',()=>{
    const video=dialog.querySelector('video')
    if(video)stopMovie(video)
  })
}
function chosen(container,index) {
  Array.from(container.children).forEach((item,i)=>item.setAttribute('aria-pressed',String(index===i)))
}
function screenFilm(game,initial) {
  const options=theater.querySelector('.pickers')
  options.replaceChildren()
  function select(i) {
    const film=game.trailers[i]
    chosen(options,i)
    get('film-heading').textContent=film.name
    get('film-note').textContent=film.note||''
    setMovie(mainVideo,film.video,film.poster||film.cover,game.name+' · '+film.name)
    play(mainVideo)
  }
  for(const [i,film] of game.trailers.entries()){
    const btn=el('button',film.type+'  '+film.duration)
    btn.onclick=()=>select(i)
    options.append(btn)
  }
  theater.showModal()
  select(initial)
}
function showLog(game){
  const dialog=get('changelog')
  get('log-heading').querySelector('span').textContent=game.name
  const updates=dialog.querySelector('.updates')
  updates.replaceChildren()
  for(const [i,release] of game.releases.entries()){
    const block=el('details'), summary=el('summary'), date=el('time',release.date)
    date.dateTime=release.date
    summary.append(el('b','V'+release.version),el('strong',release.title),date)
    block.open=i===0
    block.append(summary)
    const notes=el('dl')
    for(const [label,note] of release.notes) notes.append(el('dt',label),el('dd',note))
    block.append(notes)
    updates.append(block)
  }
  dialog.showModal()
  dialog.scrollTop=0
}

function release(game){
  const card=copyOf('release')
  card.id=game.id
  const find=s=>card.querySelector(s)
  find('.keyart').src=game.hero
  find('.keyart').fetchPriority=host.children.length?'auto':'high'
  find('.players').textContent=game.players
  find('.genre').textContent=game.genre
  if(game.titleArt){
    const logo=new Image()
    logo.src=game.titleArt
    logo.alt=game.name
    find('h2').append(logo)
  } else find('h2').textContent=game.name
  find('.english').textContent=game.english||''
  find('.pitch').textContent=game.pitch
  const log=find('.log-link')
  if(game.releases && game.releases.length){
    log.querySelector('b').textContent='V'+game.releases[0].version
    log.onclick=()=>showLog(game)
  } else log.remove()
  find('.primary').href=game.entry
  find('.primary').setAttribute('aria-label','开始游戏 · '+game.name)
  if(game.guide==='soul-fight')find('.guide').onclick=()=>openGuide(game)
  else find('.guide').remove()
  if(!game.trailers?.length)find('.previews').remove()
  else {
    for(const [i,film]of game.trailers.entries()){
      const button=copyOf('film')
      button.querySelector('img').src=film.cover
      button.querySelector('img').loading='lazy'
      button.querySelector('.film-type').textContent=film.type
      button.querySelector('strong').textContent=film.name
      button.querySelector('.time').textContent=film.duration
      button.setAttribute('aria-label','播放'+film.type+'《'+film.name+'》 '+film.duration)
      button.onclick=()=>screenFilm(game,i)
      find('.film-row').append(button)
    }
  }
  return card
}

// Shown keys match the direction in the actual footage.
const list=moves.querySelector('.moves-list')
let currentMove=0
function selectMove(index,autoplay) {
  const m=secrets[index],src='lobby/moves/'+m.file
  chosen(list,index)
  const combo=moves.querySelector('.key-display')
  combo.replaceChildren()
  for(const [i,key] of m.keys.entries()){
    if(i)combo.append(el('span','+'))
    combo.append(el('kbd',key))
  }
  combo.append(el('small','贴身同时按住'))
  get('technique').textContent=m.note
  get('reward').textContent='解锁成就「'+m.award+'」'
  currentMove=index
  lesson.controls=autoplay
  startLesson.hidden=autoplay
  if(autoplay){
    setMovie(lesson,src+'.mp4',src+'.webp',m.name+' · 招式演示')
    play(lesson)
  }else{
    stopMovie(lesson)
    lesson.poster=src+'.webp'
    startLesson.setAttribute('aria-label','播放'+m.name+'演示')
  }
}
for(const [i,m]of secrets.entries()){
  const button=el('button')
  const label=el('span')
  label.append(el('strong',m.name),el('small',m.hero))
  const thumb=el('img')
  thumb.alt=''
  thumb.dataset.src='lobby/moves/'+m.file+'.webp'
  button.append(thumb,label)
  button.onclick=()=>selectMove(i,true)
  list.append(button)
}
startLesson.onclick=()=>selectMove(currentMove,true)
lesson.addEventListener('play',()=>{startLesson.hidden=true})
lesson.addEventListener('ended',()=>{lesson.controls=false;startLesson.hidden=false;startLesson.setAttribute('aria-label','重播'+secrets[currentMove].name+'演示')})
function showSpecial(hidden) {
  get('secrets').setAttribute('aria-pressed',String(hidden))
  get('ordinary').setAttribute('aria-pressed',String(!hidden))
  get('normal').hidden=hidden
  get('special').hidden=!hidden
  if(!hidden)stopMovie(lesson)
  else selectMove(0,false)
}
get('ordinary').onclick=()=>showSpecial(false)
get('secrets').onclick=()=>showSpecial(true)
function openGuide(game){
  get('move-heading').querySelector('span').textContent=game.name
  for(const img of list.querySelectorAll('img[data-src]')){
    img.src=img.dataset.src
    delete img.dataset.src
  }
  showSpecial(true)
  moves.showModal()
  moves.scrollTop=0
}
function renderTable(index){
  const normal=get('normal')
  const navigation=el('div')
  navigation.className='categories'
  groups.forEach(([section],i)=>{
    const b=el('button',section)
    b.setAttribute('aria-pressed',String(i===index))
    b.onclick=()=>{renderTable(i);normal.querySelector('[aria-pressed="true"]').focus({preventScroll:true})}
    navigation.append(b)
  })
  const legend=el('small','+ 同时按住　　→ 依次输入　　/ 二选一')
  const table=el('table')
  table.setAttribute('aria-label',groups[index][0])
  const header=table.createTHead().insertRow()
  for(const label of ['按键','陆骁','林汐']){
    const th=el('th',label)
    th.scope='col'
    header.append(th)
  }
  const body=table.createTBody()
  for(const [command,lu,lin]of groups[index][1]){
    const tr=body.insertRow()
    const th=el('th')
    th.scope='row'
    for(const token of command.split(/(前|后|[A-Z]|空格)/).filter(Boolean)){
      if(/^(前|后|[A-Z]|空格)$/.test(token))th.append(el('kbd',token))
      else th.append(document.createTextNode(token))
    }
    tr.append(th)
    tr.insertCell().textContent=lu
    if(lin)tr.insertCell().textContent=lin
    else tr.lastElementChild.colSpan=2
  }
  normal.replaceChildren(navigation,legend,table)
}
renderTable(1)
host.classList.toggle('multiple',games.length>1)
for(const game of games)host.append(release(game))

let copyTimer
get('share').onclick=async()=>{
  const url=new URL('./',location.href).href
  const btn=get('share'),text=btn.querySelector('span')
  try {
    await navigator.clipboard.writeText(url)
    text.textContent='已复制'
    get('copied').textContent='大厅链接已复制'
    btn.querySelector('use').setAttribute('href','#check')
    clearTimeout(copyTimer)
    copyTimer=setTimeout(()=>{
      text.textContent='复制链接'
      btn.querySelector('use').setAttribute('href','#copy')
      get('copied').textContent=''
    },2000)
  } catch {
    const dialog=get('clipboard'),input=dialog.querySelector('input')
    input.value=url;dialog.showModal();input.select()
  }
}
