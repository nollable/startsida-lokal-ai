import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

// Vilken text under "greeting" i i18n/locales som passar timmen
function greetingFor(hour: number): 'morning' | 'forenoon' | 'afternoon' | 'evening' | 'night' {
  if (hour >= 5 && hour < 10) return 'morning'
  if (hour >= 10 && hour < 12) return 'forenoon'
  if (hour >= 12 && hour < 18) return 'afternoon'
  if (hour >= 18 && hour < 23) return 'evening'
  return 'night'
}

type Props = {
  name: string
}

export function Greeting({ name }: Props) {
  const { t } = useTranslation()
  const [hour, setHour] = useState(() => new Date().getHours())

  // Kolla timmen en gång i minuten, så att hälsningen byts av sig själv
  useEffect(() => {
    const timer = setInterval(() => setHour(new Date().getHours()), 60 * 1000)
    return () => clearInterval(timer)
  }, [])

  const text = t(`greeting.${greetingFor(hour)}`)
  const trimmed = name.trim()

  return <div id="greeting">{trimmed ? `${text}, ${trimmed}` : text}</div>
}
