import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CATEGORIES } from '../data/categories'
import { suggestCategory } from '../data/domains'
import { readIconFile } from '../lib/icons'
import type { Category, Tile } from '../types'

type Props = {
  tile?: Tile // finns när man ändrar, saknas när man lägger till
  icon?: string // rutans egna ikon, om den har en
  onSave: (name: string, url: string, category: Category, icon: string | undefined) => void
  onClose: () => void
}

// Dialogen för både "Lägg till" och "Ändra". Den visas så fort den ritas ut.
export function TileDialog({ tile, icon: initialIcon, onSave, onClose }: Props) {
  const { t } = useTranslation()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(tile?.name ?? '')
  const [url, setUrl] = useState(tile?.url ?? '')
  const [icon, setIcon] = useState(initialIcon)
  // En befintlig rutas kategori räknas som ett eget val. För en ny ruta följer
  // förslaget adressen, tills man själv väljer något
  const [picked, setPicked] = useState<Category | undefined>(tile?.category)
  const category = picked ?? suggestCategory(url)
  const [iconError, setIconError] = useState<string | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  async function handleFile(file: File) {
    try {
      setIcon(await readIconFile(file))
      setIconError(null)
    } catch (e) {
      setIconError(e instanceof Error ? e.message : t('error.fileUnreadable'))
    }
  }

  return (
    <dialog id="add-link-dialog" ref={dialogRef} onClose={onClose}>
      <form
        onSubmit={e => {
          e.preventDefault()
          const n = name.trim()
          let u = url.trim()
          if (!n || !u) return
          if (!u.startsWith('http://') && !u.startsWith('https://')) {
            u = 'https://' + u
          }
          onSave(n, u, category, icon)
        }}
      >
        <input
          type="text"
          placeholder={t('tileDialog.name')}
          required
          autoFocus
          value={name}
          onChange={e => setName(e.target.value)}
        />
        <input
          type="text"
          placeholder={t('tileDialog.address')}
          required
          value={url}
          onChange={e => setUrl(e.target.value)}
        />

        <label className="dialog-category">
          {t('tileDialog.category')}
          <select value={category} onChange={e => setPicked(e.target.value as Category)}>
            {CATEGORIES.map(id => (
              <option key={id} value={id}>
                {t(`category.${id}`)}
              </option>
            ))}
          </select>
        </label>

        <div className="dialog-icon">
          {icon && <img src={icon} alt={t('tileDialog.customIcon')} />}
          <button type="button" onClick={() => fileRef.current?.click()}>
            <i className="fa-solid fa-image"></i> {icon ? t('tileDialog.changeIcon') : t('tileDialog.customIcon')}
          </button>
          {icon && (
            <button type="button" onClick={() => setIcon(undefined)}>
              {t('tileDialog.removeIcon')}
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept=".svg,image/svg+xml,.png,image/png"
            hidden
            onChange={e => {
              const file = e.target.files?.[0]
              if (file) handleFile(file)
              e.target.value = '' // så att samma fil kan väljas igen
            }}
          />
        </div>
        <p className={iconError ? 'dialog-hint is-error' : 'dialog-hint'}>
          {iconError ?? t('tileDialog.iconHint')}
        </p>

        <button type="submit">{tile ? t('tileDialog.saveChange') : t('tileDialog.save')}</button>
        <button type="button" onClick={() => dialogRef.current?.close()}>
          {t('common.cancel')}
        </button>
      </form>
    </dialog>
  )
}
