import { parryLine } from './admiral.js'
import { breakClasp } from './sun-wheel.js'
import { hitsValve } from './hoist.js'
import { bossDamage, bossExposed, hitsComponent } from './bosses.js'
import { enemyEntering } from './rooms.js'

export const grenadeDamage = 5
export const remainingBars = (boss) => Math.ceil(boss.hp / boss.info.hp)

// The hammer learns a firing lane from impacts, never from the player's keys.
// A new angle, a grenade or a shielded volley opens the guard again.
function hammerBlocks(game, enemy, shot) {
  const lane = enemy.guardLane
  if (shot.grenade || shot.shielded) {
    enemy.guardLane = null
    return false
  }
  if (!lane || Math.abs(shot.fromX - lane.x) > 20 || Math.abs(shot.fromY - lane.y) > 14) {
    enemy.guardLane = { x: shot.fromX, y: shot.fromY, hits: 1 }
    return false
  }
  if (lane.hits >= 4) return true
  if (++lane.hits === 4 && !enemy.warned) {
    enemy.warned = true
    game.message('重锤架防  ·  移动换位或用榴弹破防', 2)
  }
  return false
}

function applyBodyDamage(game, enemy, hit, damage) {
  const barsBefore = enemy.rank === 'boss' ? remainingBars(enemy) : 0
  enemy.hp = Math.max(0, enemy.hp - damage)
  enemy.hit = 0.07
  if (enemy.hp === 0) game.onEnemyKilled(enemy, hit)
  else game.onEnemyDamaged(enemy, barsBefore)
}

// Projectiles carry their existing ballistics in shot. Direct hits carry
// damage, impact x/y, and sourceX for directional armor. Element handlers
// receive the damage after armor and may adjust it before feedback and scoring.
export function applyEnemyHit(game, enemy, hit) {
  if (enemy.hp <= 0) return
  const reflect = (reason) => game.onEnemyReflected(enemy, hit, reason)
  if (enemy.waiting || enemyEntering(enemy, game.time) || (enemy.rank === 'boss' && game.entering) ||
    (enemy.kind === 'hammer' && game.time < enemy.wakeAt)) return reflect('entry')
  if (enemy.buried) return reflect('buried')

  const { shot } = hit
  const impact = shot ?? hit
  const environment = hit.kind === 'environment'
  const frontal = (shot ? Math.sign(shot.vx) : Math.sign(enemy.x - hit.sourceX)) === -enemy.face
  const rule = enemy.armorRule
  const boss = enemy.rank === 'boss'
  if (!environment) {
    if (rule === 'environment_only' || rule === 'guard_cycle' && !enemy.open && frontal)
      return reflect(rule)
    if (enemy.kind === 'hammer' && shot && hammerBlocks(game, enemy, shot)) return reflect('hammer_guard')
    if (rule === 'attack_window' && enemy.combat.phase !== 'attack') return reflect(rule)
    if (rule === 'frontal_shield' && frontal && impact.y >= enemy.y - 8 && hit.weapon!=='welder') return reflect(rule)
  }

  const part = shot && boss && enemy.component && enemy.combat.componentHp > 0 &&
    (hitsComponent(enemy, shot) || enemy.hoist && hitsValve(enemy,shot))
  // Helan takes the firing-line guard into the wheel. Its exposed core
  // and breakable nodes still take full damage in their announced windows.
  const guarded=enemy.suit || enemy.sun && !part && !bossExposed(enemy)
  if(shot && guarded && parryLine(enemy,shot,game.time))
    return reflect('admiral_parry')
  let damage = shot ? (shot.grenade ? grenadeDamage : 1) : hit.damage
  if (boss && !environment && !part) {
    if (shot) {
      damage=bossDamage(enemy,shot)
      if(enemy.sun && shot.grenade && damage===grenadeDamage)damage+=breakClasp(game,enemy)
    }else if (!bossExposed(enemy)) {
      if (enemy.info.model === 'guard') return reflect('boss_armor')
      if (enemy.info.stageId === 'reactor_core' && hit.kind === 'tool') damage *= 0.45
      // A resonance pulse retains its area damage. Point hits use the shell's resistance.
      if (hit.kind === 'melee') damage *= enemy.info.shortRecovery ? 0.32 : 0.75
    }
  }
  if (rule === 'charge_armor' && !environment && hit.element!=='acid' && frontal &&
      !shot?.grenade && enemy.drive?.phase !== 'stall') damage *= 0.5
  if (enemy.kind==='commander' && frontal && enemy.braced && !environment) damage*=0.5
  if (boss && enemy.info.duo && hit.kind==='tool' && !bossExposed(enemy)) {
    const pierce=enemy.info.model==='hive' && hit.weapon==='welder'
    damage*=pierce ? 1.8 : 0.5
  }
  if (rule === 'stripped' && !environment) damage *= 2.5
  if (enemy.rank==='grunt' && game.time<enemy.frozenUntil && shot) {
    damage=enemy.hp
    game.emit('shatter',{})
    game.burst(enemy.x,enemy.y,17,'#bbfaff')
  }
  if (damage <= 0) return reflect('boss_armor')
  const elementHook = enemy.elementHooks?.[hit.element]
  if (elementHook) damage = elementHook({ game, enemy, hit, damage })
  if (damage <= 0) return reflect('element')

  game.onEnemyImpact(hit)
  if (!hit.uncredited) game.emit('enemyHit', { enemy, hit })
  if (!part) {
    applyBodyDamage(game, enemy, hit, damage)
    return true
  }

  enemy.combat.componentHp = Math.max(0, enemy.combat.componentHp - damage)
  if (enemy.combat.componentHp === 0) {
    game.onBossComponentBroken(enemy)
    applyBodyDamage(game, enemy, hit, enemy.info.componentDamage)
    if (enemy.hp > 0) game.dropBossSalvage(enemy)
  }
}
