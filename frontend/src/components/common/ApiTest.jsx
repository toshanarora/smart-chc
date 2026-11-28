import { useEffect, useState } from 'react'
import { getCategories, getEquipment } from '../../services/api.js'

function ApiTest() {
  const [categories, setCategories] = useState([])
  const [equipment, setEquipment] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isActive = true

    async function loadApiData() {
      try {
        const [categoryData, equipmentData] = await Promise.all([
          getCategories(),
          getEquipment(),
        ])

        if (isActive) {
          setCategories(categoryData)
          setEquipment(equipmentData)
        }
      } catch (requestError) {
        if (isActive) {
          setError(requestError instanceof Error ? requestError.message : 'Unable to load API data.')
        }
      } finally {
        if (isActive) setLoading(false)
      }
    }

    loadApiData()

    return () => {
      isActive = false
    }
  }, [])

  return (
    <main style={{ maxWidth: 800, margin: '2rem auto', padding: '0 1rem', fontFamily: 'sans-serif' }}>
      <h1>Smart CHC API test</h1>

      {loading && <p role="status">Loading API data...</p>}
      {error && <p role="alert">Could not load API data: {error}</p>}

      {!loading && !error && (
        <>
          <section aria-labelledby="categories-heading">
            <h2 id="categories-heading">Categories</h2>
            {categories.length ? (
              <ul>
                {categories.map((category, index) => (
                  <li key={category.id ?? category.slug ?? index}>
                    {category.name ?? JSON.stringify(category)}
                  </li>
                ))}
              </ul>
            ) : <p>No categories returned.</p>}
          </section>

          <section aria-labelledby="equipment-heading">
            <h2 id="equipment-heading">Equipment</h2>
            <p>Equipment count: {Array.isArray(equipment) ? equipment.length : 'Unavailable'}</p>
            {equipment.length > 0 && (
              <pre style={{ overflowX: 'auto', padding: '1rem', background: '#f4f4f4' }}>
                {JSON.stringify(equipment, null, 2)}
              </pre>
            )}
          </section>
        </>
      )}
    </main>
  )
}

export default ApiTest
