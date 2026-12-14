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
  DISCIPLINE_ICON_MAP,
  TAG_ICON_MAP,
  TRAINER_ICON_MAP,
  TRAIT_ICON_MAP,
  makeIcon,
  type IconName,
} from './data/icons'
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
import { getSprite, preloadSprites } from './game/sprites'

// Prevent double-tap zoom, pinch zoom, and vertical/horizontal viewport scrolling
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false })
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false })
document.addEventListener(
  'touchmove',
  (e) => {
    const target = e.target as HTMLElement | null
    if (!target || !target.closest('.modal-panel')) {
      e.preventDefault()
    }
  },
  { passive: false }
)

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

function titleWithIcon(
  tag: 'h2' | 'div' | 'span',
  className: string,
  icon: IconName,
  text: string,
  size = 20
): HTMLElement {
  const node = el(tag, `${className} title-with-icon`)
  node.appendChild(makeIcon(icon, size))
  node.appendChild(document.createTextNode(text))
  return node
}

function getEl<T extends Element>(id: string): T {
  const node = document.getElementById(id)
  if (!node) throw new Error(`Missing element #${id}`)
  return node as unknown as T
}

// DOM refs
const brandBadge = getEl<HTMLSpanElement>('brand-badge')
const btnWalletInfo = getEl<HTMLButtonElement>('btn-wallet-info')
const btnFishInfo = getEl<HTMLButtonElement>('btn-fish-info')
const moneyVal = getEl<HTMLSpanElement>('money-val')
const fishVal = getEl<HTMLSpanElement>('fish-val')
const fishGoalEl = getEl<HTMLSpanElement>('fish-goal')
const fishBarRect = getEl<SVGRectElement>('fish-bar-rect')
const handsBadge = getEl<HTMLSpanElement>('hands-badge')
const evoStrip = getEl<HTMLDivElement>('evo-strip')
const handCardsEl = getEl<HTMLDivElement>('hand-cards')
const deckStackIcon = getEl<HTMLSpanElement>('deck-stack-icon')
const drawCountEl = getEl<HTMLSpanElement>('draw-count')
const discardCountEl = getEl<HTMLSpanElement>('discard-count')
const deckCountEl = getEl<HTMLSpanElement>('deck-count')
const tagCountEl = getEl<HTMLSpanElement>('tag-count')
const collarSlotsEl = getEl<HTMLDivElement>('collar-slots')
const yardCanvas = getEl<HTMLCanvasElement>('yard-canvas')
const paletteSwitcher = getEl<HTMLDivElement>('palette-switcher')
const infoPopover = getEl<HTMLDivElement>('info-popover')
const modalBackdrop = getEl<HTMLDivElement>('modal-backdrop')
const modalPanel = getEl<HTMLDivElement>('modal-panel')
const dragGhost = getEl<HTMLDivElement>('drag-ghost')
const btnGlossary = getEl<HTMLButtonElement>('btn-glossary')
const btnMute = getEl<HTMLButtonElement>('btn-mute')
const btnRestart = getEl<HTMLButtonElement>('btn-restart')
const btnDeckView = getEl<HTMLButtonElement>('btn-deck-view')

// Static hand-drawn SVG icons
brandBadge.replaceChildren(makeIcon('paw', 18))
deckStackIcon.replaceChildren(makeIcon('cards', 18))
btnGlossary.replaceChildren(makeIcon('book', 16))
btnRestart.replaceChildren(makeIcon('restart', 16))

function syncMuteIcon(): void {
  btnMute.replaceChildren(makeIcon(sfx.muted ? 'soundOff' : 'soundOn', 16))
}
syncMuteIcon()

// Tap-to-show info popover (never shown passively!)
function hidePopover(): void {
  infoPopover.classList.add('hidden')
  infoPopover.replaceChildren()
}

