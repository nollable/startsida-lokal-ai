import { useEffect, useRef, useState } from 'react'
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
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [log] = useState(readLog)
  const [access, setAccess] = useState(false)
  const [history, setHistory] = useState<Map<string, Set<string>>>()
  const [error, setError] = useState<string | null>(null)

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
        setError('Historiken gick inte att läsa. Ladda om sidan och försök igen.')
      })
  }, [access, hosts])

  async function allowHistory() {
    setError(null)
    try {
      setAccess(await requestHistoryAccess())
    } catch (e) {
      console.warn('Kunde inte fråga om historiken', e)
      setError('Det gick inte att fråga om behörighet.')
    }
  }

  const rows = tiles
    .map(tile => ({ tile, days: countDays(log[tile.id], history?.get(hostOf(tile.url))) }))
    .sort((a, b) => b.days - a.days || a.tile.name.localeCompare(b.tile.name, 'sv'))

  return (
    <dialog id="stats-dialog" ref={dialogRef} onClose={onClose}>
      <h2>Statistik</h2>
      <p className="stats-hint">
        Antal dagar varje ruta använts de senaste {STATS_DAYS} dagarna.{' '}
        {access
          ? 'Bygger på webbläsarhistoriken och öppningar från startsidan.'
          : 'Bygger bara på öppningar från startsidan.'}
      </p>

      {!access && historyAvailable() && (
        <button type="button" className="stats-allow" onClick={allowHistory}>
          Ta med webbläsarhistoriken
        </button>
      )}
      {error && (
        <p className="stats-hint" role="alert">
          {error}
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
              <span className="stats-days">
                {days} {days === 1 ? 'dag' : 'dagar'}
              </span>
              <button
                type="button"
                className="stats-star"
                title={tile.favorite ? 'Ta bort från favoriter' : 'Gör till favorit'}
                aria-label={`Favorit: ${tile.name}`}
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
          Stäng
        </button>
      </div>
    </dialog>
  )
}
