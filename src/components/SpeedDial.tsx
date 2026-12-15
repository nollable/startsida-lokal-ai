import type { Link } from '../types'
import { LinkTile } from './LinkTile'

type Props = {
  links: Link[]
}

export function SpeedDial({ links }: Props) {
  return (
    <main id="links">
      {links.length === 0 && <div id="no-results">Inga resultat hittades</div>}
      <div className="tiles">
        {links.map(link => (
          <LinkTile key={link.url} link={link} />
        ))}
      </div>
    </main>
  )
}
