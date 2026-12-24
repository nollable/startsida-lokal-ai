import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

type Props = {
  search: string
  setSearch: (value: string) => void
  onSubmit: () => void
}

export function SearchBar({ search, setSearch, onSubmit }: Props) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)

  // "/" hoppar till sökfältet, om man inte redan skriver i ett fält
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = document.activeElement?.tagName
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="search-wrapper">
      <form
        id="search-form"
        onSubmit={e => {
          e.preventDefault() // stoppa att sidan laddas om
          onSubmit()
        }}
      >
        <div className="search-input-wrapper">
          <input
            ref={inputRef}
            id="search"
            type="search"
            placeholder={t('search.placeholder')}
            autoComplete="off"
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Escape') setSearch('')
            }}
          />
          <i className="fa-solid fa-magnifying-glass search-icon"></i>
        </div>
      </form>
    </div>
  )
}
