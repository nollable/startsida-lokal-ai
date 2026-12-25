import type sv from './i18n/locales/sv.json'

// En ruta på startsidan
export type Link = {
  name: string
  url: string
  icon?: string // Font Awesome-klass, används inte just nu
  logo?: string // egen logga i public/logo, annars hämtas sajtens favicon
  bg?: string // bakgrundsfärg bakom loggan
}

// En grupp av rutor, t.ex. "Homelab"
export type LinkGroup = {
  group: string
  items: Link[]
}

// En ruta som visas på sidan. Sparas i localStorage och kan ändras,
// tas bort och flyttas. Första gången skapas de från LINKS i data/links.ts.
export type Tile = {
  id: string
  name: string
  url: string
  logo?: string
  bg?: string
  category: Category
  favorite: boolean // favoriter visas i mitten, övriga i sin kategoris panel
}

export type Category =
  | 'utveckling'
  | 'homelab'
  | 'handla'
  | 'fritid'
  | 'jobb'
  | 'vardag'
  | 'ovrigt'

// Så här kan en ruta se ut i lagringen: äldre data saknar kategori och favorit
export type StoredTile = Omit<Tile, 'category' | 'favorite'> &
  Partial<Pick<Tile, 'category' | 'favorite'>>

// Ett språk som sidan finns på. Texterna ligger i i18n/locales
export type Language = 'sv' | 'en'

// Ett tema. id är CSS-klassen på <body>, bg/accent färgar pluppen i menyn.
// Namnet står under "theme" i i18n/locales
export type Theme = {
  id: keyof typeof sv.theme
  bg: string
  accent: string
}

// Hur rutorna ser ut, oberoende av temat. Se data/tileStyles.ts
export type TileStyle = 'standard' | 'weather' | 'keys' | 'neon' | 'sticker'

// Inställningar som går att slå av och på i menyn
export type Settings = {
  language: Language
  tileStyle: TileStyle // knappstilen
  glow: boolean // ljussken som följer musen över rutorna
  greeting: boolean // hälsning ovanför klockan
  name: string // namnet i hälsningen
  shortcuts: boolean // siffertangenterna 1-9 öppnar rutorna
  recentlyClosed: boolean // nyligen stängda flikar under rutorna
  note: boolean // snabbanteckning uppe till höger
  weather: boolean // väderwidgeten nere till höger
  weatherLayer: boolean // regn, snö, åska och dimma ovanpå temat
  weatherGeo: boolean // använd webbläsarens position för vädret
}

// En plats för vädret
export type WeatherLocation = {
  name: string
  lat: number
  lon: number
}
