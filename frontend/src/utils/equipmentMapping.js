export function getUsableImageUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return ''

  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : ''
  } catch {
    return ''
  }
}

export function mapEquipmentListing(listing) {
  const record = listing ?? {}
  const district = record.district || ''
  const state = record.state || ''
  const rate = record.rate === null || record.rate === undefined || record.rate === ''
    ? null
    : Number(record.rate)
  const name = record.title || 'Untitled equipment'

  return {
    id: record.id,
    name,
    brand: record.brand || '',
    model: record.model || '',
    condition: record.condition || '',
    category: record.category || '',
    rate: Number.isFinite(rate) ? rate : null,
    rateUnit: record.rate_unit || record.rateUnit || '',
    district,
    location: [district, state].filter(Boolean).join(', ') || 'Location not specified',
    image: getUsableImageUrl(record.image),
    alt: `${name} equipment`,
    ownerOperated: Boolean(record.ownerOperated),
    deliveryAvailable: Boolean(record.deliveryAvailable),
  }
}
