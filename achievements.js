// Array order determines internal catalog codes. Only semantic IDs cross the wire.
export const categories = ['剧情与征程', '动作与协作技巧', '缴获武器与机关智取', '隐藏格斗与趣味彩蛋', '战地收集与档案探索', '硬核挑战与荣誉大满贯']
export const ACHIEVEMENTS = [
  // 剧情与征程
  ['barehand_blade', '空手夺白刃', '铜', 0, 'blade', '2',
    '第 01 关「码头突围」陆骁在第 6 区夺取工业大刀'],
  ['era_changed', '如此包装', '铜', 0, 'bolt', '2',
    '通关第 01 关「码头突围」，陆骁截下黑潮运输物资，缴获能量步枪'],
  ['good_start', '图的就是这张图', '铜', 0, 'star', '2 / 现网',
    '通关第 02 关「丛林前哨」，击破关底重装守卫夺得霓虹港航线图'],
  ['why_not_fly', '现实的引力太沉重了', '铜', 0, 'flame', '2 / 现网',
    '通关第 03 关「霓虹港口」，击落空中猎手并沿高压海缆锁定北方冰牢'],
  ['cut_power_for_love', '冲冠一怒为红颜', '铜', 0, 'beacon', '1.5',
    '通关「熔岩核心」，击破熔炉之王，炸停地热炉，让整个北区断电。'],
  ['ask_me_then', '你倒是问呐！', '铜', 0, 'bolt', '2',
    '第 05 关「暗牢脱身」见证审讯室断电、电磁铁重物砸扁狱卒并复明脱身'],
  ['give_me_that', '跳舞我不行，打架你不行', '铜', 0, 'fist', '2',
    '第 05 关「暗牢脱身」林汐在第 6 区空手夺取一对高频双刃'],
  ['cards_on_table', '枪在手，跟我走！', '铜', 0, 'blade', '2',
    '通关第 05 关「暗牢脱身」，林汐杀进黑潮军械库缴获青光能量手枪'],
  ['see_the_world', '世界那么大，我想去看看', '铜', 0, 'star', '2 / 现网',
    '通关第 06 关「极夜冰牢」，击破典狱长打开整排牢门放走全部囚犯'],
  ['steam_or_braise', '清蒸还是红烧？', '铜', 0, 'fire', '2 / 现网',
    '通关第 07 关「潮汐隧道」，拆毁深渊巨钳并凭自绘排水图冲出海底'],
  ['armed_to_teeth', '大变活人', '铜', 0, 'shield', '2 / 现网',
    '第 06 关在冰牢校准折光模块，亲自隐身穿过火网。'],
  ['two_way_reunion', '双向奔赴', '铜', 0, 'duo', '2 / 现网',
    '通关第 08 关「风暴长桥」，暴雨断桥上陆骁撑盾稳稳接住林汐'],
  ['three_helpers', '师父带飞', '铜', 0, 'duo', '3 / 现网',
    '通关第 09 关「沉船沙海」，关尾经秦望骑车举灯支援亲手按 U 释放首次「双灯回响」'],
  ['poke_hornets_nest', '捅了马蜂窝', '铜', 0, 'bolt', '3 / 现网',
    '通关第 10 关「青藤遗站」，击破蜂巢母机令船队原地抛锚避险'],
  ['leave_it_to_me', '这里交给我，你们快走！', '银', 0, 'star', '3 / 现网',
    '通关第 12 关「穿云天梯」，在秦望孤舟诱敌掩护下冲破云层登舰'],
  ['open_the_door', '开门，查水表！', '银', 0, 'door', '3 / 现网',
    '通关第 13 关「月影船坞」，击破铸舰巨臂砸开黑潮旗舰舰桥重门'],
  ['shoot_the_sun', '后羿射日', '银', 0, 'fire', '3 / 现网',
    '通关第 15 关「黎明灯塔」，摧毁赫岚驾驶的黑日核心'],
  ['believe_in_light', '你相信光吗？', '银', 0, 'beacon', '3 / 现网',
    '第 15 关从第一形态打到白礁合闸，见证双灯满载（10 血 / 8 秒）。直接续第二形态不计'],
  ['clouds_part_dawn', '守得云开见月明', '金', 0, 'beacon', '3 / 现网',
    '完成终章，在第 48 小时的黎明收下码头合影'],
  // 动作与协作技巧
  ['duo_switch_3', '男女搭配，干活不累', '铜', 1, 'duo', '3 / 现网',
    '双人战斗关卡累计手动按 Tab 切换角色达到 3 次（不含主控倒地自动接管）'],
  ['just_dodge_5', '凌波微步', '铜', 1, 'blade', '2',
    '在体术序幕关对红光重招触发 L 完美闪避反击处决（JUST DODGE!）累计 5 次'],
  ['all_4_executions', '十八般武艺', '银', 1, 'fist', '2',
    '全部触发过 4 套差异化红光处决（陆骁空手/大刀 + 林汐空手/双刃）'],
  ['fight_ten', '我要打十个！', '铜', 1, 'fist', '2',
    '体术关单次释放满气 I，整套招式命中至少 4 名不同敌人'],
  ['reveal_assassins', '火眼金睛', '银', 1, 'shield', '2',
    '第 05 关用林汐双刃 I「浮光掠影」单次揭露 ≥2 名隐身中的暗影潜行刺客'],
  ['low_sweep_5', '专攻下三路', '铜', 1, 'blade', '2',
    '体术关或格斗战中，使用 S+K 下段扫腿/滑铲累计破站防 5 次'],
  ['backstep_counter_5', '回马枪', '铜', 1, 'blade', '2',
    '体术关或格斗战中，使用 拉后+J 撤步回身反击打出 COUNTER! 累计 5 次'],
  ['ult_as_normal', '大招当平 A 使', '银', 1, 'bolt', '2',
    '在单场体术序幕关（第 01 或 05 关）中，累计释放满气 I 大招达到 8 次'],
  ['melee_kill_10', '枪法不够，拳头来凑', '铜', 1, 'fist', '1.5',
    '持枪关卡中，使用主枪态贴脸自动体术累计击杀 10 名小怪'],
  ['shield_tank_10', '我站着让你打', '铜', 1, 'shield', '1.5',
    '在陆骁一次 I 光盾内，站定挡下至少 10 发不同的敌弹或攻击。'],
  ['cloak_break_lock_3', '你看不见我', '铜', 1, 'star', '2 / 现网',
    '被狙击兵红线锁定瞬间开启林汐 I 隐身强行断锁，累计 3 次'],
  ['barrage_clean_u', '退！退！退！', '银', 1, 'bolt', '3 / 现网',
    '黑潮无预警压迫火网倾泻期间，按 U「双灯回响」清屏且当轮双人 0 受伤'],
  ['last_hope_clutch', '全村最后的希望', '银', 1, 'shield', '3 / 现网',
    '双人关卡中，一名主角倒地后，由幸存队友独自撑过并击破首领或清完锁房'],
  ['pass_1hp_to_ai', '你先苟住，我来C', '铜', 1, 'duo', '3 / 现网',
    '双人关卡中，将仅剩 1 HP 的残血主角手动按 Tab 切给 AI 触发保底不扣血，并撑到回血或过关'],
  ['kill_healer_10', '团战可以输，奶妈必须死', '铜', 1, 'cross', '3 / 现网',
    '累计击毁 10 架维修机'],
  ['shoot_courier_10', '感谢大自然的馈赠', '铜', 1, 'star', '3 / 现网',
    '累计击落 10 架黑潮补给运输机'],
  ['grenade_barrage_15', '一切恐惧来源于火力不足', '铜', 1, 'blast', '1.5',
    '单场首领战中累计倾泻至少 15 发追踪榴弹（H）'],
  ['stealth_spotlight', '偷偷滴进村，打枪滴不要', '银', 1, 'star', '2',
    '第 06 关探照监舍，隐身双处决并跃过压感板，或从上路不隐身、不开火、零击杀、无警报通过。'],
  ['break_parts_3', '拆迁办主任', '银', 1, 'blast', '2 / 现网',
    '累计破坏首领可击毁部件（电索挂点、钻头硬壳、焊臂压力阀、黑日引航臂）3 次'],
  // 缴获武器与机关智取
  ['flamer_kill_10', '好火啊，比夷陵之火还要好啊', '铜', 2, 'flame', '1.5',
    '使用喷火武器累计击杀 10 名敌人'],
  ['arc_chain_5', '闪电五连鞭', '铜', 2, 'bolt', '2',
    '使用电弧链枪单发跳电同时命中 3 名敌人（或绕盾电倒后排射手）累计 5 次'],
  ['cryo_shatter_10', '透心凉，心飞扬', '铜', 2, 'star', '2',
    '使用液氮冻枪冻结小怪后补枪碎冰秒杀累计 10 次'],
  ['acid_pool_10', '画地为牢', '铜', 2, 'flame', '2',
    '使用腐蚀酸液枪留下的地面酸池累计腐蚀击杀 10 名敌人'],
  ['air_pit_kill_3', '大风起兮人飞扬', '铜', 2, 'wind', '2',
    '使用气动推枪将小怪吹落断桥或深坑完成地形杀累计 3 次'],
  ['air_deflect_20', '莫挨老子', '铜', 2, 'wind', '2',
    '使用气动推枪累计吹散敌方子弹 20 发'],
  ['welder_pierce_2', '隔山打牛', '铜', 2, 'bolt', '3',
    '使用切割焊枪穿透金属隔板或普通盾兵盾牌，单发同时命中 ≥2 名敌人'],
  ['use_all_6_weapons', '没有枪，没有炮，敌人给我们造', '银', 2, 'blade', '3',
    '实战中缴获并使用过全部 6 种元素武器完成至少 1 次有效命中或机关交互'],
  ['barrel_blast_3', '艺术就是爆炸！', '铜', 2, 'blast', '1.5 / 3',
    '引爆易燃油桶路障或沉船重油桶，单次爆炸波及 ≥3 名敌人（或直接炸翻掘沙者）'],
  ['first_elite_break', '就这？就这？', '铜', 2, 'bolt', '1.5',
    '首次利用场景机关令机制免伤精英破防吃瘪（触发《纸老虎进行曲》升调提速）'],
  ['elite_magnet_strip', '脱了马甲照样认识你', '铜', 2, 'shield', '2',
    '第 03 关用通电电磁吊车吸走「磁钢重装龟」十吨铁壳'],
  ['elite_super_boil_15s', '大火收汁', '银', 2, 'steam', '1.5',
    '高压绝缘卫战中，点燃冷水大锅后持续加火触发超沸腾，15 秒内将其蒸爆'],
  ['elite_thermal_shock', '冰火两重天', '铜', 2, 'star', '2',
    '第 06 关利用热胀冷缩炸裂「冰狱典狱长」的高温防冻厚甲'],
  ['elite_weight_crush', '高空抛物，后果自负', '铜', 2, 'blast', '2',
    '第 07 关用酸液融断锈链，让吊挂重物砸毁炮台群或压爆「深潜防压龟」'],
  ['elite_mirror_selfkill', '是谁杀了我，而我又杀了谁', '铜', 2, 'star', '2 / 3',
    '推正反射板，令棱镜雷暴卫（08 关）或黑潮镜盾执政官（14/15 关）被自己激光反杀'],
  ['elite_tar_bell_2', '当一天和尚撞一天钟', '银', 2, 'steam', '3',
    '第 09 关共振晶甲蝎战，喷火烧化雾钟焦油后用气动推枪仅敲 2 次直接震爆'],
  ['elite_wallhack_cut', '官方，有人开透视挂！', '铜', 2, 'bolt', '3',
    '第 10 关用切割焊枪隔板切爆全部 3 枚供能核心瘫痪「共生护盾塔」'],
  ['elite_no_resupply', '手中有粮，心中不慌', '银', 2, 'shield', '1.5',
    '带足所需弹药进入精英房，全程未刷出房内补给员，靠自带的缴获武器破防并获胜。'],
  ['duo_chain_no_resupply', '专业团队', '银', 2, 'duo', '3',
    '双人连环机关精英房（11～14 关）双人各背工具、不靠补给员一气呵成破防'],
  ['first_boss_egg', '打蛇打七寸', '铜', 2, 'flame', '1.5',
    '首次在主线首领战中成功触发隐藏破招彩蛋'],
  ['boss_egg_finisher', '机关算尽', '金', 2, 'blast', '1.5',
    '使用 Boss 房隐藏破招彩蛋直接完成对主线首领的最后一击（斩杀首领 1 次）'],
  ['all_6_boss_eggs', '专治各种不服', '金', 2, 'star', '3',
    '触发全部 7 场首领隐藏破招（猎手、熔炉之王、巨钳、雷翼、掘沙者、铁龙、铸舰巨臂）'],
  // 隐藏格斗与趣味彩蛋
  ['duel_shenjiao', '不打不相识', '银', 3, 'fist', '4',
    '发现潮汐隧道旧减压闸岔路，以陆骁 1v1 击败「沉锚者 · 沈礁」'],
  ['duel_lingshuang', '刀子嘴，豆腐心', '银', 3, 'fist', '4',
    '发现霓虹港口旧气象塔岔路，以林汐 1v1 击败「灰雾之刃 · 凌霜」'],
  ['duel_qinwang', '年轻人不讲武德！', '金', 3, 'fist', '4',
    '演练礁双人车轮战击败秦望，见证林汐 5% 血使诈飞踢 K.O. 名场面'],
  ['guard_break_ult', '打得你找不着北', '银', 3, 'shield', '2 / 4',
    '体术关或正式擂台用普通 K 连踢打崩架防，0.85 秒内发动满气 I 并命中对手。'],
  ['qinwang_signature_counter', '教会徒弟，饿死师父', '银', 3, 'blade', '4',
    '秦望战中，陆骁按 I 用「破浪七击」迎击「白礁旧盾」铁山靠，或林汐在「两短一长」第 3 拍绕背反击'],
  ['scratch_elite_25', '不撞南墙不回头', '铜', 3, 'shield', '1.5',
    '在同一场战斗中连续打出 25 次未破防精英的免疫反馈。停火不打断，打伤其他敌人或破防后重新计数。'],
  ['first_pit_fall', '一失足成千古恨', '铜', 3, 'skull', '1.5',
    '首次失足掉进断桥、深坑或熔岩阵亡'],
  ['boss_revenge_3', '我胡汉三又回来了！', '铜', 3, 'skull', '1.5',
    '在同一首领房连续重试至少 3 次后，最终成功复仇击破该首领'],
  ['custom_nickname', '说出吾名，吓汝一跳', '铜', 3, 'star', '1.5',
    '在首页修改并保存属于自己的个性化昵称'],
  ['beat_own_record', '自己卷自己', '铜', 3, 'star', '1.5',
    '重玩任意已通关关卡，打破自己先前的单关最高分（触发 NEW RECORD）'],
  ['replay_cutscene', '再看亿遍', '铜', 3, 'beacon', '1.5',
    '在选关界面主动回看任意一段已解锁的章节过场或终章。'],
  ['noodle_egg_bond', '老板，账记师父头上', '铜', 3, 'steam', '3',
    '收集「白礁老面摊的赊账小票」和「第 48 小时黎明合影」，并在战地证物中阅读两件证物'],
  // 战地收集与档案探索
  ['first_artifact_read', '顺藤摸瓜', '铜', 4, 'star', '2',
    '首次拾取任意战地证物，并在「战地档案」中打开阅读其档案正文'],
  ['artifacts_past_all', '真相只有一个！', '银', 4, 'star', '4',
    '集齐「过去线 · 七年前海难」全部 6 件战地证物'],
  ['artifacts_present_all', '知己知彼，百战不殆', '银', 4, 'star', '3',
    '集齐「当下线 · 黑潮内幕」全部 6 件战地证物'],
  ['artifacts_bond_all', '一家人整整齐齐', '银', 4, 'duo', '4',
    '集齐「人物线 · 四人羁绊」全部 6 件战地证物'],
  ['codex_full_86', '一个都不能少', '金', 4, 'beacon', '4',
    '击败图鉴中的每种敌人，拾取所有元素武器并集齐战地证物。序幕与车载缴获单列。'],
  // 硬核挑战与荣誉大满贯
  ['boss_speed_45s', '天下武功，唯快不破', '银', 5, 'bolt', '1.5',
    '在 45 秒有效实打时间内击败任意一名主线首领'],
  ['boss_1hp_clutch', '差一点就没了', '银', 5, 'skull', '1.5',
    '主控仅剩 1 HP 状态下，亲手完成对任意主线或隐藏首领的最终击杀'],
  ['boss_no_hit', '万花丛中过，片叶不沾身', '金', 5, 'shield', '1.5',
    '无伤击败任意一名主线首领或隐藏格斗首领'],
  ['stage_no_hit_1life', '无敌是多么寂寞', '金', 5, 'star', '1.5',
    '从关头开打、不触发检查点重试且全程无伤，通关任意一整关'],
  ['boss_raw_power', '力大砖飞', '银', 5, 'fist', '1.5',
    '在任意带大型隐藏破招彩蛋的主线首领战中，全程不用缴获武器、不触发机关彩蛋正面取胜'],
  ['qinwang_one_go', '长江后浪推前浪', '金', 5, 'fist', '4',
    '演练礁秦望双人车轮战中，不触发 ROUND 2 重试、一口气连赢两局击败师父'],
  ['total_score_milestone', '十二万分的努力', '金', 5, 'star', '3 / 现网',
    '战役各关最高分合计达到 120,000 分'],
  ['all_achievements', '不要迷恋哥，哥只是个传说', '双灯传说', 5, 'beacon', '4',
    '解锁本成就以外的所有成就'],
  ['flurry_kick','嚯，起飞！','银',1,'kick','2',
    '在体术序幕或正式隐藏格斗中，前 + W + K 使出凌空连环踢，踢中地面上的对手。'],
  ['back_throw','走你！','银',1,'toss','2',
    '在体术序幕或正式隐藏格斗中，贴近没有架防的对手，同时按住 A + D + J，用撼山背摔或回燕引摔将其投出。'],
  ['throw_collision','城门失火，殃及池鱼','银',1,'blast','2',
    '在体术序幕中，用后投扔出的敌人撞倒另一名小怪。'],
  ['forced_issue','强买强卖','铜',3,'bolt','2',
    '在同一次选枪中连续五次挑中其他枪，被强行塞回本命主枪。'],
  ['chase_lane_escape','秋名山车神','铜',1,'wind','15',
    '单次追逐中手控林汐，从有预警的车道主动变道并避开整排路障两次。'],
  ['chase_oil_and_engine','加油，打工人！','铜',3,'bolt','15',
    '单次追逐中手控林汐，分别捡到油箱和备用发动机。'],
  ['chase_ramp_landing','牛顿看了都摇头','铜',1,'star','15',
    '手控林汐驶上可选坡道，整车腾空并安全落地。'],
  ['chase_three_angles','指哪打哪','铜',2,'blast','15',
    '单次追逐中手控陆骁，用车载机枪向前、正上、左上各命中敌人一次。'],
  ['chase_reload_kill','没子弹了？我装的！','银',2,'fire','15',
    '单次追逐中亲手打空机枪，取弹重新架枪，再用机枪击倒一名敌人。'],
  ['chase_both_roles','我全都要！','银',1,'duo','15',
    '追逐中在六秒内主动换人，亲手完成一次道路补给和一次击杀。'],
  ['chain_punch','咏春，叶问','银',1,'fist','2 / 4',
    '在码头突围或正式隐藏格斗中，陆骁同时按住前 + K + S + J，以日字冲拳踹翻对手。'],
  ['swallow_drop','你为啥要奖励它？','银',1,'kick','2 / 4',
    '在暗牢脱身或正式隐藏格斗中，林汐同时按住 S + J + W + K，用燕落千钧将对手砸到地面。'],
  ['double_kill','Double Kill!','银',1,'duo','2',
    '在体术关完美闪避处决时，按提示再按一次 J，顺势处决第二名敌人。'],
  ['air_ko','打得你下不了地','银',1,'kick','2 / 4',
    '体术关关底单挑或正式隐藏格斗中，用后 + K 挑起对手，在落地前以空中追击直接击倒。'],
  ['rail_grapples','科技逃票','银',0,'bolt','3',
    '第 11 关「铁道截击」集齐三件飞爪材料，与同伴一同飞上三号专列。'],
  ['rail_ladder','挂票也是票！','银',0,'duo','3',
    '第 11 关「铁道截击」没凑齐飞爪材料，和同伴搭把手，沿尾梯爬上车顶。'],
  ['penta_kill','Penta Kill','金',1,'fist','2',
    '在码头突围或暗牢脱身中，同一段连杀达到 5 人，招式不限。'],
  ['streak_8','超神了！','金',1,'flame','2',
    '在码头突围或暗牢脱身中，同一段连杀达到 8 人，招式不限。'],
  ['siege_down','年轻人不要太气盛','铜',3,'skull','2',
    '在探照监舍叫来大队增援，放完狠话后在包围战中阵亡。'],
  ['siege_clear','敌人非但不投降，还胆敢向我还击','金',5,'blast','2',
    '在探照监舍独自击退全部四波增援，活着走出包围圈。'],
  ['read_versus_plan','竟然不许','铜',3,'fist','独立格斗',
    '在独立格斗的选人或对战设定界面打开「策划笔记」。']
].map(([id, name, tier, category, icon, phase, desc], index) => ({
  id, name, tier, category: categories[category], icon, phase, desc,
  code: 'A' + String(index + 1).padStart(2, '0'),
  active: true
}))

