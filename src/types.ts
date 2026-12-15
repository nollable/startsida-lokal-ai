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
}

// Ett tema. id är CSS-klassen på <body>, bg/accent färgar pluppen i menyn
export type Theme = {
  id: string
  name: string
  bg: string
  accent: string
}
