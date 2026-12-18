import type { ClosedTab } from '../hooks/useRecentlyClosed'
import { useLocalStorage } from '../hooks/useLocalStorage'

type Props = {
  items: ClosedTab[]
  onRestore: (sessionId: string) => void
}

// Hopfällbar lista nere till vänster. Om den är ihopfälld sparas per dator.
export function RecentlyClosed({ items, onRestore }: Props) {
  const [collapsed, setCollapsed] = useLocalStorage('recent-collapsed', false)

  if (items.length === 0) return null

  return (
    <section className="recent" aria-label="Nyligen stängda flikar">
      <button
        type="button"
        className="recent-toggle"
        aria-expanded={!collapsed}
        onClick={() => setCollapsed(!collapsed)}
      >
        <i className="fa-solid fa-clock-rotate-left"></i>
        <span>Nyligen stängda</span>
        <span className="recent-count">{items.length}</span>
        <i className="fa-solid fa-chevron-up recent-chevron"></i>
      </button>
      {/* Listan finns alltid, så den kan glida fram. inert = går inte att tabba in i den när den är ihopfälld */}
      <div className={collapsed ? 'recent-body' : 'recent-body is-open'} inert={collapsed}>
        <ul className="recent-list">
          {items.map(item => (
            <li key={item.sessionId}>
              <button
                type="button"
                className="recent-item"
                title={item.url}
                onClick={() => onRestore(item.sessionId)}
              >
                <img src={item.icon} alt="" />
                <span className="recent-name">{item.title}</span>
                <span className="recent-time">{item.ago}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
