// Hand-drawn cartoon SVG icons — replaces OS emojis with unified bold ink-stroke art

const SVG_NS = 'http://www.w3.org/2000/svg'

export type IconName =
  | 'paw'
  | 'coin'
  | 'fish'
  | 'book'
  | 'soundOn'
  | 'soundOff'
  | 'restart'
  | 'cards'
  | 'shop'
  | 'wash'
  | 'ribbon'
  | 'scissors'
  | 'soap'
  | 'catnip'
  | 'bell'
  | 'leash'
  | 'hairball'
  | 'crown'
  | 'dice'
  | 'heart'
  | 'star'
  | 'spark'
  | 'box'
  | 'zzz'
  | 'bolt'
  | 'glasses'
  | 'planet'
  | 'rocket'
  | 'pillow'
  | 'flea'
  | 'feather'
  | 'shrink'
  | 'grow'
  | 'hourglass'
  | 'run'
  | 'warn'

type SvgPiece =
  | { t: 'path'; d: string; fill?: string; stroke?: string; sw?: number }
  | { t: 'circle'; cx: number; cy: number; r: number; fill?: string; stroke?: string; sw?: number }
  | { t: 'ellipse'; cx: number; cy: number; rx: number; ry: number; fill?: string; stroke?: string; sw?: number }
  | { t: 'rect'; x: number; y: number; w: number; h: number; rx?: number; fill?: string; stroke?: string; sw?: number }

const INK = 'var(--ink)'

