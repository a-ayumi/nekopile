import { CAT_BREEDS, type TraitId } from '../data/cats'
import type { Palette } from '../data/palettes'
import {
  DANGER_Y,
  OVERFLOW_LIMIT,
  YARD_H,
  YARD_W,
  effectiveTraits,
  type NekopileEngine,
  type YardEntity,
} from './engine'

export interface DragPreview {
  active: boolean
  x: number
  rank: number // -1 for hairball, -2 for trainer
  traits: TraitId[]
  icon?: string
}

// Deterministic pseudo-random for cartoon "boiling line" jitter (6fps)
function boil(seed: number, frame: number, amp = 0.85): number {
  const s = Math.sin(seed * 12.9898 + frame * 78.233) * 43758.5453
  return ((s - Math.floor(s)) * 2 - 1) * amp
}

function drawWobblyCircle(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  seed: number,
  frame: number,
  fluffy = false
): void {
  const segs = fluffy ? 18 : 16
  ctx.beginPath()
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2
    const bump = fluffy ? 1 + 0.085 * Math.sin(a * 9) : 1
    const jx = boil(seed + i * 3.1, frame, 0.9)
    const jy = boil(seed + i * 5.7, frame, 0.9)
    const x = Math.cos(a) * rx * bump + jx
    const y = Math.sin(a) * ry * bump + jy
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

function drawWobblyCapsule(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  seed: number,
  frame: number
): void {
  const r = Math.min(rx, ry)
  const straight = Math.max(2, rx - r)
  const steps = 10
  ctx.beginPath()
  // Right semicircle
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI / 2 + (i / steps) * Math.PI
    const x = straight + Math.cos(a) * r + boil(seed + i, frame, 0.7)
    const y = Math.sin(a) * ry + boil(seed + i + 20, frame, 0.7)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  // Left semicircle
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI / 2 + (i / steps) * Math.PI
    const x = -straight + Math.cos(a) * r + boil(seed + i + 40, frame, 0.7)
    const y = Math.sin(a) * ry + boil(seed + i + 60, frame, 0.7)
    ctx.lineTo(x, y)
  }
  ctx.closePath()
}

