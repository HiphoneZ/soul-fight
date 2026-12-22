import { eventId } from './achievements.js'

export function playDuration(ms) {
  const s = Math.floor(ms / 1000)
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .map(n => String(n).padStart(2, '0')).join(':')
}

// Report this page's running totals. A retry or a late pagehide request can
// never add the same period twice. Use wall-clock time, independent of FPS.
export function createPlayStats(submit) {
  const session = eventId()
  let active = false, focused = !document.hidden
  let since = null, elapsed = 0, deaths = 0, sent = 0
  const totals = { ms: 0, deaths: 0 }
  function accept(stats) {
    totals.ms = Math.max(totals.ms, stats.ms)
    totals.deaths = Math.max(totals.deaths, stats.deaths)
  }
  function checkpoint(died = false) {
    const now = performance.now()
    if (since !== null) {
      elapsed += now - since
      since = now
    }
    const ms = Math.floor(elapsed)
    if (!died && ms === sent) return
    totals.ms += ms - sent
    sent = ms
    if (died) {
      deaths++
      totals.deaths++
    }
    submit('stats', { session, ms, deaths })
  }
  function sync() {
    if (active && focused && !document.hidden) {
      if (since === null) since = performance.now()
    } else if (since !== null) {
      checkpoint()
      since = null
    }
  }
  function enable(value) {
    active = value
    sync()
  }
  function down() {
    if (active) checkpoint(true)
  }
  window.addEventListener('focus', () => { focused = true; sync() })
  window.addEventListener('blur', () => { focused = false; sync() })
  document.addEventListener('visibilitychange', sync)
  window.addEventListener('pagehide', () => { focused = false; sync() })
  window.addEventListener('pageshow', () => { focused = document.hasFocus(); sync() })
  setInterval(() => { if (since !== null) checkpoint() }, 15000)
  return { totals, accept, enable, down }
}
