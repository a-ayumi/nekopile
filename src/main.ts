import './style.css'
import {
  CAT_BREEDS,
  DISCIPLINES,
  TAGS,
  TRAINERS,
  TRAITS,
  type TraitId,
} from './data/cats'
import {
  PALETTES,
  PALETTE_ORDER,
  applyPaletteToDom,
  type Palette,
  type PaletteId,
} from './data/palettes'
import {
  MAX_TAGS,
  NekopileEngine,
  YARD_W,
  type Card,
  type ModalState,
} from './game/engine'
import {
  YardRenderer,
  drawCatPortrait,
  type DragPreview,
} from './game/renderer'
import { sfx } from './game/sound'

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function getEl<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id)
  if (!node) throw new Error(`Missing element #${id}`)
  return node as T
}

// DOM refs
const moneyVal = getEl<HTMLSpanElement>('money-val')
const fishVal = getEl<HTMLSpanElement>('fish-val')
const fishGoalEl = getEl<HTMLSpanElement>('fish-goal')
const fishBar = getEl<HTMLDivElement>('fish-bar')
const handsBadge = getEl<HTMLSpanElement>('hands-badge')
const evoStrip = getEl<HTMLDivElement>('evo-strip')
const handCardsEl = getEl<HTMLDivElement>('hand-cards')
const handHintEl = getEl<HTMLSpanElement>('hand-hint')
const drawCountEl = getEl<HTMLElement>('draw-count')
const discardCountEl = getEl<HTMLElement>('discard-count')
const deckCountEl = getEl<HTMLElement>('deck-count')
const tagCountEl = getEl<HTMLSpanElement>('tag-count')
const collarSlotsEl = getEl<HTMLDivElement>('collar-slots')
const yardCanvas = getEl<HTMLCanvasElement>('yard-canvas')
const paletteSwitcher = getEl<HTMLDivElement>('palette-switcher')
const modalBackdrop = getEl<HTMLDivElement>('modal-backdrop')
const modalPanel = getEl<HTMLDivElement>('modal-panel')
const dragGhost = getEl<HTMLDivElement>('drag-ghost')
const btnGlossary = getEl<HTMLButtonElement>('btn-glossary')
const btnMute = getEl<HTMLButtonElement>('btn-mute')
const btnRestart = getEl<HTMLButtonElement>('btn-restart')
const btnDeckView = getEl<HTMLButtonElement>('btn-deck-view')

// Palette state
let currentPaletteId: PaletteId = 'sunny'
try {
  const saved = localStorage.getItem('nekopile_palette') as PaletteId | null
  if (saved && saved in PALETTES) currentPaletteId = saved
} catch {
  // ignore storage errors
}

function getPalette(): Palette {
  return PALETTES[currentPaletteId]
}

function setPalette(id: PaletteId): void {
  if (!(id in PALETTES)) return
  currentPaletteId = id
  applyPaletteToDom(PALETTES[id])
  try {
    localStorage.setItem('nekopile_palette', id)
  } catch {
    // ignore
  }
  renderPaletteDots()
  syncUI()
}

function renderPaletteDots(): void {
  paletteSwitcher.replaceChildren()
  for (const id of PALETTE_ORDER) {
    const pal = PALETTES[id]
    const btn = el('button', `palette-dot${id === currentPaletteId ? ' active' : ''}`)
    btn.type = 'button'
    btn.title = `カラー: ${pal.name}`
    btn.style.background = pal.swatch
    btn.addEventListener('click', () => setPalette(id))
    paletteSwitcher.appendChild(btn)
  }
}

// Engine & Renderer
let selectedCardUid: string | null = null
let draggingCard: Card | null = null
let dragStartX = 0
let dragStartY = 0
let dragMoved = false
let extraOverlay: 'none' | 'glossary' | 'deck' = 'none'

const dragPreview: DragPreview = {
  active: false,
  x: YARD_W / 2,
  rank: 0,
  traits: [],
}

const renderer = new YardRenderer(yardCanvas)
let engineReady = false
const engine = new NekopileEngine(() => {
  if (engineReady) syncUI()
})
engineReady = true

