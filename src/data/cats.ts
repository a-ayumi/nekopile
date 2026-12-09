export type CatPattern =
  | 'kitten'
  | 'bicolor'
  | 'calico'
  | 'longtabby'
  | 'sphynx'
  | 'pallas'
  | 'serval'
  | 'cheetah'
  | 'leopard'
  | 'snowleopard'
  | 'tiger'
  | 'lion'
  | 'god'

export interface BodyPartSpec {
  kind: 'circle' | 'rect'
  x: number // normalized to breed.radius
  y: number
  r?: number // for circle
  w?: number // for rect
  h?: number // for rect
  chamfer?: number
}

export interface CatBreed {
  rank: number // 0..12
  label: string // A, 2..10, J, Q, K
  name: string
  pattern: CatPattern
  radius: number // base scale unit in yard px (yard width = 360)
  fish: number // fish points per cat on merge (merge = 2x)
  pitch: number // synth meow pitch multiplier
  blurb: string
  parts: BodyPartSpec[] // Compound Matter.js silhouette parts!
}

export const CAT_BREEDS: CatBreed[] = [
  {
    rank: 0,
    label: 'A',
    name: 'こねこ',
    pattern: 'kitten',
    radius: 17,
    fish: 10,
    pitch: 1.75,
    blurb: 'ころころ丸まったちび子猫',
    parts: [{ kind: 'circle', x: 0, y: 0, r: 1.0 }],
  },
  {
    rank: 1,
    label: '2',
    name: 'くつした',
    pattern: 'bicolor',
    radius: 20,
    fish: 20,
    pitch: 1.58,
    blurb: 'おすわりポーズのハチワレ猫',
    // Pear / sitting cat: smaller head on top, rounder bottom!
    parts: [
      { kind: 'circle', x: -0.08, y: -0.52, r: 0.68 },
      { kind: 'circle', x: 0.08, y: 0.32, r: 0.9 },
    ],
  },
  {
    rank: 2,
    label: '3',
    name: 'みけねこ',
    pattern: 'calico',
    radius: 23,
    fish: 30,
    pitch: 1.42,
    blurb: '横向き香箱座りの三毛猫',
    // Loaf dome with head tucked to the left
    parts: [
      { kind: 'rect', x: 0.14, y: 0.12, w: 1.9, h: 1.18, chamfer: 0.45 },
      { kind: 'circle', x: -0.78, y: -0.18, r: 0.62 },
    ],
  },
  {
    rank: 3,
    label: '4',
    name: 'のびねこ',
    pattern: 'longtabby',
    radius: 21,
    fish: 45,
    pitch: 1.3,
    blurb: 'びよーんと長すぎる横長ボディ！',
    // Extremely long sausage/dachshund-like stretched cat!
    parts: [
      { kind: 'rect', x: 0.1, y: 0.08, w: 3.3, h: 0.92, chamfer: 0.44 },
      { kind: 'circle', x: -1.45, y: -0.22, r: 0.64 },
    ],
  },
  {
    rank: 4,
    label: '5',
    name: 'スフィンクス',
    pattern: 'sphynx',
    radius: 25,
    fish: 65,
    pitch: 1.2,
    blurb: '背中を丸めた「へ」の字ポーズ！',
    // Arched Halloween-cat silhouette (concave underneath!)
    parts: [
      { kind: 'circle', x: -0.82, y: -0.2, r: 0.56 },
      { kind: 'circle', x: 0.05, y: -0.45, r: 0.68 },
      { kind: 'rect', x: -0.62, y: 0.45, w: 0.52, h: 0.92, chamfer: 0.22 },
      { kind: 'rect', x: 0.65, y: 0.35, w: 0.56, h: 1.05, chamfer: 0.24 },
    ],
  },
  {
    rank: 5,
    label: '6',
    name: 'マヌルネコ',
    pattern: 'pallas',
    radius: 29,
    fish: 90,
    pitch: 1.08,
    blurb: 'しっぽを踏んで座る超もふもふ！',
    // Wide heavy furry trapezoid loaf
    parts: [
      { kind: 'rect', x: 0, y: 0.22, w: 2.35, h: 1.2, chamfer: 0.52 },
      { kind: 'circle', x: 0, y: -0.32, r: 0.78 },
    ],
  },
  {
    rank: 6,
    label: '7',
    name: 'サーバル',
    pattern: 'serval',
    radius: 28,
    fish: 125,
    pitch: 1.0,
    blurb: '首と耳が突き出た L 字ポーズ！',
    // Iconic L-shaped tall slim serval with protruding rump!
    parts: [
      { kind: 'rect', x: -0.45, y: -0.25, w: 0.92, h: 2.35, chamfer: 0.42 },
      { kind: 'circle', x: -0.48, y: -1.32, r: 0.56 },
      { kind: 'rect', x: 0.45, y: 0.52, w: 1.35, h: 0.95, chamfer: 0.4 },
    ],
  },
  {
    rank: 7,
    label: '8',
    name: 'チーター',
    pattern: 'cheetah',
    radius: 30,
    fish: 170,
    pitch: 0.92,
    blurb: 'びゅーんと足を伸ばす全力疾走！',
    // Stretched leaping cheetah with extended legs
    parts: [
      { kind: 'rect', x: 0, y: -0.1, w: 2.45, h: 0.96, chamfer: 0.44 },
      { kind: 'circle', x: -1.18, y: -0.32, r: 0.54 },
      { kind: 'rect', x: -1.2, y: 0.32, w: 0.95, h: 0.42, chamfer: 0.18 },
      { kind: 'rect', x: 1.15, y: 0.34, w: 0.95, h: 0.42, chamfer: 0.18 },
    ],
  },
  {
    rank: 8,
    label: '9',
    name: 'ヒョウ',
    pattern: 'leopard',
    radius: 32,
    fish: 230,
    pitch: 0.84,
    blurb: '木の上で手足をだらーん！Π 字型',
    // Draped tree-leopard (Π / table shape with dangling legs!)
    parts: [
      { kind: 'rect', x: 0, y: -0.35, w: 2.45, h: 0.95, chamfer: 0.42 },
      { kind: 'circle', x: -1.02, y: -0.52, r: 0.56 },
      { kind: 'rect', x: -0.78, y: 0.48, w: 0.52, h: 1.05, chamfer: 0.24 },
      { kind: 'rect', x: 0.78, y: 0.48, w: 0.52, h: 1.05, chamfer: 0.24 },
    ],
  },
  {
    rank: 9,
    label: '10',
    name: 'ユキヒョウ',
    pattern: 'snowleopard',
    radius: 36,
    fish: 310,
    pitch: 0.76,
    blurb: '太いしっぽをくわえて丸まる大玉',
    // Big fluffy curled crescent with thick tail protruding
    parts: [
      { kind: 'circle', x: -0.12, y: 0, r: 1.25 },
      { kind: 'rect', x: 0.78, y: 0.38, w: 1.35, h: 0.68, chamfer: 0.32 },
    ],
  },
  {
    rank: 10,
    label: 'J',
    name: 'トラ',
    pattern: 'tiger',
    radius: 38,
    fish: 420,
    pitch: 0.68,
    blurb: '4本足でどっしり立つ横向き猛獣',
    // Heavy four-legged standing tiger!
    parts: [
      { kind: 'rect', x: 0.15, y: -0.18, w: 2.35, h: 1.22, chamfer: 0.36 },
      { kind: 'circle', x: -1.05, y: -0.38, r: 0.76 },
      { kind: 'rect', x: -0.72, y: 0.68, w: 0.58, h: 0.82, chamfer: 0.22 },
      { kind: 'rect', x: 0.88, y: 0.68, w: 0.58, h: 0.82, chamfer: 0.22 },
    ],
  },
  {
    rank: 11,
    label: 'Q',
    name: 'ライオン',
    pattern: 'lion',
    radius: 42,
    fish: 560,
    pitch: 0.6,
    blurb: '巨大たてがみ＋どっしり横向き王',
    // Giant asymmetric mane-head on left + sphinx body on right!
    parts: [
      { kind: 'circle', x: -0.68, y: -0.16, r: 1.08 },
      { kind: 'rect', x: 0.65, y: 0.25, w: 1.75, h: 1.15, chamfer: 0.45 },
    ],
  },
  {
    rank: 12,
    label: 'K',
    name: 'おおねこ様',
    pattern: 'god',
    radius: 48,
    fish: 800,
    pitch: 0.52,
    blurb: '両手を広げた超巨大神もふもふ！',
    // Giant standing banzai god-cat!
    parts: [
      { kind: 'circle', x: 0, y: 0.12, r: 1.32 },
      { kind: 'circle', x: -1.18, y: -0.45, r: 0.5 },
      { kind: 'circle', x: 1.18, y: -0.45, r: 0.5 },
    ],
  },
]

