// 添加新游戏时在此数组增加一项。入口、封面、标题图和视频地址均相对于大厅首页。
// titleArt、guide、trailers 可省略。每支预告用自己的封面和片长。
export const games = [
  {
    id: 'soul-fight',
    name: '魂战突围',
    english: 'Soul Fight',
    players: '单人',
    genre: '横版动作射击',
    pitch: '开局一双拳，刀枪全靠抢。',
    entry: './play.html',
    hero: 'lobby/heroes.webp',
    titleArt: 'lobby/title.webp',
    guide: 'soul-fight',
    trailers: [
      {name:'给我半秒',type:'动作预告',duration:'01:40',video:'lobby/half-second.mp4',cover:'lobby/driver.webp',poster:'poster.jpg',note:'四章十五关 · 三场隐藏擂台'},
      {name:'两短一长，等你回应',type:'剧情预告',duration:'01:10',video:'lobby/signal.mp4',cover:'art/partners.webp',poster:'art/partners.webp',note:'早期预告收录十四关，现版已更新至十五关。'}
    ]
  }
]
