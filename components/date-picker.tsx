'use client'

import { useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'

type DatePickerProps = {
  id: string
  value: string
  min: string
  onChange: (value: string) => void
}

const parseDate = (value: string) => {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

const toDateValue = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function DatePicker({ id, value, min, onChange }: DatePickerProps) {
  const [open, setOpen] = useState(false)
  const [openAbove, setOpenAbove] = useState(false)
  const [visibleMonth, setVisibleMonth] = useState(() => parseDate(value))
  const minDate = parseDate(min)
  const year = visibleMonth.getFullYear()
  const month = visibleMonth.getMonth()
  const firstDay = new Date(year, month, 1, 12)
  const monthStartOffset = (firstDay.getDay() + 6) % 7
  const days = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(year, month, index - monthStartOffset + 1, 12)
    return { date, value: toDateValue(date), inMonth: date.getMonth() === month }
  })

  const shiftMonth = (amount: number) => {
    setVisibleMonth(new Date(year, month + amount, 1, 12))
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
              disabled={toDateValue(new Date(year, month, 0, 12)) < min}
            >
              <ChevronLeft size={16} />
            </button>
            <strong>{visibleMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</strong>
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
                  aria-label={date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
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
                  {date.getDate()}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
