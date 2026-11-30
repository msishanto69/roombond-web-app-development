export const DHAKA_TIME_ZONE = 'Asia/Dhaka'

export type DhakaDateValue = string | Date

const dateValue = (value: DhakaDateValue) =>
  typeof value === 'string' ? new Date(`${value.slice(0, 10)}T12:00:00+06:00`) : value

export function formatDhakaDate(
  value: DhakaDateValue,
  options: Intl.DateTimeFormatOptions,
) {
  return new Intl.DateTimeFormat('en-US', {
    ...options,
    timeZone: DHAKA_TIME_ZONE,
  }).format(dateValue(value))
}

export function formatDhakaTime(value: string) {
  return new Intl.DateTimeFormat('en-BD', {
    timeZone: DHAKA_TIME_ZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(`2000-01-01T${value.slice(0, 5)}:00+06:00`))
}

export function formatDhakaDateTime(value: string) {
  return new Intl.DateTimeFormat('en-BD', {
    timeZone: DHAKA_TIME_ZONE,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function getDhakaDate(value: Date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DHAKA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(value)
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}

export function getDhakaTime(value: Date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: DHAKA_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(value)
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '00'
  return `${part('hour')}:${part('minute')}:${part('second')}`
}

export function getDhakaMonth(value: Date = new Date()) {
  return getDhakaDate(value).slice(0, 7)
}
