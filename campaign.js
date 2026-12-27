import { score } from './score.js'
import { railId, railRooms } from './rail-route.js'
import { reactorRooms } from './sectors.js'
import { harborRooms, prisonRooms } from './prologues.js'
import { jungleRooms, harborGunRooms, polarRooms, tidalRooms, stormRooms } from './solo-rooms.js'
import { dunesRooms, ivyRooms, spireRooms, dockRooms, bridgeRooms, dawnRooms } from './duo-rooms.js'
import { chaseId, chaseRooms } from './chase-course.js'
import { stageCheckpoints } from './rooms.js'

export const pilots = {
  lu: { name: '陆骁', skill: '光盾', color: '#ffbd38' },
  lin: { name: '林汐', skill: '隐身', color: '#5ffff3' }
}
export const number = (n) => String(n).padStart(2, '0')
export const secondFormSection = 2

// Each bossSprite.body rectangle is [centerX, centerY, halfWidth, halfHeight]
// relative to the same left-facing pivot as its artwork and sockets.
// Long exchanges are timed to discrete gestures. Keep the full line in
// slot 2 for the script, with the same text divided into performance beats.
function exchange(art,speaker,...beats) {
  return [art,speaker,beats.join(''),beats]
}

export const chapters = [
  {
    name: '失联',
    pilot: 'lu',
    title: '序章 · 两短一长',
    setting: '白礁岛 · 黑潮前 48 小时',
    scenes: [
      ['promise'],
      exchange('promise', '林汐', '试试，敲两下短的，再敲一下长的。', '磁暴打断电台时，这盏灯还能替你告诉我「我在」。'),
      exchange('promise', '电台 · 秦望', '老引航长收到。这是咱们白礁守灯人传下来的暗号，', '只要主塔和船队对得上频，四十八小时内就能平安入港。'),
      exchange('promise', '陆骁', '听见了，师父。', '林工，趁大雾还没封港，先赏脸陪我去码头吃碗面？'),
      ['capture'],
      exchange('capture', '赫岚', '老船长，当年浓雾里沉掉的船还不够多吗？', '把工程师和主信标密钥带走——', '整支能源船队，今后只归黑潮号令。'),
      exchange('capture', '电台 · 秦望', '赫岚，你疯了！陆骁，我拦不住他的护卫炮，', '可我的雷达咬死了运输艇——林汐还在敲腕灯！'),
      ['capture', '林汐', '陆骁！看你的腕灯！守住白礁的频道！'],
      exchange('capture', '电台 · 秦望', '船体进了水，我得先稳住外海船队。', '信号指向南边的丛林岛前哨，陆骁，一路往北追，我替你在海上盯航线！'),
      exchange('capture', '陆骁', '两短，一长……放心，师父。', '林汐，等我。面摊还得给咱们留两张凳子。')
    ],
    stages: [
      {
        stageId: 'harbor_breakout', artifactId: 'C07', name: '码头突围', mode: 'brawl', rooms: harborRooms, blade: 'cleaver',
        art: 'p2-quay', edge: '#ffcb81', trim: '#945235', music: score.breakout, skillLocked: true,
        cleared: '谢了，黑潮的押运车！林汐，我来了！'
      },
      {
        stageId: 'jungle_outpost', artifactId: 'C01',
        name: '丛林前哨',
        rooms: jungleRooms, mode: 'elite', tools: [],
        respawnsBossSupplies: true,
        art: 'vista',
        edge: '#82ed80',
        trim: '#268145',
        music: score.jungle,
        bossMusic: score.guardian,
        boss: '重装守卫',
        color: '#ff962d',
        model: 'guard',
        deckY: 210,
        bossSprite: {
          art: 'boss-guardian-visor', box: [-69, -54, 136, 92], muzzle: [-65, -41], coreX: 12, coreY: -17,
          body: [[10, -6, 29, 39], [44, 24, 17, 10]]
        },
        recovery: 0.72,
        skillLocked: true,
        hp: 35,
        tier: 1,
        entrance: 'drop',
        tip: '举盾时打不穿。看准守卫撤盾开炮的瞬间，避开射线，朝金环还击。',
        lines: ['运输艇早离岛了，赫岚将军没空陪小卒子耗时间。撞得穿我这面盾吗？', '逃得再快，也甩不掉林汐留下的信号。'],
        cleared: '航线指去霓虹自由港——走！', clearRadio: '我已经叫港口老伙计接应你了！'
      },
      {
        stageId: 'neon_harbor', artifactId: 'C08', rooms: harborGunRooms, tools: ['arc'], bossEgg: 'towerTap',
        name: '霓虹港口',
        respawnsBossSupplies: true,
        art: 'city',
        edge: '#79d9ff',
        trim: '#34579a',
        music: score.port,
        bossMusic: score.hunter,
        boss: '空中猎手',
        color: '#67faff',
        model: 'hunter',
        bossSprite: {
          art: 'boss-hunter-manta',
          box: [-103, -46, 184, 92],
          muzzle: [-87, 10],
          body: [[-12, 0, 57, 13], [-76, 3, 18, 6], [46, -5, 24, 9], [22, 20, 26, 9]],
          jets: [
            [70, -11],
            [70, 1]
          ]
        },
        hp: 110,
        bossBars: 2,
        recovery: 1.84,
        shortRecovery: 1.24,
        componentDamage: 8,
        supplyCarrier: 'drone',

        grenades: true,
        skillLocked: true,
        unlock: {
          kind: 'grenade',
          prop: '救援柜',
          speaker: '港口检修员 · 秦望旧部', portrait: 'port',
          line: '秦老头刚托人传话！这具搜救榴弹仓专追海上浮标，按 H 先打下那架封港巡逻机。'
        },
        tier: 2,
        entrance: 'swoop',
        tip: '跳过低处电索，从高处电索下方穿过。射断机身上的挂点能打断放电。',
        lines: ['下面一排货柜，猜猜她在哪只里？', '一只都不在——腕灯频段串进北海缆了。'],
        cleared: '信号来自北方冰牢……配电箱标着海峡南岸的火山熔炉供的电！'
      },
      {
        stageId: 'reactor_core', artifactId: 'C02', tools: ['flamer'],
        bossEgg: 'backfire',
        name: '熔岩核心',
        rooms: reactorRooms,
        art: 'reactor',
        edge: '#ffb646',
        trim: '#a3442b',
        music: score.core,
        bossMusic: score.king,
        boss: '熔炉之王',
        color: '#ff3948',
        model: 'forge', giant:true,
        deckY: 217,
        bossSprite: {
          art: 'boss-forge-tripod', box: [-81, -57, 159, 95], muzzle: [-49, -1], coreX: -22, coreY: 10,
          body: [[-22, 10, 22, 17], [-49, -1, 18, 11], [4, 0, 12, 14]]
        },
        hp: 135,
        bossBars: 2,
        recovery: 2,
        grenades: true,
        unlock: {
          kind: 'shield',
          prop: '棱镜检修台',
          speaker: '秦望 · 电台', portrait: 'qin',
          line: '守军封住了通往炉芯的桥。把耐热棱镜卡进腕灯，按 I 撑起光盾，三秒内向右穿过火网。'
        },
        tier: 3,
        entrance: 'rise',
        tip: '架台挡火柱，跳开巨足打金环。火球近身按 I 反弹，吸气时点燃废油管。',
        lines: ['关掉熔岩炉，整个北区都会断电！', '正好，林汐脱身只需要三秒。'],
        cleared: '冰牢门开了……坚持住，林汐。'
      }
    ]
  },
  {
    name: '破冰',
    pilot: 'lin',
    title: '第二章 · 灯灭以后',
    setting: '北方极夜冰牢 · 第 18 小时',
    scenes: [
      ['escape'],
      ['escape', '狱卒', '说不说！'],
      ['escape', '狱卒', '我再问你一遍，说不说！'],
      ['escape', '林汐', '……你倒是问呐，都打了我两个小时了。'],
      ['escape', '狱卒', '……我没问？'],
      ['escape', '门外 · 守卫', '停电啦！'],
      ['escape'],
      ['escape', '林汐', '……两短一长。陆骁，你还真敢把整座熔炉给端了。'],
      exchange('escape', '林汐', '发扣里的备用棱镜还在，就是缺台校准仪。', '主引航密钥在赫岚手里——', '得先去军械库抢把枪，把牢里的人全带出去！'),
      ['escape', '广播 · 赫岚', '全狱切备用电，封锁跨海通道！'],
      ['escape', '林汐', '省得摸黑了！去黑潮军械库抢把枪！']
    ],
    stages: [
      {
        stageId: 'prison_escape', artifactId: 'C09', name: '暗牢脱身', mode: 'brawl', rooms: prisonRooms, blade: 'dagger',
        art: 'p2-lockup', edge: '#a2ffff', trim: '#236589', music: score.escape, skillLocked: true,
        cleared: '这枪我收下了——终端上标着沙海假信标？先救牢里的人！',
        clearRadio: '丫头，听见警报了！陆骁正赶海峡，冲出去走潮汐隧道，风暴长桥见！'
      },
      {
        stageId: 'polar_prison', artifactId: 'C03', rooms: polarRooms, mode: 'elite', tools: ['cryo'],
        name: '极夜冰牢',
        respawnsBossSupplies: true,
        countersStandingFire: true,
        art: 'cells',
        edge: '#a6f6ff',
        trim: '#367db6',
        music: score.ice,
        bossMusic: score.warden,
        boss: '冰狱典狱长',
        color: '#85ecff',
        model: 'warden',
        deckY: 206,
        bossSprite: {
          art: 'boss-warden-hoist', box: [-39, -76, 78, 114], muzzle: [-15, -45], coreX: -5, coreY: -23,
          body: [[-4, -22, 14, 25], [-3, 9, 6, 15], [-19, 8, 6, 19], [15, -7, 6, 14]]
        },
        hp: 50,
        recovery: 2.2,
        skillLocked: true,
        tier: 2,
        entrance: 'drop',
        tip: '横移躲冰锥，趁吊机下沉反击。原地连射会被锁定，看到方框就换位。',
        lines: ['赫岚统帅有令，热甲全开！零七号，回光圈里去！', '我叫林汐。还有，你的探照镜头该擦擦了。'],
        cleared: '逃生艇你们先走，我钻海底隧道！'
      },
      {
        stageId: 'tidal_tunnel', artifactId: 'C13', rooms: tidalRooms, tools: ['acid','cryo'], bossEgg: 'sluice',
        name: '潮汐隧道',
        respawnsBossSupplies: true,
        countersStandingFire: true,
        art: 'abyss',
        edge: '#6effed',
        trim: '#137988',
        music: score.tide,
        supplyCarrier: 'drone',
        bossMusic: score.pincer,
        boss: '深渊巨钳',
        color: '#ff7265',
        model: 'crab', giant:true,
        deckY: 214,
        bossSprite: {
          art: 'boss-pincer-bathyscaphe', box: [-105, -105, 264, 176], muzzle: [-79, 16], coreX: -8, coreY: 44,
          body: [[7,-3,83,37],[5,38,59,17],[20,-64,30,18],[104,3,53,14]]
        },
        hp: 130,
        bossBars: 2,
        recovery: 2.0,
        grenades: true,
        skillLocked: true,
        unlock: {
          kind: 'grenade',
          prop: '潜水员工具箱',
          speaker: '获救潜水员 · 电台', portrait: 'diver',
          line: '秦引航长派艇接上我们了！把测距模块接到工具箱里的榴弹仓，按 H 清掉前面那架巡逻机。'
        },
        tier: 3,
        entrance: 'rise',
        tip: '跳过低钳，遇高钳下穿。断索前退到桥左，打碎追踪泡，酸液融阀露腹。',
        lines: ['三十秒开排水阀，整条隧道沉海！', '这隧道的排水图，是我跟师父画的。'],
        cleared: '两短一长……陆骁，你到桥对岸了！'
      },
      {
        stageId: 'storm_bridge', artifactId: 'C14', rooms: stormRooms, tools: ['air'], bossEgg: 'groundRod',
        name: '风暴长桥',
        respawnsBossSupplies: true,
        countersStandingFire: true,
        art: 'storm',
        edge: '#ebc6ff',
        trim: '#69459e',
        music: score.tempest,
        supplyCarrier: 'drone',
        bossMusic: score.kite,
        boss: '雷翼',
        color: '#e8a1ff',
        model: 'kite',
        bossSprite: {
          art: 'boss-kite-twinnodes', box: [-87, -46, 174, 92], muzzle: [-20, 3], coreY: 3,
          body: [[0, 2, 31, 15]], nodes: [[-20, 3], [27, 3]]
        },
        hp: 150,
        componentDamage: 8,
        bossBars: 2,
        recovery: 2.1,
        grenades: true,
        unlock: {
          kind: 'cloak',
          prop: '桥头校准台',
          speaker: '林汐', portrait: 'lin',
          line: '封桥火网挡住了去路。备用棱镜校准完毕，按 I 隐身，趁三秒免伤向右冲过去。'
        },
        tier: 3,
        entrance: 'swoop',
        tip: '看准两翼之间的电弧。停在一侧平台等断电，或用隐身穿过再反击。',
        lines: ['桥那头只剩个撑盾的，先劈哪边好呢？', '他那边有盾。我这边，你找得到吗？'],
        cleared: '金色光盾……陆骁，接住我！'
      }
    ]
  },
  {
    name: '并肩',
    pilot: 'both',
    title: '第三章 · 接住了',
    setting: '跨海断桥 · 第 28 小时',
    scenes: [
      ['reunion'],
      ['reunion', '陆骁', '接住了。真没想到，你竟然一路从北境冰山杀穿过海峡。'],
      ['reunion', '林汐', '走出来的。倒是你，再晚一秒，我就得游过海峡了。'],
      exchange('reunion', '林汐', '赫岚借密钥在干涸沙海立了假信标，', '想把能源船队骗去黑潮泊位强行收编——', '敢抗命的就会在退潮时坐礁。'),
      exchange('reunion', '电台 · 秦望', '黑潮的假红灯已经盖过了白礁频段！', '桥对岸就是沉船沙海，你们往内陆掐掉发射塔，我驾艇去最前线压住船队！'),
      exchange('reunion', '陆骁', '交给咱们，师父。林汐，一起去——', '我来开路，你来盯紧航线。')
    ],
    stages: [
      {
        stageId: 'shipwreck_dunes', rooms: dunesRooms, tools: ['air','flamer'], artifactId:'C04', bossEgg:'oilDrum',
        name: '沉船沙海',
        countersStandingFire: true,
        finaleMode: 'rescue',
        art: 'dunes',
        edge: '#ffd984',
        trim: '#9f4931',
        music: score.dunes,
        bossMusic: score.borer,
        boss: '掘沙者',
        color: '#ffbd43',
        model: 'drill', giant:true,
        deckY: 207,
        bossSprite: {
          art: 'boss-drill-crawler', box: [-116, -90, 232, 151], drill: [-224, 13], coreY: 35,
          body: [[0,13,105,45],[14,-34,82,17],[35,-63,54,16]]
        },
        duo: true,
        grenades: true,
        rescueIntro: {
          speaker: '老引航长 · 秦望', portrait: 'qin',
          line: '看我的灯，两短一长！腕灯接上了，一起把炮火顶回去！'
        },
        hp: 140,
        bossBars: 3,
        recovery: 1.85,
        shortRecovery: 1.12,
        componentDamage: 12,
        supplyCarrier: 'repair',
        tier: 3,
        entrance: 'rise',
        tip: '避开冒沙接缝。翘板上打钻壳和炮闩金环，沙面推桶到鼓包引爆。',
        lines: ['看看脚下，不顺从黑潮的船全埋在这儿。','掠夺残骸也配叫秩序？交出发射塔！'],
        cleared: '只剩一副空壳。船队还在听假航令！',
        clearRadio: '假航令来自红树林的旧中继站！你们追，我回渡口拦船。'
      },
      {
        stageId: 'ivy_relay', rooms: ivyRooms, tools: ['welder'], artifactId:'C10',
        name: '青藤遗站',
        countersStandingFire: true,
        allowsCombo: true,
        hasPressureBarrage: true,
        grantsGrowth: true,
        art: 'grove',
        edge: '#c9ff73',
        trim: '#417448',
        music: score.grove,
        bossMusic: score.swarm,
        boss: '蜂巢母机',
        color: '#b4ff59',
        model: 'hive',
        bossSprite: {
          art: 'boss-hive-trilobe', box: [-68, -66, 136, 136], muzzle: [-62, 23], coreX: 0, coreY: 22,
          body: [[6, 0, 25, 44], [-29, 9, 14, 23], [39, 11, 11, 19]]
        },
        hp: 155, supplyCarrier:'drone',
        bossBars: 3,
        recovery: 2.1,
        duo: true,
        grenades: true,
        tier: 3,
        entrance: 'hoist',
        tip: '看亮起的蜂巢躲交叉炮。焊枪能熔封一侧舱门，母机下沉时瞄准金环。',
        lines: ['白礁频段已接管，你们每句话都将变成假航令。','那就替我们播一句——所有船只，原地抛锚！'],
        cleared: '频段清了。天上的红光还在！',
        clearRadio: '船队听令抛锚了！快看林顶红光——直指穿云天梯！',
        growthNote: '借旧中继站同步腕灯后'
      },
      {
        stageId:railId, rooms:railRooms, name:'铁道截击', art:'rail-yard', model:'dragon',
        tools:['welder','air'], bossEgg:'reverseBrake', duo:true, grenades:true,
        allowsCombo:true,hasPressureBarrage:true,inheritsGrowth:true,giant:true,
        edge:'#ffc055',trim:'#70363e',color:'#77faff',tier:3,
        boss:'黑潮铁龙',bossBars:3,hp:160,deckY:195,recovery:2,
        music:score.rail,bossMusic:score.dragon,entrance:'couple',
        bossSprite:{art:'rail-dragon',box:[-124,-89,396,137],coreX:0,coreY:0,
          muzzle:[-104,-28],body:[[-24,-2,83,53],[-103,-26,19,14],[-79,39,29,16]]},
        lines:['检测到两名未授权乘客。','请立即下车。','不下。到站叫我。','执行强制下车。'],
        tip:'黄格栅上 S + K 下穿。踩上机车踏板平射核心，红灯亮就撤。过载时试试焊枪和推枪。',
        cleared:'准点到站。'
      },
      {
        stageId: 'cloud_spire', rooms: spireRooms, tools: ['flamer','arc'], artifactId:'C15',
        name: '穿云天梯',
        countersStandingFire: true,
        allowsCombo: true,
        hasPressureBarrage: true,
        grantsGrowth: true,
        art: 'spire',
        edge: '#feeea0',
        trim: '#5868a0',
        music: score.sky,
        bossMusic: score.sentinel,
        boss: '天穹哨兵',
        color: '#ffe998',
        model: 'angel',
        deckY: 209,
        bossSprite: {
          art: 'boss-sentinel-airfoil', box: [-59, -65, 118, 116], muzzle: [-25, 1], lowMuzzle: [-32, 42],
          coreX: -10, coreY: 4, body: [[0, -4, 22, 29], [-3, 27, 12, 18], [0, -41, 10, 13]]
        },
        hp: 170, supplyCarrier:'drone',
        bossBars: 3,
        recovery: 2.25,
        duo: true,
        grenades: true,
        bossSupport: { 2: [['escort', 'G'], ['escort', 'H']] },
        tier: 4,
        entrance: 'drop',
        tip: '气流会推开你。看清哨兵的扫射高度，高射就蹲，低射就跳，等核心亮起再打。',
        lines: ['穿云天梯只收单程票，上去就没回头路。','师父还在海上顶着风浪，先送我们上去！'],
        cleared: '穿过云层了，旗舰舱门在开！',
        clearRadio: '海面护卫舰我帮你们引开了，放手登舰！',
        growthNote: '在升降舱更换缓冲件后'
      }
    ]
  },
  {
    name: '归航',
    pilot: 'both',
    title: '第四章 · 黑潮之上',
    setting: '黑潮旗舰 · 第 40 小时',
    scenes: [
      ['bridge'],
      exchange('bridge', '赫岚', '让船队原地抛锚？很聪明。', '可潮水一退，满载能源的船底就会坐上礁石——', '他们终究得向我的旗舰低头。'),
      exchange('bridge', '电台 · 秦望', '赫岚！当年那场海难是天灾，', '你却想拿整片海域的命当筹码，逼所有人跪着进黑潮的船坞！'),
      exchange('bridge', '赫岚', '跪着也比沉在浓雾里强，老上司。', '我的旗舰很快就会悬停白礁上空——', '让你的两个徒弟上来，看看谁的灯照得更远。'),
      exchange('bridge', '电台 · 林汐', '假红灯正跟着旗舰逼近白礁岛，主引航密钥就在舰桥！', '距离落潮只剩八小时。'),
      exchange('bridge', '电台 · 陆骁', '师父，你赶回白礁灯塔守住总闸！', '咱们从外层的月影船坞杀进去！')
    ],
    stages: [
      {
        stageId: 'moonlit_shipyard', rooms: dockRooms, tools: ['welder','cryo'], artifactId:'C11', bossEgg:'counterCable',
        name: '月影船坞',
        countersStandingFire: true,
        allowsCombo: true,
        hasPressureBarrage: true,
        grantsGrowth: true,
        reinforcementBossArt: 'jungle_outpost',
        art: 'dock',
        edge: '#96cdff',
        trim: '#484476',
        music: score.dock,
        bossMusic: score.welder,
        boss: '铸舰巨臂',
        color: '#ff884c',
        model: 'welder',
        bossSprite: {
          art: 'boss-welder-joint', box: [-106, -67, 193, 105], muzzle: [-102, -19], claw: [-82, 14],
          coreX: 43, coreY: -40, body: [[42, -39, 30, 21], [48, 2, 20, 27], [32, 26, 46, 10]]
        },
        hp: 140,
        bossBars: 4,
        recovery: 1.82,
        shortRecovery: 1.05,
        componentDamage: 12,
        supplyCarrier: 'drone',
        duo: true,
        grenades: true,
        bossSupport: { 3: [['repair', 'G']], 1: [['escort', 'H'], ['escort', 'R']] },
        tier: 4,
        entrance: 'rise',
        tip: '避开夹爪的扫线，站在焊缝缺口或平台上。打掉压力阀可以打断焊接。',
        lines: ['未登记登舰者，按军令就地焊进船壳。','想吞船队，先问过我们手里的枪！'],
        cleared: '舱门开了，顺着红光缆杀进舰桥！',
        growthNote: '借船坞备料加固护甲后'
      },
      {
        stageId: 'black_tide_bridge', rooms: bridgeRooms, tools: ['acid','air'], artifactId:'C12',
        name: '黑潮舰桥',
        countersStandingFire: true,
        allowsCombo: true,
        hasPressureBarrage: true,
        grantsGrowth: true,
        art: 'deck',
        edge: '#ff9abd',
        trim: '#843151',
        music: score.fleet,
        bossMusic: score.admiral,
        boss: '赫岚将军',
        color: '#ff374e',
        model: 'admiral',
        bossSprite: {
          art: 'boss-admiral-blade', box: [-67, -68, 133, 106], muzzle: [41, 0], coreX: -4, coreY: -38,
          body: [[-3, -31, 20, 30], [-29, 16, 10, 16], [20, 16, 10, 16], [-6, -2, 19, 14]]
        },
        hp: 110, supplyCarrier:'drone',
        bossBars: 3,
        recovery: 2.15,
        duo: true,
        grenades: true,
        bossSupport: { 2: [['escort', 'H']], 1: [['escort', 'G'], ['escort', 'R']] },
        secondForm: {
          overload: true,
          bossSprite: {
            art: 'boss-admiral-overload', box: [-74, -70, 146, 108], muzzle: [55, -8], blade: [-68, 4],
            coreY: -29, body: [[0, -26, 24, 25], [-42, 18, 15, 14], [42, 18, 15, 14], [1, -3, 32, 12]]
          },
          hp: 115,
          recovery: 2.3,
          entrance: 'rise',
          phaseName: '动力甲过载',
          lines: ['七年前那场海难，秦望救下几个人！','你就要让整片海都听你的？'],
          tip: '跳过双冲后的贴地斩波。定点连射会被架开，换位或用榴弹破招。红色弧刃能贯穿两人。'
        },
        tier: 4,
        entrance: 'drop',
        tip: '赫岚抬刃后会沿标出的路线冲锋，再回身点射。趁他收枪时反击。',
        lines: ['没有铁腕秩序，他们只会再沉一次！','那也轮不到你替他们选航道。'],
        growthNote: '将引航密钥接入腕灯后'
      },
      {
        stageId: 'dawn_lighthouse', rooms: dawnRooms, artifactId:'C16',
        tools:['arc','flamer','cryo','acid','air','welder'],
        name: '黎明灯塔',
        countersStandingFire: true,
        allowsCombo: true,
        hasPressureBarrage: true,
        finalBattle: true,
        art: 'dawn',
        edge: '#ffe292',
        trim: '#9f4877',
        music: score.dawn,
        bossMusic: score.eclipse,
        boss: '黑日核心',
        color: '#ff6178',
        model: 'eclipse',
        giant: true,
        hp: 90,
        supplyCarrier:'drone',
        bossBars: 4,
        recovery: 1.83,
        componentDamage: 24,
        duo: true,
        grenades: true,
        bossSupport: { 3: [['escort', 'G']], 1: [['escort', 'H'], ['escort', 'R']] },
        secondForm: {
          growthBoost: 5,
          hp: 110,
          recovery: 2.12,
          phaseName: '白礁合闸',
          lines: ['这盏灯，只听我的！','合闸！','密钥对上主频了！','你忘了，我们每个人手上都有一盏灯。'],
          tip: '留意巨刃的返身斩，避开交叉扫光。趁日轮停转，打垂到甲板上的金环。'
        },
        tier: 4,
        lines: ['熄了我的灯，谁带他们走出黑潮？','师父，白礁能收到吗？'],
        tip: '上高台躲横扫，裂纹变红时撤离。乘金色升台打高处节点，或留在甲板等金环落下。'
      },
      {
        stageId: chaseId, mode: 'chase', rooms: chaseRooms, pilot: 'lin',
        name: '逐浪长堤', art: 'chase-sea', music: score.chase, campaignEnding: true
      }
    ]
  }
]

