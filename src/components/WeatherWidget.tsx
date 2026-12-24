import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { useWeather } from '../hooks/useWeather'
import { buildWeatherView, timeFormat } from '../lib/smhi'
import { STALE_AFTER, UNKNOWN_PLACE } from '../lib/weather'
import { isDark } from '../lib/weatherScene'
import { WeatherIcon } from './WeatherIcon'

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

type Props = {
  weather: ReturnType<typeof useWeather>
}

export function WeatherWidget({ weather }: Props) {
  const { t } = useTranslation()
  const { result, loading, failed, now, refresh } = weather
  const [expanded, setExpanded] = useState(false)

  const view = useMemo(() => {
    if (!result) return null
    const { lat, lon } = result.place
    return buildWeatherView(result.data, now, ms => isDark(lat, lon, ms), t)
  }, [result, now, t])

  if (!result || !view) {
    return failed ? <div id="weather">{t('weather.unavailable')}</div> : null
  }

  const place = result.place.name === UNKNOWN_PLACE ? t('weather.myPlace') : result.place.name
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
      <Block className="weather-location" text={place} />

      <div className="weather-main">
        <Block className={view.cold ? 'weather-now is-cold' : 'weather-now'} text={view.temp} />
        <div className="weather-summary">
          <Block className="weather-desc" text={view.symbol} />
          <div className="weather-meta">
            <Text className="weather-wind" text={view.wind} />
            {view.feels && <Text className="weather-feels" text={view.feels} />}
          </div>
        </div>
        <WeatherIcon className="weather-icon" code={view.code} night={view.night} windy={view.windy} />
      </div>

      <div className="weather-details">
        <div className="weather-details-inner">
          <div className="weather-hours">
            {view.hours.map((hour, i) => (
              <div className={i === 0 ? 'weather-hour is-now' : 'weather-hour'} key={i}>
                <Text className="w-time" text={hour.label} />
                <WeatherIcon className="w-icon" code={hour.code} night={hour.night} windy={hour.windy} still />
                <Text className="w-temp" text={hour.temp} />
                <Text className={hour.dry ? 'w-precip is-dry' : 'w-precip'} text={hour.precip} />
              </div>
            ))}
          </div>

          <div className="weather-days">
            {view.days.map((day, i) => (
              <div className="weather-day" key={i} title={day.symbol}>
                <Text className="w-day" text={day.label} />
                <WeatherIcon className="w-day-icon" code={day.code} still />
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
              title={stale ? t('weather.stale') : t('weather.refresh')}
              onClick={e => {
                e.stopPropagation()
                refresh()
              }}
            >
              <span className="weather-refresh-text">
                {loading
                  ? t('weather.updating')
                  : t('weather.updated', { time: timeFormat.format(new Date(result.timestamp)) })}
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