function createCardElement(card: Card, interactive = true): HTMLDivElement {
  const classes = ['game-card']
  if (card.kind === 'trainer') classes.push('trainer')
  if (card.kind === 'hairball') classes.push('hairball')
  if (interactive && selectedCardUid === card.uid) classes.push('selected')

  const div = el('div', classes.join(' '))
  div.dataset.uid = card.uid

  if (card.kind === 'cat') {
    const rank = card.rank ?? 0
    const breed = CAT_BREEDS[rank]
    div.appendChild(el('span', 'card-rank-badge', breed.label))
    const c = el('canvas', 'card-portrait')
    div.appendChild(c)
    div.appendChild(el('div', 'card-name', breed.name))
    div.title = `${breed.name} (${breed.label}) — 合体おさかな ${breed.fish * 2} / ${breed.blurb}`

    // Draw portrait on next microtask once mounted or directly with default size
    requestAnimationFrame(() => drawCatPortrait(c, rank, card.traits, getPalette()))
  } else if (card.kind === 'hairball') {
    div.appendChild(el('span', 'card-rank-badge', '×'))
    const c = el('canvas', 'card-portrait')
    div.appendChild(c)
    div.appendChild(el('div', 'card-name', '毛玉'))
    div.title = '合体できないお邪魔毛玉（めがね猫タグがあれば2と合体可）'
    requestAnimationFrame(() => drawCatPortrait(c, -1, [], getPalette()))
  } else {
    const tr = TRAINERS[card.trainerId ?? 'shop']
    div.appendChild(el('span', 'card-rank-badge', '★'))
    div.appendChild(el('div', 'card-trainer-icon', tr.icon))
    div.appendChild(el('div', 'card-name', tr.name))
    div.title = `${tr.name}: ${tr.desc}`
  }

  if (card.traits.length > 0) {
    const tray = el('div', 'card-traits')
    for (const tid of card.traits) {
      const spec = TRAITS[tid]
      const pill = el('span', `trait-pill ${spec.kind}`, `${spec.icon}${spec.short}`)
      pill.title = `${spec.name}: ${spec.desc}`
      tray.appendChild(pill)
    }
    div.appendChild(tray)
  }

  if (interactive) {
    div.addEventListener('pointerdown', (e) => onCardPointerDown(e, card, div))
  }
  return div
}

function clientToYardX(clientX: number): number | null {
  const rect = yardCanvas.getBoundingClientRect()
  if (rect.width <= 0) return null
  const rel = (clientX - rect.left) / rect.width
  return rel * YARD_W
}

function isOverYard(clientX: number, clientY: number): boolean {
  const rect = yardCanvas.getBoundingClientRect()
  return (
    clientX >= rect.left - 16 &&
    clientX <= rect.right + 16 &&
    clientY >= rect.top - 24 &&
    clientY <= rect.bottom + 24
  )
}

function setPreviewFromCard(card: Card, yardX: number): void {
  dragPreview.active = true
  dragPreview.x = yardX
  if (card.kind === 'cat') {
    dragPreview.rank = card.rank ?? 0
    dragPreview.traits = card.traits
  } else if (card.kind === 'hairball') {
    dragPreview.rank = -1
    dragPreview.traits = []
  } else {
    dragPreview.rank = -2
    dragPreview.traits = []
    dragPreview.icon = TRAINERS[card.trainerId ?? 'shop'].icon
  }
}

