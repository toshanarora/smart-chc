import { Search, X } from 'lucide-react'

function EquipmentSearch({ value, onChange, onSubmit, onClear, inputId, ariaLabel = 'Search equipment', placeholder = 'Equipment, brand or model', submitLabel, className = '' }) {
  function handleSubmit(event) {
    event.preventDefault()
    onSubmit?.(value.trim())
  }

  return (
    <form className={`equipment-search ${className}`} role="search" onSubmit={handleSubmit}>
      <Search className="equipment-search-icon" size={19} aria-hidden="true" />
      <input
        id={inputId}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={ariaLabel}
        placeholder={placeholder}
        autoComplete="off"
      />
      {value && <button className="equipment-search-clear" type="button" onClick={onClear} aria-label="Clear search"><X size={17} /></button>}
      {submitLabel && <button className="equipment-search-submit" type="submit" aria-label={submitLabel}><Search size={17} aria-hidden="true" /><span>{submitLabel}</span></button>}
    </form>
  )
}

export default EquipmentSearch