const ICON_DATA: Record<IconName, SvgPiece[]> = {
  paw: [
    { t: 'ellipse', cx: 12, cy: 15.5, rx: 5.5, ry: 4.4, fill: 'var(--accent)' },
    { t: 'circle', cx: 6.2, cy: 10, r: 2.3, fill: 'var(--accent)' },
    { t: 'circle', cx: 10.2, cy: 7.4, r: 2.3, fill: 'var(--accent)' },
    { t: 'circle', cx: 14.5, cy: 7.6, r: 2.3, fill: 'var(--accent)' },
    { t: 'circle', cx: 18, cy: 10.6, r: 2.2, fill: 'var(--accent)' },
  ],
  coin: [
    { t: 'circle', cx: 12, cy: 12, r: 9.2, fill: 'var(--gold)' },
    { t: 'circle', cx: 12, cy: 12, r: 6.2, fill: 'none', sw: 1.8 },
    { t: 'path', d: 'M12 8.2v7.6M10 10.2c0-1 3.8-1 3.8 0.4s-3.8 1.2-3.8 2.6c0 1.2 4 1.2 4 0', fill: 'none', sw: 2 },
  ],
  fish: [
    { t: 'path', d: 'M18 12c-2.8-4.5-8.5-5-12.5-1.2L3 8.2v7.6l2.5-2.6C9.5 17 15.2 16.5 18 12z', fill: 'var(--fish)' },
    { t: 'path', d: 'M17.5 12l3.8-3.5v7z', fill: 'var(--fish)' },
    { t: 'circle', cx: 9.5, cy: 11.2, r: 1.2, fill: INK, stroke: 'none' },
  ],
  book: [
    { t: 'path', d: 'M4 5.5c2.5-1 6-.8 8 1 2-1.8 5.5-2 8-1v13c-2.5-1-6-.8-8 1-2-1.8-5.5-2-8-1z', fill: 'var(--accent3)' },
    { t: 'path', d: 'M12 6.5v13', fill: 'none', sw: 2.2 },
  ],
  soundOn: [
    { t: 'path', d: 'M4 9.5h4l5-4v13l-5-4H4z', fill: 'var(--accent2)' },
    { t: 'path', d: 'M16.2 9.2c1.5 1.5 1.5 4.1 0 5.6M18.8 6.8c2.8 2.8 2.8 7.6 0 10.4', fill: 'none', sw: 2.2 },
  ],
  soundOff: [
    { t: 'path', d: 'M4 9.5h4l5-4v13l-5-4H4z', fill: 'var(--muted)' },
    { t: 'path', d: 'M16 9l5 6M21 9l-5 6', fill: 'none', stroke: 'var(--danger)', sw: 2.5 },
  ],
  restart: [
    { t: 'path', d: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3', fill: 'none', sw: 2.6 },
    { t: 'path', d: 'M17.5 3.5v4.2h-4.2', fill: 'none', sw: 2.6 },
  ],
  cards: [
    { t: 'rect', x: 3.5, y: 5.5, w: 11, h: 14, rx: 2.5, fill: 'var(--card-bg)' },
    { t: 'rect', x: 9, y: 3.5, w: 11, h: 14, rx: 2.5, fill: 'var(--accent3)' },
    { t: 'circle', cx: 14.5, cy: 10.5, r: 2.2, fill: 'var(--accent)' },
  ],
  shop: [
    { t: 'path', d: 'M3.5 9.5h17v10h-17z', fill: 'var(--card-bg)' },
    { t: 'path', d: 'M2.5 9.5l2-5h15l2 5c-1.5 2-3.5 2-4.8 0-1.4 2-3.4 2-4.7 0-1.3 2-3.3 2-4.7 0-1.3 2-3.3 2-4.8 0z', fill: 'var(--accent)' },
    { t: 'rect', x: 9.5, y: 13.5, w: 5, h: 6, rx: 1, fill: 'var(--accent3)' },
  ],
  wash: [
    { t: 'circle', cx: 9, cy: 14, r: 5.2, fill: 'var(--accent2)' },
    { t: 'circle', cx: 16.5, cy: 10, r: 3.8, fill: 'var(--accent2)' },
    { t: 'circle', cx: 15.5, cy: 17, r: 2.5, fill: 'var(--card-bg)' },
    { t: 'circle', cx: 7.5, cy: 12.2, r: 1.2, fill: '#fff', stroke: 'none' },
  ],
  ribbon: [
    { t: 'path', d: 'M12 12l-7-5v10zM12 12l7-5v10z', fill: 'var(--accent)' },
    { t: 'circle', cx: 12, cy: 12, r: 2.8, fill: 'var(--accent3)' },
  ],
  scissors: [
    { t: 'circle', cx: 7, cy: 17, r: 3, fill: 'var(--accent)' },
    { t: 'circle', cx: 17, cy: 17, r: 3, fill: 'var(--accent)' },
    { t: 'path', d: 'M8.5 14.5L17 4.5M15.5 14.5L7 4.5', fill: 'none', sw: 2.6 },
  ],
  soap: [
    { t: 'rect', x: 4, y: 8.5, w: 16, h: 10, rx: 5, fill: '#ff9ebb' },
    { t: 'circle', cx: 8, cy: 5.5, r: 2, fill: 'var(--accent2)' },
    { t: 'circle', cx: 14, cy: 4.8, r: 1.5, fill: 'var(--accent2)' },
  ],
  catnip: [
    { t: 'path', d: 'M12 20V11M12 13C6 13 4 7.5 6.5 4.5c4 0 5.5 3 5.5 8.5zM12 13c6 0 8-5.5 5.5-8.5-4 0-5.5 3-5.5 8.5z', fill: 'var(--good)' },
  ],
  bell: [
    { t: 'circle', cx: 12, cy: 13, r: 7.2, fill: 'var(--gold)' },
    { t: 'path', d: 'M5.2 13h13.6', fill: 'none', sw: 2.2 },
    { t: 'circle', cx: 12, cy: 16, r: 1.6, fill: INK, stroke: 'none' },
    { t: 'path', d: 'M10 5.5a2 2 0 0 1 4 0', fill: 'none', sw: 2.2 },
  ],
  leash: [
    { t: 'circle', cx: 12, cy: 12, r: 7.5, fill: 'var(--accent)' },
    { t: 'path', d: 'M6.5 9.5c3.5 1.2 7.5.8 11-1.5M6.2 14.5c4-1 8-.6 11.5 1.5M18 16.5c2 1 3 2.5 2.5 4', fill: 'none', sw: 2 },
  ],
  hairball: [
    { t: 'circle', cx: 12, cy: 12, r: 8, fill: '#948b80' },
    { t: 'path', d: 'M8 10c2-2 6-2 7 1s-3 5-6 3c-2-1-1-4 2-3', fill: 'none', sw: 1.8 },
  ],
  crown: [
    { t: 'path', d: 'M3.5 18L5 7l4.5 4.5L12 5l2.5 6.5L19 7l1.5 11z', fill: 'var(--gold)' },
  ],
  dice: [
    { t: 'rect', x: 4, y: 4, w: 16, h: 16, rx: 3.5, fill: 'var(--card-bg)' },
    { t: 'circle', cx: 8.5, cy: 8.5, r: 1.4, fill: INK, stroke: 'none' },
    { t: 'circle', cx: 15.5, cy: 8.5, r: 1.4, fill: INK, stroke: 'none' },
    { t: 'circle', cx: 12, cy: 12, r: 1.4, fill: 'var(--accent)', stroke: 'none' },
    { t: 'circle', cx: 8.5, cy: 15.5, r: 1.4, fill: INK, stroke: 'none' },
    { t: 'circle', cx: 15.5, cy: 15.5, r: 1.4, fill: INK, stroke: 'none' },
  ],
  heart: [
    { t: 'path', d: 'M12 20S4 14.8 4 9.2A4.4 4.4 0 0 1 12 6.8a4.4 4.4 0 0 1 8 2.4C20 14.8 12 20 12 20z', fill: '#ff5d8f' },
  ],
  star: [
    { t: 'path', d: 'M12 3l2.7 5.6 6.2.9-4.5 4.3 1.1 6.2L12 17l-5.5 3 1.1-6.2-4.5-4.3 6.2-.9z', fill: 'var(--gold)' },
  ],
  spark: [
    { t: 'path', d: 'M12 2.5l2.2 6.2 6.3-1.8-3.8 5.2 4.8 4.2-6.5-.5L12 21.5l-2.6-5.7-6.5.5 4.8-4.2-3.8-5.2 6.3 1.8z', fill: 'var(--accent)' },
  ],
  box: [
    { t: 'rect', x: 4, y: 7, w: 16, h: 13, rx: 2, fill: '#d6a472' },
    { t: 'path', d: 'M4 11h16M10 7v6h4V7', fill: '#faedcd' },
  ],
  zzz: [
    { t: 'path', d: 'M5 15h6l-6 5h6M12 5h7l-7 7h7', fill: 'none', stroke: 'var(--accent2)', sw: 2.6 },
  ],
  bolt: [
    { t: 'path', d: 'M13.5 2.5L5.5 13h5.5l-1 8.5 8.5-11H13z', fill: 'var(--accent3)' },
  ],
  glasses: [
    { t: 'circle', cx: 7.5, cy: 13, r: 4, fill: 'var(--accent2)' },
    { t: 'circle', cx: 16.5, cy: 13, r: 4, fill: 'var(--accent2)' },
    { t: 'path', d: 'M11.5 13h1', fill: 'none', sw: 2.6 },
  ],
  planet: [
    { t: 'circle', cx: 12, cy: 12, r: 6.2, fill: 'var(--accent2)' },
    { t: 'path', d: 'M2.5 15.5c4.5 2.5 14.5-1 19-6.5', fill: 'none', stroke: 'var(--gold)', sw: 2.8 },
  ],
  rocket: [
    { t: 'path', d: 'M12 3c4 2.5 5.5 7 5 11.5L12 18l-5-3.5C6.5 10 8 5.5 12 3z', fill: 'var(--accent)' },
    { t: 'circle', cx: 12, cy: 10.5, r: 2, fill: 'var(--card-bg)' },
    { t: 'path', d: 'M9 17.5l3 4 3-4', fill: 'var(--gold)' },
  ],
  pillow: [
    { t: 'rect', x: 3.5, y: 7, w: 17, h: 10, rx: 4.5, fill: '#b8a9f5' },
    { t: 'path', d: 'M7 10.5c3 1.5 7 1.5 10 0', fill: 'none', sw: 2 },
  ],
  flea: [
    { t: 'ellipse', cx: 12, cy: 13, rx: 5, ry: 3.6, fill: '#4a3d47' },
    { t: 'path', d: 'M7 14l-3 3M17 14l3 3M9 16l-2 4M15 16l2 4', fill: 'none', sw: 2 },
  ],
  feather: [
    { t: 'path', d: 'M18.5 4.5c-5 0-10.5 4.5-12 12l2.5 1.5c5.5-1.5 10.5-6.5 9.5-13.5z', fill: 'var(--accent3)' },
    { t: 'path', d: 'M5 20L15 10', fill: 'none', sw: 2.2 },
  ],
  shrink: [
    { t: 'circle', cx: 12, cy: 12, r: 4.2, fill: 'var(--good)' },
    { t: 'path', d: 'M4 4l4 4M20 4l-4 4M4 20l4-4M20 20l-4-4', fill: 'none', sw: 2.2 },
  ],
  grow: [
    { t: 'circle', cx: 12, cy: 12, r: 8, fill: 'var(--bad)' },
    { t: 'path', d: 'M12 7v10M7 12h10', fill: 'none', stroke: '#fff', sw: 2.4 },
  ],
  hourglass: [
    { t: 'path', d: 'M6 4h12l-5 8 5 8H6l5-8z', fill: 'var(--accent3)' },
  ],
  run: [
    { t: 'path', d: 'M4 9h10M7 14h12M5 19h8', fill: 'none', stroke: 'var(--accent2)', sw: 2.6 },
  ],
  warn: [
    { t: 'path', d: 'M12 3.5l9 16.5H3z', fill: 'var(--accent3)' },
    { t: 'path', d: 'M12 9.5v4.5', fill: 'none', sw: 2.6 },
    { t: 'circle', cx: 12, cy: 17, r: 1.2, fill: INK, stroke: 'none' },
  ],
}

export function makeIcon(name: IconName, size = 18): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('width', String(size))
  svg.setAttribute('height', String(size))
  svg.setAttribute('aria-hidden', 'true')
  svg.classList.add('hand-icon')

  const pieces = ICON_DATA[name] ?? ICON_DATA.paw
  for (const p of pieces) {
    let node: SVGElement
    if (p.t === 'path') {
      node = document.createElementNS(SVG_NS, 'path')
      node.setAttribute('d', p.d)
    } else if (p.t === 'circle') {
      node = document.createElementNS(SVG_NS, 'circle')
      node.setAttribute('cx', String(p.cx))
      node.setAttribute('cy', String(p.cy))
      node.setAttribute('r', String(p.r))
    } else if (p.t === 'ellipse') {
      node = document.createElementNS(SVG_NS, 'ellipse')
      node.setAttribute('cx', String(p.cx))
      node.setAttribute('cy', String(p.cy))
      node.setAttribute('rx', String(p.rx))
      node.setAttribute('ry', String(p.ry))
    } else {
      node = document.createElementNS(SVG_NS, 'rect')
      node.setAttribute('x', String(p.x))
      node.setAttribute('y', String(p.y))
      node.setAttribute('width', String(p.w))
      node.setAttribute('height', String(p.h))
      if (p.rx !== undefined) node.setAttribute('rx', String(p.rx))
    }
    node.setAttribute('fill', p.fill ?? 'none')
    if (p.stroke !== 'none') {
      node.setAttribute('stroke', p.stroke ?? INK)
      node.setAttribute('stroke-width', String(p.sw ?? 2.3))
      node.setAttribute('stroke-linecap', 'round')
      node.setAttribute('stroke-linejoin', 'round')
    }
    svg.appendChild(node)
  }
  return svg
}

