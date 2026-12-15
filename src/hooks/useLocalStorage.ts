import { useEffect, useRef, useState } from 'react'
import { onSyncChange, pullFromSync, pushToSync } from '../lib/sync'

type Options = {
  sync?: boolean // ska värdet följa med i synken mellan datorer?
}

// Som useState, men värdet sparas i localStorage och finns kvar nästa gång.
// <T> betyder "vilken typ som helst": hooken funkar för text, listor, objekt...
// initial kan vara ett värde eller en funktion som räknar fram startvärdet.
export function useLocalStorage<T>(
  key: string,
  initial: T | (() => T),
  { sync = false }: Options = {}
) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw) return JSON.parse(raw) as T
    } catch {
      // trasigt värde, använd startvärdet
    }
    return typeof initial === 'function' ? (initial as () => T)() : initial
  })

  // Första sparningen hoppas över i synken: annars skulle en dator som varit
  // avstängd skriva över nyare ändringar från en annan dator när den startar.
  const isFirstSave = useRef(true)

  // Spara varje gång värdet ändras
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // full eller blockerad lagring, ignoreras
    }
    if (sync && !isFirstSave.current) pushToSync(key, value)
    isFirstSave.current = false
  }, [key, value, sync])

  // Synk: hämta det senaste när sidan öppnas, och lyssna på ändringar
  useEffect(() => {
    if (!sync) return
    pullFromSync(key)
      .then(remote => {
        if (remote !== undefined) setValue(remote as T)
      })
      .catch(e => console.warn('Kunde inte hämta från synk', key, e))
    return onSyncChange(key, remote => setValue(remote as T))
  }, [key, sync])

  return [value, setValue] as const
}
