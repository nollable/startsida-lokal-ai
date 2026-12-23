// Ikonen för en ruta: egen ikon eller logga, annars sajtens favicon

const FALLBACK_LOGO = 'logo/default.svg'

export function faviconUrl(url: string): string {
  try {
    return `https://www.google.com/s2/favicons?domain=${new URL(url).hostname}&sz=128`
  } catch {
    return FALLBACK_LOGO // ogiltig adress
  }
}

// Trasig egen ikon: prova sajtens favicon, sedan reservbilden.
// Byt bara framåt, annars loopar det om reservbilden också saknas.
export function handleIconError(img: HTMLImageElement, custom: string | undefined, url: string) {
  const favicon = faviconUrl(url)
  if (custom && img.src !== favicon && !img.src.endsWith(FALLBACK_LOGO)) {
    img.src = favicon
  } else if (!img.src.endsWith(FALLBACK_LOGO)) {
    img.src = FALLBACK_LOGO
  }
}