export const activeAwards = new Map(ACHIEVEMENTS.filter((item) => item.active).map((item) => [item.id, item]))
export const goals = {
  melee_kills:'melee_kill_10', flamer_kills:'flamer_kill_10', execution:'just_dodge_5',
  sweepBreak:'low_sweep_5', backCounter:'backstep_counter_5', cloakEvaded:'cloak_break_lock_3',
  partBroken:'break_parts_3', chainHit:'arc_chain_5', shatter:'cryo_shatter_10', pool:'acid_pool_10',
  pitKill:'air_pit_kill_3', deflected:'air_deflect_20', manualSwitch:'duo_switch_3',
  healers:'kill_healer_10',couriers:'shoot_courier_10'
}
export const limits = { melee_kills:10, flamer_kills:10, execution:5, sweepBreak:5, backCounter:5,
  cloakEvaded:3, partBroken:3, chainHit:5, shatter:10, pool:10, pitKill:3, deflected:20,
  manualSwitch:3, healers:10, couriers:10 }
export const executions = ['lu','lin','cleaver','dagger']
const clears = {harbor_breakout:'era_changed',jungle_outpost:'good_start',neon_harbor:'why_not_fly',
  reactor_core:'cut_power_for_love',prison_escape:'cards_on_table',polar_prison:'see_the_world',
  tidal_tunnel:'steam_or_braise',storm_bridge:'two_way_reunion',ivy_relay:'poke_hornets_nest',
  cloud_spire:'leave_it_to_me',moonlit_shipyard:'open_the_door',dawn_lighthouse:'shoot_the_sun'}
