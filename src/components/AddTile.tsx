type Props = {
  onClick: () => void
}

export function AddTile({ onClick }: Props) {
  return (
    <div className="tile tile-add" onClick={onClick}>
      <div className="tile-logo">
        <i className="fa-solid fa-plus"></i>
      </div>
      <span className="tile-name">Lägg till</span>
    </div>
  )
}
