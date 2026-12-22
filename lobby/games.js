// 独立大厅读取这里的游戏资料。入口、封面、标题图和视频地址均相对于本游戏首页。
// titleArt、guide、trailers 可省略。每支预告用自己的封面和片长。
export const games = [
  {
    id: 'soul-fight',
    name: '魂战突围',
    english: 'Soul Fight',
    players: '单人',
    genre: '横版动作射击',
    pitch: '开局一双拳，刀枪全靠抢。',
    entry: './',
    hero: 'lobby/heroes.webp',
    titleArt: 'lobby/title.webp',
    guide: 'soul-fight',
    // 新版本放在最前面。入口版本号和日志默认展开项都取第一条。
    releases: [
      {
        version: '1.1.0', date: '2026-12-22', title: '空手三连与车顶攻防',
        notes: [
          ['新增', '陆骁和林汐都能用前 + J 起手，命中后再按两次 J 打出三连。'],
          ['新增', '第 15 关可蹲在挡板后躲子弹，按 I 开光盾。陆骁倒下后可以分段重试，或换林汐驾驶。'],
          ['变更', '第 15 关三架黑隼轮番出击，双层运兵车同时出兵。机枪开局 30 发，车况告急时更容易遇到所需补给。'],
          ['变更', '沉船沙海加入起伏沙丘和可打碎的掩体，码头、冰牢和灯塔等关卡也换上了新地形。'],
          ['变更', '放慢林汐脱困的剧情，补上秦望换装和追车转场。'],
          ['修复', '修正部分角色的跑姿和秦望被沉船遮挡的问题。镜盾蓄能炮现在扫过整层，跳上高台才能躲开。']
        ]
      },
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
