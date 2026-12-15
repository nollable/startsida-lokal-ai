import { useEffect, useRef, useState } from 'react'
import { THEMES } from '../data/themes'
import { useLocalStorage } from '../hooks/useLocalStorage'

export function ThemePicker() {
  const [current, setCurrent] = useLocalStorage('selected-theme', 'default')
  const [preview, setPreview] = useState<string | null>(null) // tema under musen
  const [open, setOpen] = useState(false)
  const pickerRef = useRef<HTMLDivElement>(null)

  const active = THEMES.find(t => t.id === current) ?? THEMES[0]
  const shown = preview ?? active.id

  // Sätt temaklassen på <body> när temat (eller förhandsvisningen) ändras
  useEffect(() => {
    const body = document.body
    ;[...body.classList]
      .filter(c => c.startsWith('theme-'))
      .forEach(c => body.classList.remove(c))
    if (shown !== 'default') body.classList.add(shown)
  }, [shown])

  // Stäng menyn vid klick utanför eller Escape, bara medan den är öppen
  useEffect(() => {
    if (!open) return

    function close() {
      setOpen(false)
      setPreview(null)
    }
    function onClick(e: MouseEvent) {
      if (!pickerRef.current?.contains(e.target as Node)) close()
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') close()
    }

    document.addEventListener('click', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('click', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="theme-picker" ref={pickerRef}>
      <button
        id="theme-button"
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open)
          setPreview(null)
        }}
      >
        <i className="fa-solid fa-palette"></i>
        <span id="theme-name">{active.name}</span>
        <i className="fa-solid fa-chevron-down theme-chevron"></i>
      </button>

      <div id="theme-menu" role="menu" className={open ? 'is-open' : undefined}>
        {THEMES.map(theme => (
          <button
            key={theme.id}
            type="button"
            role="menuitem"
            className={
              theme.id === active.id ? 'theme-option is-active' : 'theme-option'
            }
            onMouseEnter={() => setPreview(theme.id)}
            onMouseLeave={() => setPreview(null)}
            onClick={() => {
              setCurrent(theme.id)
              setOpen(false)
              setPreview(null)
            }}
          >
            <span
              className="theme-swatch"
              style={{
                background: `radial-gradient(circle at 30% 30%, ${theme.accent} 0%, ${theme.bg} 75%)`,
              }}
            />
            <span>{theme.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
