// Liten illustrerad väderikon i samma stil som vädertemats bakgrund.
// Rörelserna ligger i style.css (.wi-…) och stängs av med `still`.

type Props = {
  code: number // SMHI:s symbolkod
  night?: boolean
  windy?: boolean
  still?: boolean
  className?: string
}

type Kind = {
  sky: boolean // sol eller måne syns
  cloud: 'none' | 'light' | 'dark'
  drops?: number
  flakes?: number
  bolt?: boolean
  fog?: boolean
}

function kindOf(code: number): Kind {
  if (code === 1) return { sky: true, cloud: 'none' }
  if (code <= 4) return { sky: true, cloud: 'light' }
  if (code === 7) return { sky: false, cloud: 'light', fog: true }
  if (code === 11 || code === 21) return { sky: false, cloud: 'dark', drops: 2, bolt: true }
  if (code >= 8 && code <= 10) return { sky: true, cloud: 'light', drops: code - 6 }
  if (code >= 12 && code <= 14) return { sky: true, cloud: 'light', drops: 2, flakes: 1 + (code - 12) }
  if (code >= 15 && code <= 17) return { sky: true, cloud: 'light', flakes: code - 13 }
  if (code >= 18 && code <= 20) return { sky: false, cloud: 'dark', drops: code - 16 }
  if (code >= 22 && code <= 24) return { sky: false, cloud: 'dark', drops: 2, flakes: 1 + (code - 22) }
  if (code >= 25 && code <= 27) return { sky: false, cloud: 'dark', flakes: code - 23 }
  return { sky: false, cloud: 'light' }
}

const CLOUD = 'M17 46a10 10 0 0 1-1-19.9A15 15 0 0 1 44.6 22 12 12 0 0 1 48 46Z'

function Sun({ small }: { small: boolean }) {
  return (
    <g transform={small ? 'translate(44 20) scale(.72)' : 'translate(32 32)'}>
      <g className="wi-rays" stroke="#ffc14d" strokeWidth="3.6" strokeLinecap="round">
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d="M0-19.5V-25" transform={`rotate(${i * 45})`} />
        ))}
      </g>
      <circle r="14" fill="#ffb93b" />
      <circle cx="-3" cy="-3.5" r="9" fill="#ffd978" />
    </g>
  )
}

function Moon({ small }: { small: boolean }) {
  return (
    <g transform={small ? 'translate(44 19) scale(.72)' : 'translate(32 32)'}>
      <path className="wi-moon" d="M5-18A18 18 0 1 0 18 7 15 15 0 0 1 5-18Z" fill="#f3efd6" />
      {!small && (
        <g fill="#fff">
          <circle className="wi-star" cx="14" cy="-12" r="1.8" />
          <circle className="wi-star wi-late" cx="21" cy="-3" r="1.3" />
        </g>
      )}
    </g>
  )
}

export function WeatherIcon({ code, night = false, windy = false, still = false, className = '' }: Props) {
  const kind = kindOf(code)
  const falling = [
    ...Array.from({ length: kind.drops ?? 0 }, () => 'drop' as const),
    ...Array.from({ length: kind.flakes ?? 0 }, () => 'flake' as const),
  ]
  const dark = kind.cloud === 'dark'
  const step = 32 / (falling.length + 1)

  return (
    <svg
      className={`wi ${still ? 'wi-still' : ''} ${className}`}
      viewBox="0 0 64 64"
      aria-hidden="true"
    >
      {kind.sky && (night ? <Moon small={kind.cloud !== 'none'} /> : <Sun small={kind.cloud !== 'none'} />)}

      {/* Mulet: ett mörkare moln bakom det ljusa */}
      {!kind.sky && !kind.fog && (
        <g className="wi-cloud-back">
          <path d={CLOUD} transform="translate(22 4) scale(.66)" fill={night ? '#66769f' : '#8fa3bf'} />
        </g>
      )}

      {falling.map((type, i) => {
        const x = 16 + step * (i + 1)
        const delay = { animationDelay: `${-((i * 0.37) % 1) * (type === 'drop' ? 1 : 2.6)}s` }
        return type === 'drop' ? (
          <path key={i} className="wi-drop" style={delay} d={`M${x} 47l-2.5 9`} stroke="#6cbcff" strokeWidth="3.4" strokeLinecap="round" />
        ) : (
          <circle key={i} className="wi-flake" style={delay} cx={x} cy="51" r="2.7" fill="#fff" />
        )
      })}

      {kind.cloud !== 'none' && (
        <g className="wi-cloud">
          <path d={CLOUD} fill={dark ? '#a9b8d0' : '#e6eefa'} />
          <path d="M17 46a10 10 0 0 1-9-6c12 3 34 3 50-6A12 12 0 0 1 48 46Z" fill={dark ? '#8697b5' : '#bccde6'} />
        </g>
      )}

      {kind.bolt && <path className="wi-bolt" d="M34 36l-9 13h7l-3 12 12-16h-7l4-9Z" fill="#ffd24a" />}

      {kind.fog && (
        <g stroke="#c9d5e6" strokeWidth="3.6" strokeLinecap="round">
          <path className="wi-fog" d="M12 51H46" />
          <path className="wi-fog wi-late" d="M20 58H54" />
        </g>
      )}

      {windy && !kind.fog && (
        <path
          className="wi-wind"
          d="M4 55H30a4.5 4.5 0 1 0-4.5-4.5"
          pathLength="100"
          fill="none"
          stroke="#fff"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      )}
    </svg>
  )
}
