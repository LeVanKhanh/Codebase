/** The fish in the pond, their food and the bubbles, drawn over the picture of the pond. FishPond.vue connects it to the page. */

interface Fish {
  isGold: boolean
  x: number
  y: number
  vx: number
  vy: number
  /** From -1, facing left, to 1, facing right. */
  turn: number
  size: number
  /** Its own place in the shoal. */
  place: number
  tail: number
}
interface Food {
  x: number
  y: number
  angle: number
  age: number
  isEaten: boolean
}
interface Ring {
  x: number
  y: number
  age: number
}
interface Bubble {
  /** Where its column is, as a part of the width. */
  column: number
  y: number
  radius: number
}

export interface Pond {
  /** To be called when the size of the canvas changes, and once at the start. */
  resize(): void
  /** In pixels from the top left corner of the canvas. Without a place, the food falls in the middle. */
  feed(x?: number, y?: number): void
  /** Nobody can see it: it rests, to save the battery. */
  setSeen(isSeen: boolean): void
  /** For less motion the fish stand still until they are fed. */
  setCalm(isCalm: boolean): void
  stop(): void
}

const TURN = Math.PI * 2
const mix = (a: number, b: number, part: number) => a + (b - a) * part
const between = (low: number, high: number) => mix(low, high, Math.random())
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))

// The parts of a fish. Its tail is on the left and its mouth on the right, about 30 units apart.
const TAIL = 'M1 -1 Q-4 -2 -14 -8 Q-13 -3 -9 0 Q-13 4 -15 8 Q-6 6 1 1Z'
const FINS = 'M-8 -4 Q-5 -5 -9 -11 Q-1 -10 4 -5Z M-12 2 Q-11 6 -9 8 L-2 5Z M0 4 Q-3 6 -4 10 L4 5Z'
const BODY = 'M-15 -1.3 C-6 -2 -4 -8 6 -6 Q13 -5 16 0 C10 10 1 7 -7 3 Q-11 1 -15 1.3Z'
const GILL = 'M7 -3 Q3 1 8 5 Q4 0 7 -3'
const SIDE_FIN = 'M0 0 Q-4 1 -9 6 Q-4 6 0 2Z'

const GOLD = {
  scale: 1.66,
  height: 1.16,
  body: ['#a83b11', '#ffc84b', '#f76714', '#ffab3a', '#fff6cb', '#cd7f31'],
  tail: ['#ffd99b77', '#ff742adb', '#f74513'],
  fins: '#ffb135bf',
  face: ['#fff1bb', '#dc6716'],
  faceFins: '#ffc367aa',
  marks: [['M-12 -1 Q-2 -7 3 -5 Q-1 -3 2 0 Q-3 3 -12 -1 M6 -5 Q11 -5 14 -2 Q7 0 6 -5', '#fff1cbdf']],
} as const
const NEON = {
  scale: 1.16,
  height: 1,
  body: ['#153342', '#4292a4', '#142942', '#b7cfd2', '#fff9db', '#497782'],
  tail: ['#b8faf977', '#75bfcb90', '#d54929'],
  fins: '#abf9f985',
  face: ['#d7ffff', '#13536a'],
  faceFins: '#8de8f499',
  marks: [
    ['M-14 0 L6 0 Q5 5 0 5 Q-9 1 -14 1', '#fd4027'],
    ['M-14 -.5 Q-3 -4 11 -2.6 L10 -.4 Q0 -1 -14 .5', '#12dffd'],
    ['M-10 -1 Q0 -3.6 9 -2.6 Q-1 -2 -10 -1', '#ddffff'],
  ],
} as const

