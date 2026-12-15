import { useEffect, useRef, useState } from 'react'
import type { Tile } from '../types'

type Props = {
  tile?: Tile // finns när man ändrar, saknas när man lägger till
  onSave: (name: string, url: string) => void
  onClose: () => void
}

// Dialogen för både "Lägg till" och "Ändra". Den visas så fort den ritas ut.
export function TileDialog({ tile, onSave, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [name, setName] = useState(tile?.name ?? '')
  const [url, setUrl] = useState(tile?.url ?? '')

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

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
          onSave(n, u)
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
        <button type="submit">{tile ? 'Spara ändring' : 'Spara'}</button>
        <button type="button" onClick={() => dialogRef.current?.close()}>
          Avbryt
        </button>
      </form>
    </dialog>
  )
}
