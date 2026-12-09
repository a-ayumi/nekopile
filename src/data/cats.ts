export type CatShape =
  | 'circle'
  | 'egg'
  | 'triangle'
  | 'capsule'
  | 'diamond'
  | 'loaf'
  | 'tall'
  | 'stream'
  | 'cushion'
  | 'cloud'
  | 'box'
  | 'mane'
  | 'god'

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

export interface CatBreed {
  rank: number // 0..12
  label: string // A, 2..10, J, Q, K
  name: string
  shape: CatShape
  pattern: CatPattern
  radius: number // base radius in yard px (yard width = 360)
  aspect: number // width / height ratio
  fish: number // fish points per cat on merge (merge = 2x)
  pitch: number // synth meow pitch multiplier
  blurb: string
}

export const CAT_BREEDS: CatBreed[] = [
  { rank: 0, label: 'A', name: 'こねこ', shape: 'circle', pattern: 'kitten', radius: 17, aspect: 1.0, fish: 10, pitch: 1.75, blurb: 'ころころ跳ねるまん丸ちび猫' },
  { rank: 1, label: '2', name: 'くつした', shape: 'egg', pattern: 'bicolor', radius: 21, aspect: 0.86, fish: 20, pitch: 1.58, blurb: '縦たまご型のハチワレ猫' },
  { rank: 2, label: '3', name: 'みけねこ', shape: 'triangle', pattern: 'calico', radius: 25, aspect: 1.14, fish: 30, pitch: 1.42, blurb: 'おむすび型で座りがいい三毛' },
  { rank: 3, label: '4', name: 'のびねこ', shape: 'capsule', pattern: 'longtabby', radius: 25, aspect: 1.78, fish: 45, pitch: 1.3, blurb: 'びよーんと横長！隙間に刺さる' },
  { rank: 4, label: '5', name: 'スフィンクス', shape: 'diamond', pattern: 'sphynx', radius: 29, aspect: 0.85, fish: 65, pitch: 1.2, blurb: '大きな耳のほっそりひし形猫' },
  { rank: 5, label: '6', name: 'マヌルネコ', shape: 'loaf', pattern: 'pallas', radius: 34, aspect: 1.34, fish: 90, pitch: 1.08, blurb: '横広食パン型のもふもふ野生猫' },
  { rank: 6, label: '7', name: 'サーバル', shape: 'tall', pattern: 'serval', radius: 37, aspect: 0.76, fish: 125, pitch: 1.0, blurb: '超デカ耳＆縦長スリムなハンター' },
  { rank: 7, label: '8', name: 'チーター', shape: 'stream', pattern: 'cheetah', radius: 41, aspect: 1.3, fish: 170, pitch: 0.92, blurb: '涙ライン＆流線型でするっと転がる' },
  { rank: 8, label: '9', name: 'ヒョウ', shape: 'cushion', pattern: 'leopard', radius: 46, aspect: 1.14, fish: 230, pitch: 0.84, blurb: '梅花模様のぷっくりクッション型' },
  { rank: 9, label: '10', name: 'ユキヒョウ', shape: 'cloud', pattern: 'snowleopard', radius: 51, aspect: 1.06, fish: 310, pitch: 0.76, blurb: 'もふもふ大玉！太いしっぽをくわえる' },
  { rank: 10, label: 'J', name: 'トラ', shape: 'box', pattern: 'tiger', radius: 56, aspect: 1.12, fish: 420, pitch: 0.68, blurb: 'ごっつい角丸ボックス＆額の「王」' },
  { rank: 11, label: 'Q', name: 'ライオン', shape: 'mane', pattern: 'lion', radius: 63, aspect: 1.0, fish: 560, pitch: 0.6, blurb: 'ギザギザ太陽たてがみの百獣の王' },
  { rank: 12, label: 'K', name: 'おおねこ様', shape: 'god', pattern: 'god', radius: 72, aspect: 1.0, fish: 800, pitch: 0.52, blurb: '伝説の巨大もふもふ！出現でクリア！' },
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
