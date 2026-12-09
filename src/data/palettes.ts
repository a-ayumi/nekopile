export type PaletteId = 'sunny' | 'berry' | 'matcha' | 'midnight'

export interface Palette {
  id: PaletteId
  name: string
  swatch: string
  sky: string
  cloud: string
  hill: string
  grass: string
  tree: string
  trunk: string
  pitBg: string
  pitMark: string
  panel: string
  cardBg: string
  ink: string
  uiInk: string
  muted: string
  accent: string
  accent2: string
  accent3: string
  gold: string
  fish: string
  danger: string
  good: string
  bad: string
}

export const PALETTES: Record<PaletteId, Palette> = {
  sunny: {
    id: 'sunny',
    name: 'ひなた公園',
    swatch: '#45a858',
    sky: '#9db8ff',
    cloud: '#ffffff',
    hill: '#9e92cc',
    grass: '#b9df5c',
    tree: '#45a858',
    trunk: '#8f5e3e',
    pitBg: '#b87c4b',
    pitMark: '#965d35',
    panel: '#fffdf7',
    cardBg: '#ffffff',
    ink: '#18181c',
    uiInk: '#18181c',
    muted: '#5e6270',
    accent: '#f05a28',
    accent2: '#5cb8ff',
    accent3: '#ffca2c',
    gold: '#f5c12e',
    fish: '#38a3d1',
    danger: '#e63e4c',
    good: '#32a86b',
    bad: '#d9486b',
  },
  berry: {
    id: 'berry',
    name: 'キャンディ公園',
    swatch: '#f04f88',
    sky: '#ffd1e6',
    cloud: '#fff8fc',
    hill: '#c9a6e8',
    grass: '#8de4c8',
    tree: '#3db89f',
    trunk: '#7d5678',
    pitBg: '#a36a5a',
    pitMark: '#824f42',
    panel: '#fffafc',
    cardBg: '#ffffff',
    ink: '#201630',
    uiInk: '#201630',
    muted: '#6c5a80',
    accent: '#f04f88',
    accent2: '#57b8eb',
    accent3: '#ffe052',
    gold: '#f5b81d',
    fish: '#489be8',
    danger: '#e03657',
    good: '#27b08e',
    bad: '#d63668',
  },
  matcha: {
    id: 'matcha',
    name: 'まっちゃ庭園',
    swatch: '#9dc274',
    sky: '#f5edd6',
    cloud: '#ffffff',
    hill: '#b8c79d',
    grass: '#9dc274',
    tree: '#4e8a57',
    trunk: '#7a5943',
    pitBg: '#c28f5e',
    pitMark: '#9e7045',
    panel: '#fcf9ee',
    cardBg: '#ffffff',
    ink: '#1b291f',
    uiInk: '#1b291f',
    muted: '#57665a',
    accent: '#e06543',
    accent2: '#4b8f94',
    accent3: '#f2c350',
    gold: '#e6a62e',
    fish: '#3e8599',
    danger: '#c94338',
    good: '#3d8a62',
    bad: '#b84463',
  },
  midnight: {
    id: 'midnight',
    name: 'よるの公園',
    swatch: '#383f78',
    sky: '#252c59',
    cloud: '#4b538a',
    hill: '#383f78',
    grass: '#2d5956',
    tree: '#1e3d3f',
    trunk: '#3d3042',
    pitBg: '#473652',
    pitMark: '#34263d',
    panel: '#f5f2ff',
    cardBg: '#ffffff',
    ink: '#14141c',
    uiInk: '#f5f2ff',
    muted: '#625d7a',
    accent: '#ff6b7a',
    accent2: '#63d2e8',
    accent3: '#ffd166',
    gold: '#ffd166',
    fish: '#4bc4de',
    danger: '#ff5468',
    good: '#45c48e',
    bad: '#e05882',
  },
}

export const PALETTE_ORDER: PaletteId[] = ['sunny', 'berry', 'matcha', 'midnight']

export function applyPaletteToDom(palette: Palette): void {
  const root = document.documentElement.style
  root.setProperty('--sky', palette.sky)
  root.setProperty('--cloud', palette.cloud)
  root.setProperty('--hill', palette.hill)
  root.setProperty('--grass', palette.grass)
  root.setProperty('--tree', palette.tree)
  root.setProperty('--trunk', palette.trunk)
  root.setProperty('--pit-bg', palette.pitBg)
  root.setProperty('--pit-mark', palette.pitMark)
  root.setProperty('--panel', palette.panel)
  root.setProperty('--card-bg', palette.cardBg)
  root.setProperty('--ink', palette.ink)
  root.setProperty('--ui-ink', palette.uiInk)
  root.setProperty('--muted', palette.muted)
  root.setProperty('--accent', palette.accent)
  root.setProperty('--accent2', palette.accent2)
  root.setProperty('--accent3', palette.accent3)
  root.setProperty('--gold', palette.gold)
  root.setProperty('--fish', palette.fish)
  root.setProperty('--danger', palette.danger)
  root.setProperty('--good', palette.good)
  root.setProperty('--bad', palette.bad)
  document.documentElement.dataset.theme = palette.id
}