const breaks = {magnet:'elite_magnet_strip',warden:'elite_thermal_shock',diver:'elite_weight_crush',
  prism:'elite_mirror_selfkill',archon:'elite_mirror_selfkill',symbiote:'elite_wallhack_cut'}
export function eventId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2,'0')).join('')
}
export const emptyAchievements = () => ({ unlocked: {}, counters: {}, sets: {} })

export function mergeRecords(records, incoming) {
  for (const [id, entry] of Object.entries(incoming)) {
    const old = records[id]
    if (!old || entry.at < old.at) records[id] = { ...entry, seen: Boolean(old?.seen || entry.seen) }
    else if (entry.seen) old.seen = true
  }
}

export function mergeAchievements(state, { unlocked = {}, markSeen = [], counters = {}, sets = {} }) {
  mergeRecords(state.unlocked, unlocked)
  for (const id of markSeen) if (state.unlocked[id]) state.unlocked[id].seen = true
  for (const [key, count] of Object.entries(counters))
    state.counters[key] = Math.min(limits[key], Math.max(state.counters[key] || 0, count))
  for (const [key, values] of Object.entries(sets))
    state.sets[key] = [...new Set([...(state.sets[key] || []), ...values])]
  return state
}

// A new Game is created on each retry. Only the previous lost boss run may carry
// its retry count across that boundary. Room objects and combat clocks never do.
export class AchievementTracker {
  constructor(submit, notify) {
    this.persistent = emptyAchievements()
    this.submit = submit
    this.notify = notify
    const events = ['runStarted', 'roomChanged', 'heroDamaged', 'personalSkill', 'shieldBlock', 'heroMoved',
      'grenadeFired', 'toolFired', 'enemyHit', 'enemyReflected', 'enemyKilled', 'barrelBlast', 'eliteBroken',
      'eliteDefeated', 'bossEntrance', 'bossEgg', 'stageEnded', 'breakout', 'boarded', 'bladeTaken', 'forcedIssue', 'crush',
      'flurryLanded','chainPunchLanded','swallowLanded','throwLanded','throwCollision','doubleKill','streak','airKO','execution','sweepBreak','backCounter','brawlUltimate','cloakCalibrated','cloakEvaded','partBroken',
      'undetected','siegeEnded','chainHit','shatter','pitKill','deflected','comboFired','heroSwitched','gateCleared',
      'healed','tarBell','pierced','toolUsed','toolSolved']
    this.hooks = Object.fromEntries(events.map((name) => [name, (game, detail) => this.emit(name, game, detail)]))
  }

