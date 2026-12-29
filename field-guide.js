import { challenges } from './challenges.js'
import { artifacts, mergeArtifacts } from './artifacts.js'
import { equipment } from './equipment.js'

// Number each family independently. New vehicles must not renumber elites or bosses.
const minions = [
  ['guard','巡逻步兵','3','土黄色钢盔，短步枪和弧形弹匣。沿平台巡逻时会放低枪口，枪口亮起后跳过弹线。',['p2-line',3,2,0]],
  ['tower','固定炮台','5','固定在原地，正面连射。换层越过弹线再攻击炮口。',14],
  ['drone','巡逻机','2','沿波浪线巡航，追踪榴弹适合对空。',16],
  ['shield','陶瓷盾兵','5','盾牌挡住正面低弹道。绕背或把电弧传给盾后射手。',9,'arc'],
  ['sniper','狙击兵','3','和巡逻兵同款军装，长枪上方有瞄准镜。看到他跪姿锁定后再换层，林汐隐身可断锁。',['p2-line',3,2,1]],
  ['runner','齿轮滚轮机','3','快速贴地滚动并周期弹起。起跳越过或用气动推枪击退。',15,'air'],
  ['lobber','抛弹兵','3','看斜举的宽口抛弹器。常在高台或盾后向上发射，瞄准出手时的位置。提前移开。','p2-tube'],
  ['ambush','伏击荚','3','靠近后荚壳闪光，随后扑击。提前冻结再补一枪。',12,'cryo'],
  ['repair','维修机','2','从近处投下绿色光束修复伤兵，优先维修双管炮架。打断连线再拆火力点。',['p3-patrol',4,2,5]],
  ['escort','侧袭护卫机','2 / 追车 9','侧面锁定后直线俯冲。第 16 关从左上或头顶袭来，机枪 3 发或冲锋枪 9 发可击落。',['p3-patrol',4,2,6]],
  ['arc','高压电弧兵','3','电极发亮后发射跳动电弧，击倒可取枪。',['p2-infantry',4,2,0],'arc'],
  ['flamer','喷火工兵','3','近身直喷前会先预热。越过火线，从背后夺枪。','enemy-flamer','flamer'],
  ['cryo','液氮冷冻兵','3','冷气团飞得慢，命中后短时间妨碍走位。',['p2-infantry',4,2,1],'cryo'],
  ['acid','酸液工程兵','3','注意抛射的酸团，落点会残留腐蚀液。',['p2-infantry',4,2,2],'acid'],
  ['air','气动冲击兵','4','风压会击退目标。在断桥上保持落脚余地。',['p2-infantry',4,2,3],'air'],
  ['welder','焊枪工程兵','4','短暂蓄光后沿枪口方向焊穿整行。起跳或蹲下避开。',['p3-patrol',4,2,0],'welder'],
  ['searchlight','探照侦察灯','3','被光锥照到或打坏探照灯都会惊动守卫。可隐身接近，或错开扫视从高处越过。',['p2-infantry',4,2,4]],
  ['mine','自爆水雷蟹','2','红闪后在近处爆炸。提前打碎外壳，站在爆炸圈外。',['p2-infantry',4,2,5]],
  ['glider','喷射滑翔兵','3','斜向滑翔时点射，收翼后转为步兵。落地前从下方迎击。',['p3-patrol',4,2,1]],
  ['spider','倒挂电焊蛛','4','沿吊轨移动，向脚下滴落高温焊花。留意头顶，抬枪击落。',['p3-patrol',4,2,2]],
  ['lightblade','近战光刃兵','4','压低刀锋蓄力后向前突刺。跳过突进，落地反击。',['p3-patrol',4,2,3]],
  ['orbit','猩红浮游炮','4','红色镜头锁定位置，沿虚线发射直束。看准锁线后换层。',['p3-patrol',4,2,4]],
  ['scrapper','黑潮码头打手','4','徒手重锤、工业大刀跃劈都有红光。等落下前按 L 处决。',['p2-crew',4,4,0]],
  ['baton','黑潮重棍镇暴兵','5','S + K 破站防，连踢两次也能崩防。注意长棍横抡的距离，红光时闪避可反杀。',['p2-staff',2,2,0]],
  ['wardenGuard','冰牢看守狱卒','3','警棍和单刀直刺都很快。看见低身红光，在突刺前按 L。',['p2-crew',4,4,9]],
  ['shade','暗影潜行刺客','4','冰雾脚印暴露方位。听见破风声准备闪避，双刃大招可破隐。',['p2-boarders',2,2,2]],
  ['tideGuard','黑潮近卫军','6','红肩甲、黄目镜，手持红标冲锋枪。双层运兵车上下两层同时出兵，等近卫踏上踏板再开火，机枪 2 发或冲锋枪 6 发。清空一车后，瞄准车尾露出的机芯。',['chase-boarders',4,2,2]],
]
const minibosses = [
  ['sentry','履带机枪哨','12','四连发压低位，枪管过热时换层反击。',['p2-motors',4,2,0]],
  ['breaker','装甲破门机','15','冲撞时看准预警线。撞停熄火后正面不再减伤。',20],
  ['hammer','熔渣重锤机','16','落锤后跳过贴地震波。被架防时改变站位或使用榴弹。','mini-hammer-mech'],
  ['frostVan','冰雾镇暴车','14','寒雾之后有两发高射冰晶。液氮只能拖慢它。',['p2-motors',4,2,1],'cryo'],
  ['driller','深海钻航机','16','打碎追踪水雷，借慢速转身的机会从背面打。',['p2-motors',4,2,2]],
  ['tesla','磁暴移动塔','16','上下两层交替拉弧。站到安全层或隐身穿过。',['p2-motors',4,2,3]],
  ['launcher','沙海导弹炮架','18','两发微型跟踪导弹之后低扫。主枪能打爆导弹。',['p3-armor',4,2,0]],
  ['nest','蜂群发射井','18','连续放出两架护卫机后四向散射。趁开舱集中打井身。',['p3-armor',4,2,1],'welder'],
  ['turbine','高空涡轮狙击机','18','上下换层，双连狙击。看到第二道锁线再蹲下。',['p3-armor',4,2,2]],
  ['battery','双管炮架','15','每轮三连重炮，维修机优先修它。用高台换射角。',['p3-armor',4,2,3]],
  ['commander','黑潮督战队','20','顶盾前冲时正面减伤一半。绕过盾面，当心回身扇射。',['p3-armor',4,2,4]],
  ['redTank','旗舰猩红重炮车','20','三枚错位抛射的炮弹覆盖连续落点。冲出标记区域再回身。',['p3-armor',4,2,5]],
  ['blackFalcon','武装直升机「黑隼」','45','第 16 关逐浪长堤，三架分别从左上方切入，每次一架。掠过就扫射，随后转到头顶和正前方。瞄准机身，机枪 15 发或冲锋枪 45 发。旋翼不受伤，飞离不算击落。',['falcon-lancer',1,1,0]],
  ['railCart','铁道机枪平车','22','三号站台的双管机枪巡逻车。','rail-rig'],
]
const elites = [
  ['guardian','重装守卫','35','蓝盾只挡正面。撤盾架炮时瞄准金环，也能翻到背面打。','boss-guardian-visor'],
  ['magnet','磁钢重装龟','45','配电箱通电后把它引到吊磁下，吸去铁壳，之后受到 2.5 倍伤害。',['p2-motors',4,2,4],'arc'],
  ['insulator','高压绝缘卫','受潮 100%','点锅，持续加火或向中心补枪。受潮到顶后短路。','elite-insulator','flamer'],
  ['warden','冰狱典狱长','50','冻裂冷却管浇淋，或直接对热甲喷三次。永久碎甲后集火。','boss-warden-hoist','cryo'],
  ['diver','深潜防压龟','耐受 2 格','瞄准上方锈链，压舱铁块砸中两次。留意绞盘复位时间。',['p2-motors',4,2,6],'acid'],
  ['prism','棱镜雷暴卫','反噬 2 格','蓄力前推正反射板。每次反射后再校准，两炮击破。',['p2-motors',4,2,7],'air'],
  ['scorpion','共振晶甲蝎','60','轰响铜雾钟震碎晶甲。连续三响可直接击破，先烧去焦油只需两响。',['p3-elite',4,2,0],'air'],
  ['symbiote','共生护盾塔','60','隔板后有三枚供能核心。找准一条水平线，焊束可以一次串穿。',['p3-elite',4,2,2],'welder'],
  ['maglev','磁浮防暴盾机','65','先融冰再通电，让重盾吸上顶轨。露核后受伤增加。',['p3-elite',4,2,4],'arc'],
  ['smelter','铸舰炉卫','65','切缆浇冷，趁湿再补冻。吊箱落空五秒后复位。',['p3-elite',4,2,5],'cryo'],
  ['archon','黑潮镜盾执政官','反噬 2 格','蓄能红光覆盖整层地面，跳上高台躲避。用酸液除锈，吹正镜面反射两炮，每炮后重新校准。灯塔的镜架无需除锈。',['p3-elite',4,2,6],'air'],
  ['captain','押运队长','24','码头军备栈桥。看准棍头的金光，闪过重抡后用后 + K 挑空，再按 W + J 追斩。',['pier-captain',4,4,0]],
  ['instructor','近卫教官','22','冰牢军械库。不要抢在第一刃后反击。第二刃沿原方向突刺，绕背可让她扑空。',['ice-instructor',4,2,0]],
  ['railGuard','轨电铁幕卫','65','焊断盾后的两枚限位销，从左侧推他上斜坡。跨线门架撞断供能柱后，伤害变为 2.5 倍。',['rail-guard',3,2,0],'air'],
]
const bosses = [
  ['hunter','空中猎手','110 × 2','拉索时击毁挂点。跳开扇形炮和延时航弹。','boss-hunter-manta','arc'],
  ['forge','熔炉之王','135 × 2','跳上架台躲喷流，看到阴影就转移。巨足卡住或进油口张开时打金环。','boss-forge-tripod','flamer'],
  ['crab','深渊巨钳','130 × 2','低冲时登高，剪索前退到桥左。斜桥能挡喷流，融开泄洪阀后集火金环。','boss-pincer-bathyscaphe','acid'],
  ['kite','雷翼','150 × 2','闪避交叉电弧和分翼射击。断开翼端节点可打断雷幕。','boss-kite-twinnodes','air'],
  ['drill','掘沙者','140 × 3','跳过沙浪，登上翘板打钻壳。也能在沙面推桶。关尾亲手按 U 清弹。','boss-drill-crawler','air'],
  ['hive','蜂巢母机','155 × 3','清除护卫机，沿声波间隙换层。焊枪可以穿过闭合舱门。','boss-hive-trilobe','welder'],
  ['angel','天穹哨兵','170 × 3','避开风炮与四道光柱。翼刃可用电弧反电，顺风能引燃火墙。','boss-sentinel-airfoil','arc'],
  ['welderBoss','铸舰巨臂','140 × 4','留意夹爪轨迹和焊线空隙，攻击压力阀可打断。','boss-welder-joint','welder'],
  ['eclipse','黑日核心','360 + 440','巨臂出手前，眼部和底炮会交替点射。乘升台打碎节点，或等金环落到甲板上再开火。','boss-eclipse-ring'],
  ['admiral','赫岚将军','330 + 345','沉肩时要横扫，举刀过肩后会跃起重劈。过载后还有回斩和空中十字。连射引来反击时，盯住刀尖和炮口。','boss-admiral-blade'],
  ['dragon','黑潮铁龙','160 × 3','机炮分三轮连射，中间一轮抬高。借货柜挡炮，回头打邻轨炮车的驱动轴。踩踏板平射核心时，见红灯就撤。','rail-dragon','air'],
]
const duelists=challenges.map(c=>[c.id,c.name,c.ending?'130 + 130':c.hp,c.tip,['p4-'+c.skin,4,3,0]])
const families=[
  ['小怪','M',minions], ['头目','B',minibosses], ['精英','E',elites],
  ['首领','S',bosses], ['首领','H',duelists]
]
export const beasts=families.flatMap(([rank,prefix,rows])=>rows.map(([id,name,hp,tip,image,tool],i)=>{
  const art=typeof image==='number'?['combat-sprites',6,5,image]:typeof image==='string'?[image,1,1,0]:image
  const egg=({hunter:'启动双感应塔',forge:'引燃两根废油管',crab:'开闸泄洪',kite:'推歪两根接地桩',drill:'推油桶至鼓包再引爆',welderBoss:'先冻关节再断配重缆',dragon:'切开耦合器防爆罩后推回磁芯'})[id]
  return {id,name,hp,tip,art,tool,egg,rank,code:prefix+String(i+1).padStart(2,'0')}
}))
export const byKind=new Map(beasts.filter(b=>b.name).map(b=>[b.id,b]))
const solutions={
  arc:['霓虹港口','首击 2 伤，跳电至附近另外两个目标。','给卷帘门供电','磁吊吸壳','拉索时启动两座感应塔'],
  flamer:['熔岩核心','八向火锥。每秒消耗 5 格，短点也能起喷。','点火加热蒸汽锁','大锅受潮短路','吸气时逐根点燃废油管'],
  cryo:['极夜冰牢','冻结小怪 3 秒后补枪碎冰。头目仅减速。','急冷热阀','典狱长热甲碎裂'],
  acid:['潮汐隧道','抛物线砸中后留下 4 秒酸池。','融开锈链闸门','两次压舱重击','打开泄洪阀掀翻巨钳'],
  welder:['青藤遗站','蓄光 0.12 秒，贯穿整条射线，单体 3 伤。穿钢板和普通盾牌。','穿板切锁芯','切断三枚供能核心','冻住巨臂关节再切配重缆'],
  air:['风暴长桥','吹走杂兵和普通子弹，重型敌人站得住。','推镜折射烧锁','两次折返激光','连线时推歪两根接地桩']
}
const additionalNotes={
  arc:{elite_cloud_spire:'天梯 · 启动磁轨'},
  flamer:{puzzle_cloud_spire:'天梯 · 融冰开闸',elite_shipwreck_dunes:'沙海 · 除焦油',egg_shipwreck_dunes:'沙海 · 引爆重油桶',
    elite_cloud_spire:'天梯 · 融掉闸箱厚冰',elite_dawn_lighthouse:'灯塔 · 煮沸冷却锅'},
  cryo:{elite_moonlit_shipyard:'船坞 · 浇冷后补冻',egg_moonlit_shipyard:'船坞 · 冻脆焊臂关节'},
  acid:{puzzle_black_tide_bridge:'舰桥 · 溶解锈销',elite_black_tide_bridge:'舰桥 · 清洁反射塔'},
  air:{elite_cargo_railway:'铁道 · 推上斜坡',egg_cargo_railway:'铁道 · 推回磁芯',puzzle_shipwreck_dunes:'沙海 · 轰钟开门',elite_shipwreck_dunes:'沙海 · 震裂晶甲',
    egg_shipwreck_dunes:'沙海 · 推重油桶后引爆',puzzle_black_tide_bridge:'舰桥 · 校准反光镜',
    elite_black_tide_bridge:'舰桥 · 镜盾反噬',elite_dawn_lighthouse:'灯塔 · 镜盾反噬'},
  welder:{elite_cargo_railway:'铁道 · 切断限位销',egg_cargo_railway:'铁道 · 切开防爆罩',puzzle_moonlit_shipyard:'船坞 · 切缆放下跳板',elite_moonlit_shipyard:'船坞 · 断索浇冷'}
}

