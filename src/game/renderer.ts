import { CAT_BREEDS, type TraitId } from '../data/cats'
import type { Palette } from '../data/palettes'
import {
  DANGER_Y,
  OVERFLOW_LIMIT,
  YARD_H,
  YARD_W,
  computeCatDimensions,
  effectiveTraits,
  type NekopileEngine,
  type YardEntity,
} from './engine'
import { getSprite } from './sprites'

export interface DragPreview {
  active: boolean
  x: number
  rank: number // -1 for hairball, -2 for trainer
  traits: TraitId[]
  label?: string
}

const SCUFF_MARKS: Array<[number, number, number]> = [
  [54, 128, 18],
  [274, 112, 16],
  [146, 198, 22],
  [298, 254, 18],
  [82, 294, 20],
  [218, 342, 24],
  [124, 396, 18],
  [306, 388, 16],
]

export function drawCatPortrait(
  canvas: HTMLCanvasElement,
  rank: number,
  _traits: TraitId[],
  palette: Palette
): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = canvas.clientWidth || 70
  const h = canvas.clientHeight || 58
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.save()
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, w, h)

  const key = rank < 0 ? 'hairball' : CAT_BREEDS[rank]?.spriteKey ?? 'cat_0'
  const img = getSprite(key)
  if (img) {
    const pad = 4
    const availW = w - pad * 2
    const availH = h - pad * 2
    const sizeHint = rank === 0 ? 0.72 : rank === 1 ? 0.8 : rank === 2 ? 0.88 : 1.0
    const sc = Math.min(availW / img.naturalWidth, availH / img.naturalHeight) * sizeHint
    const dw = img.naturalWidth * sc
    const dh = img.naturalHeight * sc
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh)
  } else {
    // Crisp minimal fallback dot while PNG loads
    ctx.fillStyle = palette.accent3
    ctx.strokeStyle = palette.ink
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.28, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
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
    ctx.save()
    ctx.scale(dpr, dpr)

    if (engine.shakeTime > 0) {
      const sx = (Math.random() - 0.5) * engine.shakePower * 2
      const sy = (Math.random() - 0.5) * engine.shakePower * 2
      ctx.translate(sx, sy)
    }

    // Flat warm earth/dirt pit (Dogpile aesthetic!)
    ctx.fillStyle = palette.pitBg
    ctx.fillRect(0, 0, YARD_W, YARD_H)

    // Sparse cute flat dirt scuff marks
    ctx.strokeStyle = palette.pitMark
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    for (const [mx, my, mw] of SCUFF_MARKS) {
      ctx.beginPath()
      ctx.moveTo(mx, my)
      ctx.quadraticCurveTo(mx + mw * 0.5, my - 4, mx + mw, my)
      ctx.stroke()
    }

    // Danger overflow line
    const dangerRatio = engine.overflowTimer / OVERFLOW_LIMIT
    ctx.save()
    ctx.strokeStyle = dangerRatio > 0 ? palette.danger : palette.pitMark
    ctx.globalAlpha = dangerRatio > 0 ? 0.75 + Math.sin(engine.time * 12) * 0.25 : 0.45
    ctx.lineWidth = dangerRatio > 0 ? 3 : 2
    ctx.setLineDash([7, 7])
    ctx.beginPath()
    ctx.moveTo(8, DANGER_Y)
    ctx.lineTo(YARD_W - 8, DANGER_Y)
    ctx.stroke()
    ctx.restore()

    if (engine.overflowTimer > 0.1) {
      const left = Math.max(0, OVERFLOW_LIMIT - engine.overflowTimer)
      ctx.save()
      ctx.fillStyle = palette.danger
      ctx.strokeStyle = palette.ink
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.roundRect(YARD_W / 2 - 74, 12, 148, 28, 14)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#ffffff'
      ctx.font = '900 13px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(`あふれ注意! ${left.toFixed(1)}s`, YARD_W / 2, 26)
      ctx.restore()
    }

    // Drag drop guide line & preview cat sprite
    if (preview.active) {
      const isDroppableBody = preview.rank >= -1
      const dims = isDroppableBody ? computeCatDimensions(preview.rank, preview.traits) : null
      const margin = dims ? dims.marginX : 28
      const py = dims ? dims.spawnY : 42
      const px = Math.max(margin, Math.min(YARD_W - margin, preview.x))

      ctx.save()
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2.5
      ctx.setLineDash([6, 6])
      ctx.globalAlpha = 0.7
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(px, YARD_H - 6)
      ctx.stroke()
      ctx.restore()

      ctx.save()
      ctx.translate(px, py)
      ctx.globalAlpha = 0.9
      if (dims) {
        const img = getSprite(dims.key)
        if (img) {
          ctx.drawImage(img, -dims.drawW / 2, -dims.drawH / 2, dims.drawW, dims.drawH)
        }
      } else {
        ctx.fillStyle = palette.accent3
        ctx.strokeStyle = palette.ink
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.arc(0, 0, 20, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = palette.ink
        ctx.font = '900 11px sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(preview.label ?? 'USE', 0, 1)
      }
      ctx.restore()
    }

    // Yard entities
    for (const ent of engine.entities.values()) {
      this.renderEntity(ctx, ent, palette, engine.time)
    }

    // Live Matter.js polygon collider debug overlay
    if (engine.debugColliders) {
      ctx.save()
      ctx.strokeStyle = '#00f5d4'
      ctx.fillStyle = 'rgba(0, 245, 212, 0.16)'
      ctx.lineWidth = 1.5
      for (const ent of engine.entities.values()) {
        const parts = ent.body.parts.length > 1 ? ent.body.parts.slice(1) : [ent.body]
        for (const p of parts) {
          if (p.vertices.length < 3) continue
          ctx.beginPath()
          ctx.moveTo(p.vertices[0].x, p.vertices[0].y)
          for (let i = 1; i < p.vertices.length; i++) {
            ctx.lineTo(p.vertices[i].x, p.vertices[i].y)
          }
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
        }
      }
      ctx.restore()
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
    time: number
  ): void {
    ctx.save()
    ctx.translate(ent.body.position.x, ent.body.position.y)
    ctx.rotate(ent.body.angle)

    if (ent.squash > 0) {
      const s = Math.sin((ent.squash / 0.36) * Math.PI) * 0.16
      ctx.scale(1 + s, 1 - s)
    }

    // Shift back by Matter.js center-of-mass offset so sprite matches colliders 100%!
    ctx.translate(-ent.comOffsetX, -ent.comOffsetY)

    const key = ent.kind === 'hairball' ? 'hairball' : CAT_BREEDS[ent.rank].spriteKey
    const img = getSprite(key)
    if (img) {
      ctx.drawImage(img, -ent.drawW / 2, -ent.drawH / 2, ent.drawW, ent.drawH)
    } else {
      ctx.fillStyle = palette.accent3
      ctx.strokeStyle = palette.ink
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(0, 0, ent.radius, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }

    // Crisp flat trait overlays on top of sprites
    const eff = effectiveTraits(ent.traits)

    // Cardboard box overlay for Crated (ダンボール)
    if (ent.cratedHands > 0) {
      ctx.save()
      const bw = ent.drawW * 0.88
      const bh = ent.drawH * 0.56
      ctx.fillStyle = '#d9a56c'
      ctx.strokeStyle = palette.ink
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.roundRect(-bw / 2, 0, bw, bh, 4)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#faedcd'
      ctx.fillRect(-bw * 0.12, 0, bw * 0.24, bh * 0.42)
      ctx.restore()
    }

    // Fleas buzzing dots
    if (ent.traits.includes('fleas')) {
      ctx.fillStyle = palette.ink
      for (let i = 0; i < 3; i++) {
        const a = time * 4 + i * 2.1
        ctx.beginPath()
        ctx.arc(Math.cos(a) * ent.rx * 0.85, Math.sin(a * 1.3) * ent.ry * 0.85, 2.5, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // Sleepy Zzz
    if (eff.has('sleepy')) {
      ctx.fillStyle = '#ffffff'
      ctx.strokeStyle = palette.ink
      ctx.lineWidth = 3
      ctx.font = `900 ${Math.max(11, Math.round(ent.radius * 0.45))}px sans-serif`
      ctx.textAlign = 'center'
      const zy = -ent.ry * 0.72 + Math.sin(time * 3) * 2
      ctx.strokeText('Zzz', ent.rx * 0.45, zy)
      ctx.fillText('Zzz', ent.rx * 0.45, zy)
    }

    ctx.restore()
  }
}
