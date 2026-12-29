import { createPlayStats } from './play-stats.js'
import { AchievementTracker, activeAwards, mergeAchievements, eventId } from './achievements.js'
import { chaseId } from './chase-course.js'
import { byKind, guideId, emptyCodex, mergeCodex, recordEvent } from './field-guide.js'

// The campaign queue keeps the farthest checkpoint. Archive writes are ordered
// deltas; a seen flag or a pending kill must never displace another event.
export function createArchive(write, onConnection, onChange, onUnlock) {
  const queue = []
  const codex = emptyCodex()
  const {artifacts} = codex
  let sending = false
  let photoAllowed = false
  function confirmProgress(rows) {
    if (photoAllowed || !rows.some(row=>row.stageId===chaseId && row.cleared)) return
    photoAllowed=true
    flush()
  }
  let key
  const tracker = new AchievementTracker((delta) => submit('achievements', delta), onUnlock)
  const state = tracker.persistent
  function track(game,kind,target) {
    if (kind==='seen' || kind==='kill') {
      if (!byKind.has(target) || kind==='seen' && codex.monsters[target]) return
    }
    const event = {id:eventId(),stage:game.stageId,target,kind}
    recordEvent(codex,event)
    submit('codex',{event})
  }
  const playStats = createPlayStats(submit)
  const hooks = {
    ...tracker.hooks,
    watchLearned:false,
    watchPrompt(){hooks.watchLearned=true},
    heroDamaged(game,detail) {
      tracker.hooks.heroDamaged(game,detail)
      if (detail.hero.hp === 0) playStats.down()
    },
    stageEnded(game,detail) {
      tracker.hooks.stageEnded(game,detail)
      playStats.enable(false)
    },
    enemySeen(game,{enemy}) { track(game,'seen',guideId(enemy)) },
    enemyKilled(game,detail) {
      tracker.hooks.enemyKilled(game,detail)
      if (!(game.info.secondForm && game.bossForm===1 && detail.enemy.rank==='boss'))
        track(game,'kill',guideId(detail.enemy))
    },
    weaponTaken(game,{id}) { track(game,'picked',id) },
    toolSolved(game,detail) {
      tracker.hooks.toolSolved(game,detail)
      track(game,'puzzle',detail.id)
    },
    eliteBroken(game,detail) {
      tracker.hooks.eliteBroken(game,detail)
      for (const id of detail.tools || [game.info.tools[0]]) {
        tracker.remember('tool_hits',id)
        track(game,'elite',id)
      }
    },
    bossEgg(game,detail) {
      tracker.hooks.bossEgg(game,detail)
      for (const id of detail.tools || [game.info.tools[0]]) {
        tracker.remember('tool_hits',id)
        track(game,'egg',id)
      }
    },
    artifactFound(game, { id }) {
      submit('codex', { artifacts: { [id]: { read: false } } })
    }
  }

  function cache() {
    if (!key) return
    try {
      if (queue.length) sessionStorage.setItem(key, JSON.stringify(queue))
      else sessionStorage.removeItem(key)
    } catch (error) {
      console.warn('无法缓存档案，将在本页重试', error)
    }
  }

  function submit(route, delta) {
    queue.push({ route, delta })
    cache()
    onChange()
    flush()
  }

  function accept({ achievements, earned, codex:book, stats }) {
    if (stats) playStats.accept(stats)
    if (earned) {
      for (const id of Object.keys(earned)) if (!state.unlocked[id]) onUnlock(activeAwards.get(id))
      mergeAchievements(state, { unlocked: earned })
    }
    if (achievements) mergeAchievements(state, achievements)
    if (book) mergeCodex(codex,book)
    onChange()
  }

  async function flush() {
    if (sending || !key || !queue.length) return
    sending = true
    try {
      while (queue.length) {
        const { route, delta } = queue[0]
        // The campaign and collection queues retry independently. An offline
        // ending must never submit the photo before the pier save is accepted.
        if (!photoAllowed && delta.artifacts && delta.artifacts.C18) return
        const data = await write(route,delta)
        accept(data)
        queue.shift()
        cache()
      }
      onConnection(true)
    } catch (error) {
      console.warn('战地档案待写入', error)
      onConnection(false)
    } finally {
      sending = false
    }
  }

  function load(profile) {
    if (!key) {
      key = 'soul-fight-web:archive:' + profile.id
      try {
        const saved = sessionStorage.getItem(key)
        if (saved) queue.unshift(...JSON.parse(saved))
      } catch (error) {
        console.warn('无法读取待同步的战地档案', error)
      }
      cache()
    }
    if (profile.codex.artifacts.C18) photoAllowed=true
    accept(profile)
    confirmProgress(profile.stages)
    for (const { route, delta } of queue) {
      if (route === 'codex') {
        if (!delta.event) mergeCodex(codex,delta)
      }
      else if (route === 'achievements' && !delta.event) mergeAchievements(state, delta)
    }
    onChange()
    flush()
  }

  function read(id) {
    if (artifacts[id]) {
      if (artifacts[id].read) return
      artifacts[id].read = true
      submit('codex', { artifacts: { [id]: { read: true } } })
    } else if (state.unlocked[id] && !state.unlocked[id].seen) {
      state.unlocked[id].seen = true
      submit('achievements', { markSeen: [id] })
    }
  }

  // A successful move counts even if this round ends in a loss. Keep the
  // immediate cue, but verify the campaign gate for this arena.
  function duelTechnique(info,award,round) {
    if (state.unlocked[award]) return
    tracker.unlock(award,info.stage,false)
    const technique={target:info.id,award}
    if (award==='chain_punch' || award==='swallow_drop') technique.round=round
    submit('codex',{technique})
  }

  function settleDuel({info,result,stats,p,retriedSecond}) {
    if (result==='win') {
      recordEvent(codex,{target:info.id,kind:'kill'})
      if (!artifacts[info.artifact]) artifacts[info.artifact]={read:false}
    } else if (!stats.signature) return
    submit('codex',{duel:{id:eventId(),target:info.id,hp:p.hp,signature:stats.signature,
      perfect:stats.perfect && !retriedSecond,secondRetry:retriedSecond}})
  }

  function completeEnding() {
    if (!artifacts.C18) {
      artifacts.C18={read:false}
      submit('codex',{artifacts:{C18:artifacts.C18}})
    }
  }
  return { tracker, playStats, hooks, confirmProgress, chaseEvent:track, artifacts, codex, state, load, accept, flush, read, duelTechnique, settleDuel, completeEnding, get pending() { return queue.length>0 } }
}
