import { DEFAULT_LANGUAGE } from '../i18n'
import type { Settings } from '../types'
import { useLocalStorage } from './useLocalStorage'

const DEFAULT_SETTINGS: Settings = {
  language: DEFAULT_LANGUAGE,
  tileStyle: 'standard',
  glow: true,
  greeting: true,
  name: '',
  shortcuts: true,
  recentlyClosed: true,
  note: true,
  weather: true,
  weatherLayer: false,
  weatherGeo: true,
}

export function useSettings() {
  const [stored, setStored] = useLocalStorage<Settings>('settings', DEFAULT_SETTINGS, {
    sync: true,
  })

  // Nya inställningar som inte fanns när man sparade senast får sitt standardvärde
  const settings: Settings = { ...DEFAULT_SETTINGS, ...stored }

  // Ändra en eller flera inställningar, t.ex. update({ glow: false })
  function update(changes: Partial<Settings>) {
    setStored(prev => ({ ...DEFAULT_SETTINGS, ...prev, ...changes }))
  }

  return { settings, update }
}
