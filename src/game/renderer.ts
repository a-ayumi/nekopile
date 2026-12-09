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

function boil(seed: number, frame: number, amp = 0.7): number {
  const s = Math.sin(seed * 12.9898 + frame * 78.233) * 43758.5453
  return ((s - Math.floor(s)) * 2 - 1) * amp
}

// Compute bounding box of breed.parts in normalized units for portrait auto-fit
function getBreedBounds(rank: number): { minX: number; maxX: number; minY: number; maxY: number } {
  const breed = CAT_BREEDS[rank]
  let minX = -0.8
  let maxX = 0.8
  let minY = -0.8
  let maxY = 0.8
  for (const p of breed.parts) {
    const hw = p.kind === 'circle' ? (p.r ?? 0.8) : (p.w ?? 1.2) / 2
    const hh = p.kind === 'circle' ? (p.r ?? 0.8) : (p.h ?? 0.8) / 2
    minX = Math.min(minX, p.x - hw)
    maxX = Math.max(maxX, p.x + hw)
    minY = Math.min(minY, p.y - hh)
    maxY = Math.max(maxY, p.y + hh)
  }
  return { minX: minX - 0.35, maxX: maxX + 0.35, minY: minY - 0.48, maxY: maxY + 0.3 }
}

interface HeadPose {
  x: number
  y: number
  r: number
}

// Each breed's exact head position (aligned with its compound body silhouette!)
function getHeadPose(pattern: string, R: number): HeadPose {
  switch (pattern) {
    case 'kitten': return { x: 0, y: 0, r: R * 0.96 }
    case 'bicolor': return { x: -0.08 * R, y: -0.52 * R, r: R * 0.68 }
    case 'calico': return { x: -0.78 * R, y: -0.18 * R, r: R * 0.64 }
    case 'longtabby': return { x: -1.45 * R, y: -0.22 * R, r: R * 0.65 }
    case 'sphynx': return { x: -0.82 * R, y: -0.2 * R, r: R * 0.56 }
    case 'pallas': return { x: 0, y: -0.34 * R, r: R * 0.78 }
    case 'serval': return { x: -0.48 * R, y: -1.32 * R, r: R * 0.56 }
    case 'cheetah': return { x: -1.18 * R, y: -0.32 * R, r: R * 0.55 }
    case 'leopard': return { x: -1.02 * R, y: -0.52 * R, r: R * 0.58 }
    case 'snowleopard': return { x: -0.28 * R, y: -0.22 * R, r: R * 0.76 }
    case 'tiger': return { x: -1.05 * R, y: -0.38 * R, r: R * 0.76 }
    case 'lion': return { x: -0.68 * R, y: -0.16 * R, r: R * 0.72 }
    default: return { x: 0, y: -0.06 * R, r: R * 0.92 }
  }
}

