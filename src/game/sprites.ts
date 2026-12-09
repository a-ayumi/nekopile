const spriteCache = new Map<string, HTMLImageElement>()
let loadedCount = 0
let totalCount = 0

export function preloadSprites(onReady: () => void): void {
  const keys: string[] = []
  for (let i = 0; i < 13; i++) keys.push(`cat_${i}`)
  keys.push('hairball')
  totalCount = keys.length

  for (const key of keys) {
    const img = new Image()
    img.onload = () => {
      loadedCount += 1
      if (loadedCount === totalCount || loadedCount % 4 === 0) {
        onReady()
      }
    }
    img.src = `./sprites/${key}.png`
    spriteCache.set(key, img)
  }
}

export function getSprite(key: string): HTMLImageElement | null {
  const img = spriteCache.get(key)
  if (!img || !img.complete || img.naturalWidth === 0) return null
  return img
}
