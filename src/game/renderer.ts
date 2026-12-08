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
  label?: string
}

// Deterministic pseudo-random for cartoon "boiling line" jitter (6fps)
function boil(seed: number, frame: number, amp = 0.9): number {
  const s = Math.sin(seed * 12.9898 + frame * 78.233) * 43758.5453
  return ((s - Math.floor(s)) * 2 - 1) * amp
}

function traceWobblyCircle(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  seed: number,
  frame: number,
  fluffy = false,
  ox = 0,
  oy = 0
): void {
  const segs = fluffy ? 20 : 16
  ctx.beginPath()
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2
    const bump = fluffy ? 1 + 0.095 * Math.sin(a * 10) : 1
    const jx = boil(seed + i * 3.1, frame, 0.85)
    const jy = boil(seed + i * 5.7, frame, 0.85)
    const x = ox + Math.cos(a) * rx * bump + jx
    const y = oy + Math.sin(a) * ry * bump + jy
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

function traceWobblyCapsule(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  seed: number,
  frame: number,
  ox = 0,
  oy = 0
): void {
  const r = Math.min(rx, ry)
  const straight = Math.max(2, rx - r)
  const steps = 10
  ctx.beginPath()
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI / 2 + (i / steps) * Math.PI
    const x = ox + straight + Math.cos(a) * r + boil(seed + i, frame, 0.7)
    const y = oy + Math.sin(a) * ry + boil(seed + i + 20, frame, 0.7)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI / 2 + (i / steps) * Math.PI
    const x = ox - straight + Math.cos(a) * r + boil(seed + i + 40, frame, 0.7)
    const y = oy + Math.sin(a) * ry + boil(seed + i + 60, frame, 0.7)
    ctx.lineTo(x, y)
  }
  ctx.closePath()
}

