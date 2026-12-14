import Matter from 'matter-js'
import {
  ALL_DISCIPLINE_IDS,
  ALL_TAG_IDS,
  BAD_TRAITS,
  CAT_BREEDS,
  GOOD_TRAITS,
  TAGS,
  TRAINERS,
  type DisciplineId,
  type TagId,
  type TrainerId,
  type TraitId,
} from '../data/cats'
import { SPRITE_COLLIDERS } from '../data/spriteColliders'
import { sfx } from './sound'

export const YARD_W = 360
export const YARD_H = 440
export const DANGER_Y = 70
export const OVERFLOW_LIMIT = 10 // seconds
export const MAX_TAGS = 5
export const BASE_HAND_SIZE = 3
export const MAX_HAND_SIZE = 7
export const HANDS_PER_GOAL = 5
export const FIXED_STEP = 1 / 120

export type CardKind = 'cat' | 'trainer' | 'hairball'

export interface Card {
  uid: string
  kind: CardKind
  rank?: number // 0..12 for cat
  traits: TraitId[]
  trainerId?: TrainerId
}

export interface YardEntity {
  id: string
  body: Matter.Body
  kind: 'cat' | 'hairball'
  rank: number // 0..12, -1 for hairball
  traits: TraitId[]
  cratedHands: number
  radius: number
  drawW: number
  drawH: number
  rx: number
  ry: number
  comOffsetX: number // body center-of-mass offset from local (0,0)
  comOffsetY: number
  age: number
  barked: boolean
  squash: number // >0 squish animation timer
  blinkPhase: number
  expression: 'normal' | 'happy' | 'surprised' | 'sleepy'
  exprTimer: number
}

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
  kind: 'dot' | 'star' | 'heart' | 'ring' | 'paw'
  rot: number
}

export interface FloatingText {
  x: number
  y: number
  vy: number
  text: string
  color: string
  life: number
  maxLife: number
  scale: number
}

export interface ShopOffer {
  cats: Array<{ card: Card; price: number; sold: boolean }>
  tags: Array<{ tagId: TagId; price: number; sold: boolean }>
  trainer: { trainerId: TrainerId; price: number; sold: boolean }
  rerollCost: number
}

export interface WashOffer {
  targets: Card[]
  traitChoices: TraitId[]
}

export type ModalState =
  | { type: 'none' }
  | { type: 'shop'; offer: ShopOffer }
  | { type: 'wash'; offer: WashOffer }
  | { type: 'discipline'; choices: [DisciplineId, DisciplineId] }
  | { type: 'victory' }
  | { type: 'gameover' }

export interface GameSnapshot {
  money: number
  fish: number
  fishGoal: number
  goalStage: number
  handsLeft: number
  totalHands: number
  totalMerges: number
  highestRank: number
  endless: boolean
  overflowTimer: number
  hand: Card[]
  drawCount: number
  discardCount: number
  deckSize: number
  tags: TagId[]
  modal: ModalState
  yardCount: number
}