function onCardPointerDown(e: PointerEvent, card: Card, cardEl: HTMLDivElement): void {
  if (engine.modal.type !== 'none' || extraOverlay !== 'none') return
  e.preventDefault()
  draggingCard = card
  dragStartX = e.clientX
  dragStartY = e.clientY
  dragMoved = false

  cardEl.classList.add('dragging')
  dragGhost.replaceChildren(createCardElement(card, false))
  dragGhost.style.left = `${e.clientX}px`
  dragGhost.style.top = `${e.clientY}px`

  const onMove = (ev: PointerEvent): void => {
    if (!draggingCard) return
    const dist = Math.hypot(ev.clientX - dragStartX, ev.clientY - dragStartY)
    if (dist > 8) {
      dragMoved = true
      dragGhost.classList.remove('hidden')
    }
    dragGhost.style.left = `${ev.clientX}px`
    dragGhost.style.top = `${ev.clientY}px`

    if (dragMoved && isOverYard(ev.clientX, ev.clientY)) {
      const yx = clientToYardX(ev.clientX)
      if (yx !== null) setPreviewFromCard(draggingCard, yx)
      dragGhost.style.opacity = '0.25'
    } else {
      dragPreview.active = false
      dragGhost.style.opacity = '0.92'
    }
  }

  const onUp = (ev: PointerEvent): void => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onUp)

    cardEl.classList.remove('dragging')
    dragGhost.classList.add('hidden')
    dragGhost.style.opacity = '1'
    dragPreview.active = false

    const cardToPlay = draggingCard
    draggingCard = null
    if (!cardToPlay) return

    if (dragMoved) {
      if (isOverYard(ev.clientX, ev.clientY)) {
        const yx = clientToYardX(ev.clientX) ?? YARD_W / 2
        selectedCardUid = null
        engine.playCard(cardToPlay.uid, yx)
      }
    } else {
      // Tap / click behavior
      if (cardToPlay.kind === 'trainer') {
        selectedCardUid = null
        engine.playCard(cardToPlay.uid, YARD_W / 2)
      } else {
        selectedCardUid = selectedCardUid === cardToPlay.uid ? null : cardToPlay.uid
        syncUI()
      }
    }
  }

  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onUp)
}

// Click/tap directly on Yard when a card is selected
yardCanvas.addEventListener('pointermove', (e) => {
  if (draggingCard || !selectedCardUid || engine.modal.type !== 'none') return
  const card = engine.hand.find((c) => c.uid === selectedCardUid)
  if (!card) return
  const yx = clientToYardX(e.clientX)
  if (yx !== null) setPreviewFromCard(card, yx)
})

yardCanvas.addEventListener('pointerleave', () => {
  if (!draggingCard) dragPreview.active = false
})

yardCanvas.addEventListener('pointerdown', (e) => {
  if (draggingCard || engine.modal.type !== 'none' || extraOverlay !== 'none') return
  const card =
    engine.hand.find((c) => c.uid === selectedCardUid) ??
    engine.hand.find((c) => c.kind !== 'trainer')
  if (!card) return
  const yx = clientToYardX(e.clientX) ?? YARD_W / 2
  selectedCardUid = null
  dragPreview.active = false
  engine.playCard(card.uid, yx)
})

// Topbar buttons
btnMute.addEventListener('click', () => {
  sfx.muted = !sfx.muted
  btnMute.textContent = sfx.muted ? '🔇' : '🔊'
})

btnRestart.addEventListener('click', () => {
  extraOverlay = 'none'
  selectedCardUid = null
  engine.newRun()
})

btnGlossary.addEventListener('click', () => {
  extraOverlay = extraOverlay === 'glossary' ? 'none' : 'glossary'
  syncUI()
})

btnDeckView.addEventListener('click', () => {
  extraOverlay = extraOverlay === 'deck' ? 'none' : 'deck'
  syncUI()
})

modalBackdrop.addEventListener('click', (e) => {
  if (e.target === modalBackdrop && extraOverlay !== 'none') {
    extraOverlay = 'none'
    syncUI()
  }
})

