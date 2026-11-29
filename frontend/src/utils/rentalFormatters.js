export function normalizeRentalStatus(status) {
  return typeof status === 'string' && status.trim() ? status.trim().toUpperCase() : 'UNKNOWN'
}

export function readableRentalStatus(status) {
  const normalized = normalizeRentalStatus(status)
  if (normalized === 'SCHEDULED') return 'Upcoming'
  return normalized
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export function rentalStatusClass(status) {
  const normalized = normalizeRentalStatus(status).toLowerCase()
  return ['scheduled', 'active', 'completed', 'cancelled', 'pending', 'approved', 'rejected'].includes(normalized)
    ? normalized
    : 'unknown'
}

export function displayRentalDate(value) {
  if (!value) return ''
  const dateText = String(value).slice(0, 10)
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateText)
  if (!match) return ''
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(date)
}

export function displayRentalTimestamp(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function formatRentalAmount(amount, currency) {
  const value = Number(amount)
  if (amount === null || amount === undefined || amount === '' || !Number.isFinite(value)) {
    return ''
  }
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: 2,
    }).format(value)
  } catch {
    return `${currency || 'INR'} ${value.toLocaleString('en-IN')}`
  }
}

export function addDaysToIsoDate(isoDate, daysToAdd) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').slice(0, 10))
  if (!match) return ''
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  if (Number.isNaN(date.getTime())) return ''
  date.setUTCDate(date.getUTCDate() + daysToAdd)
  return date.toISOString().slice(0, 10)
}

export function diffIsoDays(startIso, endIso) {
  const startMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(startIso || '').slice(0, 10))
  const endMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(endIso || '').slice(0, 10))
  if (!startMatch || !endMatch) return null
  const startUtc = Date.UTC(Number(startMatch[1]), Number(startMatch[2]) - 1, Number(startMatch[3]))
  const endUtc = Date.UTC(Number(endMatch[1]), Number(endMatch[2]) - 1, Number(endMatch[3]))
  const diff = Math.round((endUtc - startUtc) / 86_400_000)
  return diff > 0 ? diff : null
}