export type TraitId =
  | 'miniature'
  | 'show'
  | 'extragood'
  | 'friendly'
  | 'barky'
  | 'digs'
  | 'pack'
  | 'royal'
  | 'fostered'
  | 'timid'
  | 'crated'
  | 'sleepy'
  | 'fleas'

export interface TraitSpec {
  id: TraitId
  name: string
  short: string
  icon: string
  kind: 'good' | 'bad'
  desc: string
}

export const TRAITS: Record<TraitId, TraitSpec> = {
  miniature: {
    id: 'miniature',
    name: 'こがら',
    short: '小',
    icon: '✦',
    kind: 'good',
    desc: '体が22%小さくなり、庭が詰まりにくい。',
  },
  show: {
    id: 'show',
    name: 'アイドル猫',
    short: '+$2',
    icon: '★',
    kind: 'good',
    desc: '合体すると追加で +$2 もらえる。',
  },
  extragood: {
    id: 'extragood',
    name: 'ごきげん',
    short: '魚×2',
    icon: '♥',
    kind: 'good',
    desc: '合体時のおさかな獲得量が 2 倍になる。',
  },
  friendly: {
    id: 'friendly',
    name: '甘えん坊',
    short: '引力',
    icon: '🧲',
    kind: 'good',
    desc: '同じサイズの猫に吸い寄せられて飛びつく。',
  },
  barky: {
    id: 'barky',
    name: 'シャーッ!',
    short: '衝撃',
    icon: '💥',
    kind: 'good',
    desc: '着地時に周囲の猫をポンッと弾き飛ばして撹拌する。',
  },
  digs: {
    id: 'digs',
    name: 'けりけり',
    short: '+1引',
    icon: '🐾',
    kind: 'good',
    desc: '合体すると山札からカードを 1 枚引く。',
  },
  pack: {
    id: 'pack',
    name: 'ねこじゃらし',
    short: '連打',
    icon: '🪶',
    kind: 'good',
    desc: '落とすと山札からもう 1 匹の猫を自動で落とす。',
  },
  royal: {
    id: 'royal',
    name: 'でぶねこ',
    short: '大',
    icon: '▲',
    kind: 'bad',
    desc: '体が25%大きくなり、庭のスペースを圧迫する。',
  },
  fostered: {
    id: 'fostered',
    name: 'あずかり',
    short: '1回',
    icon: '⏳',
    kind: 'bad',
    desc: '1回プレイするとデッキから消える。',
  },
  timid: {
    id: 'timid',
    name: 'ひとみしり',
    short: '逃避',
    icon: '💨',
    kind: 'bad',
    desc: '同じサイズの猫から逃げようとする。',
  },
  crated: {
    id: 'crated',
    name: 'ダンボール',
    short: '箱入',
    icon: '📦',
    kind: 'bad',
    desc: '2ハンドの間、箱にこもって合体できない。',
  },
  sleepy: {
    id: 'sleepy',
    name: 'ねむねむ',
    short: '重い',
    icon: '💤',
    kind: 'bad',
    desc: '香箱座りで重く、ほとんど動かない。',
  },
  fleas: {
    id: 'fleas',
    name: 'ノミ',
    short: '無効',
    icon: '🦟',
    kind: 'bad',
    desc: 'この猫の他の特性（良いも悪いも）を無効化する。',
  },
}

