function wordsIn(value) {
  return value.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
}

function queryWords(value) {
  return wordsIn(value.trim())
}

function hasWordPrefix(words, queryParts) {
  return queryParts.every((part) => words.some((word) => word.startsWith(part)))
}

export function rankEquipmentMatch(item, rawQuery) {
  const query = rawQuery.trim().toLowerCase()
  const parts = queryWords(query)
  if (!parts.length) return 0

  const fields = {
    name: item.name,
    brand: item.brand,
    model: item.model,
    category: item.category,
  }
  const normalized = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value.toLowerCase()]))
  const words = Object.fromEntries(Object.entries(normalized).map(([key, value]) => [key, wordsIn(value)]))
  const starts = (value) => value.startsWith(query)
  const wordStarts = (fieldWords) => hasWordPrefix(fieldWords, parts)

  if (starts(normalized.name)) return 1
  if (normalized.brand.startsWith(query) || normalized.model.startsWith(query)) return 2
  if (Object.values(words).some(wordStarts)) return 3

  // Short fragments are too broad for partial matching (for example "a").
  // Longer partials remain available after all word-prefix matches.
  if (query.length >= 3 && parts.every((part) => Object.values(words).some((fieldWords) => fieldWords.some((word) => word.includes(part))))) {
    return 4
  }

  return null
}

export function compareEquipmentMatches(first, second, sort, hasQuery) {
  if (hasQuery && first.relevance !== second.relevance) {
    return first.relevance - second.relevance
  }

  if (sort === 'price-low') return first.item.rate - second.item.rate
  if (sort === 'price-high') return second.item.rate - first.item.rate
  return new Date(second.item.addedOn) - new Date(first.item.addedOn)
}