function showPopover(
  icon: IconName,
  title: string,
  body: string,
  action?: { label: string; kind?: 'primary' | 'good'; onClick: () => void }
): void {
  infoPopover.replaceChildren()
  const head = el('div', 'popover-head')
  head.appendChild(titleWithIcon('span', 'popover-title', icon, title, 18))
  const close = el('button', 'sticker-btn', '×')
  close.type = 'button'
  close.style.padding = '1px 9px'
  close.addEventListener('click', (e) => {
    e.stopPropagation()
    hidePopover()
  })
  head.appendChild(close)
  infoPopover.appendChild(head)
  infoPopover.appendChild(el('div', 'popover-body', body))

  if (action) {
    const actions = el('div', 'popover-actions')
    const actBtn = el('button', `sticker-btn ${action.kind ?? ''}`, action.label)
    actBtn.type = 'button'
    actBtn.addEventListener('click', (e) => {
      e.stopPropagation()
      hidePopover()
      action.onClick()
    })
    actions.appendChild(actBtn)
    infoPopover.appendChild(actions)
  }

  infoPopover.classList.remove('hidden')
}

btnWalletInfo.addEventListener('click', (e) => {
  e.stopPropagation()
  showPopover(
    'coin',
    `おさいふ：$${engine.money}`,
    '猫が合体すると +$1 もらえます。猫ショップカードを引いて新しい猫や首輪チャームを買いましょう！'
  )
})

btnFishInfo.addEventListener('click', (e) => {
  e.stopPropagation()
  showPopover(
    'fish',
    `おさかな目標：${engine.fish} / ${engine.fishGoal}`,
    `のこり ${engine.handsLeft} ハンド以内に達成すると「トリミング」でデッキ強化！届かないといたずらペナルティが発生します。`
  )
})

// Palette state
let currentPaletteId: PaletteId = 'sunny'
try {
  const saved = localStorage.getItem('nekopile_palette') as PaletteId | null
  if (saved && saved in PALETTES) currentPaletteId = saved
} catch {
  // ignore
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
    btn.setAttribute('aria-label', pal.name)
    btn.style.background = pal.swatch
    btn.addEventListener('click', (e) => {
      e.stopPropagation()
      setPalette(id)
    })
    paletteSwitcher.appendChild(btn)
  }
}

// Engine & Renderer
let selectedCardUid: string | null = null
let draggingCard: Card | null = null
let dragStartX = 0
let dragStartY = 0
let dragMoved = false
let globalAiming = false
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

function getActiveDropCard(): Card | null {
  const chosen = engine.hand.find((c) => c.uid === selectedCardUid && c.kind !== 'trainer')
  if (chosen) return chosen
  return engine.hand.find((c) => c.kind !== 'trainer') ?? null
}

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
    div.appendChild(el('span', 'card-rank-corner', breed.label))
    const c = el('canvas', 'card-portrait')
    div.appendChild(c)
    div.appendChild(el('div', 'card-name', breed.name))
    requestAnimationFrame(() => drawCatPortrait(c, rank, card.traits, getPalette()))
  } else if (card.kind === 'hairball') {
    div.appendChild(el('span', 'card-rank-corner', '×'))
    const c = el('canvas', 'card-portrait')
    div.appendChild(c)
    div.appendChild(el('div', 'card-name', '毛玉'))
    requestAnimationFrame(() => drawCatPortrait(c, -1, [], getPalette()))
  } else {
    const tid = card.trainerId ?? 'shop'
    const tr = TRAINERS[tid]
    div.appendChild(el('span', 'card-rank-corner', '★'))
    const iconBox = el('div', 'card-trainer-icon')
    iconBox.appendChild(makeIcon(TRAINER_ICON_MAP[tid] ?? 'shop', 34))
    div.appendChild(iconBox)
    div.appendChild(el('div', 'card-name', tr.name))
  }

  // Icon-only trait dots at bottom edge — tap to see trait description!
  if (card.traits.length > 0) {
    const tray = el('div', 'card-traits')
    for (const tid of card.traits) {
      const spec = TRAITS[tid]
      const dot = el('span', `trait-dot ${spec.kind}`)
      dot.appendChild(makeIcon(TRAIT_ICON_MAP[tid] ?? 'star', 12))
      if (interactive) {
        dot.addEventListener('pointerdown', (e) => e.stopPropagation())
        dot.addEventListener('click', (e) => {
          e.stopPropagation()
          showPopover(TRAIT_ICON_MAP[tid] ?? 'star', `特性：${spec.name}`, spec.desc)
        })
      }
      tray.appendChild(dot)
    }
    div.appendChild(tray)
  }

  if (interactive) {
    div.addEventListener('pointerdown', (e) => onCardPointerDown(e, card, div))
  }
  return div
}