export const GOOD_TRAITS: TraitId[] = [
  'miniature',
  'show',
  'extragood',
  'friendly',
  'barky',
  'digs',
  'pack',
]

export const BAD_TRAITS: TraitId[] = [
  'royal',
  'fostered',
  'timid',
  'crated',
  'sleepy',
  'fleas',
]

export type TrainerId = 'shop' | 'catnip' | 'bell' | 'leash'

export interface TrainerSpec {
  id: TrainerId
  name: string
  icon: string
  cost: number
  desc: string
}

export const TRAINERS: Record<TrainerId, TrainerSpec> = {
  shop: {
    id: 'shop',
    name: '猫ショップ',
    icon: '🏪',
    cost: 0,
    desc: 'ショップを開いて新しい猫や首輪チャームを買う。',
  },
  catnip: {
    id: 'catnip',
    name: 'またたび',
    icon: '🌿',
    cost: 5,
    desc: '庭にいるすべての猫に一時的に「甘えん坊」を付与！',
  },
  bell: {
    id: 'bell',
    name: 'ねこ鈴',
    icon: '🔔',
    cost: 5,
    desc: '庭全体をポンッと揺らして猫たちをかき混ぜる！',
  },
  leash: {
    id: 'leash',
    name: 'だっこ',
    icon: '🧶',
    cost: 6,
    desc: '庭にいる一番小さい猫を「あずかり」カードとして手札に戻す。',
  },
}

export type TagId =
  | 'squint'
  | 'box_club'
  | 'sleepy_pillow'
  | 'zero_g'
  | 'laika'
  | 'ceo'
  | 'coin_bell'
  | 'fish_feast'
  | 'aces_high'
  | 'dig_deep'
  | 'friendly_persist'
  | 'cat_tax'

export interface TagSpec {
  id: TagId
  name: string
  icon: string
  rarity: 'common' | 'rare' | 'epic'
  cost: number
  desc: string
}

