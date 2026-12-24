import { useTranslation } from 'react-i18next'
import type { WeatherScene } from '../lib/weatherScene'
import { TileWeather } from './TileWeather'

type Props = {
  scene?: WeatherScene // väder på rutan, bara i knappstilen "Väderstyrd"
  onClick: () => void
}

export function AddTile({ scene, onClick }: Props) {
  const { t } = useTranslation()

  return (
    <div className="tile tile-add" onClick={onClick}>
      <div className="tile-logo">
        <i className="fa-solid fa-plus"></i>
        {scene && <TileWeather scene={scene} />}
      </div>
      <span className="tile-name">{t('tile.add')}</span>
    </div>
  )
}