function clientToYardX(clientX: number): number {
  const rect = yardCanvas.getBoundingClientRect()
  if (rect.width <= 0) return YARD_W / 2
  const raw = ((clientX - rect.left) / rect.width) * YARD_W
  return Math.max(26, Math.min(YARD_W - 26, raw))
}

function isBelowHand(clientY: number): boolean {
  const rect = yardCanvas.getBoundingClientRect()
  return clientY >= rect.top - 26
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
    dragPreview.label = TRAINERS[card.trainerId ?? 'shop'].name.slice(0, 4)
  }
}

function onCardPointerDown(e: PointerEvent, card: Card, cardEl: HTMLDivElement): void {
  if (engine.modal.type !== 'none' || extraOverlay !== 'none') return
  e.preventDefault()
  e.stopPropagation()
  hidePopover()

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

    if (dragMoved && isBelowHand(ev.clientY)) {
      setPreviewFromCard(draggingCard, clientToYardX(ev.clientX))
      dragGhost.style.opacity = '0'
    } else {
      dragPreview.active = false
      dragGhost.style.opacity = '0.96'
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
      if (isBelowHand(ev.clientY)) {
        selectedCardUid = null
        engine.playCard(cardToPlay.uid, clientToYardX(ev.clientX))
      }
    } else {
      if (cardToPlay.kind === 'trainer') {
        selectedCardUid = null
        engine.playCard(cardToPlay.uid, YARD_W / 2)
      } else {
        selectedCardUid = cardToPlay.uid
        syncUI()
      }
    }
  }

  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onUp)
}

// Anywhere-touch aim & drop: touch/drag ANY non-UI area on screen to aim & release to drop!
document.addEventListener('pointerdown', (e) => {
  if (draggingCard || engine.modal.type !== 'none' || extraOverlay !== 'none') return
  const target = e.target as HTMLElement | null
  if (!target) return
  if (target.closest('button, .game-card, .info-popover, .modal-panel, .topbar')) return

  hidePopover()
  const card = getActiveDropCard()
  if (!card) return

  globalAiming = true
  selectedCardUid = card.uid
  setPreviewFromCard(card, clientToYardX(e.clientX))
})

window.addEventListener('pointermove', (e) => {
  if (!globalAiming) return
  const card = getActiveDropCard()
  if (!card) return
  setPreviewFromCard(card, clientToYardX(e.clientX))
})

window.addEventListener('pointerup', (e) => {
  if (!globalAiming) return
  globalAiming = false
  dragPreview.active = false
  const card = getActiveDropCard()
  if (!card) return
  const dropX = clientToYardX(e.clientX)
  selectedCardUid = null
  engine.playCard(card.uid, dropX)
})

window.addEventListener('pointercancel', () => {
  if (globalAiming) {
    globalAiming = false
    dragPreview.active = false
  }
})

// Topbar buttons
btnMute.addEventListener('click', (e) => {
  e.stopPropagation()
  sfx.muted = !sfx.muted
  syncMuteIcon()
})

btnRestart.addEventListener('click', (e) => {
  e.stopPropagation()
  hidePopover()
  extraOverlay = 'none'
  selectedCardUid = null
  engine.newRun()
})

btnGlossary.addEventListener('click', (e) => {
  e.stopPropagation()
  hidePopover()
  extraOverlay = extraOverlay === 'glossary' ? 'none' : 'glossary'
  syncUI()
})

