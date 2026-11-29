import { useEffect, useState } from 'react'
import { AlertTriangle, LoaderCircle, X } from 'lucide-react'
import {
  addDaysToIsoDate,
  diffIsoDays,
  displayRentalDate,
  formatRentalAmount,
} from '../../utils/rentalFormatters.js'

const ACTION_CONFIG = {
  handover: {
    eyebrow: 'Confirm handover',
    title: 'Confirm equipment handover?',
    description: 'Confirm that you have received or handed over the machine and record its starting condition.',
    warning: 'Confirming handover moves this rental from Upcoming to Active and records an official condition log.',
    confirmLabel: 'Confirm handover',
    submittingLabel: 'Recording handover…',
    variant: 'primary',
  },
  return: {
    eyebrow: 'Confirm return',
    title: 'Confirm equipment return?',
    description: 'Confirm that the equipment has been returned and record its ending condition.',
    warning: 'This marks the rental as Completed and cannot be undone.',
    confirmLabel: 'Confirm return',
    submittingLabel: 'Recording return…',
    variant: 'primary',
  },
  extension: {
    eyebrow: 'Rental extension',
    title: 'Request rental extension',
    description: 'Select a new end date after the current planned return date to submit an extension request to the owner.',
    warning: null,
    confirmLabel: 'Send extension request',
    submittingLabel: 'Submitting request…',
    variant: 'primary',
  },
  cancel: {
    eyebrow: 'Cancel booking',
    title: 'Cancel this upcoming rental?',
    description: 'Cancel this scheduled rental before handover takes place.',
    warning: 'Cancelling this rental is permanent and also marks the linked rental request as cancelled.',
    confirmLabel: 'Confirm cancellation',
    submittingLabel: 'Cancelling rental…',
    variant: 'danger',
  },
}

