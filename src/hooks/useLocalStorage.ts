import { useEffect, useState } from 'react'

// Som useState, men värdet sparas i localStorage och finns kvar nästa gång.
// <T> betyder "vilken typ som helst": hooken funkar för text, listor, objekt...
// initial kan vara ett värde eller en funktion som räknar fram startvärdet.
export function useLocalStorage<T>(key: string, initial: T | (() => T)) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw) return JSON.parse(raw) as T
    } catch {
      // trasigt värde, använd startvärdet
    }
    return typeof initial === 'function' ? (initial as () => T)() : initial
  })

  // Spara varje gång värdet ändras
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // full eller blockerad lagring, ignoreras
    }
  }, [key, value])

  return [value, setValue] as const
}