export function drawCatGraphic(
  ctx: CanvasRenderingContext2D,
  rank: number,
  rx: number,
  ry: number,
  traits: TraitId[],
  palette: Palette,
  frame: number,
  opts: {
    seed?: number
    expression?: 'normal' | 'happy' | 'surprised' | 'sleepy'
    blink?: boolean
    cratedHands?: number
    showRank?: boolean
  } = {}
): void {
  const breed = CAT_BREEDS[Math.max(0, Math.min(CAT_BREEDS.length - 1, rank))]
  const eff = effectiveTraits(traits)
  const bodyColor = palette.catColors[rank] ?? '#ffe5b4'
  const ink = palette.id === 'midnight' ? '#191326' : palette.ink
  const seed = opts.seed ?? rank * 17 + 3
  const expr = opts.expression ?? (eff.has('sleepy') ? 'sleepy' : 'normal')

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // God cat rainbow aura
  if (breed.pattern === 'god') {
    const pulse = 1 + Math.sin(frame * 0.4) * 0.05
    ctx.save()
    ctx.strokeStyle = palette.gold
    ctx.lineWidth = 3.5
    ctx.setLineDash([6, 5])
    ctx.beginPath()
    ctx.arc(0, 0, Math.max(rx, ry) * 1.12 * pulse, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  // Ears (behind body outline for crisp cartoon look)
  const earSpan = breed.shape === 'capsule' ? rx * 0.45 : rx * 0.62
  const earY = -ry * 0.72
  const earH = ry * 0.46
  const isFold = breed.pattern === 'fold'

  for (const side of [-1, 1]) {
    ctx.beginPath()
    if (isFold) {
      // Cute folded ears
      ctx.moveTo(side * earSpan * 0.55, earY + ry * 0.05)
      ctx.quadraticCurveTo(side * (earSpan + rx * 0.25), earY - earH * 0.35, side * (earSpan + rx * 0.16), earY + earH * 0.45)
      ctx.lineTo(side * earSpan * 0.88, earY + earH * 0.35)
    } else {
      const tipX = side * (earSpan + rx * 0.12) + boil(seed + side * 7, frame, 0.7)
      const tipY = earY - earH + boil(seed + side * 11, frame, 0.7)
      ctx.moveTo(side * earSpan * 0.38, earY + ry * 0.1)
      ctx.lineTo(tipX, tipY)
      ctx.lineTo(side * (earSpan + rx * 0.22), earY + ry * 0.32)
    }
    ctx.closePath()
    ctx.fillStyle = breed.pattern === 'siamese' ? '#5c4033' : breed.pattern === 'bicolor' ? '#2c2633' : bodyColor
    ctx.fill()
    ctx.lineWidth = Math.max(2.2, Math.min(3.4, rx * 0.09))
    ctx.strokeStyle = ink
    ctx.stroke()

    // Inner pink ear
    if (!isFold && rx > 14) {
      ctx.beginPath()
      ctx.moveTo(side * earSpan * 0.52, earY + ry * 0.05)
      ctx.lineTo(side * (earSpan + rx * 0.08), earY - earH * 0.58)
      ctx.lineTo(side * (earSpan + rx * 0.13), earY + ry * 0.14)
      ctx.closePath()
      ctx.fillStyle = '#ff9ebb'
      ctx.fill()
    }
  }

  // Body silhouette
  ctx.save()
  if (breed.shape === 'capsule') {
    drawWobblyCapsule(ctx, rx, ry, seed, frame)
  } else {
    drawWobblyCircle(ctx, rx, ry, seed, frame, breed.shape === 'fluffy')
  }
  ctx.fillStyle = bodyColor
  ctx.fill()

  // Clip patterns inside body
  ctx.save()
  ctx.clip()

  // Subtle cartoon bottom shading (cel-shaded feel)
  ctx.fillStyle = 'rgba(0,0,0,0.08)'
  ctx.beginPath()
  ctx.ellipse(0, ry * 0.55, rx * 1.1, ry * 0.65, 0, 0, Math.PI * 2)
  ctx.fill()

  // Fur patterns
  if (breed.pattern === 'bicolor') {
    ctx.fillStyle = '#2d2635'
    ctx.beginPath()
    ctx.ellipse(-rx * 0.55, -ry * 0.65, rx * 0.72, ry * 0.68, -0.25, 0, Math.PI * 2)
    ctx.ellipse(rx * 0.55, -ry * 0.65, rx * 0.72, ry * 0.68, 0.25, 0, Math.PI * 2)
    ctx.fill()
  } else if (breed.pattern === 'tabby' || breed.pattern === 'silver') {
    ctx.strokeStyle = breed.pattern === 'tabby' ? '#d96b27' : '#657a91'
    ctx.lineWidth = Math.max(2, rx * 0.11)
    for (const dx of [-0.22, 0, 0.22]) {
      ctx.beginPath()
      ctx.moveTo(rx * dx, -ry * 0.95)
      ctx.lineTo(rx * dx * 0.75, -ry * 0.48)
      ctx.stroke()
    }
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(side * rx * 0.98, -ry * 0.1)
      ctx.lineTo(side * rx * 0.64, -ry * 0.05)
      ctx.moveTo(side * rx * 0.96, ry * 0.2)
      ctx.lineTo(side * rx * 0.66, ry * 0.22)
      ctx.stroke()
    }
  } else if (breed.pattern === 'calico') {
    ctx.fillStyle = '#ff8c42'
    ctx.beginPath()
    ctx.ellipse(-rx * 0.52, -ry * 0.48, rx * 0.55, ry * 0.45, 0.3, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#362c36'
    ctx.beginPath()
    ctx.ellipse(rx * 0.56, -ry * 0.35, rx * 0.48, ry * 0.4, -0.4, 0, Math.PI * 2)
    ctx.fill()
  } else if (breed.pattern === 'siamese') {
    ctx.fillStyle = '#6b4c3b'
    ctx.beginPath()
    ctx.ellipse(0, ry * 0.02, rx * 0.42, ry * 0.34, 0, 0, Math.PI * 2)
    ctx.fill()
  } else if (breed.pattern === 'boss') {
    // Cool forehead bandage
    ctx.fillStyle = '#fff9eb'
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.8
    ctx.save()
    ctx.translate(rx * 0.22, -ry * 0.45)
    ctx.rotate(0.28)
    ctx.fillRect(-rx * 0.22, -ry * 0.08, rx * 0.44, ry * 0.16)
    ctx.strokeRect(-rx * 0.22, -ry * 0.08, rx * 0.44, ry * 0.16)
    ctx.restore()
  } else if (breed.pattern === 'maneki') {
    // Red collar & gold bell
    ctx.fillStyle = '#e63946'
    ctx.fillRect(-rx, ry * 0.45, rx * 2, ry * 0.22)
    ctx.fillStyle = '#ffd166'
    ctx.strokeStyle = ink
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(0, ry * 0.62, ry * 0.16, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }

  // Cute rosy cheeks
  ctx.fillStyle = eff.has('friendly') ? 'rgba(255, 86, 136, 0.55)' : 'rgba(255, 130, 150, 0.36)'
  const cheekX = Math.min(rx * 0.46, ry * 0.56)
  ctx.beginPath()
  ctx.ellipse(-cheekX, ry * 0.12, ry * 0.15, ry * 0.09, 0, 0, Math.PI * 2)
  ctx.ellipse(cheekX, ry * 0.12, ry * 0.15, ry * 0.09, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore() // end clip

  // Bold hand-drawn outline around body silhouette
  if (breed.shape === 'capsule') {
    drawWobblyCapsule(ctx, rx, ry, seed, frame)
  } else {
    drawWobblyCircle(ctx, rx, ry, seed, frame, breed.shape === 'fluffy')
  }
  ctx.lineWidth = Math.max(2.4, Math.min(3.8, rx * 0.095))
  ctx.strokeStyle = ink
  ctx.stroke()
  ctx.restore()

  // Crown for Queen / King
  if (breed.pattern === 'king' || breed.pattern === 'god') {
    ctx.save()
    const cw = rx * 0.5
    const ch = ry * 0.32
    ctx.translate(0, -ry * 0.88)
    ctx.beginPath()
    ctx.moveTo(-cw * 0.5, 0)
    ctx.lineTo(-cw * 0.6, -ch)
    ctx.lineTo(-cw * 0.18, -ch * 0.45)
    ctx.lineTo(0, -ch * 1.15)
    ctx.lineTo(cw * 0.18, -ch * 0.45)
    ctx.lineTo(cw * 0.6, -ch)
    ctx.lineTo(cw * 0.5, 0)
    ctx.closePath()
    ctx.fillStyle = '#ffd166'
    ctx.fill()
    ctx.lineWidth = 2.4
    ctx.strokeStyle = ink
    ctx.stroke()
    ctx.restore()
  }

  // Face (eyes, nose, mouth, whiskers)
  const eyeSpan = Math.min(rx * 0.34, ry * 0.38)
  const eyeY = -ry * 0.06
  const eyeR = Math.max(2.2, Math.min(5.2, ry * 0.125))

  ctx.strokeStyle = ink
  ctx.fillStyle = breed.pattern === 'siamese' ? '#38a3d1' : ink
  ctx.lineWidth = Math.max(2, ry * 0.075)

  for (const side of [-1, 1]) {
    const ex = side * eyeSpan
    if (expr === 'sleepy' || opts.blink) {
      ctx.beginPath()
      ctx.arc(ex, eyeY + 1, eyeR * 0.9, 0.15 * Math.PI, 0.85 * Math.PI)
      ctx.stroke()
    } else if (expr === 'happy') {
      ctx.beginPath()
      ctx.arc(ex, eyeY + 2, eyeR * 0.95, 1.15 * Math.PI, 1.85 * Math.PI)
      ctx.stroke()
    } else if (expr === 'surprised') {
      ctx.beginPath()
      ctx.arc(ex, eyeY, eyeR * 1.25, 0, Math.PI * 2)
      ctx.fillStyle = '#ffffff'
      ctx.fill()
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(ex, eyeY, eyeR * 0.45, 0, Math.PI * 2)
      ctx.fillStyle = ink
      ctx.fill()
    } else {
      ctx.beginPath()
      ctx.arc(ex, eyeY, eyeR, 0, Math.PI * 2)
      ctx.fill()
      // Catchlight sparkle
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(ex - eyeR * 0.32, eyeY - eyeR * 0.32, eyeR * 0.36, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = breed.pattern === 'siamese' ? '#38a3d1' : ink
    }
  }

  // Little ":3" cat mouth
  const mouthY = ry * 0.11
  const mouthW = Math.max(3, ry * 0.14)
  ctx.strokeStyle = ink
  ctx.lineWidth = Math.max(1.8, ry * 0.065)
  ctx.beginPath()
  ctx.moveTo(-mouthW, mouthY)
  ctx.quadraticCurveTo(-mouthW * 0.5, mouthY + mouthW * 0.7, 0, mouthY + mouthW * 0.12)
  ctx.quadraticCurveTo(mouthW * 0.5, mouthY + mouthW * 0.7, mouthW, mouthY)
  ctx.stroke()

  // Pink triangle nose
  ctx.fillStyle = '#ff758f'
  ctx.beginPath()
  ctx.arc(0, mouthY - mouthW * 0.28, Math.max(1.6, ry * 0.06), 0, Math.PI * 2)
  ctx.fill()

  // Whiskers
  if (rx >= 18) {
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.6
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(side * rx * 0.58, ry * 0.04)
      ctx.lineTo(side * rx * 0.94, ry * 0.0)
      ctx.moveTo(side * rx * 0.58, ry * 0.18)
      ctx.lineTo(side * rx * 0.92, ry * 0.24)
      ctx.stroke()
    }
  }

  // Cardboard box overlay for Crated (ダンボール)
  if ((opts.cratedHands ?? 0) > 0 || (opts.cratedHands === undefined && eff.has('crated'))) {
    ctx.save()
    const bw = rx * 1.72
    const bh = ry * 1.15
    ctx.fillStyle = '#d4a373'
    ctx.strokeStyle = ink
    ctx.lineWidth = 2.6
    ctx.beginPath()
    ctx.roundRect(-bw / 2, ry * 0.02, bw, bh * 0.9, 5)
    ctx.fill()
    ctx.stroke()
    // Tape stripe
    ctx.fillStyle = '#faedcd'
    ctx.fillRect(-bw * 0.12, ry * 0.02, bw * 0.24, bh * 0.4)
    ctx.restore()
  }

  // Fleas visual (buzzing dots)
  if (traits.includes('fleas')) {
    ctx.fillStyle = ink
    for (let i = 0; i < 3; i++) {
      const a = frame * 0.35 + i * 2.1
      const fx = Math.cos(a) * rx * 0.95
      const fy = Math.sin(a * 1.3) * ry * 0.85
      ctx.beginPath()
      ctx.arc(fx, fy, 2.3, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Sleepy Zzz
  if (eff.has('sleepy')) {
    ctx.fillStyle = ink
    ctx.font = `900 ${Math.max(10, Math.round(ry * 0.32))}px sans-serif`
    ctx.textAlign = 'center'
    ctx.fillText('Zzz', rx * 0.65, -ry * 0.55 + Math.sin(frame * 0.3) * 2)
  }

  // Rank badge (small corner sticker on yard cats so rank is always crystal clear)
  if (opts.showRank && rx >= 16) {
    const badgeR = Math.max(8, Math.min(12, ry * 0.28))
    const bx = 0
    const by = ry * 0.62
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = ink
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(bx, by, badgeR, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = ink
    ctx.font = `900 ${Math.round(badgeR * 1.25)}px "Hiragino Maru Gothic ProN", "Nunito", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(breed.label, bx, by + 0.5)
  }

  ctx.restore()
}

function drawHairball(
  ctx: CanvasRenderingContext2D,
  r: number,
  palette: Palette,
  frame: number,
  seed: number
): void {
  const ink = palette.id === 'midnight' ? '#191326' : palette.ink
  ctx.save()
  drawWobblyCircle(ctx, r, r, seed, frame, true)
  ctx.fillStyle = '#8b8378'
  ctx.fill()
  ctx.lineWidth = 2.8
  ctx.strokeStyle = ink
  ctx.stroke()

  // Swirly scribble inside
  ctx.beginPath()
  for (let i = 0; i < 18; i++) {
    const a = i * 0.7
    const rad = (i / 18) * r * 0.62
    const x = Math.cos(a) * rad
    const y = Math.sin(a) * rad
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.lineWidth = 1.8
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'
  ctx.stroke()
  ctx.restore()
}

export function drawCatPortrait(
  canvas: HTMLCanvasElement,
  rank: number,
  traits: TraitId[],
  palette: Palette
): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = canvas.clientWidth || 64
  const h = canvas.clientHeight || 56
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.save()
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, w, h)
  ctx.translate(w / 2, h / 2 + 4)

  if (rank < 0) {
    drawHairball(ctx, Math.min(w, h) * 0.34, palette, 1, 99)
  } else {
    const breed = CAT_BREEDS[rank]
    const baseR = Math.min(w, h) * 0.32
    const rx = breed.aspect > 1 ? Math.min(w * 0.4, baseR * Math.sqrt(breed.aspect)) : baseR
    const ry = breed.aspect > 1 ? baseR / Math.sqrt(breed.aspect) : baseR
    drawCatGraphic(ctx, rank, rx, ry, traits, palette, 1, {
      seed: rank * 13 + 7,
      showRank: false,
    })
  }
  ctx.restore()
}

export class YardRenderer {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('2D context unavailable')
    this.ctx = ctx
  }

  public render(engine: NekopileEngine, palette: Palette, preview: DragPreview): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const cw = Math.round(YARD_W * dpr)
    const ch = Math.round(YARD_H * dpr)
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw
      this.canvas.height = ch
    }

    const ctx = this.ctx
    const frame = Math.floor(engine.time * 6) // 6fps boiling hand-drawn feel

    ctx.save()
    ctx.scale(dpr, dpr)

    // Screen shake
    if (engine.shakeTime > 0) {
      const sx = (Math.random() - 0.5) * engine.shakePower * 2
      const sy = (Math.random() - 0.5) * engine.shakePower * 2
      ctx.translate(sx, sy)
    }

    // Yard inner background
    ctx.fillStyle = palette.yardInner
    ctx.fillRect(0, 0, YARD_W, YARD_H)

    // Subtle polka dot notebook wallpaper inside yard
    ctx.fillStyle = palette.id === 'midnight' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.045)'
    for (let y = 24; y < YARD_H; y += 28) {
      for (let x = 20; x < YARD_W; x += 28) {
        ctx.beginPath()
        ctx.arc(x + ((y / 28) % 2) * 14, y, 2.1, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // Grass / rug trim at bottom
    ctx.fillStyle = palette.yardBg
    ctx.globalAlpha = 0.25
    ctx.fillRect(0, YARD_H - 18, YARD_W, 18)
    ctx.globalAlpha = 1

    // Danger overflow line
    const dangerRatio = engine.overflowTimer / OVERFLOW_LIMIT
    ctx.save()
    ctx.strokeStyle = dangerRatio > 0 ? palette.danger : palette.muted
    ctx.globalAlpha = dangerRatio > 0 ? 0.55 + Math.sin(engine.time * 12) * 0.35 : 0.35
    ctx.lineWidth = dangerRatio > 0 ? 3 : 2
    ctx.setLineDash([8, 7])
    ctx.beginPath()
    ctx.moveTo(10, DANGER_Y)
    ctx.lineTo(YARD_W - 10, DANGER_Y)
    ctx.stroke()
    ctx.restore()

    // Overflow countdown banner inside top of yard
    if (engine.overflowTimer > 0.1) {
      const left = Math.max(0, OVERFLOW_LIMIT - engine.overflowTimer)
      ctx.save()
      ctx.fillStyle = palette.danger
      ctx.strokeStyle = palette.ink
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.roundRect(YARD_W / 2 - 74, 12, 148, 30, 15)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#ffffff'
      ctx.font = '900 14px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(`あふれ注意! ${left.toFixed(1)}s`, YARD_W / 2, 27)
      ctx.restore()
    }

    // Drag drop guide line & preview cat
    if (preview.active) {
      const px = Math.max(28, Math.min(YARD_W - 28, preview.x))
      ctx.save()
      ctx.strokeStyle = palette.accent
      ctx.lineWidth = 2.5
      ctx.setLineDash([6, 6])
      ctx.globalAlpha = 0.7
      ctx.beginPath()
      ctx.moveTo(px, 34)
      ctx.lineTo(px, YARD_H - 6)
      ctx.stroke()
      ctx.restore()

      ctx.save()
      ctx.translate(px, 36)
      ctx.globalAlpha = 0.85
      if (preview.rank >= 0) {
        const breed = CAT_BREEDS[preview.rank]
        const eff = effectiveTraits(preview.traits)
        let sc = 1
        if (eff.has('miniature')) sc *= 0.78
        if (eff.has('royal')) sc *= 1.25
        const r = breed.radius * sc
        const rx = r * (breed.aspect > 1 ? Math.sqrt(breed.aspect) : 1)
        const ry = r / (breed.aspect > 1 ? Math.sqrt(breed.aspect) : 1)
        drawCatGraphic(ctx, preview.rank, rx, ry, preview.traits, palette, frame, {
          showRank: true,
        })
      } else if (preview.rank === -1) {
        drawHairball(ctx, 21, palette, frame, 42)
      } else {
        // Trainer drop indicator
        ctx.fillStyle = palette.accent3
        ctx.strokeStyle = palette.ink
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(0, 0, 22, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        ctx.font = '22px sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(preview.icon ?? '✨', 0, 1)
      }
      ctx.restore()
    }

    // Render all yard entities
    for (const ent of engine.entities.values()) {
      this.renderEntity(ctx, ent, palette, frame, engine.time)
    }

    // Particles
    for (const p of engine.particles) {
      const t = Math.max(0, p.life / p.maxLife)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      ctx.globalAlpha = t
      if (p.kind === 'ring') {
        const rad = p.size + (1 - t) * 58
        ctx.strokeStyle = p.color
        ctx.lineWidth = 4 * t
        ctx.beginPath()
        ctx.arc(0, 0, rad, 0, Math.PI * 2)
        ctx.stroke()
      } else if (p.kind === 'heart') {
        ctx.fillStyle = p.color
        const s = p.size * 0.9
        ctx.beginPath()
        ctx.moveTo(0, s * 0.3)
        ctx.bezierCurveTo(-s, -s * 0.4, -s * 0.5, -s * 1.1, 0, -s * 0.4)
        ctx.bezierCurveTo(s * 0.5, -s * 1.1, s, -s * 0.4, 0, s * 0.3)
        ctx.fill()
      } else {
        ctx.fillStyle = p.color
        ctx.strokeStyle = palette.ink
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
      ctx.restore()
    }

    // Floating popups
    for (const f of engine.popups) {
      const t = Math.max(0, f.life / f.maxLife)
      ctx.save()
      ctx.translate(f.x, f.y)
      ctx.globalAlpha = Math.min(1, t * 1.6)
      ctx.font = `900 ${Math.round(14 * f.scale)}px "Hiragino Maru Gothic ProN", "Nunito", sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineWidth = 4
      ctx.strokeStyle = '#ffffff'
      ctx.strokeText(f.text, 0, 0)
      ctx.fillStyle = f.color
      ctx.fillText(f.text, 0, 0)
      ctx.restore()
    }

    ctx.restore()
  }

  private renderEntity(
    ctx: CanvasRenderingContext2D,
    ent: YardEntity,
    palette: Palette,
    frame: number,
    time: number
  ): void {
    ctx.save()
    ctx.translate(ent.body.position.x, ent.body.position.y)
    ctx.rotate(ent.body.angle)

    // Squash & stretch on landing / merge
    if (ent.squash > 0) {
      const s = Math.sin((ent.squash / 0.36) * Math.PI) * 0.18
      ctx.scale(1 + s, 1 - s)
    }

    const seed = Number(ent.id.split('_')[1] || 1)
    if (ent.kind === 'hairball') {
      drawHairball(ctx, ent.radius, palette, frame, seed)
    } else {
      const blink = Math.sin(time * 1.7 + ent.blinkPhase) > 0.965
      drawCatGraphic(ctx, ent.rank, ent.rx, ent.ry, ent.traits, palette, frame, {
        seed,
        expression: ent.expression,
        blink,
        cratedHands: ent.cratedHands,
        showRank: true,
      })
    }

    ctx.restore()
  }
}
