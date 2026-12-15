import { useEffect, useRef, useState } from 'react'
import { readIconFile } from '../lib/icons'
import type { Tile } from '../types'

type Props = {
  tile?: Tile // finns när man ändrar, saknas när man lägger till
  icon?: string // rutans egna ikon, om den har en
  onSave: (name: string, url: string, icon: string | undefined) => void
  onClose: () => void
}

// Dialogen för både "Lägg till" och "Ändra". Den visas så fort den ritas ut.
export function TileDialog({ tile, icon: initialIcon, onSave, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(tile?.name ?? '')
  const [url, setUrl] = useState(tile?.url ?? '')
  const [icon, setIcon] = useState(initialIcon)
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
      setIconError(e instanceof Error ? e.message : 'Filen gick inte att läsa.')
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
          onSave(n, u, icon)
        }}
      >
        <input
          type="text"
          placeholder="Namn"
          required
          autoFocus
          value={name}
          onChange={e => setName(e.target.value)}
        />
        <input
          type="text"
          placeholder="Adress"
          required
          value={url}
          onChange={e => setUrl(e.target.value)}
        />

        <div className="dialog-icon">
          {icon && <img src={icon} alt="Egen ikon" />}
          <button type="button" onClick={() => fileRef.current?.click()}>
            <i className="fa-solid fa-image"></i> {icon ? 'Byt ikon' : 'Egen ikon'}
          </button>
          {icon && (
            <button type="button" onClick={() => setIcon(undefined)}>
              Ta bort ikon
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
          {iconError ?? 'SVG eller PNG, max 100 kB. Utan egen ikon används sajtens favicon.'}
        </p>

        <button type="submit">{tile ? 'Spara ändring' : 'Spara'}</button>
        <button type="button" onClick={() => dialogRef.current?.close()}>
          Avbryt
        </button>
      </form>
    </dialog>
  )
}
