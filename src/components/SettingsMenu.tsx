import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { THEMES } from '../data/themes'
import { TILE_STYLES } from '../data/tileStyles'
import { exportBackup, importBackup } from '../lib/backup'
import {
  disableSync,
  enableSync,
  getSyncError,
  isSyncEnabled,
  subscribeSyncError,
  syncAvailable,
} from '../lib/sync'
import type { Settings, Theme } from '../types'
import { ConfirmDialog } from './ConfirmDialog'
import { Toggle } from './Toggle'

type TabId = 'look' | 'content' | 'data'

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'look', label: 'Utseende', icon: 'fa-solid fa-palette' },
  { id: 'content', label: 'Innehåll', icon: 'fa-solid fa-puzzle-piece' },
  { id: 'data', label: 'Data', icon: 'fa-solid fa-database' },
]

type Props = {
  activeTheme: Theme
  setTheme: (id: string) => void
  settings: Settings
  updateSettings: (changes: Partial<Settings>) => void
  onOpenStats: () => void
}

export function SettingsMenu({
  activeTheme,
  setTheme,
  settings,
  updateSettings,
  onOpenStats,
}: Props) {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<TabId>('look')
  const [pendingImport, setPendingImport] = useState<File | null>(null)
  const [syncOn, setSyncOn] = useState(isSyncEnabled)
  const [message, setMessage] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const canSync = syncAvailable()
  const syncError = useSyncExternalStore(subscribeSyncError, getSyncError)

  function close() {
    setOpen(false)
  }

  // Escape stänger panelen (men inte om en dialog är öppen, den stänger sig själv)
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return
      setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  async function handleSyncToggle(on: boolean) {
    setMessage(null)
    if (!on) {
      disableSync()
      setSyncOn(false)
      return
    }
    try {
      const result = await enableSync()
      setSyncOn(true)
      if (result === 'pulled') {
        window.location.reload() // visa det som kom från den andra datorn
      } else {
        setMessage('Synk är på. Den här datorns rutor och inställningar är uppladdade.')
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Synk gick inte att slå på.')
    }
  }

  async function handleImport(file: File) {
    try {
      await importBackup(file)
      window.location.reload()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Importen misslyckades.')
    }
  }

  return (
    <>
      <button
        type="button"
        className={syncError ? 'settings-button has-error' : 'settings-button'}
        title={syncError ? 'Inställningar (synken misslyckades)' : 'Inställningar'}
        aria-label="Inställningar"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <i className="fa-solid fa-bars"></i>
      </button>

      {open && <div className="settings-backdrop" onClick={close} />}

      {/* inert = går inte att tabba in i panelen när den är stängd */}
      <aside className={open ? 'settings-panel is-open' : 'settings-panel'} inert={!open}>
        <div className="settings-header">
          <h2>Inställningar</h2>
          <button type="button" className="settings-close" aria-label="Stäng" onClick={close}>
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <button
          type="button"
          className="settings-stats"
          onClick={() => {
            close()
            onOpenStats()
          }}
        >
          <i className="fa-solid fa-chart-simple" aria-hidden="true"></i> Statistik
        </button>

        <div className="settings-tabs" role="tablist">
          {TABS.map(t => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`settings-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls="settings-body"
              className={tab === t.id ? 'settings-tab is-active' : 'settings-tab'}
              onClick={() => setTab(t.id)}
            >
              <i className={t.icon} aria-hidden="true"></i>
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div
          className="settings-body"
          id="settings-body"
          role="tabpanel"
          aria-labelledby={`settings-tab-${tab}`}
        >
        {tab === 'look' && (
          <>
        <section>
          <h3>Tema</h3>
          <div className="settings-themes">
            {THEMES.map(theme => (
              <button
                key={theme.id}
                type="button"
                className={
                  theme.id === activeTheme.id ? 'theme-option is-active' : 'theme-option'
                }
                onClick={() => setTheme(theme.id)}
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
        </section>

        <section>
          <h3>Knappstil</h3>
          <div className="settings-tile-styles">
            {TILE_STYLES.map(style => (
              <button
                key={style.id}
                type="button"
                className={style.id === settings.tileStyle ? 'tile-style is-active' : 'tile-style'}
                aria-pressed={style.id === settings.tileStyle}
                onClick={() => updateSettings({ tileStyle: style.id })}
              >
                <i className={style.icon} aria-hidden="true"></i>
                <span>{style.name}</span>
              </button>
            ))}
          </div>
          {settings.tileStyle === 'weather' && (
            <p className="settings-hint">
              Rutorna följer vädret ute, även med ett annat tema än Väder. Dra musen över en snöig ruta så rasar snön.
            </p>
          )}
        </section>

        <section>
          <h3>Utseende</h3>
          <Toggle
            label="Ljussken på rutorna"
            checked={settings.glow}
            onChange={glow => updateSettings({ glow })}
          />
          <Toggle
            label="Hälsning ovanför klockan"
            checked={settings.greeting}
            onChange={greeting => updateSettings({ greeting })}
          />
          {settings.greeting && (
            <input
              className="settings-input"
              type="text"
              placeholder="Ditt namn (valfritt)"
              value={settings.name}
              onChange={e => updateSettings({ name: e.target.value })}
            />
          )}
        </section>

          </>
        )}

        {tab === 'content' && (
          <>
        <section>
          <h3>Väder</h3>
          <Toggle
            label="Väderwidget"
            checked={settings.weather}
            onChange={weather => updateSettings({ weather })}
          />
          {settings.weather && (
            <Toggle
              label="Använd min position"
              checked={settings.weatherGeo}
              onChange={weatherGeo => updateSettings({ weatherGeo })}
            />
          )}
          <p className="settings-hint">
            Utan position visas standardplatsen. Data från SMHI, uppdateras var 30:e minut.
          </p>
        </section>

        <section>
          <h3>Verktyg</h3>
          <Toggle
            label="Siffrorna 1-9 öppnar rutorna"
            checked={settings.shortcuts}
            onChange={shortcuts => updateSettings({ shortcuts })}
          />
          <Toggle
            label="Nyligen stängda flikar"
            checked={settings.recentlyClosed}
            onChange={recentlyClosed => updateSettings({ recentlyClosed })}
          />
          <Toggle
            label="Snabbanteckning"
            checked={settings.note}
            onChange={note => updateSettings({ note })}
          />
          <p className="settings-hint">
            Shift + siffra öppnar rutan i en ny flik. Stängda flikar syns bara när sidan körs som tillägg.
          </p>
        </section>

          </>
        )}

        {tab === 'data' && (
          <>
        <section>
          <h3>Backup</h3>
          <p className="settings-hint">Spara rutor, tema och inställningar i en fil.</p>
          <div className="settings-actions">
            <button type="button" onClick={exportBackup}>
              <i className="fa-solid fa-download"></i> Exportera
            </button>
            <button type="button" onClick={() => fileRef.current?.click()}>
              <i className="fa-solid fa-upload"></i> Importera
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={e => {
                const file = e.target.files?.[0]
                if (file) setPendingImport(file)
                e.target.value = '' // så att samma fil kan väljas igen
              }}
            />
          </div>
        </section>

        <section>
          <h3>Synk</h3>
          <Toggle
            label="Synka mellan datorer"
            checked={syncOn}
            disabled={!canSync}
            onChange={handleSyncToggle}
          />
          <p className="settings-hint">
            {canSync
              ? 'Går via Braves synkkedja, så bara dina egna datorer påverkas. Synk av tillägg måste vara på i Braves synkinställningar.'
              : 'Fungerar bara när sidan körs som tillägg.'}
          </p>
        </section>

          </>
        )}

        {syncError && (
          <p className="settings-message is-error" role="alert">
            {syncError}
          </p>
        )}
        {message && message !== syncError && <p className="settings-message">{message}</p>}
        </div>
      </aside>

      {pendingImport && (
        <ConfirmDialog
          message="Ersätta dina rutor, tema och inställningar med innehållet i backupen?"
          confirmText="Importera"
          onConfirm={() => {
            const file = pendingImport
            setPendingImport(null)
            handleImport(file)
          }}
          onClose={() => setPendingImport(null)}
        />
      )}
    </>
  )
}
