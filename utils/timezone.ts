export type IndonesiaTimezone = 'WIB' | 'WITA' | 'WIT'

const TZ_OFFSETS: Record<IndonesiaTimezone, string> = {
  WIB: '+07:00',
  WITA: '+08:00',
  WIT: '+09:00'
}

const IANA_ZONES: Record<IndonesiaTimezone, string> = {
  WIB: 'Asia/Jakarta',
  WITA: 'Asia/Makassar',
  WIT: 'Asia/Jayapura'
}

export function localDateTimeToUtcIso(localDateTime: string, timezone: IndonesiaTimezone = 'WIB'): string {
  const clean = localDateTime.trim()
  const offset = TZ_OFFSETS[timezone] || '+07:00'
  // Expect YYYY-MM-DDTHH:mm or YYYY-MM-DDTHH:mm:ss
  const withSeconds = clean.length === 16 ? `${clean}:00` : clean
  const parsed = new Date(`${withSeconds}${offset}`)
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toISOString()
  }
  return parsed.toISOString()
}

export function utcIsoToLocalDateTimeInput(utcIso: string, timezone: IndonesiaTimezone = 'WIB'): string {
  const date = new Date(utcIso)
  if (Number.isNaN(date.getTime())) return ''
  const offsetHours = timezone === 'WIT' ? 9 : timezone === 'WITA' ? 8 : 7
  const shifted = new Date(date.getTime() + offsetHours * 60 * 60 * 1000)
  return shifted.toISOString().slice(0, 16)
}

export function formatIndonesianAnnouncementTime(
  utcIso: string,
  timezone: IndonesiaTimezone = 'WIB'
): string {
  const date = new Date(utcIso)
  if (Number.isNaN(date.getTime())) return utcIso

  const iana = IANA_ZONES[timezone] || 'Asia/Jakarta'
  const dateFmt = new Intl.DateTimeFormat('id-ID', {
    timeZone: iana,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date)

  const timeFmt = new Intl.DateTimeFormat('id-ID', {
    timeZone: iana,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
    .format(date)
    .replace(':', '.')

  return `${dateFmt} pukul ${timeFmt} ${timezone}`
}

export function formatIndonesianBirthDate(ymd: string): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd)
  if (!parts) return ymd
  const dt = new Date(Date.UTC(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3])))
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(dt)
}