// UI Sync
function syncUI(): void {
  const snap = engine.snapshot()

  moneyVal.textContent = `$${snap.money}`
  fishVal.textContent = `${snap.fish}`
  fishGoalEl.textContent = `${snap.fishGoal}`
  const pct = Math.max(0, Math.min(100, (snap.fish / Math.max(1, snap.fishGoal)) * 100))
  fishBar.style.width = `${pct}%`

  handsBadge.textContent = `のこり ${snap.handsLeft} ハンド`
  handsBadge.classList.toggle('urgent', snap.handsLeft <= 1)

  // Evolution strip
  evoStrip.replaceChildren()
  for (const b of CAT_BREEDS) {
    const chip = el(
      'span',
      `evo-chip${b.rank <= snap.highestRank ? ' seen' : ''}${b.rank === snap.highestRank ? ' top' : ''}`,
      `${b.label}`
    )
    chip.title = `${b.label}: ${b.name}（おさかな ${b.fish * 2}）`
    evoStrip.appendChild(chip)
  }

  // Hand
  if (selectedCardUid && !snap.hand.some((c) => c.uid === selectedCardUid)) {
    selectedCardUid = null
  }
  handHintEl.textContent = selectedCardUid
    ? '庭の好きな場所をタップして落とそう！'
    : 'カードを下にドラッグ（または選択→庭をタップ）して落とそう！'

  handCardsEl.replaceChildren()
  for (const card of snap.hand) {
    handCardsEl.appendChild(createCardElement(card, true))
  }

  // Deck counters
  drawCountEl.textContent = `${snap.drawCount}`
  discardCountEl.textContent = `${snap.discardCount}`
  deckCountEl.textContent = `${snap.deckSize}`

  // Collar tags
  tagCountEl.textContent = `${snap.tags.length} / ${MAX_TAGS}`
  collarSlotsEl.replaceChildren()
  for (let i = 0; i < MAX_TAGS; i++) {
    const tagId = snap.tags[i]
    if (tagId) {
      const spec = TAGS[tagId]
      const refund = Math.max(2, Math.floor(spec.cost / 2))
      const slot = el('div', 'collar-slot filled')
      slot.title = `${spec.name}: ${spec.desc}（クリックで $${refund} で売却）`
      slot.appendChild(el('span', 'tag-ico', spec.icon))
      const meta = el('div', 'tag-meta')
      meta.appendChild(el('div', 'tag-title', spec.name))
      meta.appendChild(el('div', 'tag-desc', spec.desc))
      slot.appendChild(meta)
      slot.addEventListener('click', () => {
        if (window.confirm(`「${spec.name}」を $${refund} で売りますか？`)) {
          engine.sellTag(tagId)
        }
      })
      collarSlotsEl.appendChild(slot)
    } else {
      collarSlotsEl.appendChild(el('div', 'collar-slot empty', 'チャーム空き枠'))
    }
  }

  renderModal(snap.modal)
}

