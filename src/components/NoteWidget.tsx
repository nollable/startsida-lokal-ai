import { useState } from 'react'
import { NOTE_MAX, useNote } from '../hooks/useNote'

export function NoteWidget() {
  const [open, setOpen] = useState(false)
  const { text, setText, flush, saved } = useNote()

  function close() {
    flush()
    setOpen(false)
  }

  return (
    <div className="note">
      {open && (
        <div className="note-panel">
          <textarea
            className="note-text"
            aria-label="Anteckning"
            placeholder="Skriv något..."
            maxLength={NOTE_MAX}
            autoFocus
            value={text}
            onChange={e => setText(e.target.value)}
            onBlur={flush}
            onKeyDown={e => e.key === 'Escape' && close()}
          />
          <div className="note-footer">
            <span>
              {text.length}/{NOTE_MAX}
            </span>
            <span>{saved ? 'Sparad' : 'Sparar...'}</span>
          </div>
        </div>
      )}
      <button
        type="button"
        className="note-button"
        title="Anteckning"
        aria-label="Anteckning"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <i className="fa-solid fa-note-sticky"></i>
      </button>
    </div>
  )
}