function drawSunManePath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, seed: number, frame: number): void {
  const spikes = 16
  ctx.beginPath()
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2
    const rad = i % 2 === 0 ? r * 1.08 : r * 0.85
    const x = cx + Math.cos(a) * rad + boil(seed + i, frame, 0.7)
    const y = cy + Math.sin(a) * rad + boil(seed + i + 20, frame, 0.7)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

// Helper: draw all compound body silhouettes in a single unified pass (used twice: 1) thick ink outline, 2) fill!)
function paintCompoundParts(
  ctx: CanvasRenderingContext2D,
  rank: number,
  R: number,
  mode: 'outline' | 'fill' | 'shade',
  color: string,
  lineW: number,
  seed: number,
  frame: number,
  ox = 0,
  oy = 0
): void {
  const breed = CAT_BREEDS[rank]
  ctx.save()
  ctx.translate(ox, oy)

  for (let i = 0; i < breed.parts.length; i++) {
    const p = breed.parts[i]
    const px = p.x * R + boil(seed + i * 5, frame, 0.5)
    const py = p.y * R + boil(seed + i * 7, frame, 0.5)

    // Special silhouette overrides for iconic animals
    if (breed.pattern === 'lion' && i === 0) {
      drawSunManePath(ctx, px, py, (p.r ?? 1.08) * R, seed, frame)
    } else if (p.kind === 'circle') {
      const rad = (p.r ?? 0.8) * R
      ctx.beginPath()
      if (breed.pattern === 'snowleopard' || breed.pattern === 'god' || (breed.pattern === 'pallas' && i === 1)) {
        // Fluffy scalloped cloud contour
        const segs = 20
        for (let s = 0; s <= segs; s++) {
          const a = (s / segs) * Math.PI * 2
          const b = 1 + 0.08 * Math.sin(a * 10)
          const x = px + Math.cos(a) * rad * b
          const y = py + Math.sin(a) * rad * b
          if (s === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.closePath()
      } else {
        ctx.arc(px, py, rad, 0, Math.PI * 2)
      }
    } else {
      const pw = (p.w ?? 1.4) * R
      const ph = (p.h ?? 0.8) * R
      const ch = Math.min(Math.min(pw, ph) * 0.48, (p.chamfer ?? 0.35) * R)
      ctx.beginPath()
      ctx.roundRect(px - pw / 2, py - ph / 2, pw, ph, ch)
    }

    if (mode === 'outline') {
      ctx.fillStyle = color
      ctx.strokeStyle = color
      ctx.lineWidth = lineW * 2.1
      ctx.fill()
      ctx.stroke()
    } else if (mode === 'fill') {
      ctx.fillStyle = breed.pattern === 'lion' && i === 0 ? '#c45b2c' : color
      ctx.fill()
    } else {
      // Bottom shade strip on each body part
      ctx.save()
      ctx.clip()
      ctx.fillStyle = color
      const bh = p.kind === 'circle' ? (p.r ?? 0.8) * R * 2 : (p.h ?? 0.8) * R
      ctx.fillRect(px - R * 3, py + bh * 0.14, R * 6, bh)
      ctx.restore()
    }
  }

  // Extra anatomical bridge for Sphynx arched back so it looks like a true curved Halloween-cat arch!
  if (breed.pattern === 'sphynx') {
    ctx.beginPath()
    ctx.moveTo(-0.62 * R, 0.55 * R)
    ctx.quadraticCurveTo(0.05 * R, -0.75 * R, 0.65 * R, 0.5 * R)
    ctx.lineCap = 'round'
    if (mode === 'outline') {
      ctx.strokeStyle = color
      ctx.lineWidth = R * 0.62 + lineW * 2.1
      ctx.stroke()
    } else if (mode === 'fill') {
      ctx.strokeStyle = color
      ctx.lineWidth = R * 0.62
      ctx.stroke()
    }
  }

  ctx.restore()
}

export function drawCatGraphic(
  ctx: CanvasRenderingContext2D,
  rank: number,
  R: number,
  traits: TraitId[],
  palette: Palette,
  frame: number,
  opts: {
    seed?: number
    expression?: 'normal' | 'happy' | 'surprised' | 'sleepy'
    blink?: boolean
    cratedHands?: number
    wiggle?: number
  } = {}
): void {
  const breed = CAT_BREEDS[Math.max(0, Math.min(CAT_BREEDS.length - 1, rank))]
  const eff = effectiveTraits(traits)
  const col = palette.catColors[rank] ?? palette.catColors[0]
  const ink = palette.id === 'midnight' ? '#191229' : palette.ink
  const seed = opts.seed ?? rank * 17 + 3
  const expr = opts.expression ?? (eff.has('sleepy') ? 'sleepy' : 'normal')
  const lineW = Math.max(2.2, Math.min(3.6, R * 0.105))
  const wag = Math.sin(frame * 0.55 + seed) * 0.3 + (opts.wiggle ?? 0) * 0.15
  const head = getHeadPose(breed.pattern, R)

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // God cat halo
  if (breed.pattern === 'god') {
    ctx.save()
    ctx.strokeStyle = palette.gold
    ctx.lineWidth = 3.5
    ctx.setLineDash([7, 5])
    ctx.beginPath()
    ctx.arc(0, 0, R * 1.55, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  // 1. Expressive tail behind body (tail anchored to actual rump of each pose!)
  drawBreedTail(ctx, breed.pattern, R, col, ink, lineW, wag)

  // 2. Ears behind head (outlined)
  drawBreedEars(ctx, breed.pattern, head, R, col, ink, lineW, seed, frame)

  // 3. TWO-PASS UNIFIED SILHOUETTE (Pass 1: Thick Ink Outline -> Pass 2: Risograph Off-Register Fill + Shade)
  paintCompoundParts(ctx, rank, R, 'outline', ink, lineW, seed, frame, 0, 0)
  paintCompoundParts(ctx, rank, R, 'fill', col.base, lineW, seed, frame, 1.5, 1.2)
  paintCompoundParts(ctx, rank, R, 'shade', col.shade, lineW, seed, frame, 0, 0)

  // Lion inner golden face circle over the jagged brown mane!
  if (breed.pattern === 'lion') {
    ctx.beginPath()
    ctx.arc(head.x, head.y, head.r, 0, Math.PI * 2)
    ctx.fillStyle = '#f7cf63'
    ctx.fill()
    ctx.lineWidth = lineW * 0.9
    ctx.strokeStyle = ink
    ctx.stroke()
  }

  // 4. Distinctive Full-Body Markings (stripes along long body, rosettes on leopard, 王 on tiger, etc.)
  drawFullBodyMarkings(ctx, breed.pattern, head, R, col, ink)

  // 5. Little cartoon paws / socks on domestic & sitting cats
  drawBreedPaws(ctx, breed.pattern, R, col, ink, lineW, opts.wiggle ?? 0)

  // 6. Crown for God Cat (K)
  if (breed.pattern === 'god') {
    ctx.save()
    const cw = head.r * 0.85
    const ch = head.r * 0.5
    ctx.translate(head.x, head.y - head.r * 0.98)
    ctx.beginPath()
    ctx.moveTo(-cw * 0.5, 0)
    ctx.lineTo(-cw * 0.62, -ch)
    ctx.lineTo(-cw * 0.18, -ch * 0.45)
    ctx.lineTo(0, -ch * 1.15)
    ctx.lineTo(cw * 0.18, -ch * 0.45)
    ctx.lineTo(cw * 0.62, -ch)
    ctx.lineTo(cw * 0.5, 0)
    ctx.closePath()
    ctx.fillStyle = '#ffd24c'
    ctx.fill()
    ctx.lineWidth = lineW * 0.85
    ctx.strokeStyle = ink
    ctx.stroke()
    ctx.restore()
  }

  // 7. Personality Face placed accurately on the head!
  drawBreedFace(ctx, breed.pattern, head, ink, expr, !!opts.blink, eff.has('friendly'))

  // Snow Leopard signature: holding its big fluffy tail in its mouth!
  if (breed.pattern === 'snowleopard') {
    ctx.save()
    ctx.fillStyle = col.base
    ctx.strokeStyle = ink
    ctx.lineWidth = lineW * 0.9
    ctx.beginPath()
    ctx.ellipse(head.x + head.r * 0.65, head.y + head.r * 0.42, R * 0.58, R * 0.24, 0.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = col.shade
    ctx.beginPath()
    ctx.arc(head.x + head.r * 0.8, head.y + head.r * 0.45, R * 0.08, 0, Math.PI * 2)
    ctx.arc(head.x + head.r * 1.05, head.y + head.r * 0.52, R * 0.07, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // Pallas's Cat signature: fluffy tail tucked under its front paws!
  if (breed.pattern === 'pallas') {
    ctx.save()
    ctx.fillStyle = col.shade
    ctx.strokeStyle = ink
    ctx.lineWidth = lineW * 0.9
    ctx.beginPath()
    ctx.roundRect(-R * 0.95, R * 0.56, R * 1.9, R * 0.34, R * 0.17)
    ctx.fill()
    ctx.stroke()
    // Little paws resting right ON TOP of its fluffy tail!
    ctx.fillStyle = col.base
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(side * R * 0.34, R * 0.55, R * 0.22, R * 0.16, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
    ctx.restore()
  }

  // 8. Cardboard box overlay for Crated (ダンボール)
  if ((opts.cratedHands ?? 0) > 0 || (opts.cratedHands === undefined && eff.has('crated'))) {
    ctx.save()
    const bw = R * 1.9
    const bh = R * 1.25
    ctx.fillStyle = '#d9a56c'
    ctx.strokeStyle = ink
    ctx.lineWidth = lineW * 0.95
    ctx.beginPath()
    ctx.roundRect(-bw / 2, -R * 0.05, bw, bh, 5)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#faedcd'
    ctx.fillRect(-bw * 0.13, -R * 0.05, bw * 0.26, bh * 0.4)
    ctx.restore()
  }

  if (traits.includes('fleas')) {
    ctx.fillStyle = ink
    for (let i = 0; i < 3; i++) {
      const a = frame * 0.35 + i * 2.1
      ctx.beginPath()
      ctx.arc(head.x + Math.cos(a) * R, head.y + Math.sin(a * 1.3) * R, 2.3, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  if (eff.has('sleepy')) {
    ctx.fillStyle = ink
    ctx.font = `900 ${Math.max(10, Math.round(R * 0.38))}px sans-serif`
    ctx.textAlign = 'center'
    ctx.fillText('Zzz', head.x + head.r * 0.8, head.y - head.r * 0.7 + Math.sin(frame * 0.3) * 2)
  }

  ctx.restore()
}

function drawBreedTail(
  ctx: CanvasRenderingContext2D,
  pattern: string,
  R: number,
  col: { base: string; shade: string; accent: string },
  ink: string,
  lineW: number,
  wag: number
): void {
  if (pattern === 'pallas' || pattern === 'snowleopard' || pattern === 'god') return
  ctx.save()
  let x0 = R * 0.75
  let y0 = R * 0.2
  let x1 = R * 1.3
  let y1 = -R * 0.2
  let x2 = R * 1.2
  let y2 = -R * 0.75

  if (pattern === 'longtabby') {
    x0 = R * 1.65; y0 = 0
    x1 = R * 2.25; y1 = -R * (0.2 + wag * 0.4)
    x2 = R * 2.1; y2 = -R * (0.85 - wag * 0.3)
  } else if (pattern === 'sphynx') {
    x0 = R * 0.75; y0 = -R * 0.05
    x1 = R * 1.35; y1 = -R * 0.7
    x2 = R * 1.05; y2 = -R * 1.25
  } else if (pattern === 'serval') {
    x0 = R * 1.05; y0 = R * 0.55
    x1 = R * 1.5; y1 = R * 0.1
    x2 = R * 1.4; y2 = -R * 0.4
  } else if (pattern === 'cheetah' || pattern === 'tiger' || pattern === 'lion') {
    x0 = R * 1.25; y0 = 0
    x1 = R * 1.85; y1 = -R * (0.3 + wag * 0.4)
    x2 = R * 1.75; y2 = -R * 0.85
  } else if (pattern === 'leopard') {
    // Hanging long leopard tail!
    x0 = R * 1.15; y0 = -R * 0.2
    x1 = R * 1.5; y1 = R * 0.45
    x2 = R * 1.32; y2 = R * (1.1 + wag * 0.2)
  }

  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.quadraticCurveTo(x1, y1, x2, y2)
  ctx.strokeStyle = ink
  ctx.lineWidth = Math.max(6, R * 0.28) + lineW
  ctx.stroke()
  ctx.strokeStyle = pattern === 'sphynx' ? col.base : col.shade
  ctx.lineWidth = Math.max(3, R * 0.17)
  ctx.stroke()

  // Lion's fluffy tail tuft!
  if (pattern === 'lion') {
    ctx.beginPath()
    ctx.arc(x2, y2, R * 0.22, 0, Math.PI * 2)
    ctx.fillStyle = '#c45b2c'
    ctx.fill()
    ctx.lineWidth = lineW * 0.85
    ctx.strokeStyle = ink
    ctx.stroke()
  }
  ctx.restore()
}

function drawBreedEars(
  ctx: CanvasRenderingContext2D,
  pattern: string,
  head: HeadPose,
  _R: number,
  col: { base: string; shade: string; accent: string },
  ink: string,
  lineW: number,
  seed: number,
  frame: number
): void {
  const { x: hx, y: hy, r: hr } = head
  const animBeat = Math.floor(frame / 3) % 2
  const twitch = (seed + animBeat) % 3 === 0 ? 1 : 0

  if (pattern === 'pallas') {
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.arc(hx + side * hr * 0.86, hy - hr * 0.46, hr * 0.26, 0, Math.PI * 2)
      ctx.fillStyle = col.base
      ctx.fill()
      ctx.lineWidth = lineW
      ctx.strokeStyle = ink
      ctx.stroke()
    }
    return
  }

  if (pattern === 'serval') {
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.translate(hx + side * hr * 0.48, hy - hr * 1.15)
      ctx.rotate(side * (0.14 + twitch * 0.06))
      ctx.beginPath()
      ctx.ellipse(0, 0, hr * 0.4, hr * 0.65, 0, 0, Math.PI * 2)
      ctx.fillStyle = col.base
      ctx.fill()
      ctx.lineWidth = lineW
      ctx.strokeStyle = ink
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(0, hr * 0.08, hr * 0.18, hr * 0.36, 0, 0, Math.PI * 2)
      ctx.fillStyle = '#ff9bb8'
      ctx.fill()
      ctx.restore()
    }
    return
  }

  if (pattern === 'sphynx') {
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(hx + side * hr * 0.22, hy - hr * 0.72)
      ctx.lineTo(hx + side * hr * 1.38, hy - hr * 1.35 + twitch * 2)
      ctx.lineTo(hx + side * hr * 0.82, hy - hr * 0.12)
      ctx.closePath()
      ctx.fillStyle = col.base
      ctx.fill()
      ctx.lineWidth = lineW
      ctx.strokeStyle = ink
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(hx + side * hr * 0.4, hy - hr * 0.62)
      ctx.lineTo(hx + side * hr * 1.08, hy - hr * 1.05)
      ctx.lineTo(hx + side * hr * 0.72, hy - hr * 0.3)
      ctx.closePath()
      ctx.fillStyle = '#ff9bb8'
      ctx.fill()
    }
    return
  }

  if (
    pattern === 'lion' ||
    pattern === 'tiger' ||
    pattern === 'leopard' ||
    pattern === 'snowleopard' ||
    pattern === 'cheetah'
  ) {
    const earR = hr * 0.28
    const ex = hr * 0.72
    const ey = -hr * 0.76
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.arc(hx + side * ex, hy + ey, earR, 0, Math.PI * 2)
      ctx.fillStyle = pattern === 'lion' ? '#f7cf63' : col.base
      ctx.fill()
      ctx.lineWidth = lineW
      ctx.strokeStyle = ink
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(hx + side * ex, hy + ey, earR * 0.48, 0, Math.PI * 2)
      ctx.fillStyle = pattern === 'tiger' || pattern === 'cheetah' ? ink : '#ff9bb8'
      ctx.fill()
    }
    return
  }

  // Domestic cats (Kitten, Bicolor, Calico, Longtabby, God)
  const earSpan = hr * 0.56
  const earY = hy - hr * 0.72
  const earH = hr * 0.56
  for (const side of [-1, 1]) {
    const asymTilt = side === 1 ? 0.14 + twitch * 0.08 : -0.06
    const oneEarFold = pattern === 'calico' && side === 1
    ctx.beginPath()
    if (oneEarFold) {
      ctx.moveTo(hx + side * earSpan * 0.45, earY + hr * 0.06)
      ctx.quadraticCurveTo(hx + side * (earSpan + hr * 0.34), earY - earH * 0.3, hx + side * (earSpan + hr * 0.24), earY + earH * 0.55)
      ctx.lineTo(hx + side * earSpan * 0.85, earY + earH * 0.38)
    } else {
      ctx.moveTo(hx + side * earSpan * 0.32, earY + hr * 0.14)
      ctx.lineTo(hx + side * (earSpan + hr * (0.16 + asymTilt)), earY - earH)
      ctx.lineTo(hx + side * (earSpan + hr * 0.28), earY + hr * 0.36)
    }
    ctx.closePath()
    ctx.fillStyle = pattern === 'bicolor' ? col.accent : col.base
    ctx.fill()
    ctx.lineWidth = lineW
    ctx.strokeStyle = ink
    ctx.stroke()
    if (!oneEarFold && hr > 11) {
      ctx.beginPath()
      ctx.moveTo(hx + side * earSpan * 0.48, earY + hr * 0.1)
      ctx.lineTo(hx + side * (earSpan + hr * (0.1 + asymTilt * 0.5)), earY - earH * 0.55)
      ctx.lineTo(hx + side * (earSpan + hr * 0.16), earY + hr * 0.2)
      ctx.closePath()
      ctx.fillStyle = '#ff9bb8'
      ctx.fill()
    }
  }
}

function drawFullBodyMarkings(
  ctx: CanvasRenderingContext2D,
  pattern: string,
  head: HeadPose,
  R: number,
  col: { base: string; shade: string; accent: string },
  ink: string
): void {
  const { x: hx, y: hy, r: hr } = head
  ctx.save()
  if (pattern === 'bicolor') {
    ctx.fillStyle = col.accent
    ctx.beginPath()
    ctx.arc(hx, hy - hr * 0.42, hr * 0.72, Math.PI * 1.05, Math.PI * 1.95)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(R * 0.32, R * 0.2, R * 0.55, R * 0.45, 0.2, 0, Math.PI * 2)
    ctx.fill()
  } else if (pattern === 'calico') {
    ctx.fillStyle = col.accent
    ctx.beginPath()
    ctx.ellipse(R * 0.1, -R * 0.12, R * 0.45, R * 0.32, 0.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#2b2438'
    ctx.beginPath()
    ctx.ellipse(R * 0.65, R * 0.05, R * 0.36, R * 0.28, -0.3, 0, Math.PI * 2)
    ctx.fill()
  } else if (pattern === 'longtabby') {
    // Stripes all along the sausage back!
    ctx.strokeStyle = col.accent
    ctx.lineWidth = Math.max(2.4, R * 0.12)
    for (const dx of [-0.85, -0.35, 0.15, 0.65, 1.15]) {
      ctx.beginPath()
      ctx.moveTo(R * dx, -R * 0.34)
      ctx.lineTo(R * dx, R * 0.05)
      ctx.stroke()
    }
  } else if (pattern === 'sphynx') {
    ctx.strokeStyle = col.shade
    ctx.lineWidth = 2
    for (const dy of [-0.45, -0.3]) {
      ctx.beginPath()
      ctx.moveTo(hx - hr * 0.32, hy + hr * dy)
      ctx.quadraticCurveTo(hx, hy + hr * (dy - 0.08), hx + hr * 0.32, hy + hr * dy)
      ctx.stroke()
    }
  } else if (pattern === 'pallas') {
    ctx.fillStyle = ink
    ctx.globalAlpha = 0.4
    for (const [dx, dy] of [[-0.28, -0.52], [0, -0.58], [0.28, -0.52]]) {
      ctx.beginPath()
      ctx.arc(hx + hr * dx, hy + hr * dy, 2.3, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  } else if (pattern === 'serval' || pattern === 'cheetah') {
    ctx.fillStyle = ink
    ctx.globalAlpha = 0.72
    const spots =
      pattern === 'serval'
        ? [[-0.45, -0.5], [-0.35, 0.1], [-0.52, 0.55], [0.25, 0.35], [0.68, 0.52], [0.45, 0.75]]
        : [[-0.5, -0.2], [0, -0.25], [0.55, -0.18], [0.9, 0.05], [-0.2, 0.15], [0.35, 0.18]]
    const sr = pattern === 'serval' ? R * 0.11 : R * 0.08
    for (const [dx, dy] of spots) {
      ctx.beginPath()
      ctx.arc(R * dx, R * dy, sr, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  } else if (pattern === 'leopard' || pattern === 'snowleopard') {
    ctx.strokeStyle = pattern === 'snowleopard' ? col.shade : ink
    ctx.lineWidth = 2.4
    ctx.globalAlpha = 0.7
    const spots =
      pattern === 'leopard'
        ? [[-0.35, -0.4], [0.22, -0.45], [0.78, -0.35], [-0.78, 0.38], [0.78, 0.42]]
        : [[0.25, -0.45], [0.55, 0.1], [-0.65, 0.45], [0.1, 0.65]]
    for (const [dx, dy] of spots) {
      ctx.beginPath()
      ctx.arc(R * dx, R * dy, R * 0.14, 0.25, Math.PI * 1.75)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  } else if (pattern === 'tiger') {
    // Bold tiger stripes along the big standing body!
    ctx.strokeStyle = ink
    ctx.lineWidth = Math.max(3, R * 0.11)
    for (const dx of [-0.3, 0.15, 0.6, 1.0]) {
      ctx.beginPath()
      ctx.moveTo(R * dx, -R * 0.72)
      ctx.lineTo(R * (dx - 0.05), -R * 0.12)
      ctx.stroke()
    }
    // Forehead "王" mark
    ctx.lineWidth = Math.max(2, R * 0.055)
    const wy = hy - hr * 0.48
    const ww = hr * 0.28
    const wh = hr * 0.28
    ctx.beginPath()
    ctx.moveTo(hx - ww, wy - wh * 0.5); ctx.lineTo(hx + ww, wy - wh * 0.5)
    ctx.moveTo(hx - ww * 0.8, wy); ctx.lineTo(hx + ww * 0.8, wy)
    ctx.moveTo(hx - ww, wy + wh * 0.5); ctx.lineTo(hx + ww, wy + wh * 0.5)
    ctx.moveTo(hx, wy - wh * 0.5); ctx.lineTo(hx, wy + wh * 0.5)
    ctx.stroke()
  }
  ctx.restore()
}

function drawBreedPaws(
  ctx: CanvasRenderingContext2D,
  pattern: string,
  R: number,
  col: { base: string; shade: string; accent: string },
  ink: string,
  lineW: number,
  wiggle: number
): void {
  if (pattern === 'kitten' || pattern === 'bicolor' || pattern === 'longtabby') {
    const pawR = R * 0.2
    const paws =
      pattern === 'longtabby'
        ? [[-1.1, 0.52], [-0.65, 0.54], [0.75, 0.54], [1.2, 0.52]]
        : pattern === 'bicolor'
          ? [[-0.38, 1.02], [0.22, 1.02]]
          : [[-0.42, 0.82], [0.42, 0.82]]
    ctx.fillStyle = pattern === 'bicolor' ? '#ffffff' : col.base
    ctx.strokeStyle = ink
    ctx.lineWidth = lineW * 0.85
    for (const [px, py] of paws) {
      ctx.beginPath()
      ctx.ellipse(px * R, py * R + wiggle * 1.5, pawR * 1.1, pawR * 0.78, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
  }
}

function drawBreedFace(
  ctx: CanvasRenderingContext2D,
  pattern: string,
  head: HeadPose,
  ink: string,
  expr: 'normal' | 'happy' | 'surprised' | 'sleepy',
  blink: boolean,
  isFriendly: boolean
): void {
  const { x: hx, y: hy, r: hr } = head
  const eyeSpan = hr * 0.38
  const eyeY = hy - hr * 0.08
  const eyeR = Math.max(2, Math.min(5, hr * 0.155))

  ctx.save()
  // Rosy cheeks
  ctx.fillStyle = isFriendly ? 'rgba(255, 76, 132, 0.55)' : 'rgba(255, 120, 148, 0.34)'
  ctx.beginPath()
  ctx.ellipse(hx - hr * 0.48, hy + hr * 0.14, hr * 0.16, hr * 0.1, 0, 0, Math.PI * 2)
  ctx.ellipse(hx + hr * 0.48, hy + hr * 0.14, hr * 0.16, hr * 0.1, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = ink
  ctx.fillStyle = ink
  ctx.lineWidth = Math.max(1.8, hr * 0.09)

  // Cheetah black tear marks!
  if (pattern === 'cheetah') {
    ctx.lineWidth = Math.max(2.2, hr * 0.095)
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(hx + side * (eyeSpan - eyeR * 0.2), eyeY + eyeR * 0.6)
      ctx.quadraticCurveTo(hx + side * (eyeSpan * 0.7), hy + hr * 0.18, hx + side * (eyeSpan * 0.45), hy + hr * 0.35)
      ctx.stroke()
    }
  }

  for (const side of [-1, 1]) {
    const ex = hx + side * eyeSpan
    if (expr === 'sleepy' || blink) {
      ctx.beginPath()
      ctx.arc(ex, eyeY + 1, eyeR * 0.9, 0.15 * Math.PI, 0.85 * Math.PI)
      ctx.stroke()
    } else if (expr === 'happy' || pattern === 'god') {
      ctx.beginPath()
      ctx.arc(ex, eyeY + 2, eyeR * 0.95, 1.15 * Math.PI, 1.85 * Math.PI)
      ctx.stroke()
    } else if (expr === 'surprised' || pattern === 'pallas') {
      ctx.beginPath()
      ctx.arc(ex, eyeY, eyeR * 1.35, 0, Math.PI * 2)
      ctx.fillStyle = '#ffe566'
      ctx.fill()
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(ex, eyeY, eyeR * 0.5, 0, Math.PI * 2)
      ctx.fillStyle = ink
      ctx.fill()
    } else if (pattern === 'calico' || pattern === 'lion') {
      ctx.beginPath()
      ctx.arc(ex, eyeY, eyeR, 0, Math.PI)
      ctx.fillStyle = ink
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(ex - eyeR * 1.25, eyeY)
      ctx.lineTo(ex + eyeR * 1.25, eyeY)
      ctx.stroke()
    } else if (pattern === 'tiger' || pattern === 'leopard') {
      ctx.beginPath()
      ctx.arc(ex, eyeY + 1, eyeR * 0.95, 0, Math.PI * 2)
      ctx.fillStyle = ink
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(ex - side * eyeR * 1.25, eyeY - eyeR * 0.55)
      ctx.lineTo(ex + side * eyeR * 1.2, eyeY - eyeR * 1.25)
      ctx.stroke()
    } else if (pattern === 'sphynx') {
      ctx.beginPath()
      ctx.ellipse(ex, eyeY, eyeR * 1.2, eyeR * 0.95, side * -0.15, 0, Math.PI * 2)
      ctx.fillStyle = '#4ec4e8'
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = ink
      ctx.beginPath()
      ctx.arc(ex, eyeY, eyeR * 0.45, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.beginPath()
      ctx.arc(ex, eyeY, eyeR, 0, Math.PI * 2)
      ctx.fillStyle = ink
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(ex - eyeR * 0.3, eyeY - eyeR * 0.3, eyeR * 0.36, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Mouth
  const mouthY = hy + hr * 0.14
  const mouthW = Math.max(2.6, hr * 0.17)
  ctx.strokeStyle = ink
  ctx.lineWidth = Math.max(1.7, hr * 0.08)
  ctx.beginPath()
  ctx.moveTo(hx - mouthW, mouthY)
  ctx.quadraticCurveTo(hx - mouthW * 0.5, mouthY + mouthW * 0.7, hx, mouthY + mouthW * 0.12)
  ctx.quadraticCurveTo(hx + mouthW * 0.5, mouthY + mouthW * 0.7, hx + mouthW, mouthY)
  ctx.stroke()

  if (pattern === 'kitten' || pattern === 'longtabby' || pattern === 'serval') {
    ctx.fillStyle = '#ff6b91'
    ctx.beginPath()
    ctx.ellipse(hx + mouthW * 0.16, mouthY + mouthW * 0.55, mouthW * 0.35, mouthW * 0.42, 0.15, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = Math.max(1.2, hr * 0.055)
    ctx.stroke()
  }

  // Nose
  ctx.fillStyle = pattern === 'lion' || pattern === 'tiger' ? '#c94c4c' : '#ff7092'
  ctx.beginPath()
  const noseR = pattern === 'lion' || pattern === 'tiger' ? hr * 0.11 : hr * 0.075
  ctx.ellipse(hx, mouthY - mouthW * 0.28, noseR * 1.25, noseR * 0.85, 0, 0, Math.PI * 2)
  ctx.fill()

  // Whiskers
  if (hr >= 12) {
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.4
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(hx + side * hr * 0.56, hy + hr * 0.05)
      ctx.lineTo(hx + side * hr * 0.94, hy)
      ctx.moveTo(hx + side * hr * 0.56, hy + hr * 0.2)
      ctx.lineTo(hx + side * hr * 0.92, hy + hr * 0.26)
      ctx.stroke()
    }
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
  const ink = palette.id === 'midnight' ? '#191229' : palette.ink
  ctx.save()
  ctx.beginPath()
  const segs = 18
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2
    const b = 1 + 0.09 * Math.sin(a * 9)
    const x = Math.cos(a) * r * b + boil(seed + i, frame, 0.6)
    const y = Math.sin(a) * r * b + boil(seed + i + 20, frame, 0.6)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fillStyle = '#968d82'
  ctx.fill()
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

  if (rank < 0) {
    ctx.translate(w / 2, h / 2)
    drawHairball(ctx, Math.min(w, h) * 0.34, palette, 1, 99)
  } else {
    const b = getBreedBounds(rank)
    const bw = b.maxX - b.minX
    const bh = b.maxY - b.minY
    const scaleR = Math.min((w * 0.86) / bw, (h * 0.86) / bh)
    const cx = (b.minX + b.maxX) / 2
    const cy = (b.minY + b.maxY) / 2
    ctx.translate(w / 2 - cx * scaleR, h / 2 - cy * scaleR)
    drawCatGraphic(ctx, rank, scaleR, traits, palette, 1, { seed: rank * 13 + 7 })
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
    ctx.fillStyle = palette.id === 'midnight' ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.045)'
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
      ctx.translate(px, 42)
      ctx.globalAlpha = 0.88
      if (preview.rank >= 0) {
        const breed = CAT_BREEDS[preview.rank]
        const eff = effectiveTraits(preview.traits)
        let sc = 1
        if (eff.has('miniature')) sc *= 0.78
        if (eff.has('royal')) sc *= 1.25
        drawCatGraphic(ctx, preview.rank, breed.radius * sc, preview.traits, palette, frame)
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
        ctx.fillStyle = '#1e2e52'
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
      const s = Math.sin((ent.squash / 0.36) * Math.PI) * 0.16
      ctx.scale(1 + s, 1 - s)
    }

    // Shift back by Matter.js center-of-mass offset so graphics match physics 100%!
    ctx.translate(-ent.comOffsetX, -ent.comOffsetY)

    const seed = Number(ent.id.split('_')[1] || 1)
    if (ent.kind === 'hairball') {
      drawHairball(ctx, ent.radius, palette, frame, seed)
    } else {
      const blink = Math.sin(time * 1.7 + ent.blinkPhase) > 0.965
      const speed = Math.hypot(ent.body.velocity.x, ent.body.velocity.y)
      drawCatGraphic(ctx, ent.rank, ent.radius, ent.traits, palette, frame, {
        seed,
        expression: ent.expression,
        blink,
        cratedHands: ent.cratedHands,
        wiggle: speed > 2.2 ? Math.sin(time * 26 + seed) : 0,
      })
    }

    ctx.restore()
  }
}
