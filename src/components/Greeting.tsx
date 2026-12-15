import { useEffect, useState } from 'react'

function greetingFor(hour: number): string {
  if (hour >= 5 && hour < 10) return 'God morgon'
  if (hour >= 10 && hour < 12) return 'God förmiddag'
  if (hour >= 12 && hour < 18) return 'God eftermiddag'
  if (hour >= 18 && hour < 23) return 'God kväll'
  return 'God natt'
}

type Props = {
  name: string
}

export function Greeting({ name }: Props) {
  const [hour, setHour] = useState(() => new Date().getHours())

  // Kolla timmen en gång i minuten, så att hälsningen byts av sig själv
  useEffect(() => {
    const timer = setInterval(() => setHour(new Date().getHours()), 60 * 1000)
    return () => clearInterval(timer)
  }, [])

  const text = greetingFor(hour)
  const trimmed = name.trim()

  return <div id="greeting">{trimmed ? `${text}, ${trimmed}` : text}</div>
}
