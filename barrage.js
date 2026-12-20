// These sockets are mounted on a fixed rail along the route. A camera scroll
// changes which ones are visible without moving the actual launch positions.
export function relayPorts(camera, end) {
  const ports = []
  for (let x = Math.ceil((camera - 110) / 192) * 192 + 128; x < Math.min(camera + 494, end); x += 192) {
    ports.push([x, x % 384 === 128 ? 77 : 96])
  }
  return ports
}

export function drawRelay(c, x, y) {
  c.fillStyle = '#081529'
  c.fillRect(x - 2, 0, 4, y - 6)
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
  const [drillX, drillY] = wreck.info.bossSprite.drill
  const sources = [
    { x: wreck.x - wreck.face * drillX, y: wreck.y + drillY, aim: Math.PI * 1.15, arc: 1.4 },
    { x: cannons[0].x - 20, y: cannons[0].y - 1, aim: Math.PI, arc: 0.44 },
    { x: cannons[1].x - 20, y: cannons[1].y - 1, aim: Math.PI * 1.11, arc: 0.44 }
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

export function drawRescueBoat(c, x, y, time) {
  c.save()
  c.translate(Math.round(x), Math.round(y))
  c.fillStyle = '#101c2e'
  c.beginPath()
  c.moveTo(-52, -7)
  c.lineTo(-38, -18)
  c.lineTo(28, -18)
  c.lineTo(52, -4)
  c.lineTo(35, 10)
  c.lineTo(-42, 10)
  c.closePath()
  c.fill()
  c.fillStyle = '#c87936'
  c.fillRect(-36, -13, 66, 20)
  c.fillStyle = '#ffce74'
  c.fillRect(-34, -11, 70, 3)
  c.fillRect(24, 3, 14, 4)
  c.fillStyle = '#293d51'
  c.fillRect(-12, -29, 29, 16)
  c.fillStyle = '#89f1ea'
  c.fillRect(-10, -26, 10, 8)
  c.fillRect(3, -26, 12, 8)
  c.fillStyle = '#e3eeec'
  c.fillRect(-23, -33, 2, 19)
  c.fillRect(-29, -34, 14, 2)
  c.fillStyle = Math.floor(time * 12) % 2 ? '#91fff1' : '#d2f9b3'
  c.fillRect(-50, -4, 16, 3)
  c.fillRect(35, -7, 9, 4)
  c.fillRect(-11, 10, 25, 2)
  c.restore()
}