  unlock(id, stage, report = true) {
    const { unlocked } = this.persistent
    if (unlocked[id]) return
    const entry = { at: Date.now(), stage, seen: false }
    unlocked[id] = entry
    this.notify(activeAwards.get(id))
    if (report) this.submit({ unlocked: { [id]: entry } })
  }

  // One receipt per counted action. Duplicate transport retries keep the same ID.
  count(key, stage) {
    const { counters, unlocked } = this.persistent
    if (unlocked[goals[key]]) return
    const next = (counters[key] || 0) + 1
    counters[key] = next
    if (next === limits[key]) this.unlock(goals[key], stage, false)
    const id = eventId()
    this.submit({ event: { id, key, stage, at: Date.now() } })
  }

  remember(kind,value) {
    if (this.persistent.sets[kind]?.includes(value)) return
    const delta={sets:{[kind]:[value]}}
    mergeAchievements(this.persistent,delta)
    this.submit(delta)
  }

  emit(event, game, detail) {
    const { p, stageId, time } = game
    const run = this.run
    const grant = (id) => this.unlock(id, stageId)
    if (Object.hasOwn(goals,event)) this.count(event,stageId)
    switch (event) {
      case 'heroSwitched':
        if (!detail.automatic) this.count('manualSwitch',stageId)
        run.spare=!detail.automatic && detail.previous.hp===1 ? detail.previous : null
        if (detail.automatic) run.clutch=true
        break
      case 'healed':
        if (run.spare && run.spare!==p && run.spare.hp>1) grant('pass_1hp_to_ai')
        run.spare=null
        break
      case 'gateCleared':
        if (run.clutch && !game.teammate.hp) grant('last_hope_clutch')
        break
      case 'comboFired':
        if (detail.clean) grant('barrage_clean_u')
        if (detail.rescue) run.rescued=true
        break
      case 'pierced': grant('welder_pierce_2');break
      case 'tarBell': grant('elite_tar_bell_2');break
      case 'toolUsed':
      case 'toolSolved': this.remember('tool_hits',detail.id);break
      case 'forcedIssue': grant('forced_issue');break
      case 'breakout': grant('ask_me_then');break
      case 'bladeTaken': grant(p.pilot==='lin'?'give_me_that':'barehand_blade');break
      case 'crush': grant('elite_weight_crush');break
      case 'siegeEnded': grant(detail.won?'siege_clear':'siege_down');break
      case 'undetected': grant('stealth_spotlight');break
      case 'cloakCalibrated': grant('armed_to_teeth');break
      case 'flurryLanded': grant('flurry_kick');break
      case 'chainPunchLanded': grant('chain_punch');break
      case 'swallowLanded': grant('swallow_drop');break
      case 'throwLanded': grant('back_throw');break
      case 'throwCollision': grant('throw_collision');break
      case 'doubleKill': grant('double_kill');break
      case 'streak':
        if (detail.count >= 5) grant('penta_kill')
        if (detail.count >= 8) grant('streak_8')
        break
      case 'boarded':grant(detail.grapples?'rail_grapples':'rail_ladder');break
      case 'airKO': grant('air_ko');break
      case 'execution': {
        if (!this.persistent.sets.executions?.includes(detail.variant)) {
          const delta={sets:{executions:[detail.variant]}}
          mergeAchievements(this.persistent,delta)
          this.submit(delta)
          if (this.persistent.sets.executions.length===4) this.unlock('all_4_executions',stageId,false)
        }
        break
      }
      case 'brawlUltimate':
        if (detail.struck>=4) grant('fight_ten')
        if (detail.revealed>=2) grant('reveal_assassins')
        if (detail.followedBreak && detail.struck) grant('guard_break_ult')
        if (game.brawl.ultimateCount[0]+game.brawl.ultimateCount[1]>=8) grant('ult_as_normal')
        break
      case 'runStarted': {
        const retry = detail.retry && run?.lostBoss === stageId && game.room.kind === 'boss'
        this.run = {
          fullStage: !detail.retry && !detail.checkpoint && detail.demoRoom <= 1,
          fullBoss: game.bossForm === 1,
          retries: retry ? run.retries + 1 : 0,
          elapsed: 0, grenades: 0, stageHurt: false, bossHurt: false
        }
        break
      }
      case 'roomChanged':
        run.scratch = null
        break
      case 'personalSkill':
        run.shield = p.pilot === 'lu' ? { hero: p, blocked: new Set() } : null
        break
      case 'heroMoved':
        if (run.shield && run.shield.hero === detail.hero) run.shield.blocked.clear()
        break
      case 'shieldBlock':
        if (run.shield && run.shield.hero === detail.hero && detail.source) {
          run.shield.blocked.add(detail.source)
          if (run.shield.blocked.size === 10) grant('shield_tank_10')
        }
        break
      case 'heroDamaged':
        run.stageHurt = true
        if (run.fighting) run.bossHurt = true
        if (detail.fall && detail.hero.hp === 0) grant('first_pit_fall')
        break
      case 'bossEntrance':
        if (detail.phase==='intro' && detail.form===2 && game.info.finalBattle && run.fighting)
          grant('believe_in_light')
        if (detail.phase === 'fight') {
          run.fighting = true
          run.startedAt = time
        } else if (run.fighting) {
          run.elapsed += time - run.startedAt
          run.fighting = false
        }
        break
      case 'grenadeFired':
        if (run.fighting && detail.hero === p && ++run.grenades === 15) grant('grenade_barrage_15')
        break
      case 'toolFired':
        if (run.fighting) run.tool = true
        break
      case 'bossEgg':
        run.eggAt = time
        grant('first_boss_egg')
        if (stageId==='shipwreck_dunes') grant('barrel_blast_3')
        this.remember('boss_eggs',stageId)
        break
      case 'enemyHit':
        if (detail.hit.kind==='tool') this.remember('tool_hits',detail.hit.weapon)
        if (run.scratch && run.scratch.enemy !== detail.enemy) run.scratch = null
        break
      case 'enemyReflected':
        if (!detail.engaged || detail.reason !== 'environment_only' || detail.enemy.moisture !== undefined) break
        if (!run.scratch || run.scratch.enemy !== detail.enemy) run.scratch = { enemy: detail.enemy, count: 0 }
        if (++run.scratch.count === 25) grant('scratch_elite_25')
        break
      case 'barrelBlast':
        if (detail.affected >= 3) grant('barrel_blast_3')
        break
      case 'eliteBroken':
        run.scratch = null
        grant('first_elite_break')
        if (detail.chain) grant('duo_chain_no_resupply')
        if (detail.enemy && breaks[detail.enemy.kind]) grant(breaks[detail.enemy.kind])
        break
      case 'eliteDefeated':
        if (detail.superheated && detail.elapsed <= 15 + 1e-8) grant('elite_super_boil_15s')
        if (detail.broughtFuel && !detail.resupplied) grant('elite_no_resupply')
        break
      case 'enemyKilled': {
        const { enemy, hit } = detail
        if (enemy.courier) this.count('couriers',stageId)
        else if (enemy.kind==='repair') this.count('healers',stageId)
        if (hit.pool) this.count('pool',stageId)
        if (hit.kind === 'melee' && enemy.rank === 'grunt') this.count('melee_kills', stageId)
        if (hit.kind === 'tool' && hit.weapon === 'flamer') this.count('flamer_kills', stageId)
        if (enemy.rank !== 'boss' || !run.fighting || (game.info.secondForm && game.bossForm === 1)) break
        if (run.clutch && !game.teammate.hp) grant('last_hope_clutch')
        run.fighting = false
        run.elapsed += time - run.startedAt
        if (run.eggAt === time || hit.egg) grant('boss_egg_finisher')
        if (run.retries >= 3) grant('boss_revenge_3')
        if (p.hp === 1 && (hit.shot ? hit.shot.owner : hit.owner) === p) grant('boss_1hp_clutch')
        if (!run.fullBoss) break
        if (run.elapsed <= 45 + 1e-8) grant('boss_speed_45s')
        if (!run.bossHurt) grant('boss_no_hit')
        if (game.info.bossEgg && !run.tool && run.eggAt === undefined) grant('boss_raw_power')
        break
      }
      case 'stageEnded':
        if (detail.won) {
          if (run.rescued) grant('three_helpers')
          if (run.spare && run.spare!==p && run.spare.hp>0) grant('pass_1hp_to_ai')
          if (clears[stageId]) grant(clears[stageId])
          if (run.fullStage && !run.stageHurt) grant('stage_no_hit_1life')
        } else if (run.fighting) run.lostBoss = stageId
        break
    }
  }
}