export function createPond(canvas: HTMLCanvasElement, c: CanvasRenderingContext2D): Pond {
  let width = 0
  let height = 0
  /** 1 in a pond that is 480 pixels high. */
  let scale = 1
  const fish: Fish[] = []
  let food: Food[] = []
  let rings: Ring[] = []
  let bubbles: Bubble[] = []
  let isSeen = true
  let isCalm = false
  let request = 0
  /** In seconds, as the browser counts them. */
  let last = 0
  let isRunning = false

  const mayRest = () => isCalm && food.length === 0 && rings.length === 0

  function resize(): void {
    const [newWidth, newHeight] = [canvas.clientWidth, canvas.clientHeight]
    if (!newWidth || !newHeight) return
    if (width) {
      for (const thing of [...fish, ...food, ...rings]) {
        thing.x *= newWidth / width
        thing.y *= newHeight / height
      }
    }
    ;[width, height] = [newWidth, newHeight]
    scale = Math.max(0.72, height / 480)
    const density = Math.min(devicePixelRatio || 1, 2)
    canvas.width = width * density
    canvas.height = height * density
    c.setTransform(density, 0, 0, density, 0, 0)

    const count = clamp(Math.round(width / 53), 8, 21)
    while (fish.length < count) {
      fish.push({
        isGold: fish.length % 4 === 0,
        x: width * between(0.1, 0.9),
        y: height * between(0.2, 0.65),
        vx: 20,
        vy: 0,
        turn: 1,
        size: between(0.8, 1.17),
        place: Math.random() * TURN,
        tail: Math.random() * TURN,
      })
    }
    fish.length = count
    if (bubbles.length === 0) {
      bubbles = Array.from({ length: 14 }, (_, index) => ({ column: index % 2 ? 0.83 : 0.19, y: Math.random() * height, radius: between(1, 3.6) }))
    }
    // Changing its size has emptied the canvas.
    draw(last)
    start()
  }

  // Drawing

  const paths = new Map<string, Path2D>()
  function fillShape(shape: string, paint: string | CanvasGradient): void {
    if (!paths.has(shape)) paths.set(shape, new Path2D(shape))
    c.fillStyle = paint
    c.fill(paths.get(shape)!)
  }
  function disk(x: number, y: number, radius: number, colour: string): void {
    c.fillStyle = colour
    c.beginPath()
    c.arc(x, y, radius, 0, TURN)
    c.fill()
  }
  function ellipse(x: number, y: number, radiusX: number, radiusY: number): void {
    c.beginPath()
    c.ellipse(x, y, radiusX, radiusY, 0, 0, TURN)
  }

  function drawFish(one: Fish): void {
    const look = one.isGold ? GOLD : NEON
    const size = scale * one.size * look.scale * (width < 500 ? 0.88 : 1)
    const beat = Math.sin(one.tail)
    const flare = Math.cos(one.tail)
    c.save()
    c.translate(one.x, one.y)

    // In the middle of a turn it faces the visitor, and has a round head.
    if (Math.abs(one.turn) < 0.32) {
      c.scale(size, size * look.height)
      const face = c.createRadialGradient(-1, -2, 1, 0, 0, 7)
      look.face.forEach((colour, index) => face.addColorStop(index, colour))
      c.fillStyle = look.faceFins
      ellipse(0, 2, 10 + beat, 1.4)
      c.fill()
      c.fillStyle = face
      ellipse(0, 0, 4.8, 6.5)
      c.fill()
      for (const side of [-1, 1]) disk(3.6 * side, -1, 1.1, '#172930')
      c.restore()
      return
    }

    c.scale(size * one.turn, size * look.height)
    c.rotate(Math.atan2(one.vy, Math.abs(one.vx) + 14) * 0.56)
    c.globalAlpha = Math.min(1, one.size * 0.96)

    const tail = c.createLinearGradient(-27, 0, -11, 0)
    ;[0, 0.65, 1].forEach((stop, index) => tail.addColorStop(stop, look.tail[index]!))
    c.save()
    c.translate(-13, 0)
    c.rotate(0.31 * beat)
    c.scale(0.9 + 0.12 * flare, 1)
    fillShape(TAIL, tail)
    c.strokeStyle = '#fff9da6b'
    c.lineWidth = 0.38
    for (let ray = -3; ray <= 3; ray++) {
      c.beginPath()
      c.moveTo(0, ray * 0.32)
      c.lineTo(-9 - Math.abs(ray) * 1.6, ray * 2.5)
      c.stroke()
    }
    c.restore()

    fillShape(FINS, look.fins)
    const skin = c.createLinearGradient(0, -7, 0, 7)
    look.body.forEach((colour, index) => skin.addColorStop(index / 5, colour))
    fillShape(BODY, skin)
    for (const [shape, colour] of look.marks) fillShape(shape, colour)
    for (let scaleOnSkin = 0; scaleOnSkin < 7; scaleOnSkin++)
      disk(-6 + scaleOnSkin * 1.9, -2.3 - Math.sin(scaleOnSkin * 0.43) * 1.6, 0.39, '#fff8')
    fillShape(GILL, '#71331b99')
    c.save()
    c.translate(6, 1)
    c.rotate(0.24 * flare)
    fillShape(SIDE_FIN, look.fins)
    c.restore()

    disk(10.8, -1.4, 2.15, '#fff1a7')
    disk(11, -1.4, 1.65, '#0a2026')
    disk(11.5, -2, 0.52, 'white')
    c.restore()
  }

  function draw(time: number): void {
    if (!width) return
    c.clearRect(0, 0, width, height)
    // Dust in the light
    for (let grain = 1; grain < 64; grain++) {
      c.globalAlpha = 0.16 + 0.12 * Math.sin(grain + time)
      const x = width * ((grain * 0.618) % 1) + 7 * Math.sin(grain + time * 0.35)
      disk(x, (grain * 71 + height - ((time * 4) % height)) % height, 0.55 + (grain % 4) * 0.22, '#f4ffde')
    }
    c.globalAlpha = 1
    for (const one of fish) drawFish(one)

    c.fillStyle = '#ffca64'
    c.strokeStyle = '#874221'
    c.lineWidth = 1.3
    for (const { x, y } of food) {
      ellipse(x, y, 3.4 * scale + 1, 3.4 * scale + 1)
      c.fill()
      c.stroke()
    }

    c.lineWidth = 0.65
    for (const bubble of bubbles) {
      const x = bubble.column * width + Math.sin(time + bubble.radius * 12 + bubble.y * 0.025) * 9
      const radius = bubble.radius * scale
      c.strokeStyle = '#e1ffff68'
      ellipse(x, bubble.y, radius, radius)
      c.stroke()
      disk(x - radius * 0.34, bubble.y - radius * 0.47, radius * 0.24, '#ffffffc9')
    }

    c.strokeStyle = '#fff9'
    c.lineWidth = 1.25
    for (const { x, y, age } of rings) {
      c.globalAlpha = 1 - age / 1.6
      ellipse(x, y, age * 48 * scale + 4, age * 34 * scale + 3)
      c.stroke()
    }
    c.globalAlpha = 1
  }

  // Movement

  /** The bottom is higher at the sides, where the stones are. */
  const ground = (x: number) => height * (0.87 - 0.22 * ((2 * x) / width - 1) ** 2)

  function moveFish(one: Fish, goal: { x: number; y: number }, seconds: number): void {
    let nearest: Food | undefined
    let distance = Infinity
    for (const piece of food) {
      const toPiece = (piece.x - one.x) ** 2 + (piece.y - one.y) ** 2
      if (!piece.isEaten && toPiece < distance) [nearest, distance] = [piece, toPiece]
    }

    // The gold ones swim the other way round.
    let pushX = ((one.isGold ? width - goal.x : goal.x) + Math.cos(one.place * 3) * width * 0.16 - one.x) * 0.55
    let pushY = (goal.y + Math.sin(one.place * 5) * height * 0.15 - one.y) * 0.7
    let topSpeed = 42 * scale
    if (nearest) {
      topSpeed = Math.max(170, width * 0.4)
      pushX = (nearest.x - one.x) * 15 - one.vx * 6
      pushY = (nearest.y - one.y) * 15 - one.vy * 5
      if (distance < (16 * scale + 4) ** 2 && nearest.age > 0.32) nearest.isEaten = true
    }

    // They keep their distance, less so when there is food.
    const room = ((nearest ? 22 : 48) * scale) ** 2
    const shyness = nearest ? 1.4 : 5
    for (const other of fish) {
      const [dx, dy] = [one.x - other.x, one.y - other.y]
      if (other !== one && dx * dx + dy * dy < room) {
        pushX += dx * shyness
        pushY += dy * shyness
      }
    }

    one.vx += pushX * seconds
    one.vy = (one.vy + pushY * seconds) * (1 - 1.4 * seconds)
    const speed = Math.hypot(one.vx, one.vy)
    if (speed > topSpeed) {
      const brake = 1 - Math.min(1, 3 * seconds) * (1 - topSpeed / speed)
      one.vx *= brake
      one.vy *= brake
    }
    one.tail += seconds * (5 + Math.min(12, speed * 0.055))
    if (Math.abs(one.vx) > 3) one.turn = mix(one.turn, Math.sign(one.vx), 1 - Math.exp(-10 * seconds))
    one.x = clamp(one.x + one.vx * seconds, 6, width - 6)
    one.y = clamp(one.y + one.vy * seconds, 6, height - 6)
    if (!nearest && one.y > ground(one.x) - 22 * scale) one.vy -= seconds * 200
  }

  function move(seconds: number, time: number): void {
    const goal = { x: width * (0.55 + 0.33 * Math.sin(time * 0.17)), y: height * (0.4 + 0.13 * Math.sin(time * 0.29)) }
    for (const one of fish) moveFish(one, goal, seconds)
    for (const piece of food) {
      piece.age += seconds
      piece.x = clamp(piece.x + Math.sin(time * 3 + piece.angle) * 4 * seconds, 5, width - 5)
      piece.y = Math.min(height - 5, piece.y + 5 * scale * seconds)
    }
    food = food.filter(({ isEaten }) => !isEaten)
    for (const ring of rings) ring.age += seconds
    rings = rings.filter(({ age }) => age < 1.6)
    for (const bubble of bubbles) bubble.y = (bubble.y - 22 * scale * seconds + height) % height
  }

  function step(milliseconds: number): void {
    if (mayRest() || !isSeen) {
      isRunning = false
      return
    }
    const time = milliseconds / 1000
    // After a rest it goes on where it was, instead of jumping.
    move(clamp(time - last, 0.001, 0.05), time)
    last = time
    draw(time)
    request = requestAnimationFrame(step)
  }

  function start(): void {
    if (isRunning || !isSeen || !width || mayRest()) return
    isRunning = true
    request = requestAnimationFrame(step)
  }

  return {
    resize,
    feed(x = width / 2, y = height / 2) {
      if (!width) return
      rings = [...rings, { x, y, age: 0 }].slice(-6)
      const portion = Array.from({ length: 12 }, (_, index) => {
        const angle = index * 2.4
        const distance = Math.sqrt(index) * 8 * scale
        return {
          x: clamp(x + distance * Math.cos(angle), 5, width - 5),
          y: clamp(y + distance * Math.sin(angle), 5, height - 5),
          angle,
          age: 0,
          isEaten: false,
        }
      })
      food = [...food, ...portion].slice(-48)
      draw(last)
      start()
    },
    setSeen(value) {
      isSeen = value
      start()
    },
    setCalm(value) {
      isCalm = value
      start()
    },
    stop() {
      cancelAnimationFrame(request)
      isRunning = false
      isSeen = false
    },
  }
}
