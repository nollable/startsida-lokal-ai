type Props = {
  search: string
  setSearch: (value: string) => void
  onSubmit: () => void
}

export function SearchBar({ search, setSearch, onSubmit }: Props) {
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
            id="search"
            type="search"
            placeholder="Sök..."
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
