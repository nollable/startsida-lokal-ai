import type { Link } from '../types'

type Props = {
  link: Link
}

const FALLBACK_LOGO = 'logo/default.svg'

function faviconUrl(url: string): string {
  return `https://www.google.com/s2/favicons?domain=${new URL(url).hostname}&sz=128`
}

export function LinkTile({ link }: Props) {
  const src = link.logo ? link.logo : faviconUrl(link.url)

  return (
    <a className="tile" href={link.url}>
      <div className="tile-logo" style={{ backgroundColor: link.bg }}>
        <img
          src={src}
          alt={link.name}
          onError={e => {
            // byt bara en gång, annars loopar det om reservbilden också saknas
            if (!e.currentTarget.src.endsWith(FALLBACK_LOGO)) {
              e.currentTarget.src = FALLBACK_LOGO
            }
          }}
        />
      </div>
      <span className="tile-name">{link.name}</span>
    </a>
  )
}
