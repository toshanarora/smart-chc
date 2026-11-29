import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Plus, Trash2 } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { Footer, Header } from './HomePage.jsx'
import { ApiError, createEquipment, getAddresses, getCategories, getMyListings, resubmitEquipment } from '../services/api.js'

const CONDITIONS = ['NEW', 'EXCELLENT', 'GOOD', 'FAIR']
const INITIAL_FORM = {
  categoryId: '',
  addressId: null,
  title: '',
  description: '',
  brand: '',
  model: '',
  year: '',
  condition: '',
  rateAmount: '',
  operatorAvailable: false,
  deliveryAvailable: false,
}

function validateForm(form, specificationRows) {
  const errors = {}
  if (!form.categoryId) errors.categoryId = 'Choose an equipment category.'
  if (!form.title.trim()) errors.title = 'Enter an equipment title.'
  if (form.title.trim().length > 160) errors.title = 'The title must be 160 characters or fewer.'
  if (form.description.length > 5000) errors.description = 'The description must be 5,000 characters or fewer.'
  if (form.brand.length > 100) errors.brand = 'The brand must be 100 characters or fewer.'
  if (form.model.length > 100) errors.model = 'The model must be 100 characters or fewer.'

  if (form.year !== '') {
    const year = Number(form.year)
    if (!Number.isInteger(year) || year < 1900 || year > 2200) {
      errors.year = 'Enter a year between 1900 and 2200.'
    }
  }

  if (!CONDITIONS.includes(form.condition)) errors.condition = 'Choose an equipment condition.'

  const rate = Number(form.rateAmount)
  if (form.rateAmount === '' || !Number.isFinite(rate) || rate < 0.01) {
    errors.rateAmount = 'Enter a rate greater than zero.'
  }

  const seenSpecificationKeys = new Set()
  for (const row of specificationRows) {
    const key = row.key.trim()
    if (!key) continue
    if (seenSpecificationKeys.has(key)) {
      errors.specifications = 'Specification names must be unique.'
      break
    }
    seenSpecificationKeys.add(key)
  }

  return errors
}

function addressLabel(address) {
  return [address.label, address.line1, address.village_town, address.district, address.state].filter((part) => typeof part === 'string' && part.trim()).join(', ')
}

