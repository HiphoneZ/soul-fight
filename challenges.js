// Side routes have their own rewards. None consumes a campaign stage number.
export const challenges = [
  {
    id:'duel1', code:'H01', name:'沉锚者 · 沈礁', venue:'旧减压闸', art:'caisson', color:'#ff925f',
    requires:'shipwreck_dunes', stage:'tidal_tunnel', room:'pressureLock', x:906, y:248,
    clue:'远航七号的回声　·　07 潮汐隧道　第 5 区旧减压闸',
    hero:'lu', skin:'anchor', hp:160, artifact:'C05', award:'duel_shenjiao',
    tip:'白光滑铲可以蹲防。红光起跳，橙光绕背。面罩碎裂后，小心第二记摆拳。'
  },
  {
    id:'duel2', code:'H02', name:'灰雾之刃 · 凌霜', venue:'旧气象塔', art:'weather', color:'#80e5ff',
    requires:'ivy_relay', stage:'neon_harbor', room:'magnetCrane', x:472, y:185,
    clue:'加密气象图　·　03 霓虹港口　第 6 区解除磁吊封锁，登右侧高台',
    hero:'lin', skin:'mist', hp:160, artifact:'C06', award:'duel_lingshuang',
    tip:'前两刀拉后，第三刀蹲防。用 S + J 迎击跳劈，起雾时盯住地面冷光。'
  },
  {
    id:'duel3', code:'H03', name:'老引航长 · 秦望', venue:'旧演练礁', art:'reef', color:'#9ef0a2',
    requires:'dawn_lighthouse', ending:true, stage:'jungle_outpost', room:'trainingReef', x:1028, y:248,
    clue:'师父的战书　·　02 丛林前哨　第 5 区旧演练礁东侧铁门',
    hero:'lu', skin:'pilot', hp:130, artifact:'C17', award:'duel_qinwang',
    tip:'陆骁用「破浪七击」迎击铁山靠。林汐挡住两短，第三拍用 L 穿背，再留意海绿光圈。'
  }
]

export function challengeOpen(info, cleared, artifacts) {
  return cleared(info.requires) && (!info.ending || Boolean(artifacts.C18))
}

export function atEntrance(g) {
  const route=g.sideRoute
  return route && g.room.id===route.room && !g.gate && !g.result && !g.artifactHold &&
    g.p.ground && Math.abs(g.p.x-g.room.x0-route.x)<32 && Math.abs(g.p.y-route.y)<6
}
