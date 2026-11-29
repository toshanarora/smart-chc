import { useEffect } from 'react'
import {
  AlertCircle,
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  LoaderCircle,
  RefreshCw,
  X,
  XCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  displayRentalDate,
  displayRentalTimestamp,
  formatRentalAmount,
  normalizeRentalStatus,
  readableRentalStatus,
  rentalStatusClass,
} from '../../utils/rentalFormatters.js'
import { calculateRentalEstimate } from '../../utils/rentalEstimate.js'

function RentalDetailsDrawer({
  rental,
  isRenter,
  equipmentInfo,
  loading,
  error,
  extensions,
  conditionRecords,
  onRetry,
  onClose,
  onOpenAction,
}) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  if (!rental) return null

  const status = normalizeRentalStatus(rental.status)
  const duration = calculateRentalEstimate(rental.startDate, rental.plannedEndDate, 1)
  const days = !rental.startDate || !rental.plannedEndDate || duration.error || duration.days < 1
    ? null
    : duration.days
  const hasPendingExtension = Array.isArray(extensions)
    && extensions.some((ext) => normalizeRentalStatus(ext.status) === 'PENDING')
  const totalText = formatRentalAmount(rental.agreedTotal, rental.currency)
  const rateText = formatRentalAmount(rental.agreedRate, rental.currency)

  return (
    <div className="rental-drawer-backdrop" onClick={onClose}>
      <aside
        className="rental-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rental-drawer-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="rental-drawer-header">
          <div>
            <p className="rentals-eyebrow">Rental Details</p>
            <h2 id="rental-drawer-title">{rental.equipmentTitle || 'Equipment rental'}</h2>
          </div>
          <button
            type="button"
            className="rental-drawer-close"
            aria-label="Close rental details"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="rental-drawer-body">
          {loading ? (
            <div className="rentals-state-box" role="status">
              <LoaderCircle size={26} className="rentals-spin" aria-hidden="true" />
              <h2>Loading rental details</h2>
              <p>Fetching condition records and extension history…</p>
            </div>
          ) : error ? (
            <div className="rentals-state-box" role="alert">
              <span className="rentals-state-icon is-error">
                <AlertCircle size={22} aria-hidden="true" />
              </span>
              <h2>Could not load full rental details</h2>
              <p>{error}</p>
              <button type="button" className="rental-btn-primary" onClick={onRetry}>
                <RefreshCw size={14} aria-hidden="true" />
                <span>Try again</span>
              </button>
            </div>
          ) : (
            <>
              <section className="rental-drawer-section" aria-label="Booking summary">
                <div className="rental-drawer-section-head">
                  <h3>Booking summary</h3>
                  <div className="rental-badges">
                    <span className={`rental-status-pill is-${rentalStatusClass(status)}`}>
                      {readableRentalStatus(status)}
                    </span>
                    {rental.overdue && (
                      <span className="rental-overdue-pill">Overdue</span>
                    )}
                  </div>
                </div>

                <dl className="rental-drawer-kv">
                  <div>
                    <dt>Equipment owner</dt>
                    <dd>{rental.ownerName || 'Unavailable'}</dd>
                  </div>
                  <div>
                    <dt>Renter</dt>
                    <dd>{rental.renterName || 'Unavailable'}</dd>
                  </div>
                  <div>
                    <dt>Start date</dt>
                    <dd>{displayRentalDate(rental.startDate) || 'Unavailable'}</dd>
                  </div>
                  <div>
                    <dt>Planned end date</dt>
                    <dd>{displayRentalDate(rental.plannedEndDate) || 'Unavailable'}</dd>
                  </div>
                  {days !== null && (
                    <div>
                      <dt>Duration</dt>
                      <dd>{days} {days === 1 ? 'day' : 'days'}</dd>
                    </div>
                  )}
                  {equipmentInfo?.category && (
                    <div>
                      <dt>Category</dt>
                      <dd>{equipmentInfo.category}</dd>
                    </div>
                  )}
                  {rateText && (
                    <div>
                      <dt>Agreed daily rate</dt>
                      <dd>{rateText} / day</dd>
                    </div>
                  )}
                  {totalText && (
                    <div>
                      <dt>Agreed total</dt>
                      <dd>{totalText}</dd>
                    </div>
                  )}
                  {rental.actualReturnedAt && (
                    <div>
                      <dt>Returned at</dt>
                      <dd>{displayRentalTimestamp(rental.actualReturnedAt)}</dd>
                    </div>
                  )}
                  {rental.completedAt && (
                    <div>
                      <dt>Completed at</dt>
                      <dd>{displayRentalTimestamp(rental.completedAt)}</dd>
                    </div>
                  )}
                  {rental.cancellationReason && (
                    <div style={{ gridColumn: '1 / -1' }}>
                      <dt>Cancellation reason</dt>
                      <dd>{rental.cancellationReason}</dd>
                    </div>
                  )}
                </dl>
              </section>

              <section className="rental-drawer-section" aria-label="Condition records">
                <div className="rental-drawer-section-head">
                  <h3>
                    <ClipboardCheck size={16} aria-hidden="true" />
                    <span>Handover &amp; return condition records</span>
                  </h3>
                </div>

                {conditionRecords.length === 0 ? (
                  <p className="rental-drawer-empty">
                    No handover or return condition records have been logged for this rental yet.
                  </p>
                ) : (
                  <div className="rental-record-list">
                    {conditionRecords.map((record, index) => (
                      <div className="rental-record-item" key={`${record.recordType}-${record.recordedAt || index}`}>
                        <div className="rental-record-top">
                          <span className="rental-record-type">
                            {readableRentalStatus(record.recordType)} inspection
                          </span>
                          <span className="rental-record-time">
                            {displayRentalTimestamp(record.recordedAt)}
                          </span>
                        </div>
                        <div className="rental-record-metrics">
                          {record.recorderName && <span>Recorded by: {record.recorderName}</span>}
                          {record.meterReading !== null && record.meterReading !== undefined && (
                            <span>Meter: {record.meterReading}</span>
                          )}
                          {record.fuelLevelPercent !== null && record.fuelLevelPercent !== undefined && (
                            <span>Fuel: {record.fuelLevelPercent}%</span>
                          )}
                        </div>
                        {record.conditionNotes && (
                          <p className="rental-record-notes">{record.conditionNotes}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rental-drawer-section" aria-label="Extension requests">
                <div className="rental-drawer-section-head">
                  <h3>
                    <CalendarPlus size={16} aria-hidden="true" />
                    <span>Extension requests</span>
                  </h3>
                </div>

                {extensions.length === 0 ? (
                  <p className="rental-drawer-empty">
                    No rental extension requests have been submitted for this booking.
                  </p>
                ) : (
                  <div className="rental-record-list">
                    {extensions.map((ext) => {
                      const extStatus = normalizeRentalStatus(ext.status)
                      const extraAmount = formatRentalAmount(ext.additionalAmount, rental.currency)
                      return (
                        <div className="rental-record-item" key={ext.id}>
                          <div className="rental-record-top">
                            <span className="rental-record-type">
                              {displayRentalDate(ext.oldEndDate)} → {displayRentalDate(ext.requestedEndDate)}
                            </span>
                            <span className={`rental-status-pill is-${rentalStatusClass(extStatus)}`}>
                              {readableRentalStatus(extStatus)}
                            </span>
                          </div>
                          <div className="rental-record-metrics">
                            {ext.requestedAt && (
                              <span>Requested: {displayRentalTimestamp(ext.requestedAt)}</span>
                            )}
                            {extraAmount && <span>Additional cost: {extraAmount}</span>}
                            {ext.decidedAt && (
                              <span>Decided: {displayRentalTimestamp(ext.decidedAt)}</span>
                            )}
                          </div>
                          {ext.decisionNote && (
                            <p className="rental-record-notes">{ext.decisionNote}</p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </div>

        <footer className="rental-drawer-footer">
          {rental.equipmentId && (
            <Link
              className="rental-btn-secondary"
              to={`/equipment/${encodeURIComponent(rental.equipmentId)}`}
            >
              <span>View equipment</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}

          <div className="rental-actions">
            {status === 'SCHEDULED' && (
              <>
                <button
                  type="button"
                  className="rental-btn-danger"
                  onClick={() => onOpenAction('cancel', rental)}
                >
                  <XCircle size={14} aria-hidden="true" />
                  <span>Cancel rental</span>
                </button>
                <button
                  type="button"
                  className="rental-btn-primary"
                  onClick={() => onOpenAction('handover', rental)}
                >
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span>Confirm handover</span>
                </button>
              </>
            )}

            {status === 'ACTIVE' && (
              <>
                {isRenter && (
                  <button
                    type="button"
                    className="rental-btn-harvest"
                    disabled={hasPendingExtension}
                    title={hasPendingExtension ? 'An extension request is already pending' : undefined}
                    onClick={() => onOpenAction('extension', rental)}
                  >
                    <CalendarPlus size={14} aria-hidden="true" />
                    <span>{hasPendingExtension ? 'Extension pending' : 'Request extension'}</span>
                  </button>
                )}
                <button
                  type="button"
                  className="rental-btn-primary"
                  onClick={() => onOpenAction('return', rental)}
                >
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span>Confirm return</span>
                </button>
              </>
            )}
          </div>
        </footer>
      </aside>
    </div>
  )
}

export default RentalDetailsDrawer
