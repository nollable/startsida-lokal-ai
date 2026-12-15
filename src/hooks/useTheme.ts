import { useEffect, useRef } from 'react'
import { THEMES } from '../data/themes'
import { useLocalStorage } from './useLocalStorage'

// Valt tema. Byts med en mjuk övertoning.
export function useTheme() {
  const [current, setTheme] = useLocalStorage('selected-theme', 'default', { sync: true })

  const active = THEMES.find(t => t.id === current) ?? THEMES[0]
  const shown = active.id

  const isFirst = useRef(true)
  const running = useRef<ViewTransition | null>(null)

  // Sätt temaklassen på <body>, med en mjuk övertoning mellan teman
  useEffect(() => {
    function apply() {
      const body = document.body
      ;[...body.classList]
        .filter(c => c.startsWith('theme-'))
        .forEach(c => body.classList.remove(c))
      if (shown !== 'default') body.classList.add(shown)
    }

    // Första gången (när sidan öppnas) ska temat bara vara där, utan övertoning
    const animate =
      !isFirst.current &&
      'startViewTransition' in document &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    isFirst.current = false

    // View Transitions: webbläsaren tar en bild av sidan före och efter
    // ändringen och tonar mellan dem. Gradienter och variabler går inte att
    // animera var för sig, men en övertoning av hela sidan går.
    // Pågår redan en övertoning hoppar vi till slutet av den innan nästa börjar
    running.current?.skipTransition()
    if (animate) running.current = document.startViewTransition(apply)
    else apply()
  }, [shown])

  return { active, setTheme }
}
