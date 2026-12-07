export type PaletteId = 'sunny' | 'berry' | 'matcha' | 'midnight'

export interface Palette {
  id: PaletteId
  name: string
  swatch: string
  bg: string
  bgPattern: string
  panel: string
  yardBg: string
  yardInner: string
  ink: string
  muted: string
  accent: string
  accent2: string
  accent3: string
  gold: string
  fish: string
  danger: string
  good: string
  bad: string
  cardBg: string
  catColors: string[]
}

export const PALETTES: Record<PaletteId, Palette> = {
  sunny: {
    id: 'sunny',
    name: 'ひなたの庭',
    swatch: '#67c587',
    bg: '#f5ecd7',
    bgPattern: '#eadcb8',
    panel: '#fff9eb',
    yardBg: '#73c686',
    yardInner: '#fffbf0',
    ink: '#241c24',
    muted: '#6e6268',
    accent: '#ff6b57',
    accent2: '#4ea8de',
    accent3: '#ffd166',
    gold: '#f4b41a',
    fish: '#38a3d1',
    danger: '#e84855',
    good: '#2fa866',
    bad: '#d94f70',
    cardBg: '#fffdf7',
    catColors: [
      '#ffe5b4', // A まめねこ
      '#f4f1ea', // 2 くつした
      '#ffad5a', // 3 ちゃとら
      '#fff4e0', // 4 みけ
      '#ffd875', // 5 ながねこ
      '#b7c9d9', // 6 さばとら
      '#ece2f8', // 7 ぺるしゃ
      '#e6b89c', // 8 すこてぃ
      '#f2e3c9', // 9 しゃむ
      '#c86d51', // 10 ぼすねこ
      '#ffdf6b', // J まねきねこ
      '#b388eb', // Q おうさまねこ
      '#ff99c8', // K おおねこ様
    ],
  },
  berry: {
    id: 'berry',
    name: 'ベリーソーダ',
    swatch: '#f05d88',
    bg: '#fdebf3',
    bgPattern: '#f7d5e5',
    panel: '#fff8fb',
    yardBg: '#6ec4f2',
    yardInner: '#fffafc',
    ink: '#261830',
    muted: '#735e7d',
    accent: '#f05d88',
    accent2: '#4cc9f0',
    accent3: '#ffe066',
    gold: '#ffb703',
    fish: '#4895ef',
    danger: '#e63946',
    good: '#2ec4b6',
    bad: '#d90429',
    cardBg: '#ffffff',
    catColors: [
      '#ffe6a7',
      '#f8f5ff',
      '#ff9f68',
      '#fff1e6',
      '#ffda79',
      '#a8d0e6',
      '#e5d4ff',
      '#f3b0c3',
      '#f5e1ce',
      '#d96b6b',
      '#ffe169',
      '#c77dff',
      '#ff70a6',
    ],
  },
  matcha: {
    id: 'matcha',
    name: 'まっちゃ茶房',
    swatch: '#84b572',
    bg: '#eef0e2',
    bgPattern: '#dce2cb',
    panel: '#fbfaf3',
    yardBg: '#84b572',
    yardInner: '#fdfcf6',
    ink: '#25231e',
    muted: '#6c695d',
    accent: '#e07a5f',
    accent2: '#5c8d89',
    accent3: '#f2cc8f',
    gold: '#e09f3e',
    fish: '#3d84a8',
    danger: '#c84b31',
    good: '#4d9078',
    bad: '#b4436c',
    cardBg: '#fffef9',
    catColors: [
      '#f6e7cb',
      '#f3f1eb',
      '#e9a66b',
      '#fbf2e1',
      '#e8c97e',
      '#b7c5bf',
      '#e6dfd9',
      '#d8a48f',
      '#ebd9c0',
      '#b36a5e',
      '#f4d35e',
      '#9d79bc',
      '#ee964b',
    ],
  },
  midnight: {
    id: 'midnight',
    name: 'よるのこたつ',
    swatch: '#9b72cf',
    bg: '#211c33',
    bgPattern: '#2c2544',
    panel: '#31294b',
    yardBg: '#463a6b',
    yardInner: '#29223f',
    ink: '#f7f1ff',
    muted: '#b5a8d1',
    accent: '#ff758f',
    accent2: '#64dfdf',
    accent3: '#ffe58f',
    gold: '#ffd166',
    fish: '#72efdd',
    danger: '#ff5c77',
    good: '#56e39f',
    bad: '#ff6b8b',
    cardBg: '#393058',
    catColors: [
      '#ffe5b4',
      '#eef0f8',
      '#ffaa64',
      '#fff0db',
      '#ffe07a',
      '#9dc2e0',
      '#e4d4ff',
      '#e5b49b',
      '#f0dfc4',
      '#d97262',
      '#ffe066',
      '#c89eff',
      '#ff8fab',
    ],
  },
}

export const PALETTE_ORDER: PaletteId[] = ['sunny', 'berry', 'matcha', 'midnight']

export function applyPaletteToDom(palette: Palette): void {
  const root = document.documentElement.style
  root.setProperty('--bg', palette.bg)
  root.setProperty('--bg-pattern', palette.bgPattern)
  root.setProperty('--panel', palette.panel)
  root.setProperty('--yard-bg', palette.yardBg)
  root.setProperty('--yard-inner', palette.yardInner)
  root.setProperty('--ink', palette.ink)
  root.setProperty('--muted', palette.muted)
  root.setProperty('--accent', palette.accent)
  root.setProperty('--accent2', palette.accent2)
  root.setProperty('--accent3', palette.accent3)
  root.setProperty('--gold', palette.gold)
  root.setProperty('--fish', palette.fish)
  root.setProperty('--danger', palette.danger)
  root.setProperty('--good', palette.good)
  root.setProperty('--bad', palette.bad)
  root.setProperty('--card-bg', palette.cardBg)
  document.documentElement.dataset.theme = palette.id
}
