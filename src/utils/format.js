import { format, formatDistanceToNowStrict, isToday, isYesterday, isThisYear } from 'date-fns'

// Same palette the app has always used, so existing notes keep their colour
export const NOTE_COLORS = [
  { value: '#ffe066', name: 'Sunflower' },
  { value: '#ffc971', name: 'Apricot' },
  { value: '#fab1a0', name: 'Peach' },
  { value: '#ff7675', name: 'Coral' },
  { value: '#55efc4', name: 'Mint' },
  { value: '#5ec8e6', name: 'Sky' }
]

// API dates come as "YYYY-MM-DD HH:MM:SS" in UTC
export const parseDate = (value) =>
{
  if (!value) return null
  if (value instanceof Date) return value
  const iso = value.includes('T') ? value : value.replace(' ', 'T') + 'Z'
  const d = new Date(iso)
  return isNaN(d) ? null : d
}

export const shortDate = (value) =>
{
  const d = parseDate(value)
  if (!d) return ''
  const mins = (Date.now() - d.getTime()) / 60000
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${Math.floor(mins)}m ago`
  if (isToday(d)) return format(d, 'h:mm a')
  if (isYesterday(d)) return 'Yesterday'
  if (isThisYear(d)) return format(d, 'MMM d')
  return format(d, 'MMM d, yyyy')
}

export const longDate = (value) =>
{
  const d = parseDate(value)
  return d ? format(d, "MMM d, yyyy 'at' h:mm a") : ''
}

export const relative = (value) =>
{
  const d = parseDate(value)
  return d ? formatDistanceToNowStrict(d, { addSuffix: true }) : ''
}

export const wordCount = (text = '') =>
{
  const words = text.trim().match(/\S+/g)
  return words ? words.length : 0
}

export const initials = (name = '') =>
{
  const parts = name.replace(/([a-z])([A-Z])/g, '$1 $2').split(/[\s._-]+/).filter(Boolean)
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || '?'
}

export const greeting = () =>
{
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}