let uidCounter = 1
function nextUid(prefix: string): string {
  uidCounter += 1
  return `${prefix}_${uidCounter}`
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function effectiveTraits(traits: TraitId[]): Set<TraitId> {
  if (traits.includes('fleas')) return new Set<TraitId>()
  return new Set(traits)
}

export function computeCatDimensions(
  rank: number,
  traits: TraitId[]
): {
  key: string
  spec: (typeof SPRITE_COLLIDERS)[string]
  target: number
  drawW: number
  drawH: number
  marginX: number
  spawnY: number
} {
  const eff = effectiveTraits(traits)
  let scale = 1.0
  if (eff.has('miniature')) scale *= 0.78
  if (eff.has('royal')) scale *= 1.25

  const isHairball = rank < 0
  const safeRank = isHairball ? -1 : Math.max(0, Math.min(CAT_BREEDS.length - 1, rank))
  const key = isHairball ? 'hairball' : CAT_BREEDS[safeRank].spriteKey
  const spec = SPRITE_COLLIDERS[key]
  const target = (isHairball ? 40 : CAT_BREEDS[safeRank].targetSize) * scale
  const maxSpecDim = Math.max(spec.w, spec.h)
  const drawW = (spec.w / maxSpecDim) * target
  const drawH = (spec.h / maxSpecDim) * target
  const marginX = Math.min(YARD_W * 0.45, Math.max(18, drawW * 0.5 + 4))
  const spawnY = Math.max(22, Math.min(62, drawH * 0.46))
  return { key, spec, target, drawW, drawH, marginX, spawnY }
}

export class NekopileEngine {
  public matterEngine: Matter.Engine
  public entities: Map<number, YardEntity> = new Map()
  public particles: Particle[] = []
  public popups: FloatingText[] = []

  public drawPile: Card[] = []
  public hand: Card[] = []
  public discardPile: Card[] = []
  public tags: TagId[] = []

  public money = 12
  public fish = 0
  public fishGoal = 300
  public goalStage = 1
  public handsLeft = HANDS_PER_GOAL
  public totalHands = 0
  public totalMerges = 0
  public highestRank = 0
  public endless = false
  public overflowTimer = 0
  public shakeTime = 0
  public shakePower = 0
  public hitstopTimer = 0
  public time = 0
  public debugColliders = false

  public modal: ModalState = { type: 'none' }
  private pendingMerges: Array<[number, number]> = []
  private pendingWashCount = 0
  private physicsAcc = 0
  private onUiChange: () => void

  constructor(onUiChange: () => void) {
    this.onUiChange = onUiChange
    this.matterEngine = Matter.Engine.create({
      gravity: { x: 0, y: 1.0, scale: 0.001 },
      positionIterations: 12,
      velocityIterations: 10,
      constraintIterations: 4,
      enableSleeping: true,
    })
    this.setupWalls()
    this.setupCollisions()
    this.newRun()
  }

  private wakeAll(): void {
    for (const ent of this.entities.values()) {
      Matter.Sleeping.set(ent.body, false)
    }
  }

  private setupWalls(): void {
    const thick = 48
    const wallOpts: Matter.IChamferableBodyDefinition = {
      isStatic: true,
      restitution: 0.12,
      friction: 0.6,
      frictionStatic: 0.9,
      slop: 0.02,
      label: 'wall',
    }
    const floor = Matter.Bodies.rectangle(YARD_W / 2, YARD_H + thick / 2, YARD_W + thick * 2, thick, wallOpts)
    const left = Matter.Bodies.rectangle(-thick / 2, YARD_H / 2 - 80, thick, YARD_H + 320, wallOpts)
    const right = Matter.Bodies.rectangle(YARD_W + thick / 2, YARD_H / 2 - 80, thick, YARD_H + 320, wallOpts)
    Matter.Composite.add(this.matterEngine.world, [floor, left, right])
  }

  private setupCollisions(): void {
    Matter.Events.on(this.matterEngine, 'collisionStart', (ev) => {
      for (const pair of ev.pairs) {
        const idA = pair.bodyA.parent.id
        const idB = pair.bodyB.parent.id
        if (idA === idB) continue
        const ea = this.entities.get(idA)
        const eb = this.entities.get(idB)

        // Landing squash & Barky (シャーッ!) trigger
        if (ea && !ea.barked) {
          ea.squash = 0.22
          const t = effectiveTraits(ea.traits)
          if (t.has('barky')) {
            ea.barked = true
            this.triggerBarky(ea)
          } else {
            ea.barked = true
          }
        }
        if (eb && !eb.barked) {
          eb.squash = 0.22
          const t = effectiveTraits(eb.traits)
          if (t.has('barky')) {
            eb.barked = true
            this.triggerBarky(eb)
          } else {
            eb.barked = true
          }
        }

        if (ea && eb && this.canMerge(ea, eb)) {
          this.pendingMerges.push([idA, idB])
        }
      }
    })

    // Also catch twins that become eligible while already touching (e.g. crate expiry)
    Matter.Events.on(this.matterEngine, 'collisionActive', (ev) => {
      for (const pair of ev.pairs) {
        const idA = pair.bodyA.parent.id
        const idB = pair.bodyB.parent.id
        if (idA === idB) continue
        const ea = this.entities.get(idA)
        const eb = this.entities.get(idB)
        if (ea && eb && this.canMerge(ea, eb)) {
          this.pendingMerges.push([idA, idB])
        }
      }
    })
  }

  public newRun(): void {
    // Clear physics entities
    for (const ent of this.entities.values()) {
      Matter.Composite.remove(this.matterEngine.world, ent.body)
    }
    this.entities.clear()
    this.particles = []
    this.popups = []
    this.pendingMerges = []
    this.pendingWashCount = 0
    this.physicsAcc = 0

    this.money = 12
    this.fish = 0
    this.fishGoal = 300
    this.goalStage = 1
    this.handsLeft = HANDS_PER_GOAL
    this.totalHands = 0
    this.totalMerges = 0
    this.highestRank = 0
    this.endless = false
    this.overflowTimer = 0
    this.modal = { type: 'none' }
    this.tags = []
    this.updateGravity()

    // Classic starter deck: 11 cats (5,4,3,3,2,2,A,A,A,A,A) + 1 Pet Shop trainer
    const starterRanks = [4, 3, 2, 2, 1, 1, 0, 0, 0, 0, 0]
    const deck: Card[] = starterRanks.map((rank) => ({
      uid: nextUid('c'),
      kind: 'cat',
      rank,
      traits: [],
    }))
    // Give one Ace "friendly" so player immediately feels trait charm
    deck[deck.length - 1].traits.push('friendly')
    deck.push({
      uid: nextUid('t'),
      kind: 'trainer',
      trainerId: 'shop',
      traits: [],
    })

    this.drawPile = shuffle(deck)
    this.discardPile = []
    this.hand = []
    this.drawHand(BASE_HAND_SIZE)
    this.onUiChange()
  }

  public hasTag(id: TagId): boolean {
    return this.tags.includes(id)
  }

  private updateGravity(): void {
    this.matterEngine.gravity.y = this.hasTag('zero_g') ? 0.32 : 1.0
    this.wakeAll()
  }

  public getAllDeckCards(): Card[] {
    return [...this.hand, ...this.drawPile, ...this.discardPile]
  }

  public drawOne(): boolean {
    if (this.hand.length >= MAX_HAND_SIZE) return false
    if (this.drawPile.length === 0) {
      if (this.discardPile.length === 0) return false
      this.drawPile = shuffle(this.discardPile)
      this.discardPile = []
    }
    const card = this.drawPile.pop()
    if (card) {
      this.hand.push(card)
      return true
    }
    return false
  }

  private drawHand(count: number): void {
    for (let i = 0; i < count; i++) {
      if (!this.drawOne()) break
    }
  }

  public playCard(cardUid: string, dropX: number): boolean {
    if (this.modal.type !== 'none') return false
    const idx = this.hand.findIndex((c) => c.uid === cardUid)
    if (idx === -1) return false
    const card = this.hand[idx]
    this.hand.splice(idx, 1)

    const dropRank = card.kind === 'hairball' ? -1 : (card.rank ?? 0)
    const dropDims = computeCatDimensions(dropRank, card.traits)
    const clampedX = Math.max(dropDims.marginX, Math.min(YARD_W - dropDims.marginX, dropX))
    const eff = effectiveTraits(card.traits)

    if (card.kind === 'cat') {
      const rank = card.rank ?? 0
      this.spawnCat(rank, clampedX, dropDims.spawnY, [...card.traits])
      sfx.drop()

      // Pack trait (ねこじゃらし): auto-drop another cat from draw pile
      if (eff.has('pack')) {
        const extraIdx = this.drawPile.findIndex((c) => c.kind === 'cat')
        if (extraIdx !== -1) {
          const [extra] = this.drawPile.splice(extraIdx, 1)
          const extraDims = computeCatDimensions(extra.rank ?? 0, extra.traits)
          const offset = (Math.random() - 0.5) * 44
          const extraX = Math.max(
            extraDims.marginX,
            Math.min(YARD_W - extraDims.marginX, clampedX + offset)
          )
          this.spawnCat(
            extra.rank ?? 0,
            extraX,
            Math.max(16, extraDims.spawnY - 12),
            [...extra.traits]
          )
          if (!extra.traits.includes('fostered')) {
            this.discardPile.push(extra)
          }
          this.spawnPopup(clampedX, 46, '🪶 連打!', '#ff6b57', 0.95)
        }
      }

      if (!card.traits.includes('fostered')) {
        this.discardPile.push(card)
      } else {
        this.spawnPopup(clampedX, 56, '⏳ あずかり完了', '#888', 0.85)
      }
    } else if (card.kind === 'hairball') {
      this.spawnHairball(clampedX, dropDims.spawnY)
      sfx.bonk()
      this.discardPile.push(card)
    } else if (card.kind === 'trainer') {
      this.discardPile.push(card)
      this.executeTrainer(card.trainerId ?? 'shop')
    }

    // If hand is now empty, end hand & draw next
    if (this.hand.length === 0) {
      this.finishHand()
    }

    this.onUiChange()
    return true
  }

  private executeTrainer(trainerId: TrainerId): void {
    if (trainerId === 'shop') {
      if (this.hasTag('coin_bell')) {
        this.money += 4
        this.spawnPopup(YARD_W / 2, 120, '🔔 +$4', '#f4b41a', 1.2)
      }
      sfx.coin()
      this.openShop()
      return
    }
    if (trainerId === 'catnip') {
      this.wakeAll()
      for (const ent of this.entities.values()) {
        if (ent.kind === 'cat' && !ent.traits.includes('friendly')) {
          ent.traits.push('friendly')
          ent.expression = 'happy'
          ent.exprTimer = 1.4
          this.spawnParticles(ent.body.position.x, ent.body.position.y, 6, '#ff6b9d', 'heart')
        }
      }
      sfx.merge(1.3)
      this.spawnPopup(YARD_W / 2, 140, '🌿 みんな甘えん坊!', '#2fa866', 1.25)
      return
    }
    if (trainerId === 'bell') {
      this.wakeAll()
      for (const ent of this.entities.values()) {
        Matter.Body.setVelocity(ent.body, {
          x: (Math.random() - 0.5) * 9,
          y: -6 - Math.random() * 5,
        })
        ent.squash = 0.25
      }
      this.shakeTime = 0.25
      this.shakePower = 6
      sfx.hiss()
      this.spawnPopup(YARD_W / 2, 140, '🔔 シャッフル!', '#f4b41a', 1.25)
      return
    }
    if (trainerId === 'leash') {
      let smallest: YardEntity | null = null
      for (const ent of this.entities.values()) {
        if (ent.kind !== 'cat') continue
        if (!smallest || ent.rank < smallest.rank) smallest = ent
      }
      if (smallest) {
        const pos = smallest.body.position
        this.spawnParticles(pos.x, pos.y, 10, '#4ea8de', 'star')
        this.spawnPopup(pos.x, pos.y - 16, '🧶 だっこ!', '#4ea8de', 1.1)
        const rescued: Card = {
          uid: nextUid('c'),
          kind: 'cat',
          rank: smallest.rank,
          traits: Array.from(new Set([...smallest.traits, 'fostered'])),
        }
        Matter.Composite.remove(this.matterEngine.world, smallest.body)
        this.entities.delete(smallest.body.id)
        this.wakeAll()
        if (this.hand.length < MAX_HAND_SIZE) {
          this.hand.push(rescued)
        } else {
          this.discardPile.push(rescued)
        }
        sfx.merge(1.5)
      }
    }
  }

  private finishHand(): void {
    this.totalHands += 1
    this.handsLeft -= 1

    // Decrement crated counter on yard cats
    let uncrated = false
    for (const ent of this.entities.values()) {
      if (ent.cratedHands > 0) {
        ent.cratedHands -= 1
        if (ent.cratedHands === 0) {
          ent.traits = ent.traits.filter((t) => t !== 'crated')
          this.spawnParticles(ent.body.position.x, ent.body.position.y, 8, '#ffd166', 'star')
          uncrated = true
        }
      }
    }
    if (uncrated) this.wakeAll()

    this.drawHand(BASE_HAND_SIZE)

    if (this.handsLeft <= 0 && this.fish < this.fishGoal) {
      this.handsLeft = HANDS_PER_GOAL
      if (this.modal.type === 'none') {
        this.openDiscipline()
      }
    }
  }

  private createPolygonCompoundBody(
    spec: (typeof SPRITE_COLLIDERS)[string],
    drawW: number,
    drawH: number,
    safeX: number,
    safeY: number,
    baseOpts: Matter.IChamferableBodyDefinition
  ): { body: Matter.Body; comOffsetX: number; comOffsetY: number } {
    const parts: Matter.Body[] = []
    for (const poly of spec.polys) {
      const pts = poly.map(([nx, ny]) => ({ x: nx * drawW, y: ny * drawH }))
      Matter.Vertices.clockwiseSort(pts)
      const c = Matter.Vertices.centre(pts)
      const part = Matter.Body.create({
        position: { x: c.x, y: c.y },
        vertices: pts,
        restitution: baseOpts.restitution,
        friction: baseOpts.friction,
        frictionStatic: baseOpts.frictionStatic,
        frictionAir: baseOpts.frictionAir,
        density: baseOpts.density,
        slop: baseOpts.slop,
        sleepThreshold: 45,
        label: baseOpts.label,
      })
      if (part.area > 0.5) {
        parts.push(part)
      }
    }
    if (parts.length === 0) {
      parts.push(
        Matter.Bodies.rectangle(0, 0, Math.max(8, drawW * 0.8), Math.max(8, drawH * 0.8), baseOpts)
      )
    }

    let comOffsetX = 0
    let comOffsetY = 0
    let body: Matter.Body
    if (parts.length === 1) {
      body = parts[0]
      comOffsetX = body.position.x
      comOffsetY = body.position.y
      Matter.Body.setPosition(body, { x: safeX, y: safeY })
    } else {
      body = Matter.Body.create({
        parts,
        restitution: baseOpts.restitution,
        friction: baseOpts.friction,
        frictionStatic: baseOpts.frictionStatic,
        frictionAir: baseOpts.frictionAir,
        slop: baseOpts.slop,
        sleepThreshold: 45,
        label: baseOpts.label,
      })
      comOffsetX = body.position.x
      comOffsetY = body.position.y
      Matter.Body.setPosition(body, { x: safeX, y: safeY })
    }
    body.sleepThreshold = 45

    // Post-spawn exact bounds nudge so no vertex starts embedded in a wall or floor
    let shiftX = 0
    let shiftY = 0
    if (body.bounds.min.x < 2) shiftX = 2 - body.bounds.min.x
    else if (body.bounds.max.x > YARD_W - 2) shiftX = YARD_W - 2 - body.bounds.max.x
    if (body.bounds.max.y > YARD_H - 2) shiftY = YARD_H - 2 - body.bounds.max.y
    if (shiftX !== 0 || shiftY !== 0) {
      Matter.Body.translate(body, { x: shiftX, y: shiftY })
    }

    return { body, comOffsetX, comOffsetY }
  }

  public spawnCat(rank: number, x: number, y: number, traits: TraitId[]): YardEntity {
    const safeRank = Math.max(0, Math.min(CAT_BREEDS.length - 1, rank))
    const eff = effectiveTraits(traits)

    const { spec, target, drawW, drawH, marginX } = computeCatDimensions(safeRank, traits)
    const radius = target * 0.45
    const safeX = Math.max(marginX, Math.min(YARD_W - marginX, x))
    const safeY = Math.min(YARD_H - drawH * 0.48 - 4, y)

    const isSleepy = eff.has('sleepy')
    const baseOpts: Matter.IChamferableBodyDefinition = {
      restitution: isSleepy ? 0.04 : 0.14,
      friction: isSleepy ? 0.92 : 0.55,
      frictionStatic: isSleepy ? 1.2 : 0.9,
      frictionAir: isSleepy ? 0.055 : 0.018,
      density: isSleepy ? 0.005 : 0.002,
      slop: 0.02,
      label: `cat_${safeRank}`,
    }

    const { body, comOffsetX, comOffsetY } = this.createPolygonCompoundBody(
      spec,
      drawW,
      drawH,
      safeX,
      safeY,
      baseOpts
    )

    Matter.Composite.add(this.matterEngine.world, body)

    const ent: YardEntity = {
      id: nextUid('e'),
      body,
      kind: 'cat',
      rank: safeRank,
      traits,
      cratedHands: eff.has('crated') ? 2 : 0,
      radius,
      drawW,
      drawH,
      rx: drawW / 2,
      ry: drawH / 2,
      comOffsetX,
      comOffsetY,
      age: 0,
      barked: false,
      squash: 0.28,
      blinkPhase: Math.random() * Math.PI * 2,
      expression: isSleepy ? 'sleepy' : 'normal',
      exprTimer: 0,
    }
    this.entities.set(body.id, ent)

    if (safeRank > this.highestRank) {
      this.highestRank = safeRank
    }

    // Victory check on King (rank 12)
    if (safeRank === CAT_BREEDS.length - 1 && !this.endless && this.modal.type === 'none') {
      sfx.fanfare()
      this.spawnParticles(body.position.x, body.position.y, 28, '#ffd166', 'star')
      this.spawnPopup(body.position.x, body.position.y - 30, 'おおねこ様 降臨!!', '#eb4d3d', 1.45)
      this.modal = { type: 'victory' }
      this.onUiChange()
    }

    return ent
  }

  public spawnHairball(x: number, y: number): YardEntity {
    const { spec, target, drawW, drawH, marginX } = computeCatDimensions(-1, [])
    const radius = target * 0.45
    const safeX = Math.max(marginX, Math.min(YARD_W - marginX, x))
    const safeY = Math.min(YARD_H - drawH * 0.48 - 4, y)
    const baseOpts: Matter.IChamferableBodyDefinition = {
      restitution: 0.12,
      friction: 0.65,
      frictionStatic: 0.9,
      frictionAir: 0.018,
      density: 0.003,
      slop: 0.02,
      label: 'hairball',
    }
    const { body, comOffsetX, comOffsetY } = this.createPolygonCompoundBody(
      spec,
      drawW,
      drawH,
      safeX,
      safeY,
      baseOpts
    )
    Matter.Composite.add(this.matterEngine.world, body)

    const ent: YardEntity = {
      id: nextUid('h'),
      body,
      kind: 'hairball',
      rank: -1,
      traits: [],
      cratedHands: 0,
      radius,
      drawW,
      drawH,
      rx: drawW / 2,
      ry: drawH / 2,
      comOffsetX,
      comOffsetY,
      age: 0,
      barked: true,
      squash: 0.2,
      blinkPhase: 0,
      expression: 'normal',
      exprTimer: 0,
    }
    this.entities.set(body.id, ent)
    return ent
  }

  private triggerBarky(source: YardEntity): void {
    this.wakeAll()
    const pos = source.body.position
    const blastRadius = source.radius * 4.2 + 55
    for (const other of this.entities.values()) {
      if (other.body.id === source.body.id) continue
      const dx = other.body.position.x - pos.x
      const dy = other.body.position.y - pos.y
      const dist = Math.hypot(dx, dy)
      if (dist > 1 && dist < blastRadius) {
        const force = (1 - dist / blastRadius) * 0.095 * other.body.mass
        Matter.Body.applyForce(other.body, other.body.position, {
          x: (dx / dist) * force,
          y: (dy / dist) * force - 0.03 * other.body.mass,
        })
        other.expression = 'surprised'
        other.exprTimer = 0.6
      }
    }
    this.spawnParticles(pos.x, pos.y, 1, '#ff6b57', 'ring')
    this.spawnPopup(pos.x, pos.y - source.radius, 'シャーッ!', '#ff6b57', 1.0)
    sfx.hiss()
  }

  private canMerge(a: YardEntity, b: YardEntity): boolean {
    if (a.body.id === b.body.id) return false

    const aEff = effectiveTraits(a.traits)
    const bEff = effectiveTraits(b.traits)

    // Hairball + Squint tag (毛玉とランク2が合体)
    if (a.kind === 'hairball' || b.kind === 'hairball') {
      if (!this.hasTag('squint')) return false
      const aOk = a.kind === 'hairball' || a.rank === 1
      const bOk = b.kind === 'hairball' || b.rank === 1
      return aOk && bOk
    }

    // Crated check
    const aCrated = a.cratedHands > 0
    const bCrated = b.cratedHands > 0
    if (aCrated || bCrated) {
      if (aCrated && bCrated && this.hasTag('box_club')) {
        return true
      }
      return false
    }

    // Same rank
    if (a.rank === b.rank) {
      return a.rank < CAT_BREEDS.length - 1 || this.endless
    }

    // Sleepy Pillow tag: sleepy cat merges with 1 rank lower
    if (this.hasTag('sleepy_pillow')) {
      if (aEff.has('sleepy') && a.rank - b.rank === 1) return true
      if (bEff.has('sleepy') && b.rank - a.rank === 1) return true
    }

    return false
  }

  private processMerges(): void {
    if (this.pendingMerges.length === 0) return
    const pairs = this.pendingMerges
    this.pendingMerges = []

    const consumed = new Set<number>()
    let uiDirty = false

    for (const [idA, idB] of pairs) {
      if (consumed.has(idA) || consumed.has(idB)) continue
      const a = this.entities.get(idA)
      const b = this.entities.get(idB)
      if (!a || !b || !this.canMerge(a, b)) continue

      consumed.add(idA)
      consumed.add(idB)

      const mx = (a.body.position.x + b.body.position.x) / 2
      const my = (a.body.position.y + b.body.position.y) / 2

      const baseRank = Math.max(
        a.kind === 'hairball' ? 1 : a.rank,
        b.kind === 'hairball' ? 1 : b.rank
      )
      const nextRank = Math.min(CAT_BREEDS.length - 1, baseRank + 1)

      const aEff = effectiveTraits(a.traits)
      const bEff = effectiveTraits(b.traits)

      // Money gain: $1 + $2 per Show Cat + Cat Tax tag
      let moneyGain = 1
      if (aEff.has('show')) moneyGain += 2
      if (bEff.has('show')) moneyGain += 2
      if (this.hasTag('cat_tax')) moneyGain += 1
      this.money += moneyGain

      // Fish gain
      const fishA = a.kind === 'cat' ? CAT_BREEDS[a.rank].fish : 20
      const fishB = b.kind === 'cat' ? CAT_BREEDS[b.rank].fish : 20
      let fishGain = fishA + fishB
      if (aEff.has('extragood') || bEff.has('extragood')) fishGain *= 2
      if (this.hasTag('fish_feast')) fishGain = Math.round(fishGain * 1.5)
      if (this.hasTag('aces_high') && a.rank === 0 && b.rank === 0) fishGain *= 5
      this.fish += fishGain

      // Digs trait (けりけり): draw card(s)
      const digCount = (aEff.has('digs') ? 1 : 0) + (bEff.has('digs') ? 1 : 0)
      if (digCount > 0) {
        const perDig = this.hasTag('dig_deep') ? 2 : 1
        let drawn = 0
        for (let i = 0; i < digCount * perDig; i++) {
          if (this.drawOne()) drawn += 1
        }
        if (drawn > 0) {
          this.spawnPopup(mx, my - 38, `🐾 +${drawn}枚`, '#4ea8de', 0.95)
        }
      }

      // Inherited traits (default: cleared, except persistence tags)
      const nextTraits: TraitId[] = []
      if (this.hasTag('friendly_persist') && (aEff.has('friendly') || bEff.has('friendly'))) {
        nextTraits.push('friendly')
      }

      // Remove old bodies & wake supported pile
      Matter.Composite.remove(this.matterEngine.world, a.body)
      Matter.Composite.remove(this.matterEngine.world, b.body)
      this.entities.delete(idA)
      this.entities.delete(idB)
      this.wakeAll()

      // Spawn merged cat (or mega bonus if endless K+K)
      const isDoubleKing = a.rank === CAT_BREEDS.length - 1 && b.rank === CAT_BREEDS.length - 1
      if (isDoubleKing) {
        this.fish += 2000
        this.money += 15
        this.spawnParticles(mx, my, 32, '#ffd166', 'star')
        this.spawnPopup(mx, my, '🌈 SUPER KING! +2000🐟', '#ff6b57', 1.4)
        sfx.fanfare()
      } else {
        const nextDims = computeCatDimensions(nextRank, nextTraits)
        const safeMx = Math.max(nextDims.marginX, Math.min(YARD_W - nextDims.marginX, mx))
        const safeMy = Math.max(
          nextDims.spawnY,
          Math.min(YARD_H - nextDims.drawH * 0.48 - 4, my)
        )
        const created = this.spawnCat(nextRank, safeMx, safeMy, nextTraits)
        created.squash = 0.36
        created.expression = 'happy'
        created.exprTimer = 0.9
        const breed = CAT_BREEDS[nextRank]
        sfx.merge(breed.pitch)
        this.spawnParticles(safeMx, safeMy, 10 + nextRank, '#ffd166', 'star')
        this.spawnParticles(safeMx, safeMy, 1, '#eb4d3d', 'ring')
        const sfxWords = ['ぽふっ!', 'にゃん!', 'むぎゅ!', 'ぽんっ!', 'どーん!']
        const word = sfxWords[nextRank % sfxWords.length]
        this.spawnPopup(safeMx, safeMy - 26, word, '#eb4d3d', 1.1 + nextRank * 0.03)
        this.spawnPopup(safeMx, safeMy - 6, `+${fishGain}  +$${moneyGain}`, '#1e2e52', 0.95)
      }

      this.totalMerges += 1
      this.hitstopTimer = 0.038
      this.shakeTime = 0.11
      this.shakePower = Math.min(5, 1.5 + nextRank * 0.3)
      uiDirty = true

      // Check Fish Goal
      while (this.fish >= this.fishGoal) {
        this.goalStage += 1
        this.fishGoal += 300
        this.handsLeft = HANDS_PER_GOAL
        this.pendingWashCount += 1
      }
    }

    if (this.pendingWashCount > 0 && this.modal.type === 'none') {
      this.pendingWashCount -= 1
      this.openWash()
      uiDirty = true
    }

    if (uiDirty) this.onUiChange()
  }

  public step(dt: number): void {
    const clampedDt = Math.min(dt, 0.05)
    this.time += clampedDt

    // Update particles & popups even during modal
    this.updateEffects(clampedDt)

    if (this.modal.type !== 'none') return
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - clampedDt)
      return
    }

    for (const a of this.entities.values()) {
      a.age += clampedDt
      if (a.squash > 0) a.squash = Math.max(0, a.squash - clampedDt)
      if (a.exprTimer > 0) {
        a.exprTimer -= clampedDt
        if (a.exprTimer <= 0) {
          a.expression = effectiveTraits(a.traits).has('sleepy') ? 'sleepy' : 'normal'
        }
      }
    }

    this.physicsAcc = Math.min(this.physicsAcc + clampedDt, 0.05)
    while (this.physicsAcc + 1e-9 >= FIXED_STEP) {
      const list = Array.from(this.entities.values())

      for (let i = 0; i < list.length; i++) {
        const a = list[i]
        if (a.kind !== 'cat') continue
        const eff = effectiveTraits(a.traits)
        const isFriendly = eff.has('friendly')
        const isTimid = eff.has('timid')
        if (isFriendly && isTimid) continue

        if (isFriendly || isTimid) {
          let nearest: YardEntity | null = null
          let bestDist = 180
          for (let j = 0; j < list.length; j++) {
            if (i === j) continue
            const b = list[j]
            if (b.kind !== 'cat' || b.rank !== a.rank) continue
            const d = Math.hypot(
              b.body.position.x - a.body.position.x,
              b.body.position.y - a.body.position.y
            )
            if (d < bestDist && d > 2) {
              bestDist = d
              nearest = b
            }
          }
          if (nearest) {
            Matter.Sleeping.set(a.body, false)
            Matter.Sleeping.set(nearest.body, false)
            const dx = nearest.body.position.x - a.body.position.x
            const dy = nearest.body.position.y - a.body.position.y
            const dir = isFriendly ? 1 : -1
            const strength = (isFriendly ? 0.002 : 0.0018) * a.body.mass
            Matter.Body.applyForce(a.body, a.body.position, {
              x: (dx / bestDist) * strength * dir,
              y: (dy / bestDist) * strength * dir - (isFriendly ? 0.0005 * a.body.mass : 0),
            })
            if (isFriendly && Math.random() < 0.02) {
              this.spawnParticles(a.body.position.x, a.body.position.y - a.radius * 0.5, 1, '#ff6b9d', 'heart')
            }
          }
        }
      }

      Matter.Engine.update(this.matterEngine, FIXED_STEP * 1000)
      this.processMerges()

      // Laika tag (とびだせ昇格): flew off top of screen -> promote!
      if (this.hasTag('laika')) {
        for (const a of Array.from(this.entities.values())) {
          if (a.kind !== 'cat' || a.age <= 0.6 || a.body.position.y >= -45) continue
          const promoSteps = this.hasTag('ceo') ? 2 : 1
          const newRank = Math.min(CAT_BREEDS.length - 1, a.rank + promoSteps)
          const traits = [...a.traits]
          const promoDims = computeCatDimensions(newRank, traits)
          const px = Math.max(promoDims.marginX, Math.min(YARD_W - promoDims.marginX, a.body.position.x))
          Matter.Composite.remove(this.matterEngine.world, a.body)
          this.entities.delete(a.body.id)
          this.spawnCat(newRank, px, promoDims.spawnY, traits)
          this.spawnPopup(px, 50, `🚀 昇格!`, '#ff6b57', 1.2)
          sfx.merge(1.2)
        }
      }

      this.physicsAcc = Math.max(0, this.physicsAcc - FIXED_STEP)
    }

    // Check overflow above DANGER_Y using exact compound bounds
    let overflowing = false
    for (const ent of this.entities.values()) {
      if (ent.age < 1.2) continue
      if (ent.body.bounds.min.y < DANGER_Y) {
        overflowing = true
        break
      }
    }

    const prevInt = Math.floor(this.overflowTimer * 4)
    if (overflowing) {
      this.overflowTimer += clampedDt
      if (this.overflowTimer >= OVERFLOW_LIMIT) {
        this.overflowTimer = OVERFLOW_LIMIT
        this.modal = { type: 'gameover' }
        sfx.bonk()
        this.onUiChange()
        return
      }
    } else if (this.overflowTimer > 0) {
      this.overflowTimer = Math.max(0, this.overflowTimer - clampedDt * 2.2)
    }

    if (Math.floor(this.overflowTimer * 4) !== prevInt) {
      this.onUiChange()
    }
  }

  private updateEffects(dt: number): void {
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt)

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]
      p.life -= dt
      if (p.life <= 0) {
        this.particles.splice(i, 1)
        continue
      }
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.kind !== 'ring') {
        p.vy += 220 * dt
      }
      p.rot += dt * 4
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const f = this.popups[i]
      f.life -= dt
      if (f.life <= 0) {
        this.popups.splice(i, 1)
        continue
      }
      f.y += f.vy * dt
      f.vy *= 0.94
    }
  }

  public spawnParticles(
    x: number,
    y: number,
    count: number,
    color: string,
    kind: Particle['kind']
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = kind === 'ring' ? 0 : 60 + Math.random() * 140
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (kind === 'heart' ? 70 : 40),
        life: kind === 'ring' ? 0.35 : 0.45 + Math.random() * 0.35,
        maxLife: kind === 'ring' ? 0.35 : 0.75,
        size: kind === 'ring' ? 14 : 5 + Math.random() * 6,
        color,
        kind,
        rot: Math.random() * Math.PI * 2,
      })
    }
  }

  public spawnPopup(x: number, y: number, text: string, color: string, scale = 1): void {
    this.popups.push({
      x: Math.max(54, Math.min(YARD_W - 54, x)),
      y: Math.max(36, y),
      vy: -55,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
      scale,
    })
  }

  // --- SHOP ---
  public openShop(): void {
    this.modal = { type: 'shop', offer: this.generateShopOffer(2) }
    this.onUiChange()
  }

  private generateShopOffer(rerollCost: number): ShopOffer {
    const maxShopRank = Math.min(6, Math.max(3, this.highestRank + 1))
    const cats = Array.from({ length: 3 }, () => {
      const rank = Math.floor(Math.random() * (maxShopRank + 1))
      const traits: TraitId[] = []
      if (Math.random() < 0.75) {
        traits.push(GOOD_TRAITS[Math.floor(Math.random() * GOOD_TRAITS.length)])
      }
      if (Math.random() < 0.22) {
        traits.push(BAD_TRAITS[Math.floor(Math.random() * BAD_TRAITS.length)])
      }
      const price = Math.max(2, 2 + rank + traits.filter((t) => GOOD_TRAITS.includes(t)).length * 2 - traits.filter((t) => BAD_TRAITS.includes(t)).length)
      return {
        card: { uid: nextUid('c'), kind: 'cat' as const, rank, traits },
        price,
        sold: false,
      }
    })

    const availableTags = shuffle(ALL_TAG_IDS.filter((id) => !this.tags.includes(id)))
    const tags = availableTags.slice(0, 3).map((tagId) => ({
      tagId,
      price: TAGS[tagId].cost,
      sold: false,
    }))

    const trainerPool: TrainerId[] = ['catnip', 'bell', 'leash']
    const trainerId = trainerPool[Math.floor(Math.random() * trainerPool.length)]

    return {
      cats,
      tags,
      trainer: { trainerId, price: TRAINERS[trainerId].cost, sold: false },
      rerollCost,
    }
  }

  public buyShopCat(index: number): boolean {
    if (this.modal.type !== 'shop') return false
    const item = this.modal.offer.cats[index]
    if (!item || item.sold || this.money < item.price) return false
    this.money -= item.price
    item.sold = true
    this.discardPile.push(item.card)
    sfx.coin()
    this.onUiChange()
    return true
  }

  public buyShopTag(index: number): boolean {
    if (this.modal.type !== 'shop') return false
    const item = this.modal.offer.tags[index]
    if (!item || item.sold || this.money < item.price || this.tags.length >= MAX_TAGS) return false
    this.money -= item.price
    item.sold = true
    this.tags.push(item.tagId)
    this.updateGravity()
    sfx.coin()
    this.onUiChange()
    return true
  }

  public buyShopTrainer(): boolean {
    if (this.modal.type !== 'shop') return false
    const item = this.modal.offer.trainer
    if (item.sold || this.money < item.price) return false
    this.money -= item.price
    item.sold = true
    this.discardPile.push({
      uid: nextUid('t'),
      kind: 'trainer',
      trainerId: item.trainerId,
      traits: [],
    })
    sfx.coin()
    this.onUiChange()
    return true
  }

  public rerollShop(): boolean {
    if (this.modal.type !== 'shop') return false
    const cost = this.modal.offer.rerollCost
    if (this.money < cost) return false
    this.money -= cost
    this.modal = { type: 'shop', offer: this.generateShopOffer(cost + 2) }
    sfx.drop()
    this.onUiChange()
    return true
  }

  public sellTag(tagId: TagId): boolean {
    const idx = this.tags.indexOf(tagId)
    if (idx === -1) return false
    this.tags.splice(idx, 1)
    const refund = Math.max(2, Math.floor(TAGS[tagId].cost / 2))
    this.money += refund
    this.updateGravity()
    sfx.coin()
    this.onUiChange()
    return true
  }

  public closeModal(): void {
    this.modal = { type: 'none' }
    if (this.pendingWashCount > 0) {
      this.pendingWashCount -= 1
      this.openWash()
    }
    this.onUiChange()
  }

  // --- CAT SALON (Dog Wash) ---
  public openWash(): void {
    const allCats = this.getAllDeckCards().filter((c) => c.kind === 'cat')
    const targets = shuffle(allCats).slice(0, 3)
    const traitChoices = shuffle(GOOD_TRAITS).slice(0, 2)
    sfx.fanfare()
    this.modal = { type: 'wash', offer: { targets, traitChoices } }
    this.onUiChange()
  }

  public applyWash(action: { kind: 'trait'; trait: TraitId } | { kind: 'ribbon' } | { kind: 'scissors' } | { kind: 'soap' }): void {
    if (this.modal.type !== 'wash') return
    const targets = this.modal.offer.targets

    if (action.kind === 'trait') {
      for (const c of targets) {
        if (!c.traits.includes(action.trait)) c.traits.push(action.trait)
      }
    } else if (action.kind === 'ribbon') {
      for (const c of targets) {
        c.rank = Math.min(CAT_BREEDS.length - 2, (c.rank ?? 0) + 1)
      }
    } else if (action.kind === 'soap') {
      for (const c of targets) {
        c.traits = c.traits.filter((t) => !BAD_TRAITS.includes(t))
      }
    } else if (action.kind === 'scissors') {
      const ids = new Set(targets.map((c) => c.uid))
      const totalCats = this.getAllDeckCards().filter((c) => c.kind === 'cat').length
      if (totalCats > targets.length) {
        this.hand = this.hand.filter((c) => !ids.has(c.uid))
        this.drawPile = this.drawPile.filter((c) => !ids.has(c.uid))
        this.discardPile = this.discardPile.filter((c) => !ids.has(c.uid))
        if (this.hand.length === 0) this.drawHand(BASE_HAND_SIZE)
      }
    }

    sfx.coin()
    this.closeModal()
  }

  // --- DISCIPLINE (Penalty) ---
  private openDiscipline(): void {
    const picked = shuffle(ALL_DISCIPLINE_IDS)
    sfx.bonk()
    this.modal = { type: 'discipline', choices: [picked[0], picked[1]] }
    this.onUiChange()
  }

  public applyDiscipline(id: DisciplineId): void {
    if (this.modal.type !== 'discipline') return

    if (id === 'hairball_drop') {
      this.spawnHairball(YARD_W * 0.35, 36)
      this.spawnHairball(YARD_W * 0.65, 22)
    } else if (id === 'hairball_card') {
      this.discardPile.push({ uid: nextUid('hb'), kind: 'hairball', traits: [] })
    } else if (id === 'crate_yard') {
      const cats = shuffle(Array.from(this.entities.values()).filter((e) => e.kind === 'cat'))
      for (const e of cats.slice(0, 2)) {
        if (!e.traits.includes('crated')) e.traits.push('crated')
        e.cratedHands = 2
      }
    } else {
      const traitMap: Record<string, TraitId> = {
        sleepy_deck: 'sleepy',
        royal_deck: 'royal',
        fleas_deck: 'fleas',
      }
      const trait = traitMap[id]
      if (trait) {
        const cats = shuffle(this.getAllDeckCards().filter((c) => c.kind === 'cat'))
        for (const c of cats.slice(0, 2)) {
          if (!c.traits.includes(trait)) c.traits.push(trait)
        }
      }
    }

    sfx.bonk()
    this.closeModal()
  }

  public continueEndless(): void {
    this.endless = true
    this.modal = { type: 'none' }
    this.onUiChange()
  }

  public snapshot(): GameSnapshot {
    return {
      money: this.money,
      fish: this.fish,
      fishGoal: this.fishGoal,
      goalStage: this.goalStage,
      handsLeft: this.handsLeft,
      totalHands: this.totalHands,
      totalMerges: this.totalMerges,
      highestRank: this.highestRank,
      endless: this.endless,
      overflowTimer: this.overflowTimer,
      hand: this.hand,
      drawCount: this.drawPile.length,
      discardCount: this.discardPile.length,
      deckSize: this.hand.length + this.drawPile.length + this.discardPile.length,
      tags: [...this.tags],
      modal: this.modal,
      yardCount: this.entities.size,
    }
  }
}
