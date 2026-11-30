'use client'

import { useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { formatDhakaDate, getDhakaDate } from '@/lib/dhaka-time'

type DatePickerProps = {
  id: string
  value: string
  min: string
  onChange: (value: string) => void
}

const parseDate = (value: string) => {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day, 6))
}

const toDateValue = (date: Date) => getDhakaDate(date)

export function DatePicker({ id, value, min, onChange }: DatePickerProps) {
  const [open, setOpen] = useState(false)
  const [openAbove, setOpenAbove] = useState(false)
  const [visibleMonth, setVisibleMonth] = useState(() => parseDate(value))
  const minDate = parseDate(min)
  const year = visibleMonth.getUTCFullYear()
  const month = visibleMonth.getUTCMonth()
  const firstDay = new Date(Date.UTC(year, month, 1, 6))
  const monthStartOffset = (firstDay.getUTCDay() + 6) % 7
  const days = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(Date.UTC(year, month, index - monthStartOffset + 1, 6))
    return { date, value: toDateValue(date), inMonth: date.getUTCMonth() === month }
  })

  const shiftMonth = (amount: number) => {
    setVisibleMonth(new Date(Date.UTC(year, month + amount, 1, 6)))
  }

  return (
    <div className="date-picker-control">
      <input
        id={id}
        type="date"
        value={value}
        min={min}
        onChange={(event) => onChange(event.target.value)}
      />
      <button
        type="button"
        className="date-picker-button"
        aria-label="Open calendar"
        aria-expanded={open}
        aria-controls={`${id}-calendar`}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          const field = event.currentTarget.closest('.date-picker-control')
          const fieldBounds = field?.getBoundingClientRect()
          setOpenAbove(Boolean(fieldBounds && fieldBounds.bottom + 250 > window.innerHeight && fieldBounds.top > 250))
          setVisibleMonth(parseDate(value))
          setOpen((current) => !current)
        }}
      >
        <CalendarDays size={15} />
      </button>
      {open && (
        <div
          className={`date-calendar-popover${openAbove ? ' opens-above' : ''}`}
          id={`${id}-calendar`}
          role="dialog"
          aria-label="Choose a date"
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpen(false)
          }}
        >
          <div className="date-calendar-heading">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
              disabled={toDateValue(new Date(Date.UTC(year, month, 0, 6))) < min}
            >
              <ChevronLeft size={16} />
            </button>
            <strong>{formatDhakaDate(visibleMonth, { month: 'long', year: 'numeric' })}</strong>
            <button type="button" aria-label="Next month" onClick={() => shiftMonth(1)}>
              <ChevronRight size={16} />
            </button>
          </div>
          <div className="date-calendar-grid" aria-label="Calendar days">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((weekday) => (
              <span className="date-calendar-weekday" key={weekday}>
                {weekday}
              </span>
            ))}
            {days.map(({ date, value: dayValue, inMonth }) => {
              const disabled = dayValue < min
              return (
                <button
                  type="button"
                  key={dayValue}
                  aria-label={formatDhakaDate(date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                  aria-pressed={dayValue === value}
                  className={`date-calendar-day${inMonth ? '' : ' outside-month'}${dayValue === value ? ' selected' : ''}`}
                  disabled={disabled}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    onChange(dayValue)
                    setOpen(false)
                  }}
                >
                  {date.getUTCDate()}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
