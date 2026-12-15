import { LINKS } from '../data/links'
import { LinkTile } from './LinkTile'

export function SpeedDial() {
  // Platta ut grupperna till en enda lista med länkar
  const links = LINKS.flatMap(group => group.items)

  return (
    <main id="links">
      <div className="tiles">
        {links.map(link => (
          <LinkTile key={link.url} link={link} />
        ))}
      </div>
    </main>
  )
}
