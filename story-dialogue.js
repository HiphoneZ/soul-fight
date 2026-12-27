// The marker lives in stage coordinates. Project it while the shot's camera
// transform is still active, so the tail follows a pan or an actor in motion.
export function beside(c,side,x,y,subject) {
  const m=c.getTransform()
  const unit=100/c.canvas.width
  return {side,x:(m.a*x+m.e)*unit,y:(m.d*y+m.f)*unit,subject:(m.a*subject+m.e)*unit}
}

const channels={陆骁:['lu','#ffc15b'],林汐:['lin','#77ffee'],赫岚:['herlan','#ff927a'],秦望:['qin','#aef9bd']}

export function storyDialogue(box,transmit){
  const caption=box.querySelector('.caption')
  const line=box.querySelector('#line'),name=box.querySelector('#speaker')
  const dots=box.querySelector('.line-dots')
  let lastPosition='',remote='',lastText
  function render(text){
    if(text===lastText)return
    lastText=text
    if(remote)transmit(remote,text)
    else {
      line.textContent=text
      caption.hidden=!text
    }
  }
  function marker(point) {
    if(!point)return
    const key=point.side+Math.round(point.x*10)+'/'+Math.round(point.y*10)+'/'+Math.round(point.subject*10)
    if(key===lastPosition)return
    lastPosition=key
    caption.dataset.side=point.side
    caption.style.setProperty('--spot',point.x+'cqw')
    caption.style.setProperty('--height',point.y+'cqw')
    caption.style.setProperty('--subject',point.subject+'cqw')
  }
  function begin(speaker,local) {
    transmit()
    remote=''
    lastText=undefined
    caption.hidden=true
    name.textContent=line.textContent=dots.textContent=''
    if(!speaker){
      box.dataset.dialogue='action'
      return
    }
    const who=speaker.split(' · ').at(-1)
    const person=channels[who]
    if(!local) {
      box.dataset.dialogue='radio'
      remote=person[0]
      return
    }
    box.dataset.dialogue='speech'
    caption.style.setProperty('--ink',person?person[1]:'#ffa770')
    name.textContent=speaker.startsWith('电台')?who:speaker
  }
  function count(position,total){
    dots.textContent=total>1?'◆'.repeat(position+1)+'◇'.repeat(total-position-1):''
  }
  return {begin,marker,render,count}
}
