// Egen bild som bakgrund: skala ner den, plocka färger ur den och räkna ut
// lagom startvärden. Själva bilden sparas av lib/imageStore.ts.

import i18n from '../i18n'

// Allt om bilden utom bilden själv. Ligger i localStorage under 'background'
// och synkas inte, eftersom bilden inte får plats i synken.
export type Background = {
  version: number // ändras när bilden byts, så att den nya läses in
  thumb: string // pytteliten bild som visas direkt, medan den stora läses in
  bg: string // mörk grundfärg från bilden
  autoAccent: string // accentfärgen från bilden
  accent?: string // egen accentfärg, går före autoAccent
  dim: number // mörkhet i procent, 0 till MAX_DIM
  blur: number // oskärpa i px, 0 till MAX_BLUR
  x: number // fokuspunkten i procent av bilden
  y: number
}

export const BACKGROUND_KEY = 'background'
export const MAX_DIM = 85
export const MAX_BLUR = 30

const MAX_FILE_BYTES = 50 * 1024 * 1024
const MAX_SIDE = 3840 // större än så syns inte ens på en 4K-skärm
const THUMB_SIDE = 48
const SAMPLE = 64 // bilden krymps till 64x64 när färgerna räknas

function clamp(n: unknown, min: number, max: number, fallback: number): number {
  return typeof n === 'number' && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback
}

// Sparade värden kan vara trasiga eller komma från en backup någon ändrat i.
// null = går inte att använda
export function parseBackground(value: unknown): Background | null {
  if (!value || typeof value !== 'object') return null
  const v = value as Record<string, unknown>
  const isHex = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)
  if (typeof v.version !== 'number' || !isHex(v.bg) || !isHex(v.autoAccent)) return null
  if (typeof v.thumb !== 'string' || !/^data:image\/[a-z]+;base64,[\w+/=]+$/.test(v.thumb)) return null
  return {
    version: v.version,
    thumb: v.thumb,
    bg: v.bg,
    autoAccent: v.autoAccent,
    accent: isHex(v.accent) ? v.accent : undefined,
    dim: clamp(v.dim, 0, MAX_DIM, 35),
    blur: clamp(v.blur, 0, MAX_BLUR, 0),
    x: clamp(v.x, 0, 100, 50),
    y: clamp(v.y, 0, 100, 50),
  }
}

/* ---------- Färger ---------- */

// r, g, b 0-255 -> nyans 0-360, mättnad och ljushet 0-1
function toHsl(r: number, g: number, b: number) {
  const max = Math.max(r, g, b) / 255
  const min = Math.min(r, g, b) / 255
  const chroma = max - min
  const l = (max + min) / 2
  if (chroma === 0) return { h: 0, s: 0, l, chroma }
  let h: number
  if (max === r / 255) h = ((g - b) / 255 / chroma + 6) % 6
  else if (max === g / 255) h = (b - r) / 255 / chroma + 2
  else h = (r - g) / 255 / chroma + 4
  return { h: h * 60, s: chroma / (1 - Math.abs(2 * l - 1)), l, chroma }
}

function toHex(h: number, s: number, l: number): string {
  const channel = (n: number) => {
    const k = (n + h / 30) % 12
    const value = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(value * 255).toString(16).padStart(2, '0')
  }
  return `#${channel(0)}${channel(8)}${channel(4)}`
}

const BINS = 24 // färgcirkeln delas i 24 tårtbitar

// Accenten är den nyans det finns mest färg av i bilden, inte medelfärgen:
// medel av blå himmel och orange sand blir grått.
export function pickColors(pixels: Uint8ClampedArray) {
  const bins = Array.from({ length: BINS }, () => ({ weight: 0, s: 0, sin: 0, cos: 0 }))
  let r = 0
  let g = 0
  let b = 0
  let light = 0
  let color = 0
  const count = pixels.length / 4

  for (let i = 0; i < pixels.length; i += 4) {
    r += pixels[i]
    g += pixels[i + 1]
    b += pixels[i + 2]
    // Hur ljus pixeln upplevs: ögat ser grönt starkast och blått svagast
    light += (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]) / 255
    const { h, s, chroma } = toHsl(pixels[i], pixels[i + 1], pixels[i + 2])
    const weight = chroma * chroma // starka färger räknas mer än gråaktiga
    const bin = bins[Math.floor(h / (360 / BINS)) % BINS]
    const angle = (h * Math.PI) / 180
    bin.weight += weight
    bin.s += s * weight
    bin.sin += Math.sin(angle) * weight
    bin.cos += Math.cos(angle) * weight
    color += weight
  }

  const average = toHsl(r / count, g / count, b / count)
  const best = bins.reduce((a, c) => (c.weight > a.weight ? c : a))
  const colorful = color / count > 0.002 // annars är bilden i praktiken svartvit
  const hue = ((Math.atan2(best.sin, best.cos) * 180) / Math.PI + 360) % 360

  return {
    accent: colorful ? toHex(hue, Math.min(0.9, Math.max(0.5, best.s / best.weight)), 0.7) : '#dfe4ee',
    bg: toHex(average.h, colorful ? Math.min(0.4, average.s) : 0, 0.09),
    // Ljus bild: mörka ner mer så att den vita texten syns
    dim: Math.round(15 + (light / count) * 45),
  }
}

/* ---------- Bilden ---------- */

function draw(image: ImageBitmap, width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error(i18n.t('error.imageUnreadable'))
  ctx.fillStyle = '#10131a' // under genomskinliga bilder
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  return { canvas, ctx }
}

// Gör en vald fil till en färdig bakgrund. Kastar ett fel med en text som kan visas.
export async function prepareBackground(file: File): Promise<{ image: Blob; background: Background }> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
    throw new Error(i18n.t('error.backgroundType'))
  }
  if (file.size > MAX_FILE_BYTES) throw new Error(i18n.t('error.backgroundSize'))

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file) // vrider mobilfoton rätt
  } catch {
    throw new Error(i18n.t('error.imageUnreadable'))
  }

  try {
    const { width, height } = bitmap
    // Så stor att den täcker skärmen, men aldrig större än originalet
    const dpr = window.devicePixelRatio || 1
    const cover = Math.max((screen.width * dpr) / width, (screen.height * dpr) / height)
    const scale = Math.min(1, cover, MAX_SIDE / Math.max(width, height))
    const { canvas } = draw(bitmap, width * scale, height * scale)
    const image = await new Promise<Blob | null>(resolve =>
      canvas.toBlob(resolve, 'image/webp', 0.88)
    )
    if (!image) throw new Error(i18n.t('error.imageUnreadable'))

    const small = THUMB_SIDE / Math.max(width, height)
    const thumb = draw(bitmap, width * small, height * small).canvas.toDataURL('image/jpeg', 0.7)
    const sample = draw(bitmap, SAMPLE, SAMPLE).ctx.getImageData(0, 0, SAMPLE, SAMPLE).data
    const { accent, bg, dim } = pickColors(sample)

    return {
      image,
      background: { version: Date.now(), thumb, bg, autoAccent: accent, dim, blur: 0, x: 50, y: 50 },
    }
  } finally {
    bitmap.close()
  }
}
