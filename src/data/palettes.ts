export type PaletteId = 'sunny' | 'berry' | 'matcha' | 'midnight'

export interface CatColorPair {
  base: string
  shade: string // Risograph overprint / hue-shifted shadow
  accent: string // Spot ink accent
}

export interface Palette {
  id: PaletteId
  name: string
  swatch: string
  bg: string // Uncoated craft/colored paper backdrop
  bgPattern: string // Subtle halftone/dot paper pattern
  panel: string // Warm uncoated cream stock (never sterile #fff)
  yardBg: string // Spot-ink frame
  yardInner: string // Bright warm sketchbook paper
  ink: string // Risograph key ink (Federal Blue, Hunter Green, Indigo, Cream)
  muted: string
  accent: string // Primary spot ink
  accent2: string // Secondary spot ink
  accent3: string // Highlight spot ink
  gold: string
  fish: string
  danger: string
  good: string
  bad: string
  cardBg: string
  catColors: CatColorPair[]
}

export const PALETTES: Record<PaletteId, Palette> = {
  // 1. Risograph Classic: Federal Blue ink + Sunflower + Bright Red + Mint on Cream Paper
  sunny: {
    id: 'sunny',
    name: 'リソ・ひなた絵本',
    swatch: '#eb4d3d',
    bg: '#e6d7bd', // Warm craft mat
    bgPattern: '#d6c3a3',
    panel: '#f7f0df', // Uncoated cream stock
    yardBg: '#2e9e6e', // Riso Mint-Green frame
    yardInner: '#fbf6e9', // Warm off-white paper
    ink: '#1e2e52', // Riso Federal Blue key ink!
    muted: '#5f687a',
    accent: '#eb4d3d', // Riso Bright Red / Vermilion
    accent2: '#3f76d6', // Riso Cornflower Blue
    accent3: '#f5be2e', // Riso Sunflower Yellow
    gold: '#f0ad1a',
    fish: '#3a78c9',
    danger: '#e03e36',
    good: '#289465',
    bad: '#d94862',
    cardBg: '#fcf8ee',
    // All 13 cats strictly harmonized from Riso Sunflower, Vermilion, Mint, Cornflower, Warm Cream & Federal Blue
    catColors: [
      { base: '#fae09e', shade: '#ebb457', accent: '#eb4d3d' }, // A まめねこ (Light Sunflower)
      { base: '#f5efe1', shade: '#d4cab8', accent: '#1e2e52' }, // 2 くつした (Cream + Federal Blue)
      { base: '#f79a52', shade: '#db633b', accent: '#c93c2b' }, // 3 ちゃとら (Fluoro Orange)
      { base: '#f7eedc', shade: '#dfc9ae', accent: '#eb5e38' }, // 4 みけ (Cream + Vermilion + Blue)
      { base: '#f7ca48', shade: '#de9528', accent: '#cf532d' }, // 5 ながねこ (Sunflower)
      { base: '#9bbbe3', shade: '#658ac4', accent: '#2b477d' }, // 6 さばとら (Cornflower tint)
      { base: '#e5d4eb', shade: '#b898cc', accent: '#eb4d3d' }, // 7 ぺるしゃ (Orchid tint)
      { base: '#e6ae8c', shade: '#c4795c', accent: '#944a38' }, // 8 すこてぃ (Warm Terracotta tint)
      { base: '#efe0c6', shade: '#ccb08d', accent: '#4a3530' }, // 9 しゃむ (Biscuit + Espresso)
      { base: '#d95d4a', shade: '#a63638', accent: '#f7f0df' }, // 10 ぼすねこ (Vermilion Red)
      { base: '#f7cf45', shade: '#de961b', accent: '#eb4d3d' }, // J まねきねこ (Gold Sunflower)
      { base: '#9e84d6', shade: '#6d54ab', accent: '#f5be2e' }, // Q おうさまねこ (Riso Violet)
      { base: '#f78bb2', shade: '#d94c82', accent: '#f5be2e' }, // K おおねこ様 (Riso Rose Pink)
    ],
  },

  // 2. Risograph ZINE: Deep Indigo ink + Fluoro Pink + Aqua + Yellow on Warm White
  berry: {
    id: 'berry',
    name: 'リソ・蛍光ピンクZINE',
    swatch: '#ff4d94',
    bg: '#ebd2dc',
    bgPattern: '#dbbcc9',
    panel: '#faf2ea',
    yardBg: '#2aa9c9', // Riso Aqua
    yardInner: '#fdf9f2',
    ink: '#261a47', // Deep Riso Indigo
    muted: '#6c5b85',
    accent: '#ff4d94', // Riso Fluorescent Pink
    accent2: '#2aa9c9', // Riso Aqua
    accent3: '#ffd238', // Riso Yellow
    gold: '#f5b016',
    fish: '#2494b8',
    danger: '#e63963',
    good: '#1fa38a',
    bad: '#d6336c',
    cardBg: '#fffcf7',
    catColors: [
      { base: '#fce29a', shade: '#f0b24f', accent: '#ff4d94' },
      { base: '#f7f2f5', shade: '#d9cbd8', accent: '#261a47' },
      { base: '#ff9666', shade: '#e05c52', accent: '#c92e4b' },
      { base: '#faf0e6', shade: '#e3c8bd', accent: '#ff6357' },
      { base: '#ffd652', shade: '#eb9d31', accent: '#e04f67' },
      { base: '#94d1e3', shade: '#5aa5c4', accent: '#245880' },
      { base: '#f5cce0', shade: '#db91b8', accent: '#ff4d94' },
      { base: '#f2a5b8', shade: '#cf6b8c', accent: '#993d64' },
      { base: '#f2dec9', shade: '#d1ad92', accent: '#4d323b' },
      { base: '#e05374', shade: '#ab2c52', accent: '#faf2ea' },
      { base: '#ffda47', shade: '#eba01c', accent: '#ff4d94' },
      { base: '#b582eb', shade: '#804fc2', accent: '#ffd238' },
      { base: '#ff6ca8', shade: '#d9387a', accent: '#ffd238' },
    ],
  },

  // 3. Nordic Picture Book: Hunter Green ink + Terracotta + Ochre + Slate on Oatmeal Paper
  matcha: {
    id: 'matcha',
    name: '北欧・もり絵本',
    swatch: '#2d6e52',
    bg: '#cfd6bf', // Mossy oatmeal
    bgPattern: '#bcc7a8',
    panel: '#f5efe0', // Heavy oatmeal stock
    yardBg: '#3a7d5c', // Hunter Green
    yardInner: '#faf5e8',
    ink: '#1c382c', // Deep Hunter Green key ink!
    muted: '#586e60',
    accent: '#d95d39', // Burnt Terracotta
    accent2: '#467c8c', // Nordic Slate Blue
    accent3: '#e8b343', // Warm Ochre
    gold: '#d99826',
    fish: '#3d7485',
    danger: '#c44536',
    good: '#337a5b',
    bad: '#ad425c',
    cardBg: '#fcf8ee',
    catColors: [
      { base: '#f2dca6', shade: '#d4ab66', accent: '#d95d39' },
      { base: '#f2eee3', shade: '#d1cbbd', accent: '#1c382c' },
      { base: '#e69455', shade: '#bf6237', accent: '#993e24' },
      { base: '#f5ecd8', shade: '#d9c8ab', accent: '#d9693d' },
      { base: '#e8be58', shade: '#c48d33', accent: '#9e5c26' },
      { base: '#9ebcc2', shade: '#6c9099', accent: '#355761' },
      { base: '#e6ded3', shade: '#bfb3a4', accent: '#c44536' },
      { base: '#d99b82', shade: '#b06a56', accent: '#824338' },
      { base: '#e8d5b7', shade: '#c4a682', accent: '#47362b' },
      { base: '#bd5948', shade: '#8c3431', accent: '#f5efe0' },
      { base: '#edc64c', shade: '#c78e20', accent: '#c44536' },
      { base: '#997cb5', shade: '#6b4f8a', accent: '#e8b343' },
      { base: '#e88254', shade: '#bf4c34', accent: '#e8b343' },
    ],
  },

  // 4. Midnight Storybook: Cream Ink printed on Deep Navy Construction Paper
  midnight: {
    id: 'midnight',
    name: 'よぞら絵本',
    swatch: '#2a3d66',
    bg: '#182138', // Deep indigo night paper
    bgPattern: '#222e4d',
    panel: '#243152',
    yardBg: '#3a5080',
    yardInner: '#1e2945',
    ink: '#f5ecd7', // Cream screenprint ink!
    muted: '#a9b8d9',
    accent: '#ff6b6b', // Warm Coral
    accent2: '#56cfe1', // Moon Aqua
    accent3: '#ffd166', // Star Butter
    gold: '#ffd166',
    fish: '#56cfe1',
    danger: '#ff5c6c',
    good: '#4fd1a5',
    bad: '#ff6b8b',
    cardBg: '#2c3b61',
    catColors: [
      { base: '#fae09e', shade: '#e0a44f', accent: '#ff6b6b' },
      { base: '#f2efe9', shade: '#c4c2d4', accent: '#1e2945' },
      { base: '#fa9c55', shade: '#d4623b', accent: '#ad3826' },
      { base: '#f7ecd7', shade: '#d4ba9c', accent: '#f57145' },
      { base: '#f7d054', shade: '#db9228', accent: '#bd5922' },
      { base: '#96bee0', shade: '#658eb8', accent: '#36547a' },
      { base: '#e3d4f5', shade: '#b599db', accent: '#ff6b6b' },
      { base: '#e3a88f', shade: '#ba735f', accent: '#8a463b' },
      { base: '#edd9bc', shade: '#c4a482', accent: '#4d352d' },
      { base: '#d96355', shade: '#a33838', accent: '#f5ecd7' },
      { base: '#f7d24d', shade: '#d9931c', accent: '#ff5c6c' },
      { base: '#ba8ff0', shade: '#8555c7', accent: '#ffd166' },
      { base: '#ff85ad', shade: '#d4487c', accent: '#ffd166' },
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
