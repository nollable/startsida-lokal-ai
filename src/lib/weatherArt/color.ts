// Färg- och talhjälp för vädertemats illustrationer.

import { SKY_COLORS, type WeatherScene } from '../weatherScene'

export type RGB = readonly [number, number, number]

export function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n))
}

export function rand(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

// 0 vid from, 1 vid to, mjukt i båda ändar. from får vara större än to
export function smooth(from: number, to: number, v: number): number {
  const t = clamp01((v - from) / (to - from))
  return t * t * (3 - 2 * t)
}

export function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

export function css(c: RGB, alpha = 1): string {
  const [r, g, b] = c.map(Math.round)
  return alpha >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function hex(h: string): RGB {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const SKY_RGB = SKY_COLORS.map((c) => ({ top: hex(c.top), horizon: hex(c.horizon) }))

export function wrapDay(d: number): number {
  return ((d % 6) + 6) % 6
}

// 1 vid soluppgång och solnedgång, 0 mitt på dagen och på natten
export function twilight(dayTime: number): number {
  const d = wrapDay(dayTime)
  return Math.max(0, 1 - Math.abs(d - 1) / 0.9, 1 - Math.abs(d - 5) / 0.9)
}

// Blågrått med ungefär samma ljushet, så mulet blir skiffer och inte smuts
function slate(c: RGB): RGB {
  const l = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
  return [l * 0.88, l * 0.97, Math.min(255, l * 1.14)]
}

// Himlen för tiden på dygnet, avmättad av moln och mörkare vid åska
export function skyColors(scene: WeatherScene): { top: RGB; horizon: RGB } {
  const d = wrapDay(scene.dayTime)
  const i = Math.floor(d) % 6
  const next = (i + 1) % 6
  const f = d - Math.floor(d)
  const k = clamp01(scene.cloud) * 0.72
  const dim = 1 - scene.thunder * 0.35 * (1 - scene.night)
  const lift = scene.night * scene.cloud
  const shade = (c: RGB, up: RGB): RGB => {
    const s = mix(c, slate(c), k)
    return [s[0] * dim + up[0] * lift, s[1] * dim + up[1] * lift, s[2] * dim + up[2] * lift]
  }
  return {
    top: shade(mix(SKY_RGB[i].top, SKY_RGB[next].top, f), [6, 10, 20]),
    horizon: shade(mix(SKY_RGB[i].horizon, SKY_RGB[next].horizon, f), [22, 24, 34]),
  }
}
