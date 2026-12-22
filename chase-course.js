// The road is measured in metres, never in animation frames. Only fixed,
// named opportunities can contribute to the score on either side of a save.
export const chaseId = 'breakwater_chase'
export const chaseLength = 9600
export const sectors = [
  [0,'抢修码头'],[840,'风机栈桥'],[1960,'海底隧道'],[3200,'翻浪礁'],
  [4520,'并行货运线'],[5780,'吊装码头'],[6760,'断桥飞渡'],[8040,'逆光防潮堤'],[9120,'白礁山口']
]
export const chaseRooms = [
  { id: 'launch', name: '南堤起步', checkpoint: 0, width: chaseLength, kind: 'chase' },
  { id: 'pier', name: '南堤会面', checkpoint: 1, width: 512, kind: 'meeting' }
]
export const chaseAwards = ['chase_lane_escape','chase_oil_and_engine','chase_ramp_landing',
  'chase_three_angles','chase_reload_kill','chase_both_roles']

// Keep the original pickup/target IDs when extending the road. Lane zero is the far lane. Obstacles in the same row resolve together.
export const road = [
  [152, 'fuel', 0], [320, 'barrier', 1], [444, 'engine', 2], [564, 'ramp', 2],
  [588, 'rocks', 2], [712, 'fuel', 0], [806, 'wreck', 0],
  [948, 'engine', 2], [1074, 'rocks', 1], [1074, 'barrier', 2],
  [1226, 'ramp', 0], [1252, 'barrier', 0], [1408, 'wreck', 2],
  [1600, 'plate', 0], [1680, 'fuel', 1], [1884, 'rocks', 0], [1884, 'barrier', 1],
  [2080, 'plate', 2], [2230, 'gate', 1], [2380, 'engine', 0], [2500, 'gate', 2],
  [2640, 'gate', 0], [2640, 'gate', 1], [2780, 'ramp', 2], [2804, 'barrier', 2],
  [2960, 'fuel', 1], [3100, 'wreck', 2],
  [3320, 'wave', 2], [3480, 'plate', 0], [3620, 'ramp', 1], [3642, 'wave', 1],
  [3780, 'engine', 2], [3920, 'wave', 1], [3920, 'wave', 2], [4080, 'fuel', 0],
  [4220, 'ramp', 0], [4244, 'wave', 0], [4400, 'rocks', 0],
  [4620, 'engine', 1], [4760, 'wreck', 0], [4920, 'plate', 2], [5060, 'barrier', 1],
  [5240, 'ramp', 2], [5264, 'barrier', 2], [5460, 'wreck', 0], [5460, 'rocks', 1],
  [5640, 'fuel', 2], [5920, 'crate', 2], [6080, 'crate', 1], [6220, 'plate', 0],
  [6360, 'engine', 2], [6500, 'ramp', 0], [6524, 'rocks', 0], [6660, 'crate', 2],
  [6880, 'engine', 2], [7120, 'fuel', 0], [7288, 'ramp', 0], [7312, 'rocks', 0],
  [7500, 'plate', 1], [7640, 'barrier', 1], [7780, 'ramp', 2], [7802, 'rocks', 2],
  [7948, 'wreck', 0], [7948, 'rocks', 2],
  [8060, 'fuel', 1], [8160, 'plate', 0], [8420, 'engine', 2],
  [8700, 'plate', 1], [8700, 'ramp', 2], [8722, 'rocks', 2], [9000, 'fuel', 0]
].map(([m, kind, lane]) => ({ m, kind, lane, id: kind + (m/2) }))
// Alternate earlier pickup sites in long gaps. Each pair shares a single
// pickup. Both sides of a site leave room to steer clear of the next hazard.
export const reliefGaps=[[1146,1600],[2570,2960],[3200,3480],[4320,4620],[5150,5640],[5780,6220]]
export const roadSight=130
// Each transport has a finite manifest. Use fixed IDs, including the original
// guards, so waiting for a second shot never creates a second score event.
const originalGuards = [200,430,620,856,1050,1220,1460,2040,2310,2590,2970,3260,3620,3740,3800,3940,4020,4036]
const wavesPerCarrier = 30
export const carriers = [
  { first:122, last:6180, cutoff:6790 },
  { first:234, last:7430, cutoff:8100 },
  { first:346, last:8940, cutoff:9420 }
].map(({first,last,cutoff},lane)=>({
  id:'carrier'+lane, kind:'carrier', lane, cutoff,
  crew:Array.from({length:wavesPerCarrier*2},(_,i)=>{
    const n=i*3+lane
    return { id:n<originalGuards.length?'guard'+originalGuards[n]:'g'+n,
      kind:'guard', m:Math.round(first+Math.floor(i/2)*(last-first)/(wavesPerCarrier-1)), lane, angle:0 }
  })
}))
// Keep the original escort IDs while moving their passes outside the gunships
// and tunnel. Each gunship has its own non-overlapping 920 m flight.
export const gunships = [620,3890,8200]
// One belt per gunship, after the first pass begins. Never restock on a timer.
export const ammoLifts = gunships.map(m=>m+120)
export const beltCapacity=30, beltRounds=20
export const crewHp=6, escortHp=9, gunshipHp=45
// Local retry points are between air patrols. Persistence stays at launch / pier.
export const regroupAt = [1960,3200,5050,6760,8040]
export const threats = [
  [280,'escort',1,521], [gunships[0],'blackFalcon'], [1640,'escort',2,729],
  [3280,'escort',2,1670], [3570,'escort',1,1850], [gunships[1],'blackFalcon'],
  [4860,'escort',2,2150], [5250,'escort',1,2480], [5610,'escort',2,2770],
  [6240,'escort',1], [7340,'escort',1], [7728,'escort',2], [gunships[2],'blackFalcon']
].map(([m, kind, angle = 0, key=m/2]) => ({ m, kind, angle, id: kind + key }))
export const passes = [
  { start:0, end:120, angle:1 },
  { start:200, end:440, angle:2 },
  { start:560, end:800, angle:0 }
]
export const patrolLength=passes.at(-1).end+120
export const supplies = new Set(['fuel','engine','plate'])
const values = { fuel:100, engine:100, plate:100, guard:100, carrier:300, escort:150, blackFalcon:500 }
const opportunities = [...road,...threats,...carriers,...carriers.flatMap(c=>c.crew)]
const targets = new Map(opportunities.filter(t=>Object.hasOwn(values,t.kind)).map(t=>[t.id,t.kind]))
export function chasePoints(id, by) {
  const kind = targets.get(id)
  if (!kind || by !== (supplies.has(kind) ? 'lin' : 'lu')) return 0
  return values[kind]
}

export function chaseTotals(events) {
  const totals = { lin:0, lu:0 }
  const seen = new Set()
  for (const entry of events) {
    if (!entry || typeof entry !== 'object' || Object.keys(entry).length !== 2) return null
    const { id, by } = entry
    const points = chasePoints(id, by)
    if (!points || seen.has(id)) return null
    seen.add(id)
    totals[by] += points
  }
  return totals
}

export function validChaseProgress(checkpoint, snapshot, score, bank) {
  if (score !== bank || !snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) return false
  if (checkpoint === 0) return bank === 0 && Object.keys(snapshot).length === 0
  const { events, armor, vest, patches } = snapshot
  if (Object.keys(snapshot).length !== 4 || !Array.isArray(events) || events.length > targets.size ||
      !Number.isInteger(armor) || armor < 0 || armor > 100 || typeof vest !== 'boolean' ||
      !Number.isInteger(patches) || patches < 0 || patches > 7) return false
  const totals = chaseTotals(events)
  return Boolean(totals && totals.lin + totals.lu === bank)
}