export const TAGS: Record<TagId, TagSpec> = {
  coin_bell: {
    id: 'coin_bell',
    name: 'まねき鈴',
    icon: '🔔',
    rarity: 'common',
    cost: 6,
    desc: '猫ショップを開くたびに +$4 もらえる。',
  },
  cat_tax: {
    id: 'cat_tax',
    name: 'カリカリ貯金',
    icon: '🪙',
    rarity: 'common',
    cost: 7,
    desc: '合体するたびにお金がさらに +$1 増える。',
  },
  fish_feast: {
    id: 'fish_feast',
    name: 'たい焼き祭り',
    icon: '🐟',
    rarity: 'common',
    cost: 7,
    desc: '合体時のおさかな獲得量が +50% になる。',
  },
  aces_high: {
    id: 'aces_high',
    name: 'こねこ無双',
    icon: '⚡',
    rarity: 'rare',
    cost: 9,
    desc: 'こねこ(A)同士の合体おさかなが 5 倍になる！',
  },
  friendly_persist: {
    id: 'friendly_persist',
    name: 'ずっと仲良し',
    icon: '💞',
    rarity: 'rare',
    cost: 9,
    desc: '「甘えん坊」を持つ猫が合体しても、新しい猫に引き継がれる。',
  },
  dig_deep: {
    id: 'dig_deep',
    name: 'もっとけりけり',
    icon: '🐾',
    rarity: 'rare',
    cost: 10,
    desc: '「けりけり」発動時、1枚ではなく 2 枚ドローする。',
  },
  squint: {
    id: 'squint',
    name: 'めがね猫',
    icon: '👓',
    rarity: 'rare',
    cost: 8,
    desc: '毛玉(お邪魔)と「くつした(2)」を同じとみなして合体できる！',
  },
  box_club: {
    id: 'box_club',
    name: '段ボール天国',
    icon: '📦',
    rarity: 'epic',
    cost: 11,
    desc: '「ダンボール」の猫同士ならサイズ無視で合体できる！',
  },
  sleepy_pillow: {
    id: 'sleepy_pillow',
    name: 'すやすや枕',
    icon: '🛏️',
    rarity: 'rare',
    cost: 10,
    desc: '「ねむねむ」の猫は 1 ランク下の猫とも合体できる！',
  },
  zero_g: {
    id: 'zero_g',
    name: 'うちゅうねこ',
    icon: '🪐',
    rarity: 'epic',
    cost: 11,
    desc: '庭が低重力になり、猫たちがふわっと弾んで合体しやすくなる。',
  },
  laika: {
    id: 'laika',
    name: 'とびだせ昇格',
    icon: '🚀',
    rarity: 'epic',
    cost: 12,
    desc: '勢いよく画面上外へ飛び出した猫が 1 ランク昇格して戻る！',
  },
  ceo: {
    id: 'ceo',
    name: 'ねこ社長',
    icon: '👑',
    rarity: 'epic',
    cost: 14,
    desc: '庭で猫が昇格（合体以外）するとき、さらに +1 ランク上がる。',
  },
}

export const ALL_TAG_IDS = Object.keys(TAGS) as TagId[]

export type DisciplineId =
  | 'hairball_drop'
  | 'hairball_card'
  | 'crate_yard'
  | 'sleepy_deck'
  | 'royal_deck'
  | 'fleas_deck'

export interface DisciplineSpec {
  id: DisciplineId
  name: string
  icon: string
  desc: string
}

export const DISCIPLINES: Record<DisciplineId, DisciplineSpec> = {
  hairball_drop: {
    id: 'hairball_drop',
    name: '毛玉ぽろぽろ',
    icon: '🪨',
    desc: '合体できない毛玉が 2 個、庭に落ちてくる。',
  },
  hairball_card: {
    id: 'hairball_card',
    name: '毛玉カード混入',
    icon: '🃏',
    desc: 'デッキに「毛玉カード」が 1 枚追加される。',
  },
  crate_yard: {
    id: 'crate_yard',
    name: 'みんな箱入り',
    icon: '📦',
    desc: '庭にいるランダムな猫 2 匹が「ダンボール」になる。',
  },
  sleepy_deck: {
    id: 'sleepy_deck',
    name: 'お昼寝タイム',
    icon: '💤',
    desc: 'デッキの猫 2 匹に「ねむねむ」が付く。',
  },
  royal_deck: {
    id: 'royal_deck',
    name: 'おやつ食べすぎ',
    icon: '🍰',
    desc: 'デッキの猫 2 匹に「でぶねこ」が付く。',
  },
  fleas_deck: {
    id: 'fleas_deck',
    name: 'ノミ襲来',
    icon: '🦟',
    desc: 'デッキの猫 2 匹に「ノミ」が付く。',
  },
}

export const ALL_DISCIPLINE_IDS = Object.keys(DISCIPLINES) as DisciplineId[]
