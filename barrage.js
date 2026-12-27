// These sockets are mounted on a fixed rail along the route. A camera scroll
// changes which ones are visible without moving the actual launch positions.
export function relayPorts(camera, end) {
  return relaySpan(camera + 18, Math.min(camera + 494, end))
}

export function relaySpan(left, right) {
  const ports = []
  for (let x = Math.ceil((left - 128) / 192) * 192 + 128; x < right; x += 192) {
    ports.push([x, x % 384 === 128 ? 77 : 96])
  }
  return ports
}

export function drawRelay(c, x, y, suspended = true) {
  c.fillStyle = '#081529'
  if (suspended) c.fillRect(x - 2, 0, 4, y - 6)
  c.fillRect(x - 13, y - 10, 26, 9)
  c.fillRect(x - 7, y - 7, 14, 10)
  c.fillStyle = '#687891'
  c.fillRect(x - 11, y - 9, 22, 3)
  c.fillStyle = '#fe6a51'
  c.fillRect(x - 4, y - 4, 8, 4)
  c.fillStyle = '#ffe89a'
  c.fillRect(x - 2, y - 2, 4, 2)
}

// Both batteries launch at once. The rounds spread out in the background
// before entering the playable plane as three staggered, crossing volleys.
export function pressureVolley(ports) {
  const shots = []
  for (const side of [-1, 1]) {
    const [x, y] = ports[side < 0 ? 0 : ports.length - 1]
    for (let row = 0; row < 20; row++) {
      for (let wave = 0; wave < 3; wave++) {
        shots.push({
          enemy: true, pressure: true, x, y, fromX: x, fromY: y, age: 0, side,
          travel: 1.2 + wave * 0.23 + (row % 2) * 0.05,
          lane: 9 + row * 12 + (wave % 2) * 5,
          vx: 0, vy: 0
        })
      }
    }
  }
  return shots
}

export function stepPressure(b, camera, dt) {
  b.age += dt
  if (b.age < b.travel) {
    const progress = b.age / b.travel
    const edge = camera + (b.side < 0 ? 8 : 504)
    b.x = b.fromX + (edge - b.fromX) * progress
    b.y = b.fromY + (b.lane - b.fromY) * progress - Math.sin(progress * Math.PI) * 22
    return false
  }
  b.y = b.lane
  b.vx = b.side < 0 ? 298 : -229
  b.x += b.vx * dt
  return true
}

export function rescueVolley(wreck, cannons) {
  const a=wreck.auger
  const sources = [
    { x:a.tipX, y:a.tipY, aim:Math.PI*1.15, arc:1.38 },
    { x:cannons[0].x, y:cannons[0].y, aim:Math.PI+.12, arc:.44 },
    { x:cannons[1].x, y:cannons[1].y, aim:Math.PI+.32, arc:.44 }
  ]
  const shots = []
  for (const source of sources) {
    for (let i = -8; i <= 8; i++) {
      const angle = source.aim + (i * source.arc) / 8
      for (const speed of [105, 178, 244]) {
        shots.push({
          enemy: true,
          x: source.x,
          y: source.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed
        })
      }
    }
  }
  return shots
}

// Both the headland lamp and its sound use the same two-short, one-long code.
export const beaconFlashes = [[1.01,.12],[1.21,.12],[1.41,.53]]
export const rescueCues = [
  [.04,'duneRev'],[.27,'duneRev'],[.59,'duneBrake'],
  ...beaconFlashes.map(([at,length])=>[at,length<.2?'lampDot':'beaconTone'])
]