btnDeckView.addEventListener('click', (e) => {
  e.stopPropagation()
  hidePopover()
  extraOverlay = extraOverlay === 'deck' ? 'none' : 'deck'
  syncUI()
})

modalBackdrop.addEventListener('click', (e) => {
  if (e.target === modalBackdrop && extraOverlay !== 'none') {
    extraOverlay = 'none'
    syncUI()
  }
})

function syncUI(): void {
  const snap = engine.snapshot()

  moneyVal.textContent = `$${snap.money}`
  fishVal.textContent = `${snap.fish}`
  fishGoalEl.textContent = `${snap.fishGoal}`

  const ratio = Math.max(0, Math.min(1, snap.fish / Math.max(1, snap.fishGoal)))
  const fillY = 122 - ratio * 106
  fishBarRect.setAttribute('y', fillY.toFixed(1))

  handsBadge.textContent = `のこり ${snap.handsLeft}`
  handsBadge.classList.toggle('urgent', snap.handsLeft <= 1)

  evoStrip.replaceChildren()
  for (const b of CAT_BREEDS) {
    const chip = el(
      'span',
      `evo-chip${b.rank <= snap.highestRank ? ' seen' : ''}${b.rank === snap.highestRank ? ' top' : ''}`,
      b.label
    )
    evoStrip.appendChild(chip)
  }

  // Keep first droppable cat selected by default so touch-anywhere drop is instant
  if (!selectedCardUid || !snap.hand.some((c) => c.uid === selectedCardUid)) {
    const firstCat = snap.hand.find((c) => c.kind !== 'trainer')
    selectedCardUid = firstCat ? firstCat.uid : null
  }

  handCardsEl.replaceChildren()
  for (const card of snap.hand) {
    handCardsEl.appendChild(createCardElement(card, true))
  }

  drawCountEl.textContent = `${snap.drawCount}`
  discardCountEl.textContent = `${snap.discardCount}`
  deckCountEl.textContent = `${snap.deckSize}`

  // Collar charms — tap to view description & sell button!
  tagCountEl.textContent = `${snap.tags.length}/${MAX_TAGS}`
  collarSlotsEl.replaceChildren()
  for (let i = 0; i < MAX_TAGS; i++) {
    const tagId = snap.tags[i]
    if (tagId) {
      const spec = TAGS[tagId]
      const refund = Math.max(2, Math.floor(spec.cost / 2))
      const charm = el('button', 'collar-charm filled')
      charm.type = 'button'
      charm.appendChild(el('span', 'collar-charm-ring'))
      charm.appendChild(makeIcon(TAG_ICON_MAP[tagId] ?? 'bell', 24))
      charm.addEventListener('click', (e) => {
        e.stopPropagation()
        showPopover(TAG_ICON_MAP[tagId] ?? 'bell', spec.name, spec.desc, {
          label: `売る +$${refund}`,
          kind: 'primary',
          onClick: () => engine.sellTag(tagId),
        })
      })
      collarSlotsEl.appendChild(charm)
    } else {
      const empty = el('button', 'collar-charm empty')
      empty.type = 'button'
      empty.addEventListener('click', (e) => {
        e.stopPropagation()
        showPopover('bell', '首輪チャーム枠', '猫ショップでチャームを買うと、ここにぶら下がって強力なコンボが発動します！')
      })
      collarSlotsEl.appendChild(empty)
    }
  }

  renderModal(snap.modal)
}

