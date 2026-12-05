type Props = {
  label: string
  selected?: boolean
  available?: boolean
  onClick?: () => void
}

/** Botón de talla: seleccionable, y tachado si no hay stock. */
export function SizeTag({ label, selected = false, available = true, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!available}
      aria-pressed={selected}
      className={[
        'min-w-12 rounded-lg border-2 px-3 py-2 text-sm font-semibold transition duration-150 ease-salto active:scale-95',
        selected ? 'border-tinta bg-tinta text-hueso' : 'border-hueso-oscuro bg-blanco hover:border-tinta',
        available ? '' : 'cursor-not-allowed text-raton line-through opacity-60',
      ].join(' ')}
    >
      {label}
    </button>
  )
}
