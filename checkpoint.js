import { equipment } from './equipment.js'
import { railId, validParts } from './rail-route.js'

export function validSnapshot(info, checkpoint, snapshot) {
  if (snapshot === null || typeof snapshot !== 'object' || Array.isArray(snapshot)) return false
  const keys = Object.keys(snapshot)
  if (!keys.length) return info.mode !== 'brawl' || checkpoint < 3
  if (info.mode === 'brawl') {
    return keys.every((key) => key === 'blade' || key === 'rage') &&
      snapshot.blade === (checkpoint >= 3 ? info.blade : '') &&
      Number.isInteger(snapshot.rage) && snapshot.rage >= 0 && snapshot.rage <= 100
  }
  if (info.duo) {
    const train=info.stageId===railId
    if (train && !validParts(snapshot.parts,checkpoint)) return false
    return keys.length === (train?3:2) && ['lu','lin'].every(pilot => validGear(info,checkpoint,snapshot[pilot]))
  }
  return validGear(info,checkpoint,snapshot)
}

function validGear(info,checkpoint,gear) {
  if (!gear || typeof gear !== 'object' || Array.isArray(gear) ||
      !Object.keys(gear).every(key => key === 'captured' || key === 'useCaptured')) return false
  const { captured, useCaptured } = gear
  if (typeof useCaptured !== 'boolean') return false
  if (captured === null) return !useCaptured
  return checkpoint >= (info.stageId===railId?2:1) && typeof captured === 'object' && Object.keys(captured).length === 2 &&
    info.tools.includes(captured.id) && Number.isFinite(captured.ammo) &&
    captured.ammo >= 0 && captured.ammo <= equipment[captured.id].maxAmmo &&
    (captured.id === 'flamer' || Number.isInteger(captured.ammo)) && (!useCaptured || captured.ammo > 0)
}
