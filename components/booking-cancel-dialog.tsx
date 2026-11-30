'use client'

import { useEffect, useRef, type KeyboardEvent } from 'react'
import { AlertTriangle } from 'lucide-react'

type BookingCancelDialogProps = {
  open: boolean
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function BookingCancelDialog({ open, busy, onCancel, onConfirm }: BookingCancelDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const keepBookingRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return

    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    keepBookingRef.current?.focus()

    return () => previouslyFocused?.focus()
  }, [open])

  if (!open) return null

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && !busy) {
      event.preventDefault()
      onCancel()
      return
    }

    if (event.key !== 'Tab') return

    const buttons = Array.from(dialogRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])
    if (buttons.length === 0) return

    const firstButton = buttons[0]
    const lastButton = buttons[buttons.length - 1]

    if (event.shiftKey && document.activeElement === firstButton) {
      event.preventDefault()
      lastButton.focus()
    } else if (!event.shiftKey && document.activeElement === lastButton) {
      event.preventDefault()
      firstButton.focus()
    }
  }

  return (
    <div className="booking-cancel-backdrop">
      <div
        ref={dialogRef}
        className="booking-cancel-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="booking-cancel-title"
        aria-describedby="booking-cancel-description"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <span className="booking-cancel-icon" aria-hidden="true"><AlertTriangle size={19} /></span>
        <h2 id="booking-cancel-title">Cancel booking?</h2>
        <p id="booking-cancel-description">Are you sure you want to cancel this booking?</p>
        <div className="booking-cancel-actions">
          <button ref={keepBookingRef} className="booking-cancel-keep" type="button" onClick={onCancel} disabled={busy}>Keep booking</button>
          <button className="booking-cancel-confirm" type="button" onClick={onConfirm} disabled={busy}>{busy ? 'Cancelling…' : 'Confirm cancellation'}</button>
        </div>
      </div>
    </div>
  )
}
