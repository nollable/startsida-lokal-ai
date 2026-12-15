type Props = {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}

// En av/på-brytare. Under huven en vanlig checkbox, så den funkar med tangentbordet.
export function Toggle({ label, checked, onChange, disabled }: Props) {
  return (
    <label className={disabled ? 'toggle is-disabled' : 'toggle'}>
      <span>{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={e => onChange(e.target.checked)}
      />
      <span className="toggle-track" aria-hidden="true"></span>
    </label>
  )
}