function renderModal(modal: ModalState): void {
  if (extraOverlay === 'glossary') {
    modalBackdrop.classList.remove('hidden')
    renderGlossaryModal()
    return
  }
  if (extraOverlay === 'deck') {
    modalBackdrop.classList.remove('hidden')
    renderDeckModal()
    return
  }

  if (modal.type === 'none') {
    modalBackdrop.classList.add('hidden')
    return
  }

  modalBackdrop.classList.remove('hidden')
  modalPanel.replaceChildren()

  if (modal.type === 'shop') {
    const offer = modal.offer
    modalPanel.appendChild(el('h2', 'modal-title', '🏪 ねこショップ'))
    modalPanel.appendChild(
      el('p', 'modal-sub', `所持金: $${engine.money} — 新しい猫や首輪チャームでデッキを強化しよう！`)
    )

    modalPanel.appendChild(el('div', 'modal-section-title', 'あたらしい猫カード'))
    const catGrid = el('div', 'offer-grid')
    offer.cats.forEach((item, idx) => {
      const box = el('div', `offer-item${item.sold ? ' sold' : ''}`)
      box.appendChild(createCardElement(item.card, false))
      const btn = el(
        'button',
        'sticker-btn primary',
        item.sold ? '売り切れ' : `買う $${item.price}`
      )
      btn.type = 'button'
      btn.disabled = item.sold || engine.money < item.price
      btn.addEventListener('click', () => engine.buyShopCat(idx))
      box.appendChild(btn)
      catGrid.appendChild(box)
    })
    modalPanel.appendChild(catGrid)

    modalPanel.appendChild(el('div', 'modal-section-title', `首輪チャーム（枠 ${engine.tags.length}/${MAX_TAGS}）`))
    const tagGrid = el('div', 'offer-grid')
    offer.tags.forEach((item, idx) => {
      const spec = TAGS[item.tagId]
      const box = el('div', `offer-item${item.sold ? ' sold' : ''}`)
      box.appendChild(el('div', 'tag-ico', spec.icon))
      box.appendChild(el('div', 'tag-title', spec.name))
      box.appendChild(el('div', 'tag-desc', spec.desc))
      const btn = el(
        'button',
        'sticker-btn good',
        item.sold ? '購入済' : engine.tags.length >= MAX_TAGS ? '満杯' : `買う $${item.price}`
      )
      btn.type = 'button'
      btn.disabled = item.sold || engine.money < item.price || engine.tags.length >= MAX_TAGS
      btn.addEventListener('click', () => engine.buyShopTag(idx))
      box.appendChild(btn)
      tagGrid.appendChild(box)
    })
    modalPanel.appendChild(tagGrid)

    modalPanel.appendChild(el('div', 'modal-section-title', 'トレーナーカード'))
    const trBox = el('div', `offer-item${offer.trainer.sold ? ' sold' : ''}`)
    const trSpec = TRAINERS[offer.trainer.trainerId]
    trBox.appendChild(el('div', 'tag-title', `${trSpec.icon} ${trSpec.name}`))
    trBox.appendChild(el('div', 'tag-desc', trSpec.desc))
    const trBtn = el(
      'button',
      'sticker-btn',
      offer.trainer.sold ? '売り切れ' : `買う $${offer.trainer.price}`
    )
    trBtn.type = 'button'
    trBtn.disabled = offer.trainer.sold || engine.money < offer.trainer.price
    trBtn.addEventListener('click', () => engine.buyShopTrainer())
    trBox.appendChild(trBtn)
    modalPanel.appendChild(trBox)

    const footer = el('div', 'modal-footer')
    const rerollBtn = el('button', 'sticker-btn', `🎲 品揃え更新 $${offer.rerollCost}`)
    rerollBtn.type = 'button'
    rerollBtn.disabled = engine.money < offer.rerollCost
    rerollBtn.addEventListener('click', () => engine.rerollShop())
    const closeBtn = el('button', 'sticker-btn primary', 'お店を出る')
    closeBtn.type = 'button'
    closeBtn.addEventListener('click', () => engine.closeModal())
    footer.append(rerollBtn, closeBtn)
    modalPanel.appendChild(footer)
  } else if (modal.type === 'wash') {
    const offer = modal.offer
    modalPanel.appendChild(el('h2', 'modal-title', '🫧 トリミング（目標達成！）'))
    modalPanel.appendChild(
      el('p', 'modal-sub', 'デッキから選ばれた 3 匹に、好きなケアを 1 つ選んであげよう！')
    )

    const targetRow = el('div', 'offer-grid')
    for (const c of offer.targets) {
      const wrap = el('div', 'offer-item')
      wrap.appendChild(createCardElement(c, false))
      targetRow.appendChild(wrap)
    }
    modalPanel.appendChild(targetRow)

    modalPanel.appendChild(el('div', 'modal-section-title', 'メニューをえらぶ'))
    const actions = el('div', 'offer-grid two')

    for (const trId of offer.traitChoices) {
      const spec = TRAITS[trId]
      const box = el('div', 'offer-item')
      box.appendChild(el('div', 'tag-title', `${spec.icon} 「${spec.name}」をつける`))
      box.appendChild(el('div', 'tag-desc', spec.desc))
      const btn = el('button', 'sticker-btn good', 'これに決定')
      btn.type = 'button'
      btn.addEventListener('click', () => engine.applyWash({ kind: 'trait', trait: trId }))
      box.appendChild(btn)
      actions.appendChild(box)
    }

    const ribbonBox = el('div', 'offer-item')
    ribbonBox.appendChild(el('div', 'tag-title', '🎀 リボン（ランク+1）'))
    ribbonBox.appendChild(el('div', 'tag-desc', '3匹すべてを永久に 1 サイズ大きく昇格！'))
    const ribbonBtn = el('button', 'sticker-btn primary', '昇格する')
    ribbonBtn.type = 'button'
    ribbonBtn.addEventListener('click', () => engine.applyWash({ kind: 'ribbon' }))
    ribbonBox.appendChild(ribbonBtn)
    actions.appendChild(ribbonBox)

    const snipBox = el('div', 'offer-item')
    snipBox.appendChild(el('div', 'tag-title', '✂️ ハサミ（デッキ圧縮）'))
    snipBox.appendChild(el('div', 'tag-desc', '3匹をデッキから外し、強い猫を引きやすくする。'))
    const snipBtn = el('button', 'sticker-btn', '圧縮する')
    snipBtn.type = 'button'
    snipBtn.addEventListener('click', () => engine.applyWash({ kind: 'scissors' }))
    snipBox.appendChild(snipBtn)
    actions.appendChild(snipBox)

    const soapBox = el('div', 'offer-item')
    soapBox.appendChild(el('div', 'tag-title', '🧼 シャンプー（浄化）'))
    soapBox.appendChild(el('div', 'tag-desc', '3匹についている悪い特性をすべて洗い流す！'))
    const soapBtn = el('button', 'sticker-btn', '洗う')
    soapBtn.type = 'button'
    soapBtn.addEventListener('click', () => engine.applyWash({ kind: 'soap' }))
    soapBox.appendChild(soapBtn)
    actions.appendChild(soapBox)

    modalPanel.appendChild(actions)
  } else if (modal.type === 'discipline') {
    modalPanel.appendChild(el('h2', 'modal-title', '😿 いたずらペナルティ'))
    modalPanel.appendChild(
      el('p', 'modal-sub', 'ハンド内におさかな目標へ届きませんでした… 2択から1つ受け入れてください。')
    )
    const grid = el('div', 'offer-grid two')
    for (const id of modal.choices) {
      const spec = DISCIPLINES[id]
      const box = el('div', 'offer-item')
      box.appendChild(el('div', 'tag-ico', spec.icon))
      box.appendChild(el('div', 'tag-title', spec.name))
      box.appendChild(el('div', 'tag-desc', spec.desc))
      const btn = el('button', 'sticker-btn primary', 'これを受ける')
      btn.type = 'button'
      btn.addEventListener('click', () => engine.applyDiscipline(id))
      box.appendChild(btn)
      grid.appendChild(box)
    }
    modalPanel.appendChild(grid)
  } else if (modal.type === 'victory') {
    modalPanel.appendChild(el('h2', 'modal-title', '👑 おおねこ様 降臨！クリア！'))
    modalPanel.appendChild(
      el(
        'p',
        'modal-sub',
        `合計 ${engine.totalMerges} 合体・${engine.totalHands} ハンドで伝説の猫（K）を召喚しました！`
      )
    )
    const footer = el('div', 'modal-footer')
    const endlessBtn = el('button', 'sticker-btn good', '🌈 エンドレスで続ける')
    endlessBtn.type = 'button'
    endlessBtn.addEventListener('click', () => engine.continueEndless())
    const againBtn = el('button', 'sticker-btn primary', 'もう一回あそぶ')
    againBtn.type = 'button'
    againBtn.addEventListener('click', () => engine.newRun())
    footer.append(endlessBtn, againBtn)
    modalPanel.appendChild(footer)
  } else if (modal.type === 'gameover') {
    modalPanel.appendChild(el('h2', 'modal-title', '📦 庭がいっぱいになっちゃった！'))
    modalPanel.appendChild(
      el(
        'p',
        'modal-sub',
        `最高ランク: ${CAT_BREEDS[engine.highestRank].label}（${CAT_BREEDS[engine.highestRank].name}） / 合体数: ${engine.totalMerges} / おさかな: ${engine.fish}`
      )
    )
    const footer = el('div', 'modal-footer')
    const againBtn = el('button', 'sticker-btn primary', 'もう一回あそぶ')
    againBtn.type = 'button'
    againBtn.addEventListener('click', () => engine.newRun())
    footer.appendChild(againBtn)
    modalPanel.appendChild(footer)
  }
}

