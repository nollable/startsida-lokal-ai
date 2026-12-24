import { useTranslation } from 'react-i18next'
import type { ClosedTab } from '../hooks/useRecentlyClosed'
import { useLocalStorage } from '../hooks/useLocalStorage'

type Props = {
  items: ClosedTab[]
  onRestore: (sessionId: string) => void
}

// Hopfällbart kort nere till vänster, fungerar som väderwidgeten. Om den är ihopfälld sparas per dator.
export function RecentlyClosed({ items, onRestore }: Props) {
  const { t } = useTranslation()
  const [collapsed, setCollapsed] = useLocalStorage('recent-collapsed', false)

  if (items.length === 0) return null

  return (
    // Hela kortet går att klicka på. Knappen finns för tangentbordet, dess klick bubblar hit
    <section
      className={collapsed ? 'recent' : 'recent is-expanded'}
      aria-label={t('recent.label')}
      onClick={() => setCollapsed(!collapsed)}
    >
      <button type="button" className="recent-toggle" aria-expanded={!collapsed}>
        <i className="fa-solid fa-clock-rotate-left"></i>
        <span>{t('recent.title')}</span>
      </button>
      {/* Listan finns alltid, så den kan glida fram. inert = går inte att tabba in i den när den är ihopfälld */}
      <div className="recent-body" inert={collapsed}>
        <div className="recent-inner">
          <ul className="recent-list">
            {items.map(item => (
              <li key={item.sessionId}>
                <button
                  type="button"
                  className="recent-item"
                  title={item.url}
                  onClick={e => {
                    e.stopPropagation()
                    onRestore(item.sessionId)
                  }}
                >
                  <img src={item.icon} alt="" />
                  <span className="recent-name">{item.title}</span>
                  <span className="recent-time">
                    {t(`recent.ago.${item.ago.unit}`, { n: item.ago.n })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
