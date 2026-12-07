export type PaletteId = 'sunny' | 'berry' | 'matcha' | 'midnight'

export interface CatColorPair {
  base: string
  shade: string // Hue-shifted shading (never muddy black)
  accent: string
}

export interface Palette {
  id: PaletteId
  name: string
  swatch: string
  bg: string // Richer outer table/mat color (60%)
  bgPattern: string
  panel: string // Warm paper card (30%)
  yardBg: string // Yard outer frame
  yardInner: string // Bright high-contrast play pit
  ink: string // Tinted deep ink (never harsh #000)
  muted: string
  accent: string // Primary pop accent (10%)
  accent2: string
  accent3: string
  gold: string
  fish: string
  danger: string
  good: string
  bad: string
  cardBg: string
  catColors: CatColorPair[]
}

export const PALETTES: Record<PaletteId, Palette> = {
  sunny: {
    id: 'sunny',
    name: 'ひなたの庭',
    swatch: '#57b878',
    bg: '#e5d4b3',
    bgPattern: '#d7c29b',
    panel: '#fff8e8',
    yardBg: '#57b878',
    yardInner: '#fffdf4',
    ink: '#291d28',
    muted: '#6e5c66',
    accent: '#ff5d4d',
    accent2: '#3f9fd6',
    accent3: '#ffd24c',
    gold: '#f5b016',
    fish: '#2e9cca',
    danger: '#e63e51',
    good: '#299c5e',
    bad: '#d1436a',
    cardBg: '#fffef9',
    catColors: [
      { base: '#ffe29a', shade: '#f2b866', accent: '#ff96a8' }, // A まめねこ
      { base: '#f7f3eb', shade: '#d9cfc5', accent: '#352b3d' }, // 2 くつした
      { base: '#ff9f4a', shade: '#e06d3b', accent: '#c94c24' }, // 3 ちゃとら
      { base: '#fff3dc', shade: '#e8d2b5', accent: '#ff7b3b' }, // 4 みけ
      { base: '#ffd452', shade: '#eb9f34', accent: '#d97229' }, // 5 ながねこ
      { base: '#adc5db', shade: '#7c94b5', accent: '#4f6482' }, // 6 さばとら
      { base: '#eadcfc', shade: '#c2a6e6', accent: '#ff5d73' }, // 7 ぺるしゃ
      { base: '#e5af8e', shade: '#c47f66', accent: '#9e5a49' }, // 8 すこてぃ
      { base: '#f5e4c8', shade: '#d4b896', accent: '#5e3d31' }, // 9 しゃむ
      { base: '#c9654b', shade: '#993b3b', accent: '#fff4de' }, // 10 ぼすねこ
      { base: '#ffdb4d', shade: '#e8a21e', accent: '#e63946' }, // J まねきねこ
      { base: '#b180f0', shade: '#8050c9', accent: '#ffd24c' }, // Q おうさまねこ
      { base: '#ff8ec7', shade: '#de5b9d', accent: '#ffd24c' }, // K おおねこ様
    ],
  },
  berry: {
    id: 'berry',
    name: 'ベリーソーダ',
    swatch: '#ef4f82',
    bg: '#f2c8db',
    bgPattern: '#e6b2ca',
    panel: '#fff7fb',
    yardBg: '#57b8eb',
    yardInner: '#fffcfe',
    ink: '#281633',
    muted: '#745680',
    accent: '#ef4f82',
    accent2: '#42b8e8',
    accent3: '#ffe052',
    gold: '#f7a800',
    fish: '#3b8be8',
    danger: '#e0314b',
    good: '#22b3a2',
    bad: '#d12c56',
    cardBg: '#ffffff',
    catColors: [
      { base: '#ffe299', shade: '#f2b161', accent: '#ff7aa2' },
      { base: '#f8f4ff', shade: '#d8cce8', accent: '#362347' },
      { base: '#ff965a', shade: '#de5f45', accent: '#c23b2b' },
      { base: '#fff1e6', shade: '#ebd0c1', accent: '#ff7340' },
      { base: '#ffd966', shade: '#eba038', accent: '#d96b27' },
      { base: '#9ecae6', shade: '#6f96c4', accent: '#486794' },
      { base: '#e5d1ff', shade: '#bc99eb', accent: '#ef4f82' },
      { base: '#f2a7bc', shade: '#cf7495', accent: '#a84c72' },
      { base: '#f5dfc8', shade: '#d4b094', accent: '#5c3832' },
      { base: '#d96268', shade: '#a6384a', accent: '#fff4e6' },
      { base: '#ffde59', shade: '#eba31e', accent: '#ef4f82' },
      { base: '#be75ff', shade: '#8944d6', accent: '#ffe052' },
      { base: '#ff6ea5', shade: '#d93d7e', accent: '#ffe052' },
    ],
  },
  matcha: {
    id: 'matcha',
    name: 'まっちゃ茶房',
    swatch: '#75a865',
    bg: '#cfd9be',
    bgPattern: '#becba8',
    panel: '#faf8ef',
    yardBg: '#75a865',
    yardInner: '#fdfcf5',
    ink: '#212922',
    muted: '#5d6b5e',
    accent: '#de6e4b',
    accent2: '#4d8a86',
    accent3: '#f0c36d',
    gold: '#de962c',
    fish: '#3a7d9e',
    danger: '#c44233',
    good: '#418a6c',
    bad: '#b03e62',
    cardBg: '#fffef8',
    catColors: [
      { base: '#f5e1b8', shade: '#d9b57e', accent: '#e0897b' },
      { base: '#f4f2ea', shade: '#d6d2c3', accent: '#2c332d' },
      { base: '#e89d58', shade: '#c46c39', accent: '#9e4724' },
      { base: '#faf0db', shade: '#dfd0b4', accent: '#de7845' },
      { base: '#e8c468', shade: '#c7933a', accent: '#a66b24' },
      { base: '#aebfc0', shade: '#7d9499', accent: '#4d656b' },
      { base: '#e6dfd6', shade: '#c2b6aa', accent: '#c44233' },
      { base: '#d69c85', shade: '#b06d5d', accent: '#85493e' },
      { base: '#ebd8bc', shade: '#c9ad8b', accent: '#543a2e' },
      { base: '#b56355', shade: '#873b38', accent: '#faf0db' },
      { base: '#f2cd4e', shade: '#cf9823', accent: '#c44233' },
      { base: '#9b73bd', shade: '#6e4994', accent: '#f0c36d' },
      { base: '#eb8c4b', shade: '#c2572d', accent: '#f0c36d' },
    ],
  },
  midnight: {
    id: 'midnight',
    name: 'よるのこたつ',
    swatch: '#966bd1',
    bg: '#191429',
    bgPattern: '#241d3a',
    panel: '#2d2447',
    yardBg: '#524080',
    yardInner: '#241c3b',
    ink: '#f7f0ff',
    muted: '#b4a5d6',
    accent: '#ff6e8a',
    accent2: '#5ce1e6',
    accent3: '#ffe169',
    gold: '#ffd166',
    fish: '#64dfdf',
    danger: '#ff5470',
    good: '#4be39c',
    bad: '#ff668c',
    cardBg: '#372c57',
    catColors: [
      { base: '#ffe29e', shade: '#e8ad5a', accent: '#ff7fa3' },
      { base: '#f0f0fa', shade: '#c3c0de', accent: '#231b36' },
      { base: '#ffa357', shade: '#db6c3b', accent: '#b84225' },
      { base: '#fff0d9', shade: '#dec3a4', accent: '#ff7847' },
      { base: '#ffd966', shade: '#e09a31', accent: '#c46a21' },
      { base: '#9cc2e3', shade: '#6d91bd', accent: '#45618a' },
      { base: '#e6d4ff', shade: '#ba9ce8', accent: '#ff6e8a' },
      { base: '#e5ad95', shade: '#bd7966', accent: '#8f4d43' },
      { base: '#f0dec4', shade: '#c9ac8b', accent: '#54362d' },
      { base: '#d96b5b', shade: '#a33e3e', accent: '#fff0d9' },
      { base: '#ffde59', shade: '#de9d1d', accent: '#ff5470' },
      { base: '#c494ff', shade: '#8d59d6', accent: '#ffe169' },
      { base: '#ff85b3', shade: '#d44c84', accent: '#ffe169' },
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
