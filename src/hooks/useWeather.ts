import { useCallback, useEffect, useRef, useState } from 'react'
import { loadWeather, readLastResult, REFRESH_INTERVAL, saveLastPlace, type WeatherResult } from '../lib/weather'

// Håller vädret uppdaterat: visar senaste cachen direkt, hämtar nytt var
// 30:e minut, när fliken blir synlig igen och när nätet kommer tillbaka.
// `now` tickar varje minut så att "Nu-timmen" och "Uppdaterad" stämmer.
// `enabled` = false pausar all hämtning (cachen visas ändå).
export function useWeather(useGeo: boolean, enabled = true) {
  const [result, setResult] = useState<WeatherResult | null>(readLastResult)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const busy = useRef(false)
  const timestamp = useRef(result?.timestamp ?? 0)

  const refresh = useCallback(
    async (force: boolean) => {
      if (busy.current) return
      busy.current = true
      setLoading(true)
      try {
        const next = await loadWeather(useGeo, force)
        if (next) {
          saveLastPlace(next.place)
          timestamp.current = next.timestamp
          setResult(next)
          setFailed(false)
        } else {
          setFailed(true)
        }
      } catch (e) {
        console.warn('Väderuppdateringen misslyckades:', e)
      } finally {
        busy.current = false
        setLoading(false)
        setNow(Date.now())
      }
    },
    [useGeo]
  )

  // Första hämtningen, och en ny när positionsinställningen ändras
  useEffect(() => {
    if (!enabled) return
    const start = setTimeout(() => void refresh(false), 0)
    const interval = setInterval(() => void refresh(true), REFRESH_INTERVAL)

    function onVisible() {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - timestamp.current > REFRESH_INTERVAL
      ) {
        void refresh(false)
      }
    }
    function onOnline() {
      void refresh(false)
    }

    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onOnline)
    return () => {
      clearTimeout(start)
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onOnline)
    }
  }, [refresh, enabled])

  // Klockan för widgeten
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 60 * 1000)
    return () => clearInterval(tick)
  }, [])

  return { result, loading, failed, now, refresh: () => void refresh(true) }
}