function ListEquipmentPage() {
  const [searchParams] = useSearchParams()
  const resubmitId = searchParams.get('resubmit') || ''
  const isResubmission = Boolean(resubmitId)
  const [categories, setCategories] = useState([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [categoriesError, setCategoriesError] = useState('')
  const [categoryRetry, setCategoryRetry] = useState(0)
  const [form, setForm] = useState(INITIAL_FORM)
  const [specificationRows, setSpecificationRows] = useState([{ id: 0, key: '', value: '' }])
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [resubmissionResult, setResubmissionResult] = useState(() => ({ key: resubmitId, status: resubmitId ? 'loading' : 'idle', error: '' }))
  const [savedAddresses, setSavedAddresses] = useState([])
  const currentResubmissionResult = resubmissionResult.key === resubmitId
    ? resubmissionResult
    : { status: resubmitId ? 'loading' : 'idle', error: '' }
  const resubmissionLoading = currentResubmissionResult.status === 'loading'
  const resubmissionError = currentResubmissionResult.error
  const nextSpecificationId = useRef(1)
  const submissionLock = useRef(false)

  useEffect(() => {
    let isActive = true

    async function loadCategories() {
      setCategoriesLoading(true)
      setCategoriesError('')

      try {
        const result = await getCategories()
        if (!Array.isArray(result)) throw new Error('The categories service returned an unexpected response.')
        if (isActive) setCategories(result)
      } catch (error) {
        if (isActive) {
          setCategoriesError(error instanceof Error ? error.message : 'Unable to load categories. Please try again.')
        }
      } finally {
        if (isActive) setCategoriesLoading(false)
      }
    }

    loadCategories()
    return () => { isActive = false }
  }, [categoryRetry])

  useEffect(() => {
    let isActive = true

    if (!resubmitId) {
      return () => { isActive = false }
    }

    async function loadRejectedListing() {
      try {
        const [listings, addresses] = await Promise.all([getMyListings(), getAddresses()])
        if (!Array.isArray(listings)) throw new Error('Your listings could not be loaded.')
        const listing = listings.find((item) => String(item.id) === resubmitId)
        if (!listing || String(listing.status || '').toUpperCase() !== 'REJECTED') {
          throw new Error('This listing is unavailable for resubmission. Open My Listings and choose one that is marked Rejected.')
        }

        let specifications = listing.specifications
        if (typeof specifications === 'string') {
          try { specifications = JSON.parse(specifications) } catch { specifications = {} }
        }
        if (!specifications || typeof specifications !== 'object' || Array.isArray(specifications)) specifications = {}

        if (!isActive) return
        setIsSubmitted(false)
        setSavedAddresses(Array.isArray(addresses) ? addresses : [])
        setForm({
          categoryId: String(listing.categoryId || ''),
          addressId: listing.addressId ? String(listing.addressId) : null,
          title: listing.title || '',
          description: listing.description || '',
          brand: listing.brand || '',
          model: listing.model || '',
          year: listing.year === null || listing.year === undefined ? '' : String(listing.year),
          condition: listing.condition || '',
          rateAmount: listing.rateAmount === null || listing.rateAmount === undefined ? '' : String(listing.rateAmount),
          operatorAvailable: Boolean(listing.operatorAvailable),
          deliveryAvailable: Boolean(listing.deliveryAvailable),
        })
        const rows = Object.entries(specifications).map(([key, value], index) => ({ id: index, key, value: value === null || value === undefined ? '' : String(value) }))
        setSpecificationRows(rows.length ? rows : [{ id: 0, key: '', value: '' }])
        nextSpecificationId.current = rows.length
        setResubmissionResult({ key: resubmitId, status: 'ready', error: '' })
      } catch (error) {
        if (isActive) setResubmissionResult({ key: resubmitId, status: 'error', error: error instanceof Error ? error.message : 'Unable to load this listing for correction.' })
      }
    }

    loadRejectedListing()
    return () => { isActive = false }
  }, [resubmitId])

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => ({ ...current, [field]: '' }))
    setSubmitError('')
  }

  function updateSpecification(id, field, value) {
    setSpecificationRows((current) => current.map((row) => row.id === id ? { ...row, [field]: value } : row))
    setFieldErrors((current) => ({ ...current, specifications: '' }))
  }

  function addSpecificationRow() {
    const id = nextSpecificationId.current
    nextSpecificationId.current += 1
    setSpecificationRows((current) => [...current, { id, key: '', value: '' }])
  }

  function removeSpecificationRow(id) {
    setSpecificationRows((current) => current.filter((row) => row.id !== id))
    setFieldErrors((current) => ({ ...current, specifications: '' }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submissionLock.current || categoriesLoading || categoriesError || resubmissionLoading || resubmissionError) return

    const errors = validateForm(form, specificationRows)
    setFieldErrors(errors)
    setSubmitError('')
    if (Object.keys(errors).length > 0) return

    const specifications = Object.fromEntries(
      specificationRows
        .map((row) => [row.key.trim(), row.value.trim()])
        .filter(([key]) => key.length > 0),
    )

    const payload = {
      categoryId: form.categoryId,
      addressId: isResubmission ? (form.addressId || null) : null,
      title: form.title.trim(),
      description: form.description.trim() || null,
      brand: form.brand.trim() || null,
      model: form.model.trim() || null,
      year: form.year === '' ? null : Number(form.year),
      condition: form.condition,
      rateAmount: Number(form.rateAmount),
      operatorAvailable: form.operatorAvailable,
      deliveryAvailable: form.deliveryAvailable,
      specifications,
    }

    submissionLock.current = true
    setIsSubmitting(true)

    try {
      if (isResubmission) await resubmitEquipment(resubmitId, payload)
      else await createEquipment(payload)
      setIsSubmitted(true)
    } catch (error) {
      const responseFields = error instanceof ApiError ? error.fields : {}
      setFieldErrors((current) => ({ ...current, ...responseFields }))
      setSubmitError(error instanceof ApiError && error.status === 401
        ? 'Your session has expired. Please log in and submit the listing again.'
        : error instanceof Error
          ? error.message
          : 'Unable to submit the listing. Please try again.')
    } finally {
      submissionLock.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <Header activePage="Browse" />
      <main className="listing-page">
        <div className="listing-page-wrap">
          <div className="listing-page-heading">
            <p className="listing-eyebrow">{isResubmission ? 'Make the requested corrections' : 'For equipment owners'}</p>
            <h1>{isSubmitted ? (isResubmission ? 'Resubmission received' : 'Listing submitted') : (isResubmission ? 'Correct and resubmit' : 'List your equipment')}</h1>
            <p>{isSubmitted
              ? (isResubmission ? 'Your corrected listing has been sent to the Smart CHC team for another review.' : 'Your equipment details have been sent to the Smart CHC team.')
              : (isResubmission ? 'Update the rejected listing details, then send it back for admin review.' : 'Share your equipment with farmers in your community.')}</p>
          </div>

          {isResubmission && resubmissionLoading ? (
            <div className="my-listings-state" role="status"><span className="my-listings-spinner" /><h2>Loading your rejected listing</h2><p>Preparing the details for correction...</p></div>
          ) : isResubmission && resubmissionError ? (
            <div className="my-listings-state" role="alert"><h2>This listing cannot be edited here.</h2><p>{resubmissionError}</p><Link className="button button-dark" to="/my-listings">Back to My Listings</Link></div>
          ) : isSubmitted ? (
            <section className="listing-success" aria-labelledby="listing-success-heading">
              <CheckCircle2 size={34} aria-hidden="true" />
              <h2 id="listing-success-heading">{isResubmission ? 'Awaiting admin review' : 'Submitted for review'}</h2>
              <p>{isResubmission ? 'Your listing status is now Pending Review. The previous rejection reason has been cleared.' : 'Your listing is pending approval. It will appear in the marketplace after it has been reviewed.'}</p>
              <div className="listing-success-actions">
                {isResubmission
                  ? <Link className="button button-dark" to="/my-listings">Return to My Listings</Link>
                  : <Link className="button button-dark" to="/equipment">Browse marketplace</Link>}
                {!isResubmission && <Link className="listing-text-link" to="/">Return home</Link>}
              </div>
            </section>
          ) : (
            <form className="listing-form" onSubmit={handleSubmit} noValidate>
              {submitError && <p className="listing-form-error" role="alert">{submitError}</p>}
              {isResubmission && <p className="listing-resubmit-note">Your existing equipment photos will remain attached. Image replacement and removal are not available in this correction form.</p>}

              <section className="listing-section" aria-labelledby="listing-details-heading">
                <div className="listing-section-heading">
                  <span>01</span>
                  <div><h2 id="listing-details-heading">Equipment details</h2><p>Tell farmers what you are offering.</p></div>
                </div>
                <div className="listing-fields-grid">
                  <div className="listing-field listing-field-wide">
                    <label htmlFor="listing-category">Category <b>*</b></label>
                    <select id="listing-category" value={form.categoryId} onChange={(event) => updateField('categoryId', event.target.value)} disabled={categoriesLoading || Boolean(categoriesError)} aria-invalid={Boolean(fieldErrors.categoryId)}>
                      <option value="">{categoriesLoading ? 'Loading categories...' : 'Choose a category'}</option>
                      {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                    </select>
                    {categoriesLoading && <small role="status">Loading categories...</small>}
                    {categoriesError && <span className="listing-field-error" role="alert">{categoriesError} <button type="button" onClick={() => setCategoryRetry((count) => count + 1)}>Try again</button></span>}
                    {fieldErrors.categoryId && <small className="listing-field-error">{fieldErrors.categoryId}</small>}
                  </div>
                  <label className="listing-field listing-field-wide">
                    <span>Equipment title <b>*</b></span>
                    <input type="text" maxLength={160} value={form.title} onChange={(event) => updateField('title', event.target.value)} aria-invalid={Boolean(fieldErrors.title)} required />
                    <small className={fieldErrors.title ? 'listing-field-error' : ''}>{fieldErrors.title || `${form.title.length}/160 characters`}</small>
                  </label>
                  <label className="listing-field listing-field-wide">
                    <span>Description</span>
                    <textarea rows={4} maxLength={5000} value={form.description} onChange={(event) => updateField('description', event.target.value)} aria-invalid={Boolean(fieldErrors.description)} />
                    <small className={fieldErrors.description ? 'listing-field-error' : ''}>{fieldErrors.description || `${form.description.length}/5000 characters`}</small>
                  </label>
                  <label className="listing-field">
                    <span>Brand</span>
                    <input type="text" maxLength={100} value={form.brand} onChange={(event) => updateField('brand', event.target.value)} aria-invalid={Boolean(fieldErrors.brand)} />
                    {fieldErrors.brand && <small className="listing-field-error">{fieldErrors.brand}</small>}
                  </label>
                  <label className="listing-field">
                    <span>Model</span>
                    <input type="text" maxLength={100} value={form.model} onChange={(event) => updateField('model', event.target.value)} aria-invalid={Boolean(fieldErrors.model)} />
                    {fieldErrors.model && <small className="listing-field-error">{fieldErrors.model}</small>}
                  </label>
                  <label className="listing-field">
                    <span>Year</span>
                    <input type="number" min={1900} max={2200} step={1} value={form.year} onChange={(event) => updateField('year', event.target.value)} aria-invalid={Boolean(fieldErrors.year)} />
                    {fieldErrors.year && <small className="listing-field-error">{fieldErrors.year}</small>}
                  </label>
                  <label className="listing-field">
                    <span>Condition <b>*</b></span>
                    <select value={form.condition} onChange={(event) => updateField('condition', event.target.value)} aria-invalid={Boolean(fieldErrors.condition)} required>
                      <option value="">Choose condition</option>
                      {CONDITIONS.map((condition) => <option key={condition} value={condition}>{condition.replace('_', ' ')}</option>)}
                    </select>
                    {fieldErrors.condition && <small className="listing-field-error">{fieldErrors.condition}</small>}
                  </label>
                  {isResubmission && <label className="listing-field listing-field-wide">
                    <span>Equipment location</span>
                    <select value={form.addressId || ''} onChange={(event) => updateField('addressId', event.target.value || null)}>
                      <option value="">No saved location</option>
                      {savedAddresses.map((address) => <option key={address.id} value={address.id}>{addressLabel(address) || 'Saved address'}</option>)}
                    </select>
                    <small>Choose one of your saved addresses. The selected address must belong to your account.</small>
                  </label>}
                </div>
              </section>

              <section className="listing-section" aria-labelledby="listing-pricing-heading">
                <div className="listing-section-heading">
                  <span>02</span>
                  <div><h2 id="listing-pricing-heading">Rental pricing</h2><p>Set the daily rate for your equipment.</p></div>
                </div>
                <label className="listing-field listing-rate-field">
                  <span>Rate <b>*</b></span>
                  <span className="listing-rate-input"><span aria-hidden="true">₹</span><input type="number" min="0.01" step="0.01" value={form.rateAmount} onChange={(event) => updateField('rateAmount', event.target.value)} aria-invalid={Boolean(fieldErrors.rateAmount)} required /><span>/ day</span></span>
                  {fieldErrors.rateAmount && <small className="listing-field-error">{fieldErrors.rateAmount}</small>}
                </label>
              </section>

              <section className="listing-section" aria-labelledby="listing-availability-heading">
                <div className="listing-section-heading">
                  <span>03</span>
                  <div><h2 id="listing-availability-heading">Availability</h2><p>Choose the services you can provide.</p></div>
                </div>
                <div className="listing-checkboxes">
                  <label><input type="checkbox" checked={form.operatorAvailable} onChange={(event) => updateField('operatorAvailable', event.target.checked)} /><span><strong>Operator available</strong><small>I can provide an operator with the equipment.</small></span></label>
                  <label><input type="checkbox" checked={form.deliveryAvailable} onChange={(event) => updateField('deliveryAvailable', event.target.checked)} /><span><strong>Delivery available</strong><small>I can arrange delivery to the field.</small></span></label>
                </div>
              </section>

              <section className="listing-section" aria-labelledby="listing-specifications-heading">
                <div className="listing-section-heading">
                  <span>04</span>
                  <div><h2 id="listing-specifications-heading">Specifications</h2><p>Add useful details such as horsepower or fuel type.</p></div>
                </div>
                <div className="listing-specification-list">
                  {specificationRows.map((row) => (
                    <div className="listing-specification-row" key={row.id}>
                      <label className="listing-field"><span>Specification</span><input type="text" value={row.key} onChange={(event) => updateSpecification(row.id, 'key', event.target.value)} placeholder="Horsepower" /></label>
                      <label className="listing-field"><span>Value</span><input type="text" value={row.value} onChange={(event) => updateSpecification(row.id, 'value', event.target.value)} placeholder="45 HP" /></label>
                      <button className="listing-remove-spec" type="button" onClick={() => removeSpecificationRow(row.id)} aria-label="Remove specification row"><Trash2 size={17} /></button>
                    </div>
                  ))}
                  {fieldErrors.specifications && <small className="listing-field-error">{fieldErrors.specifications}</small>}
                </div>
                <button className="listing-add-spec" type="button" onClick={addSpecificationRow}><Plus size={16} /> Add specification</button>
              </section>

              <div className="listing-submit-row">
                <p>{isResubmission ? 'The listing will return to Pending Review and cannot become active until an admin approves it.' : 'New listings are reviewed before they appear in the marketplace.'}</p>
                <button className="button button-dark" type="submit" disabled={isSubmitting || categoriesLoading || Boolean(categoriesError) || resubmissionLoading}>
                  {isSubmitting ? 'Submitting...' : isResubmission ? 'Resubmit for review' : 'Submit for review'}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
      <Footer isMarketplace />
    </>
  )
}

export default ListEquipmentPage