function makeExpandableItem(box: HTMLDivElement): void {
  box.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('button')) return
    box.classList.toggle('expanded')
  })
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

  hidePopover()
  modalBackdrop.classList.remove('hidden')
  modalPanel.replaceChildren()

  if (modal.type === 'shop') {
    const offer = modal.offer
    modalPanel.appendChild(titleWithIcon('h2', 'modal-title', 'shop', `ねこショップ  $${engine.money}`, 24))
    modalPanel.appendChild(el('p', 'modal-sub', 'アイテムを押すと説明が見られます'))

    modalPanel.appendChild(el('div', 'modal-section-title', '猫カード'))
    const catGrid = el('div', 'offer-grid')
    offer.cats.forEach((item, idx) => {
      const box = el('div', `offer-item${item.sold ? ' sold' : ''}`)
      box.appendChild(createCardElement(item.card, false))
      if (item.card.traits.length > 0) {
        const desc = item.card.traits.map((t) => `${TRAITS[t].name}: ${TRAITS[t].desc}`).join(' / ')
        box.appendChild(el('div', 'tag-desc', desc))
      }
      const btn = el('button', 'sticker-btn primary', item.sold ? '売切' : `$${item.price}`)
      btn.type = 'button'
      btn.disabled = item.sold || engine.money < item.price
      btn.addEventListener('click', () => engine.buyShopCat(idx))
      box.appendChild(btn)
      makeExpandableItem(box)
      catGrid.appendChild(box)
    })
    modalPanel.appendChild(catGrid)

    modalPanel.appendChild(el('div', 'modal-section-title', `首輪チャーム（${engine.tags.length}/${MAX_TAGS}）`))
    const tagGrid = el('div', 'offer-grid')
    offer.tags.forEach((item, idx) => {
      const spec = TAGS[item.tagId]
      const box = el('div', `offer-item${item.sold ? ' sold' : ''}`)
      box.appendChild(makeIcon(TAG_ICON_MAP[item.tagId] ?? 'bell', 26))
      box.appendChild(el('div', 'tag-title', spec.name))
      box.appendChild(el('div', 'tag-desc', spec.desc))
      const btn = el(
        'button',
        'sticker-btn good',
        item.sold ? '済' : engine.tags.length >= MAX_TAGS ? '満杯' : `$${item.price}`
      )
      btn.type = 'button'
      btn.disabled = item.sold || engine.money < item.price || engine.tags.length >= MAX_TAGS
      btn.addEventListener('click', () => engine.buyShopTag(idx))
      box.appendChild(btn)
      makeExpandableItem(box)
      tagGrid.appendChild(box)
    })
    modalPanel.appendChild(tagGrid)

    modalPanel.appendChild(el('div', 'modal-section-title', 'トレーナー'))
    const trBox = el('div', `offer-item${offer.trainer.sold ? ' sold' : ''}`)
    const trSpec = TRAINERS[offer.trainer.trainerId]
    trBox.appendChild(
      titleWithIcon('div', 'tag-title', TRAINER_ICON_MAP[offer.trainer.trainerId] ?? 'bell', trSpec.name, 18)
    )
    trBox.appendChild(el('div', 'tag-desc', trSpec.desc))
    const trBtn = el('button', 'sticker-btn', offer.trainer.sold ? '売切' : `$${offer.trainer.price}`)
    trBtn.type = 'button'
    trBtn.disabled = offer.trainer.sold || engine.money < offer.trainer.price
    trBtn.addEventListener('click', () => engine.buyShopTrainer())
    trBox.appendChild(trBtn)
    makeExpandableItem(trBox)
    modalPanel.appendChild(trBox)

    const footer = el('div', 'modal-footer')
    const rerollBtn = el('button', 'sticker-btn icon-btn')
    rerollBtn.type = 'button'
    rerollBtn.append(makeIcon('dice', 15), document.createTextNode(`更新 $${offer.rerollCost}`))
    rerollBtn.disabled = engine.money < offer.rerollCost
    rerollBtn.addEventListener('click', () => engine.rerollShop())
    const closeBtn = el('button', 'sticker-btn primary', '出る')
    closeBtn.type = 'button'
    closeBtn.addEventListener('click', () => engine.closeModal())
    footer.append(rerollBtn, closeBtn)
    modalPanel.appendChild(footer)
  } else if (modal.type === 'wash') {
    const offer = modal.offer
    modalPanel.appendChild(titleWithIcon('h2', 'modal-title', 'wash', 'トリミング！', 24))
    modalPanel.appendChild(el('p', 'modal-sub', '下の 3 匹にケアを 1 つ選択（押すと詳細表示）'))

    const targetRow = el('div', 'offer-grid')
    for (const c of offer.targets) {
      const wrap = el('div', 'offer-item')
      wrap.appendChild(createCardElement(c, false))
      targetRow.appendChild(wrap)
    }
    modalPanel.appendChild(targetRow)

    modalPanel.appendChild(el('div', 'modal-section-title', 'ケアメニュー'))
    const actions = el('div', 'offer-grid two')

    for (const trId of offer.traitChoices) {
      const spec = TRAITS[trId]
      const box = el('div', 'offer-item')
      box.appendChild(titleWithIcon('div', 'tag-title', TRAIT_ICON_MAP[trId] ?? 'star', spec.name, 18))
      box.appendChild(el('div', 'tag-desc', spec.desc))
      const btn = el('button', 'sticker-btn good', 'つける')
      btn.type = 'button'
      btn.addEventListener('click', () => engine.applyWash({ kind: 'trait', trait: trId }))
      box.appendChild(btn)
      makeExpandableItem(box)
      actions.appendChild(box)
    }

    const ribbonBox = el('div', 'offer-item')
    ribbonBox.appendChild(titleWithIcon('div', 'tag-title', 'ribbon', 'リボン +1', 18))
    ribbonBox.appendChild(el('div', 'tag-desc', '3匹すべてを永久に 1 サイズ大きく昇格！'))
    const ribbonBtn = el('button', 'sticker-btn primary', '昇格')
    ribbonBtn.type = 'button'
    ribbonBtn.addEventListener('click', () => engine.applyWash({ kind: 'ribbon' }))
    ribbonBox.appendChild(ribbonBtn)
    makeExpandableItem(ribbonBox)
    actions.appendChild(ribbonBox)

    const snipBox = el('div', 'offer-item')
    snipBox.appendChild(titleWithIcon('div', 'tag-title', 'scissors', 'ハサミ', 18))
    snipBox.appendChild(el('div', 'tag-desc', '3匹をデッキから外し、引きを強くする。'))
    const snipBtn = el('button', 'sticker-btn', '圧縮')
    snipBtn.type = 'button'
    snipBtn.addEventListener('click', () => engine.applyWash({ kind: 'scissors' }))
    snipBox.appendChild(snipBtn)
    makeExpandableItem(snipBox)
    actions.appendChild(snipBox)

    const soapBox = el('div', 'offer-item')
    soapBox.appendChild(titleWithIcon('div', 'tag-title', 'soap', 'シャンプー', 18))
    soapBox.appendChild(el('div', 'tag-desc', '3匹の悪い特性をすべて洗い流す！'))
    const soapBtn = el('button', 'sticker-btn', '洗う')
    soapBtn.type = 'button'
    soapBtn.addEventListener('click', () => engine.applyWash({ kind: 'soap' }))
    soapBox.appendChild(soapBtn)
    makeExpandableItem(soapBox)
    actions.appendChild(soapBox)

    modalPanel.appendChild(actions)
  } else if (modal.type === 'discipline') {
    modalPanel.appendChild(titleWithIcon('h2', 'modal-title', 'warn', 'いたずらペナルティ', 24))
    modalPanel.appendChild(el('p', 'modal-sub', '2択から1つ選択（押すと詳細表示）'))
    const grid = el('div', 'offer-grid two')
    for (const id of modal.choices) {
      const spec = DISCIPLINES[id]
      const box = el('div', 'offer-item')
      box.appendChild(makeIcon(DISCIPLINE_ICON_MAP[id] ?? 'warn', 26))
      box.appendChild(el('div', 'tag-title', spec.name))
      box.appendChild(el('div', 'tag-desc', spec.desc))
      const btn = el('button', 'sticker-btn primary', '受ける')
      btn.type = 'button'
      btn.addEventListener('click', () => engine.applyDiscipline(id))
      box.appendChild(btn)
      makeExpandableItem(box)
      grid.appendChild(box)
    }
    modalPanel.appendChild(grid)
  } else if (modal.type === 'victory') {
    modalPanel.appendChild(titleWithIcon('h2', 'modal-title', 'crown', 'おおねこ様 降臨！', 24))
    modalPanel.appendChild(
      el('p', 'modal-sub', `${engine.totalMerges} 合体・${engine.totalHands} ハンドでクリア！`)
    )
    const footer = el('div', 'modal-footer')
    const endlessBtn = el('button', 'sticker-btn good', 'エンドレス')
    endlessBtn.type = 'button'
    endlessBtn.addEventListener('click', () => engine.continueEndless())
    const againBtn = el('button', 'sticker-btn primary', 'もう一回')
    againBtn.type = 'button'
    againBtn.addEventListener('click', () => engine.newRun())
    footer.append(endlessBtn, againBtn)
    modalPanel.appendChild(footer)
  } else if (modal.type === 'gameover') {
    modalPanel.appendChild(titleWithIcon('h2', 'modal-title', 'box', '庭がいっぱい！', 24))
    modalPanel.appendChild(
      el(
        'p',
        'modal-sub',
        `最高: ${CAT_BREEDS[engine.highestRank].label}（${CAT_BREEDS[engine.highestRank].name}） / 合体: ${engine.totalMerges} / おさかな: ${engine.fish}`
      )
    )
    const footer = el('div', 'modal-footer')
    const againBtn = el('button', 'sticker-btn primary', 'もう一回')
    againBtn.type = 'button'
    againBtn.addEventListener('click', () => engine.newRun())
    footer.appendChild(againBtn)
    modalPanel.appendChild(footer)
  }
}

