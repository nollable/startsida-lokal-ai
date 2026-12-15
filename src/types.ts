// En ruta på startsidan
export type Link = {
  name: string
  url: string
  icon: string
  logo?: string // egen logga i public/logo, annars hämtas sajtens favicon
  bg?: string // bakgrundsfärg bakom loggan
}

// En grupp av rutor, t.ex. "Homelab"
export type LinkGroup = {
  group: string
  items: Link[]
}