function RentalActionModal({ actionType, rental, submitting, error, onClose, onSubmit }) {
  const config = ACTION_CONFIG[actionType]
  const minExtensionDate = addDaysToIsoDate(rental?.plannedEndDate, 1)
  const [notes, setNotes] = useState('')
  const [meterReading, setMeterReading] = useState('')
  const [fuelLevelPercent, setFuelLevelPercent] = useState('')
  const [requestedEndDate, setRequestedEndDate] = useState(() => minExtensionDate)
  const [cancelNote, setCancelNote] = useState('')
  const [validationError, setValidationError] = useState('')

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !submitting) {
        onClose()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [submitting, onClose])

  if (!config || !rental) return null

  const isConditionAction = actionType === 'handover' || actionType === 'return'
  const extraDays = actionType === 'extension'
    ? diffIsoDays(rental.plannedEndDate, requestedEndDate)
    : null
  const agreedRateNumber = Number(rental.agreedRate)
  const estimatedAdditional = extraDays && Number.isFinite(agreedRateNumber)
    ? formatRentalAmount(extraDays * agreedRateNumber, rental.currency)
    : ''

  function handleFormSubmit(event) {
    event.preventDefault()
    setValidationError('')

    if (isConditionAction) {
      let parsedMeter = null
      if (meterReading.trim() !== '') {
        parsedMeter = Number(meterReading)
        if (!Number.isFinite(parsedMeter) || parsedMeter < 0) {
          setValidationError('Meter reading must be a zero or positive number.')
          return
        }
      }

      let parsedFuel = null
      if (fuelLevelPercent.trim() !== '') {
        parsedFuel = Number(fuelLevelPercent)
        if (!Number.isInteger(parsedFuel) || parsedFuel < 0 || parsedFuel > 100) {
          setValidationError('Fuel level must be a whole percentage from 0 to 100.')
          return
        }
      }

      onSubmit({
        notes: notes.trim() || null,
        meterReading: parsedMeter,
        fuelLevelPercent: parsedFuel,
      })
      return
    }

    if (actionType === 'extension') {
      if (!requestedEndDate) {
        setValidationError('Choose a new end date.')
        return
      }
      if (minExtensionDate && requestedEndDate < minExtensionDate) {
        setValidationError(`New end date must be on or after ${displayRentalDate(minExtensionDate)}.`)
        return
      }
      onSubmit({ requestedEndDate })
      return
    }

    if (actionType === 'cancel') {
      onSubmit({ note: cancelNote.trim() || null })
    }
  }

  const activeError = validationError || error

  return (
    <div className="rental-modal-backdrop" onClick={() => { if (!submitting) onClose() }}>
      <section
        className="rental-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rental-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="rental-modal-close"
          aria-label="Close dialog"
          disabled={submitting}
          onClick={onClose}
        >
          <X size={18} aria-hidden="true" />
        </button>

        <p className="rentals-eyebrow">{config.eyebrow}</p>
        <h2 id="rental-modal-title">{config.title}</h2>
        <p className="rental-modal-copy">
          <strong>{rental.equipmentTitle || 'Equipment rental'}</strong>
          {rental.startDate && rental.plannedEndDate && (
            <> ({displayRentalDate(rental.startDate)} – {displayRentalDate(rental.plannedEndDate)})</>
          )}
          <br />
          {config.description}
        </p>

        {config.warning && (
          <div className="rental-modal-warning" role="note">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{config.warning}</span>
          </div>
        )}

        <form className="rental-modal-form" onSubmit={handleFormSubmit}>
          {isConditionAction && (
            <>
              <div className="rental-modal-field-row">
                <label className="rental-modal-field">
                  <span>Meter / hour reading (optional)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={meterReading}
                    onChange={(event) => setMeterReading(event.target.value)}
                    placeholder="e.g. 1245.5"
                    disabled={submitting}
                  />
                </label>

                <label className="rental-modal-field">
                  <span>Fuel level % (optional)</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={fuelLevelPercent}
                    onChange={(event) => setFuelLevelPercent(event.target.value)}
                    placeholder="0 – 100"
                    disabled={submitting}
                  />
                </label>
              </div>

              <label className="rental-modal-field">
                <span>Condition notes (optional)</span>
                <textarea
                  rows={3}
                  maxLength={4000}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Note visible wear, attachments included, or working condition…"
                  disabled={submitting}
                />
              </label>
            </>
          )}

          {actionType === 'extension' && (
            <>
              <label className="rental-modal-field">
                <span>Requested new end date</span>
                <input
                  type="date"
                  min={minExtensionDate || undefined}
                  value={requestedEndDate}
                  onChange={(event) => setRequestedEndDate(event.target.value)}
                  disabled={submitting}
                  required
                />
              </label>

              {extraDays !== null && (
                <div className="rental-extension-preview">
                  Requesting <strong>{extraDays}</strong> extra {extraDays === 1 ? 'day' : 'days'} beyond{' '}
                  {displayRentalDate(rental.plannedEndDate)}.
                  {estimatedAdditional && (
                    <> Estimated additional charge: <strong>{estimatedAdditional}</strong>.</>
                  )}
                </div>
              )}
            </>
          )}

          {actionType === 'cancel' && (
            <label className="rental-modal-field">
              <span>Cancellation reason (optional)</span>
              <textarea
                rows={3}
                maxLength={1000}
                value={cancelNote}
                onChange={(event) => setCancelNote(event.target.value)}
                placeholder="Share a brief reason for cancelling this scheduled rental…"
                disabled={submitting}
              />
            </label>
          )}

          {activeError && (
            <p className="rental-modal-error" role="alert">
              {activeError}
            </p>
          )}

          <div className="rental-modal-actions">
            <button
              type="button"
              className="rental-btn-secondary"
              disabled={submitting}
              onClick={onClose}
            >
              Keep unchanged
            </button>
            <button
              type="submit"
              className={config.variant === 'danger' ? 'rental-btn-danger' : 'rental-btn-primary'}
              disabled={submitting}
              aria-busy={submitting}
            >
              {submitting && <LoaderCircle size={15} className="rentals-spin" aria-hidden="true" />}
              <span>{submitting ? config.submittingLabel : config.confirmLabel}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default RentalActionModal
