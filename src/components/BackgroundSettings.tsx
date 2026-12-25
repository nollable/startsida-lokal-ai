import type { KeyboardEvent, PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { MAX_BLUR, MAX_DIM, type Background } from '../lib/background'

type Props = {
  background: Background
  url: string | undefined
  onChange: (changes: Partial<Background>) => void
  onPickFile: () => void
  onRemove: () => void
}

const percent = (n: number) => Math.round(Math.min(100, Math.max(0, n)))

// Reglagen för den egna bilden, visas i menyn när temat "Egen bild" är valt
export function BackgroundSettings({ background, url, onChange, onPickFile, onRemove }: Props) {
  const { t } = useTranslation()
  const { x, y, dim, blur } = background

  function moveFocus(e: PointerEvent<HTMLElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    onChange({
      x: percent(((e.clientX - r.left) / r.width) * 100),
      y: percent(((e.clientY - r.top) / r.height) * 100),
    })
  }

  function handleKey(e: KeyboardEvent) {
    const step = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]
    if (!step) return
    e.preventDefault()
    onChange({ x: percent(x + step[0]), y: percent(y + step[1]) })
  }

  return (
    <section className="background-settings">
      <h3>{t('background.title')}</h3>

      <button
        type="button"
        className="background-focus"
        aria-label={t('background.focusLabel', { x, y })}
        onKeyDown={handleKey}
        onPointerDown={e => {
          e.currentTarget.setPointerCapture(e.pointerId) // fortsätt även utanför bilden
          moveFocus(e)
        }}
        onPointerMove={e => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) moveFocus(e)
        }}
      >
        <img src={url ?? background.thumb} alt="" draggable={false} />
        <span className="background-focus-dot" style={{ left: `${x}%`, top: `${y}%` }} />
      </button>
      <p className="settings-hint">{t('background.focusHint')}</p>

      <label className="background-range">
        <span>{t('background.dim')}</span>
        <span className="background-value">{dim} %</span>
        <input
          type="range"
          min={0}
          max={MAX_DIM}
          value={dim}
          onChange={e => onChange({ dim: Number(e.target.value) })}
        />
      </label>
      <label className="background-range">
        <span>{t('background.blur')}</span>
        <span className="background-value">{blur} px</span>
        <input
          type="range"
          min={0}
          max={MAX_BLUR}
          value={blur}
          onChange={e => onChange({ blur: Number(e.target.value) })}
        />
      </label>

      <div className="background-accent">
        <label>
          <span>{t('background.accent')}</span>
          <input
            type="color"
            value={background.accent ?? background.autoAccent}
            onChange={e => onChange({ accent: e.target.value })}
          />
        </label>
        {background.accent && (
          <button type="button" onClick={() => onChange({ accent: undefined })}>
            {t('background.accentAuto')}
          </button>
        )}
      </div>

      <div className="settings-actions">
        <button type="button" onClick={onPickFile}>
          <i className="fa-solid fa-image" aria-hidden="true"></i> {t('background.change')}
        </button>
        <button type="button" onClick={onRemove}>
          <i className="fa-solid fa-trash-can" aria-hidden="true"></i> {t('common.remove')}
        </button>
      </div>
    </section>
  )
}
