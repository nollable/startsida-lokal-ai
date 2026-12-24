import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'

export function Clock() {
  const { t } = useTranslation()
  // 1. Skapa ett state för att hålla koll på nuvarande tid
  const [now, setNow] = useState(new Date())

  // 2. Använd useEffect för att sätta upp en timer
  useEffect(() => {
    // Skapa en timer som körs varje sekund (1000 ms)
    const timer = setInterval(() => {
      setNow(new Date()) // Uppdatera statet med en ny Date-objekt
    }, 1000)

    // 3. "Cleanup function" - Detta är jätteviktigt!
    // Det rensar bort timern om användaren lämnar sidan/komponenten
    // så att man inte får minnesläckor eller flera timers som körs samtidigt.
    return () => clearInterval(timer)
  }, []) // Den tomma arrayen [] betyder att detta bara körs EN gång när komponenten laddas

  return (
    <>
      {/* Här visar vi tiden (HH:MM) */}
      <div id="clock">
        {now.toLocaleTimeString(t('locale'), {
          hour: '2-digit',
          minute: '2-digit',
        })}
      </div>

      {/* Här visar vi datumet (t.ex. måndag 22 maj) */}
      <div id="date">
        {now.toLocaleDateString(t('locale'), {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        })}
      </div>
    </>
  )
}