export const tools = Object.entries(equipment).map(([id,spec])=>{
  const [stage,tip,puzzle,elite,egg]=solutions[id]
  const sprite={arc:0,cryo:1,acid:2,air:3}[id]
  const art=id==='flamer'?['reactor-arms',1,2,1]:id==='welder'?['p3-parts',4,3,7]:['p2-gear',2,3,sprite]
  return {id,...spec,stage,tip,puzzle,elite,egg,art,uses:additionalNotes[id]}
})
// R6 disarms and R10 gun crates already have permanent awards. Show these
// pickups without giving them a Q slot or counting them again in the codex.
export const prologueGear=[
  {id:'cleaver',award:'barehand_blade',name:'工业大刀',hero:'陆骁',stage:'码头突围',from:'scrapper',
    tip:'从拆船打手手中夺下。踏步横扫身前一排敌人。满气按 I 旋进，可用 A / D 折返一次。',reach:70,chain:'2 / 2 / 3',finisher:'狂刀卷风'},
  {id:'rifle',award:'era_changed',name:'能量步枪',model:'BR-01「破浪」',hero:'陆骁',stage:'码头突围',art:['p2-signature',1,2,0],
    source:'军备栈桥 · 黑潮军火押运箱',tip:'截下黑潮运往前线的军火，从押运车上取走。自丛林前哨起可装 S 散射弹或 R 速射弹。'},
  {id:'dagger',award:'give_me_that',name:'高频双刃',hero:'林汐',stage:'暗牢脱身',from:'shade',
    tip:'从暗影刺客手中夺下一对弧刃。满气按 I 穿阵破隐，收刀时所有刀痕一齐爆发。',reach:55,chain:'1 / 2 / 2',finisher:'浮光掠影'},
  {id:'pistol',award:'cards_on_table',name:'能量手枪',model:'BP-05「流光」',hero:'林汐',stage:'暗牢脱身',art:['p2-signature',1,2,1],
    source:'冰牢军械库 · 黑潮军备箱',tip:'劈开黑潮军械库的封存箱，缴获青光能量手枪。自极夜冰牢起可装 S 散射弹或 R 速射弹。'}
]