export const TRAIT_ICON_MAP: Record<string, IconName> = {
  miniature: 'shrink',
  show: 'star',
  extragood: 'heart',
  friendly: 'heart',
  barky: 'spark',
  digs: 'paw',
  pack: 'feather',
  royal: 'grow',
  fostered: 'hourglass',
  timid: 'run',
  crated: 'box',
  sleepy: 'zzz',
  fleas: 'flea',
}

export const TAG_ICON_MAP: Record<string, IconName> = {
  coin_bell: 'bell',
  cat_tax: 'coin',
  fish_feast: 'fish',
  aces_high: 'bolt',
  friendly_persist: 'heart',
  dig_deep: 'paw',
  squint: 'glasses',
  box_club: 'box',
  sleepy_pillow: 'pillow',
  zero_g: 'planet',
  laika: 'rocket',
  ceo: 'crown',
}

export const TRAINER_ICON_MAP: Record<string, IconName> = {
  shop: 'shop',
  catnip: 'catnip',
  bell: 'bell',
  leash: 'leash',
}

export const DISCIPLINE_ICON_MAP: Record<string, IconName> = {
  hairball_drop: 'hairball',
  hairball_card: 'cards',
  crate_yard: 'box',
  sleepy_deck: 'zzz',
  royal_deck: 'grow',
  fleas_deck: 'flea',
}
