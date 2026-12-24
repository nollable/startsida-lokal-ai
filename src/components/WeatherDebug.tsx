import { useEffect, useState } from 'react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { timeFormat, symbolText } from '../lib/smhi'
import { nightFromDayTime, sceneFromWeather, sunTimes, type WeatherScene } from '../lib/weatherScene'

const PHASES = [0, 1, 2, 3, 4, 5] as const // texterna: debug.phase i i18n/locales
const SYMBOL_CODES = Array.from({ length: 27 }, (_, i) => i + 1)
const SPIN_SECONDS = 30

// "Visa alla väder": en symbolkod och en vind i taget
const TOUR_SECONDS = 9
const TOUR = [
  { code: 1, wind: 1 },
  { code: 3, wind: 4 },
  { code: 6, wind: 2 },
  { code: 7, wind: 1 },
  { code: 9, wind: 5 },
  { code: 20, wind: 7 },
  { code: 21, wind: 9 },
  { code: 23, wind: 5 },
  { code: 27, wind: 3 },
  { code: 4, wind: 14 },
]

type Field = Exclude<keyof WeatherScene, 'night'>
const FIELDS: { key: Field; label: string; max: number }[] = [
  { key: 'dayTime', label: 'dayTime', max: 6 },
  { key: 'cloud', label: 'cloud', max: 1 },
  { key: 'rain', label: 'rain', max: 1 },
  { key: 'snow', label: 'snow', max: 1 },
  { key: 'wind', label: 'wind', max: 1 },
  { key: 'gust', label: 'gust', max: 1 },
  { key: 'thunder', label: 'thunder', max: 1 },
  { key: 'fog', label: 'fog', max: 1 },
]

type Props = {
  scene: WeatherScene // det som visas just nu (SMHI eller egna värden)
  override: WeatherScene | null
  setOverride: (update: (prev: WeatherScene | null) => WeatherScene | null) => void
  base: WeatherScene // scenen enligt SMHI
  lat: number
  lon: number
  now: number
  previewDate: number | null
  setPreviewDate: (ms: number | null) => void
}

function timeOfDayText(dayTime: number, t: TFunction): string {
  const i = Math.floor(dayTime) % 6
  return `${t(`debug.phase.${PHASES[i]}`)} → ${t(`debug.phase.${PHASES[(i + 1) % 6]}`)}`
}

// yyyy-mm-dd i lokal tid, formatet som datumfältet vill ha. Därför alltid sv-SE, oavsett språk
function dateValue(ms: number): string {
  return new Date(ms).toLocaleDateString('sv-SE')
}

function clockText(ms: number): string {
  return timeFormat.format(new Date(ms))
}