function renderGlossaryModal(): void {
  modalPanel.replaceChildren()
  modalPanel.appendChild(el('h2', 'modal-title', '📖 ねこ図鑑 ＆ 遊び方'))
  modalPanel.appendChild(
    el(
      'p',
      'modal-sub',
      '同じランクの猫をぶつけて合体させ、最大ランク K（おおねこ様）を作れば勝利！猫ショップカードで強化し、おさかな目標を達成してトリミングしよう。'
    )
  )

  modalPanel.appendChild(el('div', 'modal-section-title', '13段階の猫（A → K）'))
  const grid = el('div', 'glossary-grid')
  for (const b of CAT_BREEDS) {
    const item = el('div', 'offer-item')
    const c = el('canvas', 'card-portrait')
    item.appendChild(c)
    item.appendChild(el('div', 'tag-title', `${b.label}・${b.name}`))
    item.appendChild(el('div', 'tag-desc', `🐟${b.fish * 2} / ${b.blurb}`))
    grid.appendChild(item)
    requestAnimationFrame(() => drawCatPortrait(c, b.rank, [], getPalette()))
  }
  modalPanel.appendChild(grid)

  modalPanel.appendChild(el('div', 'modal-section-title', '特性（Traits）一覧'))
  const tGrid = el('div', 'glossary-grid')
  for (const t of Object.values(TRAITS)) {
    const item = el('div', 'offer-item')
    item.appendChild(el('span', `trait-pill ${t.kind}`, `${t.icon} ${t.name}`))
    item.appendChild(el('div', 'tag-desc', t.desc))
    tGrid.appendChild(item)
  }
  modalPanel.appendChild(tGrid)

  const footer = el('div', 'modal-footer')
  const closeBtn = el('button', 'sticker-btn primary', 'とじる')
  closeBtn.type = 'button'
  closeBtn.addEventListener('click', () => {
    extraOverlay = 'none'
    syncUI()
  })
  footer.appendChild(closeBtn)
  modalPanel.appendChild(footer)
}

