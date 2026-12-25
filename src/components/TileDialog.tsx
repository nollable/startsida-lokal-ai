import { useEffect, useRef, useState, type DragEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { CATEGORIES } from '../data/categories'
import { suggestCategory } from '../data/domains'
import { hasDomain, hostname, normalizeUrl, suggestName } from '../lib/address'
import { faviconUrl, handleIconError } from '../lib/favicon'
import { readIconFile } from '../lib/icons'
import type { WeatherScene } from '../lib/weatherScene'
import type { Category, Tile } from '../types'
import { TileWeather } from './TileWeather'

type Props = {
  tile?: Tile // finns när man ändrar, saknas när man lägger till
  icon?: string // rutans egna ikon, om den har en
  scene?: WeatherScene // väder på förhandsvisningen, bara i knappstilen "Väderstyrd"
  onSave: (name: string, url: string, category: Category, icon: string | undefined) => void
  onClose: () => void
}

const FAVICON_DELAY = 400 // ms efter sista tangenten innan faviconen hämtas

// Dialogen för både "Lägg till" och "Ändra". Den visas så fort den ritas ut.
export function TileDialog({ tile, icon: initialIcon, scene, onSave, onClose }: Props) {
  const { t } = useTranslation()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const urlRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState(tile?.url ?? '')
  const [icon, setIcon] = useState(initialIcon)
  const [iconError, setIconError] = useState<string | null>(null)
  const [dropping, setDropping] = useState(false) // en fil hålls över dialogen

  // Namn och kategori följer adressen tills man själv väljer något.
  // En befintlig ruta räknas som eget val.
  const [typedName, setTypedName] = useState<string | undefined>(tile?.name)
  const name = typedName ?? suggestName(url)
  const [picked, setPicked] = useState<Category | undefined>(tile?.category)
  const category = picked ?? suggestCategory(url)

  // Adressen som förhandsvisningen använder, så att vi inte frågar efter
  // en favicon för varje tangenttryckning
  const [previewUrl, setPreviewUrl] = useState(url)
  useEffect(() => {
    const timer = setTimeout(() => setPreviewUrl(url), FAVICON_DELAY)
    return () => clearTimeout(timer)
  }, [url])

  // Loggan och bakgrunden följer med så länge det är samma sajt, se useTiles
  const fullUrl = normalizeUrl(previewUrl)
  const sameSite = tile !== undefined && hostname(tile.url) === hostname(fullUrl)
  const custom = icon ?? (sameSite ? tile.logo : undefined)
  const src = custom ?? (hasDomain(previewUrl) ? faviconUrl(fullUrl) : undefined)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    urlRef.current?.focus() // annars hamnar fokus på stängknappen
  }, [])

  async function handleFile(file: File) {
    try {
      setIcon(await readIconFile(file))
      setIconError(null)
    } catch (e) {
      setIconError(e instanceof Error ? e.message : t('error.fileUnreadable'))
    }
  }

  const hasFile = (e: DragEvent) => e.dataTransfer.types.includes('Files')

  return (
    <dialog
      id="add-link-dialog"
      ref={dialogRef}
      aria-labelledby="tile-dialog-title"
      onClose={onClose}
      // Hela dialogen tar emot filen, annars öppnar webbläsaren den om man missar rutan
      onDragOver={e => {
        if (!hasFile(e)) return
        e.preventDefault()
        setDropping(true)
      }}
      onDragLeave={e => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropping(false)
      }}
      onDrop={e => {
        if (!hasFile(e)) return
        e.preventDefault()
        setDropping(false)
        const file = e.dataTransfer.files[0]
        if (file) void handleFile(file)
      }}
    >
      <form
        onSubmit={e => {
          e.preventDefault()
          const n = name.trim()
          const u = normalizeUrl(url)
          if (!n || !u) return
          onSave(n, u, category, icon)
        }}
      >
        <header className="dialog-header">
          <h2 id="tile-dialog-title">{tile ? t('tileDialog.editTitle') : t('tileDialog.newTitle')}</h2>
          <button
            type="button"
            className="dialog-close"
            aria-label={t('common.close')}
            onClick={() => dialogRef.current?.close()}
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
        </header>

        {/* Förhandsvisningen har samma klasser som en riktig ruta, så att den
            följer temat och knappstilen. Klick byter ikon. */}
        <div className="dialog-preview">
          <button
            type="button"
            className={dropping ? 'tile dialog-tile is-dropping' : 'tile dialog-tile'}
            title={t('tileDialog.iconHint')}
            aria-label={custom ? t('tileDialog.changeIcon') : t('tileDialog.customIcon')}
            onClick={() => fileRef.current?.click()}
          >
            <span
              className="tile-logo"
              style={{ backgroundColor: sameSite ? tile.bg : undefined }}
            >
              {src ? (
                <img
                  key={src} // ny bild, så att en tidigare reservbild inte ligger kvar
                  src={src}
                  alt=""
                  draggable={false}
                  onError={e => handleIconError(e.currentTarget, custom, fullUrl)}
                />
              ) : (
                <i className="fa-solid fa-globe"></i>
              )}
              {scene && <TileWeather scene={scene} />}
              <span className="dialog-tile-badge" aria-hidden="true">
                <i className="fa-solid fa-image"></i>
              </span>
            </span>
            <span className={name ? 'tile-name' : 'tile-name is-empty'}>
              {name || t('tileDialog.name')}
            </span>
          </button>
          {icon && (
            <button type="button" className="dialog-link" onClick={() => setIcon(undefined)}>
              {t('tileDialog.removeIcon')}
            </button>
          )}
          {iconError && (
            <p className="dialog-error" role="alert">
              {iconError}
            </p>
          )}
          <input
            ref={fileRef}
            type="file"
            accept=".svg,image/svg+xml,.png,image/png"
            hidden
            onChange={e => {
              const file = e.target.files?.[0]
              if (file) void handleFile(file)
              e.target.value = '' // så att samma fil kan väljas igen
            }}
          />
        </div>

        <label className="dialog-field">
          <i className="fa-solid fa-link" aria-hidden="true"></i>
          <input
            ref={urlRef}
            type="text"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder={t('tileDialog.address')}
            aria-label={t('tileDialog.address')}
            required
            value={url}
            onChange={e => setUrl(e.target.value)}
          />
        </label>
        <label className="dialog-field">
          <i className="fa-solid fa-pen" aria-hidden="true"></i>
          <input
            type="text"
            autoComplete="off"
            placeholder={t('tileDialog.name')}
            aria-label={t('tileDialog.name')}
            required
            value={name}
            onChange={e => setTypedName(e.target.value)}
            // Lämnas fältet tomt kommer förslaget tillbaka
            onBlur={() => {
              if (name.trim() === '') setTypedName(undefined)
            }}
          />
        </label>

        <fieldset className="dialog-chips">
          <legend>{t('tileDialog.category')}</legend>
          {CATEGORIES.map(id => (
            <label key={id} className="dialog-chip">
              <input
                type="radio"
                name="category"
                value={id}
                checked={category === id}
                onChange={() => setPicked(id)}
              />
              {t(`category.${id}`)}
            </label>
          ))}
        </fieldset>

        <div className="dialog-footer">
          <button type="button" className="dialog-cancel" onClick={() => dialogRef.current?.close()}>
            {t('common.cancel')}
          </button>
          <button type="submit" className="dialog-submit">
            {tile ? t('tileDialog.save') : t('tileDialog.add')}
          </button>
        </div>
      </form>
    </dialog>
  )
}