// Liten panel för att tvinga fram väder och tid på dygnet. Alt+Shift+D visar/döljer den.
export function WeatherDebug({ scene, override, setOverride, base, lat, lon, now, previewDate, setPreviewDate }: Props) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [spinning, setSpinning] = useState(false)
  const [tour, setTour] = useState<number | null>(null) // plats i TOUR, null = av

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.altKey && e.shiftKey && e.code === 'KeyD') {
        e.preventDefault()
        setOpen(o => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Spola dygnet: dayTime går ett varv på SPIN_SECONDS
  useEffect(() => {
    if (!spinning) return
    let frame = 0
    let last = performance.now()
    let travelled = 0
    const step = (t: number) => {
      const dt = (t - last) / 1000
      last = t
      travelled += (dt / SPIN_SECONDS) * 6
      if (travelled >= 6) {
        setSpinning(false)
        return
      }
      setOverride(prev => {
        const from = prev ?? base
        const dayTime = (from.dayTime + (dt / SPIN_SECONDS) * 6) % 6
        return { ...from, dayTime, night: nightFromDayTime(dayTime) }
      })
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
    // base ändras inte under ett varv i praktiken, och override läses via prev
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinning, setOverride])

  // Nästa väder i visningen, börjar om efter det sista
  useEffect(() => {
    if (tour === null) return
    const timer = setTimeout(() => showTour((tour + 1) % TOUR.length), TOUR_SECONDS * 1000)
    return () => clearTimeout(timer)
  })

  if (!open) return null

  const sun = sunTimes(lat, lon, now)

  function setField(key: Field, value: number) {
    setOverride(prev => {
      const next = { ...(prev ?? base), [key]: value }
      return { ...next, night: nightFromDayTime(next.dayTime) }
    })
  }

  function showTour(index: number) {
    setTour(index)
    setSymbol(TOUR[index].code, TOUR[index].wind)
  }

  function setSymbol(code: number, windSpeed?: number) {
    setOverride(prev => {
      const old = prev ?? base
      const from =
        windSpeed === undefined
          ? old
          : { ...old, wind: windSpeed / 15, gust: windSpeed > 6 ? 0.5 : 0.1 }
      const fake = sceneFromWeather(
        {
          time: new Date(now).toISOString(),
          data: {
            air_temperature: 0,
            symbol_code: code,
            wind_speed: from.wind * 15,
            wind_speed_of_gust: from.wind * 15 + from.gust * 10,
          },
        },
        lat,
        lon,
        now,
      )
      return {
        ...from,
        cloud: fake.cloud,
        rain: fake.rain,
        snow: fake.snow,
        thunder: fake.thunder,
        fog: fake.fog,
      }
    })
  }

  return (
    <aside className="weather-debug" aria-label={t('debug.title')}>
      <h2>
        {t('debug.title')} {override && t('debug.customValues')}
      </h2>
      <p className="weather-debug-info">
        {t('debug.timeOfDay')} <strong>{timeOfDayText(scene.dayTime, t)}</strong>
        <br />
        {t('debug.night')} <strong>{scene.night.toFixed(2)}</strong>
        <br />
        {typeof sun === 'object' ? (
          <>
            {t('debug.sunrise')} <strong>{clockText(sun.sunrise)}</strong>, {t('debug.sunset')}{' '}
            <strong>{clockText(sun.sunset)}</strong>
          </>
        ) : sun === 'polarNight' ? (
          t('debug.polarNight')
        ) : (
          t('debug.midnightSun')
        )}
      </p>

      {FIELDS.map(({ key, label, max }) => (
        <label className="weather-debug-row" key={key}>
          <span>{label}</span>
          <input
            type="range"
            min={0}
            max={max}
            step={0.05}
            value={scene[key]}
            onChange={e => setField(key, Number(e.target.value))}
          />
          <output>{scene[key].toFixed(2)}</output>
        </label>
      ))}

      <label className="weather-debug-row">
        <span>{t('debug.date')}</span>
        <input
          type="date"
          value={dateValue(previewDate ?? now)}
          onChange={e => setPreviewDate(e.target.value ? new Date(`${e.target.value}T12:00`).getTime() : null)}
        />
      </label>

      <select
        aria-label={t('debug.symbolCode')}
        value=""
        onChange={e => {
          setTour(null)
          setSymbol(Number(e.target.value))
        }}
      >
        <option value="" disabled>
          {t('debug.symbolCode')}…
        </option>
        {SYMBOL_CODES.map(code => (
          <option key={code} value={code}>
            {code} {symbolText(code, t)}
          </option>
        ))}
      </select>

      {tour !== null && (
        <p className="weather-debug-info">
          {t('debug.showing')}{' '}
          <strong>
            {symbolText(TOUR[tour].code, t)}, {TOUR[tour].wind} m/s
          </strong>
        </p>
      )}

      <div className="weather-debug-buttons">
        <button
          type="button"
          className={tour !== null ? 'is-active' : undefined}
          onClick={() => (tour === null ? showTour(0) : setTour(null))}
        >
          {t('debug.showAll')}
        </button>
        <button
          type="button"
          className={spinning ? 'is-active' : undefined}
          onClick={() => setSpinning(s => !s)}
        >
          {t('debug.spinDay')}
        </button>
        <button
          type="button"
          onClick={() => {
            setSpinning(false)
            setTour(null)
            setOverride(() => null)
            setPreviewDate(null)
          }}
        >
          {t('debug.reset')}
        </button>
      </div>
    </aside>
  )
}
