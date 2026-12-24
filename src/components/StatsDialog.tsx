import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { faviconUrl, handleIconError } from '../lib/favicon'
import {
  STATS_DAYS,
  countDays,
  hasHistoryAccess,
  historyAvailable,
  historyDays,
  hostOf,
  readLog,
  requestHistoryAccess,
} from '../lib/stats'
import type { Tile } from '../types'

type Props = {
  tiles: Tile[]
  icons: Record<string, string> // egna ikoner per ruta-id
  onToggleFavorite: (id: string) => void
  onClose: () => void
}

// Topplista över hur många dagar varje ruta använts
export function StatsDialog({ tiles, icons, onToggleFavorite, onClose }: Props) {
  const { t } = useTranslation()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [log] = useState(readLog)
  const [access, setAccess] = useState(false)
  const [history, setHistory] = useState<Map<string, Set<string>>>()
  const [error, setError] = useState<'historyUnreadable' | 'permission' | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    hasHistoryAccess().then(setAccess)
  }, [])

  // En sträng, så att historiken inte läses om när en stjärna slås av eller på
  const hosts = [...new Set(tiles.map(tile => hostOf(tile.url)))].sort().join(' ')

  useEffect(() => {
    if (!access) return
    historyDays(hosts.split(' ').filter(Boolean))
      .then(setHistory)
      .catch(e => {
        console.warn('Kunde inte läsa historiken', e)
        setError('historyUnreadable')
      })
  }, [access, hosts])

  async function allowHistory() {
    setError(null)
    try {
      setAccess(await requestHistoryAccess())
    } catch (e) {
      console.warn('Kunde inte fråga om historiken', e)
      setError('permission')
    }
  }

  const rows = tiles
    .map(tile => ({ tile, days: countDays(log[tile.id], history?.get(hostOf(tile.url))) }))
    .sort((a, b) => b.days - a.days || a.tile.name.localeCompare(b.tile.name, t('locale')))

  return (
    <dialog id="stats-dialog" ref={dialogRef} onClose={onClose}>
      <h2>{t('common.statistics')}</h2>
      <p className="stats-hint">
        {t('stats.intro', { n: STATS_DAYS })}{' '}
        {access ? t('stats.withHistory') : t('stats.withoutHistory')}
      </p>

      {!access && historyAvailable() && (
        <button type="button" className="stats-allow" onClick={allowHistory}>
          {t('stats.includeHistory')}
        </button>
      )}
      {error && (
        <p className="stats-hint" role="alert">
          {t(`error.${error}`)}
        </p>
      )}

      <ol className="stats-list">
        {rows.map(({ tile, days }) => {
          const custom = icons[tile.id] ?? tile.logo
          return (
            <li key={tile.id}>
              <img
                src={custom ?? faviconUrl(tile.url)}
                alt=""
                style={{ backgroundColor: tile.bg }}
                onError={e => handleIconError(e.currentTarget, custom, tile.url)}
              />
              <span className="stats-name">{tile.name}</span>
              <span className="stats-days">{t('stats.days', { count: days })}</span>
              <button
                type="button"
                className="stats-star"
                title={tile.favorite ? t('tile.removeFavorite') : t('tile.addFavorite')}
                aria-label={t('tile.favoriteNamed', { name: tile.name })}
                aria-pressed={tile.favorite}
                onClick={() => onToggleFavorite(tile.id)}
              >
                <i className={tile.favorite ? 'fa-solid fa-star' : 'fa-regular fa-star'}></i>
              </button>
            </li>
          )
        })}
      </ol>

      <div className="dialog-buttons">
        <button type="button" onClick={() => dialogRef.current?.close()}>
          {t('common.close')}
        </button>
      </div>
    </dialog>
  )
}
