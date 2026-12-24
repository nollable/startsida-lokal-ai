// Egna ikoner för rutorna. De sparas som data-URL:er i localStorage under
// 'tile-icons', en per ruta (id -> ikon). De synkas inte: webbläsarens synk
// tar bara 8 kB per värde, och en enda SVG kan vara större. De följer med i backupen.

import i18n from '../i18n'

const MAX_BYTES = 100 * 1024
const TYPES = ['image/svg+xml', 'image/png']

// Luft runt motivet efter beskärningen, i andel av motivets största sida
const PADDING = 0.04

// Läs en vald fil som data-URL. Kastar ett fel med en text som kan visas.
export async function readIconFile(file: File): Promise<string> {
  const isSvg = file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')
  if (!TYPES.includes(file.type) && !isSvg) {
    throw new Error(i18n.t('error.iconType'))
  }
  if (file.size > MAX_BYTES) {
    throw new Error(i18n.t('error.iconSize'))
  }

  if (isSvg) return trimSvg(await file.text())

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error(i18n.t('error.fileUnreadable')))
    reader.readAsDataURL(file)
  })
  return trimPng(dataUrl)
}

type Box = { x: number; y: number; w: number; h: number }

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(i18n.t('error.imageUnreadable')))
    img.src = src
  })
}

// Rita bilden och leta upp pixlarna som skiljer sig från bakgrunden.
// Bakgrunden = pixeln i övre vänstra hörnet, så både genomskinlig och
// enfärgad bakgrund fungerar. Returnerar null om allt är bakgrund.
function contentBox(img: HTMLImageElement, w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(img, 0, 0, w, h)
  const data = ctx.getImageData(0, 0, w, h).data
  const bg = [data[0], data[1], data[2], data[3]]

  let minX = w
  let minY = h
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const diff =
        Math.abs(data[i] - bg[0]) +
        Math.abs(data[i + 1] - bg[1]) +
        Math.abs(data[i + 2] - bg[2]) +
        Math.abs(data[i + 3] - bg[3])
      if (diff > 40) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) return null
  const box: Box = { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
  return { box, bg }
}

// PNG: beskär till motivet, lägg till lite luft och skala ner till max 256 px
async function trimPng(dataUrl: string): Promise<string> {
  const img = await loadImage(dataUrl)
  const found = contentBox(img, img.naturalWidth, img.naturalHeight)
  if (!found) return dataUrl
  const { box, bg } = found

  const pad = Math.round(Math.max(box.w, box.h) * PADDING)
  const outW = box.w + pad * 2
  const outH = box.h + pad * 2
  const scale = Math.min(1, 256 / Math.max(outW, outH))

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(outW * scale)
  canvas.height = Math.round(outH * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) return dataUrl
  ctx.fillStyle = `rgba(${bg[0]}, ${bg[1]}, ${bg[2]}, ${bg[3] / 255})`
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(
    img,
    box.x,
    box.y,
    box.w,
    box.h,
    pad * scale,
    pad * scale,
    box.w * scale,
    box.h * scale
  )
  return canvas.toDataURL('image/png')
}

// Många SVG-filer har en bred tom kant runt motivet, och då blir ikonen liten.
// Här mäts var motivet faktiskt sitter (getBBox) och viewBox sätts till just
// det, plus lite luft. Då fyller alla ikoner rutan lika mycket.
async function trimSvg(text: string): Promise<string> {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml')
  const svg = doc.documentElement
  if (svg.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) {
    throw new Error(i18n.t('error.svgUnreadable'))
  }

  // Ta bort allt som kan köra kod, eftersom filen läggs in på sidan för att mätas
  svg.querySelectorAll('script, foreignObject').forEach(el => el.remove())
  for (const el of [svg, ...svg.querySelectorAll('*')]) {
    for (const attr of [...el.attributes]) {
      if (attr.name.toLowerCase().startsWith('on')) el.removeAttribute(attr.name)
    }
  }

  // getBBox fungerar bara på element som finns på sidan, så lägg in en
  // osynlig kopia en kort stund
  const host = document.createElement('div')
  host.style.cssText =
    'position:absolute;left:-10000px;top:0;width:500px;height:500px;visibility:hidden'
  const live = document.importNode(svg, true) as unknown as SVGSVGElement
  host.appendChild(live)
  document.body.appendChild(host)

  let box: DOMRect | undefined
  try {
    box = live.getBBox()
  } catch {
    // går inte att mäta, använd filen som den är
  } finally {
    host.remove()
  }

  if (box && box.width > 0 && box.height > 0) {
    const pad = Math.max(box.width, box.height) * PADDING
    const viewBox = [box.x - pad, box.y - pad, box.width + pad * 2, box.height + pad * 2]
    svg.setAttribute('viewBox', viewBox.map(n => +n.toFixed(3)).join(' '))
    // Utan fasta mått skalas den efter viewBox, alltså efter motivet
    svg.removeAttribute('width')
    svg.removeAttribute('height')
  }

  if (!svg.getAttribute('xmlns')) svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  await trimSvgByPixels(svg)
  const out = new XMLSerializer().serializeToString(svg)
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(out)
}

// getBBox räknar med allt, även en stor bakgrundsruta eller osynliga former.
// Därför ritas SVG:n också ut, och viewBox krymps till det som faktiskt syns.
async function trimSvgByPixels(svg: Element) {
  const vb = (svg.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number)
  if (vb.length !== 4 || vb.some(n => !Number.isFinite(n)) || vb[2] <= 0 || vb[3] <= 0) {
    return
  }
  const [vx, vy, vw, vh] = vb
  const s = 512 / Math.max(vw, vh)
  const w = Math.max(1, Math.round(vw * s))
  const h = Math.max(1, Math.round(vh * s))

  // Fasta mått bara för ritningen, annars ritas den i 300x150 och töjs
  const copy = svg.cloneNode(true) as Element
  copy.setAttribute('width', String(w))
  copy.setAttribute('height', String(h))
  const src =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(new XMLSerializer().serializeToString(copy))

  let found: ReturnType<typeof contentBox>
  try {
    found = contentBox(await loadImage(src), w, h)
  } catch {
    return // gick inte att rita, behåll getBBox-resultatet
  }
  if (!found) return
  const { box } = found
  if (box.w > w * 0.95 && box.h > h * 0.95) return // redan tätt

  const bw = box.w / s
  const bh = box.h / s
  const pad = Math.max(bw, bh) * PADDING
  const next = [vx + box.x / s - pad, vy + box.y / s - pad, bw + pad * 2, bh + pad * 2]
  svg.setAttribute('viewBox', next.map(n => +n.toFixed(3)).join(' '))
}