function renderDeckModal(): void {
  modalPanel.replaceChildren()
  const all = engine.getAllDeckCards()
  modalPanel.appendChild(el('h2', 'modal-title', `🃏 現在のデッキ（${all.length} 枚）`))
  modalPanel.appendChild(
    el('p', 'modal-sub', `手札 ${engine.hand.length} / 山札 ${engine.drawPile.length} / 捨て札 ${engine.discardPile.length}`)
  )
  const grid = el('div', 'glossary-grid')
  for (const card of all) {
    const wrap = el('div', 'offer-item')
    wrap.appendChild(createCardElement(card, false))
    grid.appendChild(wrap)
  }
  modalPanel.appendChild(grid)

  const footer = el('div', 'modal-footer')
  const closeBtn = el('button', 'sticker-btn primary', 'とじる')
  closeBtn.type = 'button'
  closeBtn.addEventListener('click', () => {
    extraOverlay = 'none'
    syncUI()
  })
  footer.appendChild(closeBtn)
  modalPanel.appendChild(footer)
}

// Animation Loop
let lastTs = performance.now()
function loop(ts: number): void {
  const dt = Math.min(0.05, (ts - lastTs) / 1000)
  lastTs = ts
  engine.step(dt)
  renderer.render(engine, getPalette(), dragPreview)
  requestAnimationFrame(loop)
}

// Init
applyPaletteToDom(getPalette())
renderPaletteDots()
syncUI()
requestAnimationFrame(loop)

// Debug hook
;(window as unknown as { __nekopile: unknown }).__nekopile = {
  engine,
  state: () => engine.snapshot(),
  setPalette,
  drop: (handIdx: number, x = YARD_W / 2) => {
    const card = engine.hand[handIdx]
    return card ? engine.playCard(card.uid, x) : false
  },
  step: (dt = 1 / 60, n = 60) => {
    for (let i = 0; i < n; i++) engine.step(dt)
    renderer.render(engine, getPalette(), dragPreview)
  },
  spawn: (rank: number, x = YARD_W / 2, y = 80, traits: TraitId[] = []) => {
    engine.spawnCat(rank, x, y, traits)
    syncUI()
  },
  openShop: () => engine.openShop(),
  openWash: () => engine.openWash(),
}
