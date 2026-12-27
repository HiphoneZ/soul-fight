import { legacyRoomDefinitions } from './sectors.js'
import { shapeTrails } from './dune-surface.js'

const spawnWarning = 0.35
const spawnTraversal = 0.40
const portTravel = {
  sideDoor: [34, 0],
  upperSlide: [34, 0],
  bgShutter: [12, 4],
  topRail: [0, 56],
  dropSlide: [28, 38]
}

// Only the first room of each checkpoint group supplies its stable save ID.
// World coordinates and transient objects belong to this run, never the definitions.
export function buildRooms(definitions) {
  let edge = 0, saveRoom
  return definitions.map((definition, index) => {
    const { id, name, width, kind, checkpoint, section = 0, enterOffset = 0, lock = null,
      spawnPorts = [], gimmicks = [], platforms = [], pits = [], enemies = [], items = [] } = definition
    if (!saveRoom || checkpoint !== saveRoom.checkpoint || section !== (saveRoom.section ?? 0)) saveRoom = definition
    const x0 = edge
    edge += width
    const world = ({ x, ...rest }) => ({ ...rest, x: x0 + x })
    return {
      index, id, name, width, x0, x1: edge, kind, checkpoint, section, enterOffset, lock,
      checkpointId: saveRoom.id, art: definition.art, waves: definition.waves,
      cars: definition.cars ? definition.cars.map(world) : [],
      covers: definition.covers ? definition.covers.map(world) : [],
      props: definition.props ? definition.props.map(world) : [],
      artifact: definition.artifact && world(definition.artifact),
      spawnPorts: spawnPorts.map(world), gimmicks: gimmicks.map(world), platforms: platforms.map(world),
      pits: pits.map(world), enemies: enemies.map(world), items: items.map(world)
    }
  })
}

export function stageRooms(info) {
  return shapeTrails(info.stageId,buildRooms(info.rooms ?? legacyRoomDefinitions(info)))
}

export function roomAt(rooms, x) {
  return rooms.find((room) => x >= room.x0 && x < room.x1)
}

export function stageCheckpoints(info) {
  const markers = stageRooms(info).filter((room) => room.id === room.checkpointId)
    .map(({ checkpointId, checkpoint, section, name }) => ({ checkpointId, checkpoint, section, name }))
  return markers
}

// Place legacy choreography proportionally when a boss arena uses another width.
export const bossX = (room, x) => room.x0 + x * (room.width / 512)

export function openRoomLock(room) {
  if (!room.lock) return null
  const { trigger, right, cameraLimit, enemyLeft, waves } = room.lock
  const { x0 } = room
  return { left: x0, trigger: x0 + trigger, right: x0 + right, cameraLimit: x0 + cameraLimit,
    enemyLeft: x0 + enemyLeft, waves, next: 0 }
}

// The mouth stays at the physical port. Combat AI starts at the exit, so
// idle/patrol motion is anchored to the place where the unit actually appeared.
export function spawnExit({ type, x, y, direction = 1 }) {
  const [dx, dy] = portTravel[type]
  return { x: x + dx * direction, y: y + dy }
}

export function beginEnemyEntry(enemy, port, time) {
  enemy.x = port.x
  enemy.y = port.y
  enemy.face = Math.sign(enemy.origin - port.x) || enemy.face
  enemy.entry = { port, phase: 'warning', startedAt: time }
}

export function enemyEntering(enemy, time) {
  return Boolean(enemy.entry) || enemy.arrives > time
}

export function entryProgress(age) {
  return Math.max(0, Math.min(1, (age - spawnWarning) / spawnTraversal))
}

// Reports a transition once so the game can publish it to the encounter director.
export function stepEnemyEntry(enemy, time) {
  const { port, phase, startedAt } = enemy.entry
  const age = time - startedAt
  if (age < spawnWarning) return
  const progress = entryProgress(age)
  enemy.x = port.x + (enemy.origin - port.x) * progress
  enemy.y = port.y + (enemy.base - port.y) * progress
  if (progress === 1) {
    enemy.enteredAt = time
    delete enemy.entry
    return 'active'
  }
  if (phase === 'warning') {
    enemy.entry.phase = 'entering'
    return 'entering'
  }
}