function traceBody(
  ctx: CanvasRenderingContext2D,
  shape: string,
  rx: number,
  ry: number,
  seed: number,
  frame: number,
  ox = 0,
  oy = 0
): void {
  if (shape === 'capsule') {
    traceWobblyCapsule(ctx, rx, ry, seed, frame, ox, oy)
  } else {
    traceWobblyCircle(ctx, rx, ry, seed, frame, shape === 'fluffy', ox, oy)
  }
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
    wiggle?: number
  } = {}
): void {
  const breed = CAT_BREEDS[Math.max(0, Math.min(CAT_BREEDS.length - 1, rank))]
  const eff = effectiveTraits(traits)
  const col = palette.catColors[rank] ?? palette.catColors[0]
  const ink = palette.id === 'midnight' ? '#191229' : palette.ink
  const seed = opts.seed ?? rank * 17 + 3
  const expr = opts.expression ?? (eff.has('sleepy') ? 'sleepy' : 'normal')
  const lineW = Math.max(2.3, Math.min(3.8, rx * 0.092))
  const wag = Math.sin(frame * 0.55 + seed) * 0.25 + (opts.wiggle ?? 0) * 0.15

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // God cat rainbow dashed halo
  if (breed.pattern === 'god') {
    const pulse = 1 + Math.sin(frame * 0.4) * 0.05
    ctx.save()
    ctx.strokeStyle = palette.gold
    ctx.lineWidth = 3.5
    ctx.setLineDash([7, 5])
    ctx.beginPath()
    ctx.arc(0, 0, Math.max(rx, ry) * 1.14 * pulse, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  // 1. Wiggling cartoon tail (behind body)
  if (rx >= 15) {
    ctx.save()
    const tailDir = seed % 2 === 0 ? 1 : -1
    const tx0 = tailDir * rx * 0.72
    const ty0 = ry * 0.32
    const tx1 = tailDir * (rx * 1.18)
    const ty1 = ry * (0.05 + wag * 0.45)
    const tx2 = tailDir * (rx * 1.08)
    const ty2 = -ry * (0.28 - wag * 0.35)
    // Thick ink stroke then inner fill stroke for hand-drawn tail
    ctx.beginPath()
    ctx.moveTo(tx0, ty0)
    ctx.quadraticCurveTo(tx1, ty1, tx2, ty2)
    ctx.strokeStyle = ink
    ctx.lineWidth = Math.max(7, ry * 0.32)
    ctx.stroke()
    ctx.strokeStyle = breed.pattern === 'siamese' ? col.accent : col.shade
    ctx.lineWidth = Math.max(3.5, ry * 0.17)
    ctx.stroke()
    ctx.restore()
  }

  // 2. Playfully asymmetric hand-drawn ears (Studio Folly goofy charm!)
  const earSpan = breed.shape === 'capsule' ? rx * 0.44 : rx * 0.56
  const earY = -ry * 0.72
  const earH = ry * 0.5
  const isFold = breed.pattern === 'fold'
  const animBeat = Math.floor(frame / 3) % 2 // 2-frame cartoon loop
  const twitch = (seed + animBeat) % 3 === 0 ? 1 : 0

  for (const side of [-1, 1]) {
    // Deliberate subtle asymmetry between left and right ears
    const asymTilt = side === 1 ? 0.14 + twitch * 0.08 : -0.06
    const asymScale = side === 1 ? 1.06 : 0.94
    const oneEarFold = isFold || (breed.pattern === 'calico' && side === 1)

    ctx.beginPath()
    if (oneEarFold) {
      ctx.moveTo(side * earSpan * 0.48, earY + ry * 0.05)
      ctx.quadraticCurveTo(
        side * (earSpan + rx * 0.3),
        earY - earH * 0.3,
        side * (earSpan + rx * 0.2),
        earY + earH * 0.5
      )
      ctx.lineTo(side * earSpan * 0.84, earY + earH * 0.36)
    } else {
      const tipX =
        side * (earSpan + rx * (0.14 + asymTilt)) + boil(seed + side * 7, frame, 0.75)
      const tipY = earY - earH * asymScale + boil(seed + side * 11, frame, 0.75)
      ctx.moveTo(side * earSpan * 0.34, earY + ry * 0.12)
      ctx.lineTo(tipX, tipY)
      ctx.lineTo(side * (earSpan + rx * 0.25), earY + ry * 0.35)
    }
    ctx.closePath()
    ctx.fillStyle =
      breed.pattern === 'siamese' || breed.pattern === 'bicolor' ? col.accent : col.base
    ctx.fill()
    ctx.lineWidth = lineW
    ctx.strokeStyle = ink
    ctx.stroke()

    if (!oneEarFold && rx > 14) {
      ctx.beginPath()
      ctx.moveTo(side * earSpan * 0.48, earY + ry * 0.07)
      ctx.lineTo(side * (earSpan + rx * (0.09 + asymTilt * 0.6)), earY - earH * 0.55 * asymScale)
      ctx.lineTo(side * (earSpan + rx * 0.14), earY + ry * 0.17)
      ctx.closePath()
      ctx.fillStyle = '#ff9bb8'
      ctx.fill()
    }
  }

  // 3. Body Fill with authentic Risograph Off-Register offset (+2.1, +1.8)
  ctx.save()
  traceBody(ctx, breed.shape, rx, ry, seed, frame, 2.1, 1.8)
  ctx.fillStyle = col.base
  ctx.fill()

  // Clip patterns & hue-shifted shading inside the body
  ctx.save()
  traceBody(ctx, breed.shape, rx, ry, seed, frame, 0, 0)
  ctx.clip()

  // Hue-shifted bottom crescent shading (Risograph overprint feel)
  ctx.fillStyle = col.shade
  ctx.beginPath()
  ctx.ellipse(rx * 0.08, ry * 0.68, rx * 1.15, ry * 0.62, -0.06, 0, Math.PI * 2)
  ctx.fill()

  // Risograph subtle halftone stipple dots in the shaded lower belly
  if (rx >= 20) {
    ctx.fillStyle = col.accent
    ctx.globalAlpha = 0.16
    for (let dy = ry * 0.28; dy < ry * 0.95; dy += 6.5) {
      for (let dx = -rx * 0.8; dx <= rx * 0.8; dx += 6.5) {
        ctx.beginPath()
        ctx.arc(dx + ((Math.round(dy) % 2) * 3), dy, 1.15, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
  }

  // Warm cream top-left specular highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)'
  ctx.beginPath()
  ctx.ellipse(-rx * 0.3, -ry * 0.44, rx * 0.28, ry * 0.15, -0.35, 0, Math.PI * 2)
  ctx.fill()

  // Breed-specific fur markings
  if (breed.pattern === 'bicolor') {
    ctx.fillStyle = col.accent
    ctx.beginPath()
    ctx.ellipse(-rx * 0.55, -ry * 0.65, rx * 0.72, ry * 0.68, -0.25, 0, Math.PI * 2)
    ctx.ellipse(rx * 0.55, -ry * 0.65, rx * 0.72, ry * 0.68, 0.25, 0, Math.PI * 2)
    ctx.fill()
  } else if (breed.pattern === 'tabby' || breed.pattern === 'silver' || breed.pattern === 'long') {
    ctx.strokeStyle = col.accent
    ctx.lineWidth = Math.max(2, ry * 0.11)
    for (const dx of [-0.22, 0, 0.22]) {
      ctx.beginPath()
      ctx.moveTo(rx * dx, -ry * 0.96)
      ctx.lineTo(rx * dx * 0.75, -ry * 0.48)
      ctx.stroke()
    }
    if (breed.pattern !== 'long') {
      for (const side of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(side * rx * 0.98, -ry * 0.12)
        ctx.lineTo(side * rx * 0.64, -ry * 0.06)
        ctx.moveTo(side * rx * 0.96, ry * 0.18)
        ctx.lineTo(side * rx * 0.66, ry * 0.2)
        ctx.stroke()
      }
    }
  } else if (breed.pattern === 'calico') {
    ctx.fillStyle = col.accent
    ctx.beginPath()
    ctx.ellipse(-rx * 0.52, -ry * 0.48, rx * 0.55, ry * 0.45, 0.3, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#332736'
    ctx.beginPath()
    ctx.ellipse(rx * 0.56, -ry * 0.35, rx * 0.48, ry * 0.4, -0.4, 0, Math.PI * 2)
    ctx.fill()
  } else if (breed.pattern === 'siamese') {
    ctx.fillStyle = col.accent
    ctx.beginPath()
    ctx.ellipse(0, ry * 0.02, rx * 0.44, ry * 0.34, 0, 0, Math.PI * 2)
    ctx.fill()
  } else if (breed.pattern === 'boss') {
    // Bandage on forehead
    ctx.fillStyle = col.accent
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.9
    ctx.save()
    ctx.translate(rx * 0.24, -ry * 0.46)
    ctx.rotate(0.26)
    ctx.fillRect(-rx * 0.24, -ry * 0.09, rx * 0.48, ry * 0.18)
    ctx.strokeRect(-rx * 0.24, -ry * 0.09, rx * 0.48, ry * 0.18)
    ctx.restore()
  } else if (breed.pattern === 'maneki') {
    ctx.fillStyle = col.accent
    ctx.fillRect(-rx, ry * 0.42, rx * 2, ry * 0.22)
    ctx.fillStyle = '#ffd24c'
    ctx.strokeStyle = ink
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(0, ry * 0.6, ry * 0.16, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  } else if (breed.pattern === 'fluff') {
    // Cute red neck bow
    ctx.fillStyle = col.accent
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(0, ry * 0.5)
    ctx.lineTo(-rx * 0.22, ry * 0.36)
    ctx.lineTo(-rx * 0.22, ry * 0.64)
    ctx.closePath()
    ctx.moveTo(0, ry * 0.5)
    ctx.lineTo(rx * 0.22, ry * 0.36)
    ctx.lineTo(rx * 0.22, ry * 0.64)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }

  // Rosy cheeks
  ctx.fillStyle = eff.has('friendly') ? 'rgba(255, 76, 132, 0.55)' : 'rgba(255, 120, 148, 0.36)'
  const cheekX = Math.min(rx * 0.46, ry * 0.55)
  ctx.beginPath()
  ctx.ellipse(-cheekX, ry * 0.11, ry * 0.16, ry * 0.095, 0, 0, Math.PI * 2)
  ctx.ellipse(cheekX, ry * 0.11, ry * 0.16, ry * 0.095, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore() // end clip

  // 4. Bold hand-drawn ink outline
  traceBody(ctx, breed.shape, rx, ry, seed, frame, 0, 0)
  ctx.lineWidth = lineW
  ctx.strokeStyle = ink
  ctx.stroke()
  ctx.restore()

  // 5. Little cartoon paws (give whole-body creature charm!)
  const pawR = Math.max(3.6, Math.min(9.5, ry * 0.2))
  const pawWiggle = (opts.wiggle ?? 0) * 2.5
  const pawColor = breed.pattern === 'bicolor' ? '#ffffff' : col.base
  if (breed.pattern === 'maneki') {
    // Raised beckoning paw!
    ctx.save()
    ctx.translate(rx * 0.68, -ry * 0.22 + Math.sin(frame * 0.6) * 2)
    ctx.rotate(-0.35)
    ctx.fillStyle = pawColor
    ctx.strokeStyle = ink
    ctx.lineWidth = lineW * 0.85
    ctx.beginPath()
    ctx.ellipse(0, 0, pawR * 0.9, pawR * 1.2, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#ff9bb8'
    ctx.beginPath()
    ctx.arc(0, -pawR * 0.2, pawR * 0.35, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  } else if (rx >= 15) {
    const pawX = breed.shape === 'capsule' ? rx * 0.62 : rx * 0.44
    const pawY = ry * 0.78
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.translate(side * pawX, pawY + side * pawWiggle)
      ctx.fillStyle = pawColor
      ctx.strokeStyle = ink
      ctx.lineWidth = lineW * 0.85
      ctx.beginPath()
      ctx.ellipse(0, 0, pawR * 1.05, pawR * 0.78, side * 0.15, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
  }

  // 6. Crown for Queen / King
  if (breed.pattern === 'king' || breed.pattern === 'god') {
    ctx.save()
    const cw = rx * 0.52
    const ch = ry * 0.34
    ctx.translate(0, -ry * 0.86)
    ctx.beginPath()
    ctx.moveTo(-cw * 0.5, 0)
    ctx.lineTo(-cw * 0.62, -ch)
    ctx.lineTo(-cw * 0.18, -ch * 0.45)
    ctx.lineTo(0, -ch * 1.18)
    ctx.lineTo(cw * 0.18, -ch * 0.45)
    ctx.lineTo(cw * 0.62, -ch)
    ctx.lineTo(cw * 0.5, 0)
    ctx.closePath()
    ctx.fillStyle = '#ffd24c'
    ctx.fill()
    ctx.lineWidth = lineW * 0.9
    ctx.strokeStyle = ink
    ctx.stroke()
    ctx.restore()
  }

  // 7. Distinct Personality Face per Breed!
  drawBreedFace(ctx, breed.pattern, rx, ry, ink, expr, !!opts.blink)

  // 8. Cardboard box overlay for Crated (ダンボール)
  if ((opts.cratedHands ?? 0) > 0 || (opts.cratedHands === undefined && eff.has('crated'))) {
    ctx.save()
    const bw = rx * 1.76
    const bh = ry * 1.16
    ctx.fillStyle = '#d9a56c'
    ctx.strokeStyle = ink
    ctx.lineWidth = lineW * 0.95
    ctx.beginPath()
    ctx.roundRect(-bw / 2, ry * 0.04, bw, bh * 0.88, 5)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#faedcd'
    ctx.fillRect(-bw * 0.13, ry * 0.04, bw * 0.26, bh * 0.38)
    ctx.restore()
  }

  // Fleas buzzing dots
  if (traits.includes('fleas')) {
    ctx.fillStyle = ink
    for (let i = 0; i < 3; i++) {
      const a = frame * 0.35 + i * 2.1
      ctx.beginPath()
      ctx.arc(Math.cos(a) * rx * 0.95, Math.sin(a * 1.3) * ry * 0.85, 2.3, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Sleepy Zzz
  if (eff.has('sleepy')) {
    ctx.fillStyle = ink
    ctx.font = `900 ${Math.max(10, Math.round(ry * 0.32))}px sans-serif`
    ctx.textAlign = 'center'
    ctx.fillText('Zzz', rx * 0.66, -ry * 0.55 + Math.sin(frame * 0.3) * 2)
  }

  // Rank sticker badge on yard cats
  if (opts.showRank && rx >= 16) {
    const badgeR = Math.max(8, Math.min(11.5, ry * 0.27))
    const bx = 0
    const by = ry * 0.63
    ctx.fillStyle = '#fffdf8'
    ctx.strokeStyle = ink
    ctx.lineWidth = 2.1
    ctx.beginPath()
    ctx.arc(bx, by, badgeR, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = ink
    ctx.font = `900 ${Math.round(badgeR * 1.22)}px "Hiragino Maru Gothic ProN", "Nunito", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(breed.label, bx, by + 0.5)
  }

  ctx.restore()
}

function drawBreedFace(
  ctx: CanvasRenderingContext2D,
  pattern: string,
  rx: number,
  ry: number,
  ink: string,
  expr: 'normal' | 'happy' | 'surprised' | 'sleepy',
  blink: boolean
): void {
  const eyeSpan =
    pattern === 'long' ? Math.min(rx * 0.36, ry * 0.52) : Math.min(rx * 0.33, ry * 0.37)
  const eyeY = -ry * 0.08
  const eyeR = Math.max(2.1, Math.min(5.2, ry * 0.125))

  ctx.strokeStyle = ink
  ctx.fillStyle = ink
  ctx.lineWidth = Math.max(1.9, ry * 0.075)

  for (const side of [-1, 1]) {
    const ex = side * eyeSpan
    if (expr === 'sleepy' || blink) {
      ctx.beginPath()
      ctx.arc(ex, eyeY + 1, eyeR * 0.9, 0.15 * Math.PI, 0.85 * Math.PI)
      ctx.stroke()
    } else if (expr === 'happy' || pattern === 'tabby' || pattern === 'maneki' || pattern === 'god') {
      ctx.beginPath()
      ctx.arc(ex, eyeY + 2, eyeR * 0.95, 1.15 * Math.PI, 1.85 * Math.PI)
      ctx.stroke()
    } else if (expr === 'surprised' || pattern === 'fold') {
      // Wide cute surprised/kyoton eyes
      ctx.beginPath()
      ctx.arc(ex, eyeY, eyeR * 1.25, 0, Math.PI * 2)
      ctx.fillStyle = '#ffffff'
      ctx.fill()
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(ex, eyeY, eyeR * 0.5, 0, Math.PI * 2)
      ctx.fillStyle = ink
      ctx.fill()
    } else if (pattern === 'calico' || pattern === 'king') {
      // Half-lidded aloof "jitome" eyes!
      ctx.beginPath()
      ctx.arc(ex, eyeY, eyeR, 0, Math.PI)
      ctx.fillStyle = ink
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(ex - eyeR * 1.25, eyeY)
      ctx.lineTo(ex + eyeR * 1.25, eyeY)
      ctx.stroke()
    } else if (pattern === 'fluff') {
      // Chic closed line eyes (おすまし糸目)
      ctx.beginPath()
      ctx.moveTo(ex - eyeR, eyeY + 1)
      ctx.quadraticCurveTo(ex, eyeY - eyeR * 0.7, ex + eyeR, eyeY + 1)
      ctx.stroke()
    } else if (pattern === 'boss') {
      // Fierce angled eyes
      ctx.beginPath()
      ctx.arc(ex, eyeY + 1, eyeR * 0.9, 0, Math.PI * 2)
      ctx.fillStyle = ink
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(ex - side * eyeR * 1.3, eyeY - eyeR * 0.6)
      ctx.lineTo(ex + side * eyeR * 1.2, eyeY - eyeR * 1.35)
      ctx.stroke()
    } else if (pattern === 'siamese') {
      // Elegant blue eyes
      ctx.beginPath()
      ctx.ellipse(ex, eyeY, eyeR * 1.15, eyeR * 0.9, side * -0.15, 0, Math.PI * 2)
      ctx.fillStyle = '#38a8e8'
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = ink
      ctx.beginPath()
      ctx.ellipse(ex, eyeY, eyeR * 0.35, eyeR * 0.72, 0, 0, Math.PI * 2)
      ctx.fill()
    } else if (pattern === 'silver') {
      // Cool sanpaku eyes
      ctx.beginPath()
      ctx.arc(ex, eyeY, eyeR * 1.15, 0, Math.PI * 2)
      ctx.fillStyle = '#ffffff'
      ctx.fill()
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(ex, eyeY - eyeR * 0.25, eyeR * 0.55, 0, Math.PI * 2)
      ctx.fillStyle = ink
      ctx.fill()
    } else {
      // Classic cute glossy bean eyes
      const r = pattern === 'long' ? eyeR * 0.78 : eyeR
      ctx.beginPath()
      ctx.arc(ex, eyeY, r, 0, Math.PI * 2)
      ctx.fillStyle = ink
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(ex - r * 0.3, eyeY - r * 0.3, r * 0.36, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Mouth
  const mouthY = ry * 0.1
  const mouthW = Math.max(3, ry * 0.145)
  ctx.strokeStyle = ink
  ctx.lineWidth = Math.max(1.8, ry * 0.065)
  if (pattern === 'boss') {
    // Smirk with tiny fang
    ctx.beginPath()
    ctx.moveTo(-mouthW, mouthY + 1)
    ctx.quadraticCurveTo(0, mouthY + mouthW * 0.5, mouthW, mouthY - 1)
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.moveTo(mouthW * 0.35, mouthY + 1)
    ctx.lineTo(mouthW * 0.6, mouthY + mouthW * 0.7)
    ctx.lineTo(mouthW * 0.85, mouthY)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  } else {
    // Classic ":3" mouth
    ctx.beginPath()
    ctx.moveTo(-mouthW, mouthY)
    ctx.quadraticCurveTo(-mouthW * 0.5, mouthY + mouthW * 0.72, 0, mouthY + mouthW * 0.12)
    ctx.quadraticCurveTo(mouthW * 0.5, mouthY + mouthW * 0.72, mouthW, mouthY)
    ctx.stroke()

    // Goofy pink blep tongue for playful breeds!
    if (pattern === 'solid' || pattern === 'tabby' || pattern === 'long') {
      ctx.fillStyle = '#ff6b91'
      ctx.beginPath()
      ctx.ellipse(mouthW * 0.18, mouthY + mouthW * 0.55, mouthW * 0.36, mouthW * 0.44, 0.15, 0, Math.PI * 2)
      ctx.fill()
      ctx.lineWidth = Math.max(1.3, ry * 0.05)
      ctx.stroke()
    }
  }

  // Pink nose
  ctx.fillStyle = '#ff7092'
  ctx.beginPath()
  ctx.arc(0, mouthY - mouthW * 0.28, Math.max(1.6, ry * 0.062), 0, Math.PI * 2)
  ctx.fill()

  // Whiskers
  if (rx >= 18) {
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.6
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(side * rx * 0.56, ry * 0.03)
      ctx.lineTo(side * rx * 0.92, -ry * 0.02)
      ctx.moveTo(side * rx * 0.56, ry * 0.18)
      ctx.lineTo(side * rx * 0.9, ry * 0.24)
      ctx.stroke()
    }
  }
}

function drawHairball(
  ctx: CanvasRenderingContext2D,
  r: number,
  palette: Palette,
  frame: number,
  seed: number
): void {
  const ink = palette.id === 'midnight' ? '#191229' : palette.ink
  ctx.save()
  traceWobblyCircle(ctx, r, r, seed, frame, true, 1.4, 1.3)
  ctx.fillStyle = '#968d82'
  ctx.fill()
  traceWobblyCircle(ctx, r, r, seed, frame, true, 0, 0)
  ctx.lineWidth = 2.8
  ctx.strokeStyle = ink
  ctx.stroke()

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
  const w = canvas.clientWidth || 68
  const h = canvas.clientHeight || 54
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.save()
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, w, h)
  ctx.translate(w / 2, h / 2 + 3)

  if (rank < 0) {
    drawHairball(ctx, Math.min(w, h) * 0.34, palette, 1, 99)
  } else {
    const breed = CAT_BREEDS[rank]
    const baseR = Math.min(w, h) * 0.31
    const rx = breed.aspect > 1 ? Math.min(w * 0.39, baseR * Math.sqrt(breed.aspect)) : baseR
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
    const frame = Math.floor(engine.time * 6)

    ctx.save()
    ctx.scale(dpr, dpr)

    if (engine.shakeTime > 0) {
      const sx = (Math.random() - 0.5) * engine.shakePower * 2
      const sy = (Math.random() - 0.5) * engine.shakePower * 2
      ctx.translate(sx, sy)
    }

    // Yard inner background
    ctx.fillStyle = palette.yardInner
    ctx.fillRect(0, 0, YARD_W, YARD_H)

    // Subtle sketchbook dot grid
    ctx.fillStyle = palette.id === 'midnight' ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.048)'
    for (let y = 24; y < YARD_H - 22; y += 26) {
      for (let x = 20; x < YARD_W; x += 26) {
        ctx.beginPath()
        ctx.arc(x + ((y / 26) % 2) * 13, y, 1.9, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // Hand-drawn grassy bottom trim
    ctx.save()
    ctx.fillStyle = palette.yardBg
    ctx.globalAlpha = 0.34
    ctx.beginPath()
    ctx.moveTo(0, YARD_H)
    ctx.lineTo(0, YARD_H - 18)
    for (let x = 0; x <= YARD_W; x += 24) {
      ctx.quadraticCurveTo(x + 12, YARD_H - 27, x + 24, YARD_H - 17)
    }
    ctx.lineTo(YARD_W, YARD_H)
    ctx.closePath()
    ctx.fill()
    ctx.restore()

    // Danger overflow line
    const dangerRatio = engine.overflowTimer / OVERFLOW_LIMIT
    ctx.save()
    ctx.strokeStyle = dangerRatio > 0 ? palette.danger : palette.muted
    ctx.globalAlpha = dangerRatio > 0 ? 0.6 + Math.sin(engine.time * 12) * 0.35 : 0.35
    ctx.lineWidth = dangerRatio > 0 ? 3 : 2
    ctx.setLineDash([8, 7])
    ctx.beginPath()
    ctx.moveTo(10, DANGER_Y)
    ctx.lineTo(YARD_W - 10, DANGER_Y)
    ctx.stroke()
    ctx.restore()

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
      ctx.globalAlpha = 0.72
      ctx.beginPath()
      ctx.moveTo(px, 34)
      ctx.lineTo(px, YARD_H - 6)
      ctx.stroke()
      ctx.restore()

      ctx.save()
      ctx.translate(px, 36)
      ctx.globalAlpha = 0.88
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
        ctx.fillStyle = palette.accent3
        ctx.strokeStyle = palette.ink
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(0, 0, 22, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = palette.ink
        ctx.font = '900 12px sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(preview.label ?? 'USE', 0, 1)
      }
      ctx.restore()
    }

    // Yard entities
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

    if (ent.squash > 0) {
      const s = Math.sin((ent.squash / 0.36) * Math.PI) * 0.18
      ctx.scale(1 + s, 1 - s)
    }

    const seed = Number(ent.id.split('_')[1] || 1)
    if (ent.kind === 'hairball') {
      drawHairball(ctx, ent.radius, palette, frame, seed)
    } else {
      const blink = Math.sin(time * 1.7 + ent.blinkPhase) > 0.965
      const speed = Math.hypot(ent.body.velocity.x, ent.body.velocity.y)
      drawCatGraphic(ctx, ent.rank, ent.rx, ent.ry, ent.traits, palette, frame, {
        seed,
        expression: ent.expression,
        blink,
        cratedHands: ent.cratedHands,
        showRank: true,
        wiggle: speed > 2.2 ? Math.sin(time * 26 + seed) : 0,
      })
    }

    ctx.restore()
  }
}
