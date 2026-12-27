import { deckY, landsOn } from './dune-surface.js'
import { beamHits, bossContact, bossCore, bossExposed } from './bosses.js'
import { enemyPort, sniperSpeed } from './enemies.js'

export const motion = { speed: 144, jump: 332, gravity: 650 }

// After the second jump there is no mid-air rescue. Check the descending
// intersection with each deck, including landings beyond the dodge horizon.
function canLand(hero, platforms, direction) {
  for (const deck of platforms) {
    const discriminant = motion.jump ** 2 + 2 * motion.gravity * (deckY(deck,hero.x) - hero.y)
    if (discriminant < 0) continue
    const time = (motion.jump + Math.sqrt(discriminant)) / motion.gravity
    const x = hero.x + direction * motion.speed * time
    if (x >= deck.x && x <= deck.x + deck.w) return true
  }
  return false
}

// Evaluate the same moves a player can make, using only projectiles and enemies already in view.
export function chooseCompanionMove(hero, leader, platforms, shots, enemies, left, right, assault) {
  let target
  let nearest = Infinity
  for (const e of enemies) {
    if (e.buried) continue
    if (assault && e.kind === 'boss') {
      target = e
      break
    }
    const reach=e.kind==='boss' && (e.sun || e.info.model==='dragon')?455:320
    if (!assault && Math.abs(e.x - hero.x) >= reach) continue
    const distance = Math.hypot(e.x - hero.x, e.y - hero.y + 17)
    if (distance < nearest) {
      target = e
      nearest = distance
    }
  }
  const lead = leader.moving ? leader.face * motion.speed * 0.32 : 0
  const follow = leader.x - left < 70 ? leader.x + 43 : leader.x + lead - (hero.hp <= 2 ? 70 : 43)
  const position = assault && target ? target.x - Math.sign(target.x - hero.x) * 94 : follow
  const goal = Math.max(left, Math.min(right, position))
  const threats = assault ? [] : shots.filter((b) => b.enemy && (!b.pressure || b.vx) && Math.abs(b.x - hero.x) < 220)
  const nearby = assault ? [] : enemies.filter((e) => Math.abs(e.x - hero.x) < 180)
  const beams = assault ? [] : enemies.flatMap((e) => e.beams ?? e.tell ?? [])
  for (const e of assault ? [] : enemies) {
    if (e.locked && Math.abs(e.x - hero.x) < 240) {
      const [x, y] = enemyPort(e)
      threats.push({
        x,
        y,
        vx: Math.cos(e.aim) * sniperSpeed,
        vy: Math.sin(e.aim) * sniperSpeed,
        wait: e.cool
      })
    }
  }
  const moves = [{ dx: 0 }, { dx: -1 }, { dx: 1 }, { dx: 0, crouch: true }]
  if (hero.ground || (hero.jumps < 2 && hero.vy > 32)) {
    moves.push({ dx: 0, jump: true }, { dx: -1, jump: true }, { dx: 1, jump: true })
  }

  let best
  for (const move of moves) {
    let x = hero.x
    let y = hero.y
    let vy = move.jump ? -motion.jump : hero.vy
    let danger = 0
    for (let frame = 1; frame <= 6; frame++) {
      const time = frame * 0.08
      const lastX=x
      x = Math.max(left, Math.min(right, x + move.dx * motion.speed * 0.08))
      const previousY = y
      y += vy * 0.08 + (motion.gravity * 0.08 ** 2) / 2
      vy += motion.gravity * 0.08
      if (vy >= 0) {
        const landing = platforms.find((s) => landsOn(s,x,lastX,y,previousY))
        if (landing) {
          y = deckY(landing,x)
          vy = 0
        }
      }
      if (y > 263) danger += 120
      const center = y - (move.crouch ? 8 : 16)
      if (beams.some((beam) => beamHits(beam, { x, y, crouch: move.crouch }))) danger += 70
      for (const b of threats) {
        const travel = time - (b.wait ?? 0)
        if (travel < 0 || Math.abs(b.x + b.vx * travel - x) > (b.sandWave ? 22 : 13)) continue
        if (b.sandWave) {
          if (y > b.y - b.sandWave / 2) danger += 62
          continue
        }
        let shotY = b.y + b.vy * travel + (b.gravity ?? 0) * travel ** 2 / 2
        if (b.waveY !== undefined) shotY = b.vy > 0 ? Math.min(shotY, b.waveY) : Math.max(shotY, b.waveY)
        if (Math.abs(shotY - center) < (move.crouch ? 12 : 19)) danger += 62
      }
      for (const e of nearby) {
        if (e.kind === 'boss') {
          if (e.combat && bossContact(e, x, center, 13)) danger += 38
          if (e.lane && (x - e.lane[0]) * (x - e.lane[1]) <= 0 && y > 200) danger += 20
          if (e.mound && Math.abs(x - e.mound) < 54 && y > 180) danger += 32
        } else if (Math.abs(e.x - x) < e.w + 11 && Math.abs(e.y - center) < e.h + 13) danger += 38
      }
    }
    if (move.jump && !hero.ground && !canLand(hero, platforms, move.dx)) danger += 210
    const cost = danger + Math.abs(x - goal) * 0.47 + (move.jump ? 11 : 0) + (move.crouch ? 2 : 0)
    if (!best || cost < best.cost) best = { ...move, cost, danger }
  }

  let aim = null
  if (target && (assault || best.danger === 0)) {
    const [x, y] = bossExposed(target) ? bossCore(target) : [target.x, target.y]
    aim = Math.atan2(y - hero.y + (best.crouch ? 7 : 17), x - hero.x)
  }
  return { dx: best.dx, crouch: best.crouch, jump: best.jump, aim }
}
