// Hjälp för adressfältet: gör en inskriven adress komplett och föreslå ett namn

// Lägg till https:// om det saknas
export function normalizeUrl(text: string): string {
  const url = text.trim()
  if (url === '' || /^https?:\/\//i.test(url)) return url
  return 'https://' + url
}

export function hostname(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
}

// Sajter som inte skrivs med bara stor första bokstav
const NAMES: Record<string, string> = {
  bbc: 'BBC',
  chatgpt: 'ChatGPT',
  ebay: 'eBay',
  github: 'GitHub',
  gitlab: 'GitLab',
  hbomax: 'HBO Max',
  ikea: 'IKEA',
  linkedin: 'LinkedIn',
  makerworld: 'MakerWorld',
  npmjs: 'npm',
  openai: 'OpenAI',
  sl: 'SL',
  smhi: 'SMHI',
  stackoverflow: 'Stack Overflow',
  svt: 'SVT',
  svtplay: 'SVT Play',
  youtube: 'YouTube',
}

// Domänens delar utan www, eller null om den är halvskriven eller en IP-adress
function domainParts(text: string): string[] | null {
  const host = hostname(normalizeUrl(text)).replace(/^www\./, '')
  const parts = host.split('.')
  const last = parts[parts.length - 1]
  if (parts.length < 2 || parts.includes('') || last.length < 2) return null
  if (/^\d+$/.test(last)) return null
  return parts
}

// Är domänen färdigskriven, så att det är lönt att hämta en favicon?
export function hasDomain(text: string): boolean {
  return domainParts(text) !== null
}

// "https://www.tradera.com/x" -> "Tradera". Tom text om det inte går att gissa
export function suggestName(text: string): string {
  const parts = domainParts(text)
  if (!parts) return ''
  // example.co.uk: "co" är en del av toppdomänen, inte namnet
  const twoPart = parts.length > 2 && /^(co|com|org|net|gov|ac)$/.test(parts[parts.length - 2])
  const label = parts[parts.length - (twoPart ? 3 : 2)]
  if (label.startsWith('xn--')) return '' // å, ä och ö i domänen blir oläsligt
  return NAMES[label] ?? label.charAt(0).toUpperCase() + label.slice(1)
}
