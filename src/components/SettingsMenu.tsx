import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { IMAGE_THEME, THEMES } from '../data/themes'
import { TILE_STYLES } from '../data/tileStyles'
import { LANGUAGES } from '../i18n'
import type { Background } from '../lib/background'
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
import { BackgroundSettings } from './BackgroundSettings'
import { ConfirmDialog } from './ConfirmDialog'
import { Toggle } from './Toggle'

type TabId = 'look' | 'content' | 'data'

const TABS: { id: TabId; icon: string }[] = [
  { id: 'look', icon: 'fa-solid fa-palette' },
  { id: 'content', icon: 'fa-solid fa-puzzle-piece' },
  { id: 'data', icon: 'fa-solid fa-database' },
]

type Props = {
  activeTheme: Theme
  setTheme: (id: string) => void
  settings: Settings
  updateSettings: (changes: Partial<Settings>) => void
  onOpenStats: () => void
  background: Background | null // den egna bilden, om det finns en
  backgroundUrl: string | undefined
  updateBackground: (changes: Partial<Background>) => void
  onImage: (file: File) => Promise<void>
  onRemoveImage: () => void
}

export function SettingsMenu({
  activeTheme,
  setTheme,
  settings,
  updateSettings,
  onOpenStats,
  background,
  backgroundUrl,
  updateBackground,
  onImage,
  onRemoveImage,
}: Props) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<TabId>('look')
  const [pendingImport, setPendingImport] = useState<File | null>(null)
  const [syncOn, setSyncOn] = useState(isSyncEnabled)
  const [message, setMessage] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const imageRef = useRef<HTMLInputElement>(null)
  const [withImage, setWithImage] = useState(false) // ta med bilden i backupen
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
        setMessage(t('settings.syncEnabled'))
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : t('error.syncFailed'))
    }
  }

  async function handleImage(file: File) {
    setMessage(null)
    try {
      await onImage(file)
    } catch (e) {
      setMessage(e instanceof Error ? e.message : t('error.imageUnreadable'))
    }
  }

  async function handleExport() {
    setMessage(null)
    try {
      await exportBackup(withImage && background !== null)
    } catch (e) {
      setMessage(e instanceof Error ? e.message : t('error.exportFailed'))
    }
  }

  async function handleImport(file: File) {
    try {
      await importBackup(file)
      window.location.reload()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : t('error.importFailed'))
    }
  }

  return (
    <>
      <button
        type="button"
        className={syncError ? 'settings-button has-error' : 'settings-button'}
        title={syncError ? t('settings.titleSyncFailed') : t('settings.title')}
        aria-label={t('settings.title')}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <i className="fa-solid fa-bars"></i>
      </button>

      {open && <div className="settings-backdrop" onClick={close} />}

      {/* inert = går inte att tabba in i panelen när den är stängd */}
      <aside className={open ? 'settings-panel is-open' : 'settings-panel'} inert={!open}>
        <div className="settings-header">
          <h2>{t('settings.title')}</h2>
          <button type="button" className="settings-close" aria-label={t('common.close')} onClick={close}>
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
          <i className="fa-solid fa-chart-simple" aria-hidden="true"></i> {t('common.statistics')}
        </button>

        <div className="settings-tabs" role="tablist">
          {TABS.map(item => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`settings-tab-${item.id}`}
              aria-selected={tab === item.id}
              aria-controls="settings-body"
              className={tab === item.id ? 'settings-tab is-active' : 'settings-tab'}
              onClick={() => setTab(item.id)}
            >
              <i className={item.icon} aria-hidden="true"></i>
              <span>{t(`settings.tabs.${item.id}`)}</span>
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
          <h3>{t('settings.language')}</h3>
          <div className="settings-languages">
            {LANGUAGES.map(language => (
              <button
                key={language.id}
                type="button"
                lang={language.id}
                className={
                  language.id === settings.language ? 'tile-style is-active' : 'tile-style'
                }
                aria-pressed={language.id === settings.language}
                onClick={() => updateSettings({ language: language.id })}
              >
                {language.name}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3>{t('settings.theme')}</h3>
          <div className="settings-themes">
            {THEMES.map(theme => (
              <button
                key={theme.id}
                type="button"
                className={
                  theme.id === activeTheme.id ? 'theme-option is-active' : 'theme-option'
                }
                onClick={() => {
                  // Utan bild finns inget att visa än, så låt användaren välja en
                  if (theme.id === IMAGE_THEME && !background) imageRef.current?.click()
                  else setTheme(theme.id)
                }}
              >
                {theme.id === IMAGE_THEME && !background ? (
                  <span className="theme-swatch is-empty">
                    <i className="fa-solid fa-plus" aria-hidden="true"></i>
                  </span>
                ) : (
                  <span
                    className="theme-swatch"
                    style={{
                      background:
                        theme.id === IMAGE_THEME && background
                          ? `url("${background.thumb}") center / cover`
                          : `radial-gradient(circle at 30% 30%, ${theme.accent} 0%, ${theme.bg} 75%)`,
                    }}
                  />
                )}
                <span>{t(`theme.${theme.id}`)}</span>
              </button>
            ))}
          </div>
          <input
            ref={imageRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            hidden
            onChange={e => {
              const file = e.target.files?.[0]
              if (file) void handleImage(file)
              e.target.value = '' // så att samma fil kan väljas igen
            }}
          />
        </section>

        {activeTheme.id === IMAGE_THEME && background && (
          <BackgroundSettings
            background={background}
            url={backgroundUrl}
            onChange={updateBackground}
            onPickFile={() => imageRef.current?.click()}
            onRemove={onRemoveImage}
          />
        )}

        <section>
          <h3>{t('settings.tileStyle')}</h3>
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
                <span>{t(`tileStyle.${style.id}`)}</span>
              </button>
            ))}
          </div>
          {settings.tileStyle === 'weather' && (
            <p className="settings-hint">
              {t('settings.tileStyleWeatherHint')}
            </p>
          )}
        </section>

        <section>
          <h3>{t('settings.look')}</h3>
          <Toggle
            label={t('settings.glow')}
            checked={settings.glow}
            onChange={glow => updateSettings({ glow })}
          />
          <Toggle
            label={t('settings.weatherLayer')}
            checked={settings.weatherLayer}
            disabled={activeTheme.id === 'theme-weather'}
            onChange={weatherLayer => updateSettings({ weatherLayer })}
          />
          {activeTheme.id === 'theme-weather' ? (
            <p className="settings-hint">{t('settings.weatherLayerInTheme')}</p>
          ) : (
            settings.weatherLayer && (
              <p className="settings-hint">{t('settings.weatherLayerHint')}</p>
            )
          )}
          <Toggle
            label={t('settings.greeting')}
            checked={settings.greeting}
            onChange={greeting => updateSettings({ greeting })}
          />
          {settings.greeting && (
            <input
              className="settings-input"
              type="text"
              placeholder={t('settings.namePlaceholder')}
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
          <h3>{t('settings.weather')}</h3>
          <Toggle
            label={t('settings.weatherWidget')}
            checked={settings.weather}
            onChange={weather => updateSettings({ weather })}
          />
          {settings.weather && (
            <Toggle
              label={t('settings.useLocation')}
              checked={settings.weatherGeo}
              onChange={weatherGeo => updateSettings({ weatherGeo })}
            />
          )}
          <p className="settings-hint">
            {t('settings.weatherHint')}
          </p>
        </section>

        <section>
          <h3>{t('settings.tools')}</h3>
          <Toggle
            label={t('settings.shortcuts')}
            checked={settings.shortcuts}
            onChange={shortcuts => updateSettings({ shortcuts })}
          />
          <Toggle
            label={t('settings.recentlyClosed')}
            checked={settings.recentlyClosed}
            onChange={recentlyClosed => updateSettings({ recentlyClosed })}
          />
          <Toggle
            label={t('settings.note')}
            checked={settings.note}
            onChange={note => updateSettings({ note })}
          />
          <p className="settings-hint">
            {t('settings.toolsHint')}
          </p>
        </section>

          </>
        )}

        {tab === 'data' && (
          <>
        <section>
          <h3>{t('settings.backup')}</h3>
          <p className="settings-hint">{t('settings.backupHint')}</p>
          {background && (
            <Toggle
              label={t('settings.backupImage')}
              checked={withImage}
              onChange={setWithImage}
            />
          )}
          <div className="settings-actions">
            <button type="button" onClick={() => void handleExport()}>
              <i className="fa-solid fa-download"></i> {t('settings.export')}
            </button>
            <button type="button" onClick={() => fileRef.current?.click()}>
              <i className="fa-solid fa-upload"></i> {t('settings.import')}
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
          <h3>{t('settings.sync')}</h3>
          <Toggle
            label={t('settings.syncToggle')}
            checked={syncOn}
            disabled={!canSync}
            onChange={handleSyncToggle}
          />
          <p className="settings-hint">
            {canSync ? t('settings.syncHint') : t('settings.syncUnavailable')}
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
          message={t('settings.confirmImport')}
          confirmText={t('settings.import')}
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
