function dateToDayNumber(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null

  const [, year, month, day] = match.map(Number)
  const dateNumber = Date.UTC(year, month - 1, day)
  return new Date(dateNumber).toISOString().slice(0, 10) === value
    ? dateNumber / 86_400_000
    : null
}

export function calculateRentalEstimate(startDate, endDate, dailyRate) {
  const startDay = startDate ? dateToDayNumber(startDate) : null
  const endDay = endDate ? dateToDayNumber(endDate) : null

  if (startDate && startDay === null) return { days: 0, total: 0, error: 'Choose a valid start date.' }
  if (endDate && endDay === null) return { days: 0, total: 0, error: 'Choose a valid return date.' }
  if (!startDate || !endDate) return { days: 0, total: 0, error: null }
  if (endDay < startDay) return { days: 0, total: 0, error: 'The return date must be on or after the start date.' }

  const days = endDay - startDay + 1
  return { days, total: days * dailyRate, error: null }
}
