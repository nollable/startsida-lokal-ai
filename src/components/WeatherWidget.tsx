import { useEffect, useMemo, useRef, useState } from 'react'
import { useWeather } from '../hooks/useWeather'
import { buildWeatherView, timeFormat } from '../lib/smhi'
import { STALE_AFTER } from '../lib/weather'

// Kort övertoning när ett värde ändras (inte första gången det visas)
function useFlash<T extends HTMLElement>(value: string) {
  const ref = useRef<T>(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const el = ref.current
    if (!el) return
    el.classList.remove('is-updated')
    void el.offsetWidth // startar om animationen
    el.classList.add('is-updated')
  }, [value])
  return ref
}

function Text({ className, text }: { className: string; text: string }) {
  const ref = useFlash<HTMLSpanElement>(text)
  return (
    <span ref={ref} className={className}>
      {text}
    </span>
  )
}

function Block({ className, text }: { className: string; text: string }) {
  const ref = useFlash<HTMLDivElement>(text)
  return (
    <div ref={ref} className={className}>
      {text}
    </div>
  )
}

function Icon({ className, icon }: { className: string; icon: string }) {
  const ref = useFlash<HTMLElement>(icon)
  return <i ref={ref} className={`fa-solid ${icon} ${className}`} aria-hidden="true"></i>
}

type Props = {
  useGeo: boolean
}

export function WeatherWidget({ useGeo }: Props) {
  const { result, loading, failed, now, refresh } = useWeather(useGeo)
  const [expanded, setExpanded] = useState(false)

  const view = useMemo(() => (result ? buildWeatherView(result.data, now) : null), [result, now])

  if (!result || !view) {
    return failed ? <div id="weather">Väder ej tillgängligt</div> : null
  }

  const stale = now - result.timestamp > STALE_AFTER
  const toggle = () => setExpanded(!expanded)

  return (
    <div
      id="weather"
      className={expanded ? 'is-expanded' : undefined}
      role="button"
      tabIndex={0}
      aria-expanded={expanded}
      onClick={toggle}
      onKeyDown={e => {
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          toggle()
        }
      }}
    >
      <Block className="weather-location" text={result.place.name} />

      <div className="weather-main">
        <Block className={view.cold ? 'weather-now is-cold' : 'weather-now'} text={view.temp} />
        <div className="weather-summary">
          <Block className="weather-desc" text={view.symbol} />
          <div className="weather-meta">
            <Text className="weather-wind" text={view.wind} />
            {view.feels && <Text className="weather-feels" text={view.feels} />}
          </div>
        </div>
        <Icon className="weather-icon" icon={view.icon} />
      </div>

      <div className="weather-details">
        <div className="weather-details-inner">
          <div className="weather-hours">
            {view.hours.map((hour, i) => (
              <div className={i === 0 ? 'weather-hour is-now' : 'weather-hour'} key={i}>
                <Text className="w-time" text={hour.label} />
                <Icon className="w-icon" icon={hour.icon} />
                <Text className="w-temp" text={hour.temp} />
                <Text className={hour.dry ? 'w-precip is-dry' : 'w-precip'} text={hour.precip} />
              </div>
            ))}
          </div>

          <div className="weather-days">
            {view.days.map((day, i) => (
              <div className="weather-day" key={i} title={day.symbol}>
                <Text className="w-day" text={day.label} />
                <Icon className="w-day-icon" icon={day.icon} />
                <Text className="w-min" text={`${day.min}°`} />
                <span className="w-bar" aria-hidden="true">
                  <span
                    className="w-bar-fill"
                    style={{ left: `${day.from}%`, right: `${100 - day.to}%` }}
                  />
                </span>
                <Text className="w-max" text={`${day.max}°`} />
              </div>
            ))}
          </div>

          <div className="weather-footer">
            <button
              type="button"
              className={
                'weather-refresh' + (loading ? ' is-loading' : '') + (stale ? ' is-stale' : '')
              }
              tabIndex={expanded ? 0 : -1}
              title={stale ? 'Väderdatan kan vara inaktuell' : 'Hämta ny väderdata'}
              onClick={e => {
                e.stopPropagation()
                refresh()
              }}
            >
              <span className="weather-refresh-text">
                {loading ? 'Uppdaterar…' : `Uppdaterad ${timeFormat.format(new Date(result.timestamp))}`}
              </span>
              <i className="fa-solid fa-rotate-right weather-refresh-icon" aria-hidden="true"></i>
            </button>
            <span className="weather-source">SMHI</span>
          </div>
        </div>
      </div>
    </div>
  )
}