// Both stay with the truck. Neither occupies the Q slot or counts as an elemental tool.
export const chaseTargets=['tideGuard','escort','blackFalcon']
export const vehicleGear=[
  {id:'guardSmg', name:'黑潮近卫冲锋枪', stage:'16 逐浪长堤',
    source:'第 16 关 · 「翻浪」抢修车随车备枪',
    unlock:'陆骁登车后随防弹衣一同取得。',
    tip:'近卫军配发红标款，陆骁拿到同型号的黄标备枪。离开枪架即可边跑边打，不装 S 弹或 R 弹。',
    ammo:'弹药不限',fire:'每秒约 6.7 发 · 单发 1 伤'},
  {id:'deckGun', name:'车载高射机枪', stage:'16 逐浪长堤', art:['chase-falcon',1,1,1],
    source:'第 16 关 · 「翻浪」抢修车车顶枪架',
    unlock:'切到陆骁，在枪架旁按 E 上架。',
    tip:'靠近枪架按 E 上架或离架。弹尽换回冲锋枪。黑隼出场后去后平台取弹，再回枪架按 E。',
    ammo:'初始及上限 30 发 · 每箱补 20 发',fire:'每秒 12 发 · 单发 3 伤'}
]

export const notes=new Map(tools.filter(tool=>tool.name).map(tool=>[tool.id,tool]))
export function guideId(enemy) {
  if(enemy.courier) return null
  if(enemy.kind==='boss') return enemy.info.model==='welder'?'welderBoss':enemy.info.model
  return enemy.kind==='guardMech'?'guardian':enemy.kind
}
export function emptyCodex() {
  return {artifacts:{},monsters:{},weapons:{}}
}
const hiddenEvidence=challenges.map(c=>c.artifact)
export const bookSize=beasts.length+tools.length+Object.keys(artifacts).length
export const hiddenSize=challenges.length+hiddenEvidence.length
export function bookProgress({monsters,weapons,artifacts}) {
  const done=beasts.filter(b=>monsters[b.id] && monsters[b.id].kills>0)
  const found=Object.keys(artifacts)
  const picked=tools.filter(w=>weapons[w.id] && weapons[w.id].picked>0).length
  const hidden=done.filter(b=>b.code.startsWith('H')).length + hiddenEvidence.filter(id=>artifacts[id]).length
  const total=found.length + picked + done.length
  return {picked,killed:done.length,found:found.length,main:total-hidden,hidden,total}
}

