import type { Category } from '../types'

// Kända domäner per kategori, används för att föreslå kategori. Underdomäner
// räknas också (docs.github.com hör till github.com). Allt annat blir Övrigt.
// Repot är publikt: lägg inte in egna lokala värdnamn här.
const DOMAINS: Partial<Record<Category, string[]>> = {
  utveckling: [
    'github.com', 'gitlab.com', 'stackoverflow.com', 'npmjs.com', 'developer.mozilla.org',
    'supabase.com', 'vercel.com', 'docker.com', 'claude.ai', 'anthropic.com', 'chatgpt.com',
    'openai.com', 'gemini.google.com', 'huggingface.co',
  ],
  homelab: [
    'homeassistant.local', 'home-assistant.io', 'grafana.com', 'proxmox.com',
    'tailscale.com', 'rental.kson.nu',
  ],
  handla: [
    'amazon.se', 'amazon.com', 'tradera.com', 'blocket.se', 'ebay.com', 'ikea.com',
    'prisjakt.nu', 'booli.se', 'hemnet.se',
  ],
  fritid: [
    'youtube.com', 'twitch.tv', 'netflix.com', 'spotify.com', 'svtplay.se',
    'makerworld.com', 'thingiverse.com', 'printables.com',
  ],
  jobb: ['linkedin.com', 'rootr.se', 'arbetsformedlingen.se'],
  vardag: [
    'hotmail.com', 'outlook.com', 'outlook.live.com', 'mail.google.com',
    'calendar.google.com', 'smhi.se', 'sl.se', '1177.se',
  ],
}

// Fungerar även på en halvskriven adress utan https://
export function suggestCategory(url: string): Category {
  let host: string
  try {
    host = new URL(url.includes('://') ? url : `https://${url.trim()}`).hostname
  } catch {
    return 'ovrigt'
  }
  for (const [category, domains] of Object.entries(DOMAINS)) {
    if (domains.some(d => host === d || host.endsWith(`.${d}`))) {
      return category as Category
    }
  }
  return 'ovrigt'
}