function renderGlossaryModal(): void {
  modalPanel.replaceChildren()
  modalPanel.appendChild(titleWithIcon('h2', 'modal-title', 'book', 'ねこ図鑑', 24))

  modalPanel.appendChild(el('div', 'modal-section-title', '13段階の猫（A → K）'))
  const grid = el('div', 'glossary-grid always-desc')
  for (const b of CAT_BREEDS) {
    const item = el('div', 'offer-item')
    const c = el('canvas', 'card-portrait')
    item.appendChild(c)
    item.appendChild(el('div', 'tag-title', `${b.label}・${b.name}`))
    item.appendChild(el('div', 'tag-desc', `おさかな ${b.fish * 2}`))
    grid.appendChild(item)
    requestAnimationFrame(() => drawCatPortrait(c, b.rank, [], getPalette()))
  }
  modalPanel.appendChild(grid)

  modalPanel.appendChild(el('div', 'modal-section-title', '特性（Traits）'))
  const tGrid = el('div', 'glossary-grid always-desc')
  for (const t of Object.values(TRAITS)) {
    const item = el('div', 'offer-item')
    const pill = el('span', `trait-pill ${t.kind} title-with-icon`)
    pill.appendChild(makeIcon(TRAIT_ICON_MAP[t.id] ?? 'star', 12))
    pill.appendChild(document.createTextNode(t.name))
    item.appendChild(pill)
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
  modalPanel.appendChild(titleWithIcon('h2', 'modal-title', 'cards', `デッキ（${all.length} 枚）`, 24))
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

let lastTs = performance.now()
function loop(ts: number): void {
  const dt = Math.min(0.05, (ts - lastTs) / 1000)
  lastTs = ts
  engine.step(dt)
  renderer.render(engine, getPalette(), dragPreview)
  requestAnimationFrame(loop)
}

applyPaletteToDom(getPalette())
renderPaletteDots()
preloadSprites(() => syncUI())
syncUI()
requestAnimationFrame(loop)

;(window as unknown as { __nekopile: unknown }).__nekopile = {
  engine,
  state: () => engine.snapshot(),
  spritesReady: () => Boolean(getSprite('cat_0') && getSprite('cat_12') && getSprite('hairball')),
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
  setDebugColliders: (on: boolean) => {
    engine.debugColliders = on
    renderer.render(engine, getPalette(), dragPreview)
  },
  openShop: () => engine.openShop(),
  openWash: () => engine.openWash(),
}