export const stages = chapters.flatMap((chapter) =>
  chapter.stages.map((stage, i) => ({ pilot: chapter.pilot, ...stage, chapter, opening: i === 0 }))
)
export const stagesById = new Map(stages.map((stage) => [stage.stageId, stage]))
export const bossEggStages=stages.filter(info=>info.bossEgg).map(info=>info.stageId)
for (const info of stages) {
  info.checkpoints = stageCheckpoints(info)
  if (info.secondForm) info.checkpoints.push({
    checkpointId: 'second_form', checkpoint: 3, section: secondFormSection, name: '第二形态'
  })
}

// Existing ascents were recorded before the railway was built. Keep their
// progress playable without awarding a clear for the missing journey.
export function stageOpen(stageId, hasRecord, cleared) {
  if (stageId==='cloud_spire' && hasRecord) return true
  const index=stages.indexOf(stagesById.get(stageId))
  return index===0 || index>0 && Boolean(cleared(stages[index-1].stageId))
}

export function stageGrowth(info, form, growth) {
  if (form === 2 && info.secondForm.growthBoost) return info.secondForm.growthBoost
  return info.grantsGrowth || info.inheritsGrowth || info.finalBattle ? Math.min(4,growth) : 0
}

// The score and the checkpoint advance independently. On a tied checkpoint,
// keep the highest bank and replace the snapshot with the latest write.
export function mergeStageProgress(previous, incoming) {
  if (!previous) return incoming
  const order = Number(incoming.cleared) - Number(previous.cleared) ||
    incoming.checkpoint - previous.checkpoint || incoming.section - previous.section
  // At the pier the two personal scores and their receipts describe one run.
  // Do not pair a higher bank with a different run's snapshot.
  if (incoming.stageId === chaseId) {
    if (order < 0 || order === 0 && previous.bank > incoming.bank) return previous
    return incoming
  }
  const progress = order < 0 ? previous : incoming
  return {
    ...progress,
    score: Math.max(previous.score, incoming.score),
    bank: order === 0 ? Math.max(previous.bank, incoming.bank) : progress.bank
  }
}

export const ending = {
  title: '终章 · 灯还亮着',
  setting: '白礁岛 · 第 48 小时清晨',
  scenes: [
    ['horizon'],
    exchange('horizon', '电台 · 秦望', '全船队入港完毕，一艘没丢！', '行了，两个小家伙别在山坡上吹海风了，今天灯塔我来值班，快滚去吃面！'),
    exchange('horizon', '林汐', '两短一长。这回可隔着整片海打回来了——', '你还记得该怎么回吗？'),
    exchange('horizon', '陆骁', '记得。我在。', '还有……老板，两碗面，再给师父打包一碗！'),
    ['horizon', '林汐', '我的那碗，多加个蛋。']
  ]
}