export function recordEvent(book,{target,kind,stage}) {
  if (kind==='seen' || kind==='kill') {
    const record=book.monsters[target] ||= {kills:0}
    if(kind==='kill') record.kills++
  } else {
    const entry=book.weapons[target] ||= {picked:0,breaks:0}
    if(kind==='picked') entry.picked++
    else {
      // Stage-specific notes keep e.g. the sandbar and bridge uses of
      // the air gun from revealing each other's boss solution.
      const supplemental=stage==='cargo_railway' || stage==='shipwreck_dunes' || stage==='dawn_lighthouse' ||
        stage==='black_tide_bridge' || stage==='cloud_spire' || stage==='moonlit_shipyard' &&
        (target==='cryo' || kind!=='egg')
      entry[supplemental ? kind+'_'+stage : kind]=true
      if(kind==='elite') entry.breaks++
    }
  }
}
export function mergeCodex(book,data) {
  if(data.artifacts) mergeArtifacts(book.artifacts,data.artifacts)
  for(const field of ['monsters','weapons']) {
    if(!data[field]) continue
    for(const [id,detail] of Object.entries(data[field])) {
      const entry=book[field][id] ||= {}
      for(const [key,value] of Object.entries(detail))
        entry[key]=typeof value==='number'?Math.max(entry[key]||0,value):Boolean(entry[key]||value)
    }
  }
  return book
}
