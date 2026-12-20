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
    // 新版本放在最前面。入口版本号和日志默认展开项都取第一条。
    releases: [
      {
        version: '1.0.0', date: '2026-12-21', title: '首发版',
        notes: [
          ['战役', '四章 15 关，从空手夺刀、持枪突围到双主角并肩作战和公路追逐。'],
          ['格斗', '挑战 3 场隐藏擂台。大厅出招表附 5 段隐藏招式演示。'],
          ['收集', '搜集战地证物，解锁怪物和缴获武器图鉴，挑战 97 项成就。'],
          ['存档', '无需登录，进度自动保存在当前浏览器，支持导出和导入。']
        ]
      }
    ],
    trailers: [
      {name:'给我半秒',type:'动作预告',duration:'01:40',video:'lobby/half-second.mp4',cover:'lobby/driver.webp',poster:'poster.jpg',note:'四章十五关 · 三场隐藏擂台'},
      {name:'两短一长，等你回应',type:'剧情预告',duration:'01:10',video:'lobby/signal.mp4',cover:'art/partners.webp',poster:'art/partners.webp',note:'早期预告收录十四关，现版已更新至十五关。'}
    ]
  }
]
