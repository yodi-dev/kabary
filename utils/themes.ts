export type PortalThemeKey = 'navy' | 'emerald' | 'maroon' | 'royal'

export interface PortalTheme {
  key: PortalThemeKey
  label: string
  bgPage: string
  badgeBg: string
  badgeText: string
  primaryBtn: string
  primaryText: string
  accentBorder: string
  ringFocus: string
  swatch: string
}

export const PORTAL_THEMES: Record<PortalThemeKey, PortalTheme> = {
  navy: {
    key: 'navy',
    label: 'Navy Awanbeo (Formal)',
    bgPage: 'from-[#F8F4F3] via-white to-[#F0F4F9]',
    badgeBg: 'bg-navy-50',
    badgeText: 'text-navy-700',
    primaryBtn: 'bg-navy-900 hover:bg-navy-800 text-white',
    primaryText: 'text-navy-900',
    accentBorder: 'border-navy-200',
    ringFocus: 'focus:ring-navy-500',
    swatch: '#1B2C45'
  },
  emerald: {
    key: 'emerald',
    label: 'Hijau Madrasah / SD',
    bgPage: 'from-emerald-50/70 via-white to-teal-50/50',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-800',
    primaryBtn: 'bg-emerald-700 hover:bg-emerald-800 text-white',
    primaryText: 'text-emerald-800',
    accentBorder: 'border-emerald-200',
    ringFocus: 'focus:ring-emerald-600',
    swatch: '#047857'
  },
  maroon: {
    key: 'maroon',
    label: 'Merah Marun (SD / Umum)',
    bgPage: 'from-rose-50/60 via-white to-stone-50',
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-900',
    primaryBtn: 'bg-[#6B1D2F] hover:bg-[#521423] text-white',
    primaryText: 'text-[#6B1D2F]',
    accentBorder: 'border-rose-200',
    ringFocus: 'focus:ring-rose-700',
    swatch: '#6B1D2F'
  },
  royal: {
    key: 'royal',
    label: 'Biru SMA / SMK',
    bgPage: 'from-sky-50/70 via-white to-indigo-50/50',
    badgeBg: 'bg-sky-50',
    badgeText: 'text-sky-900',
    primaryBtn: 'bg-sky-700 hover:bg-sky-800 text-white',
    primaryText: 'text-sky-900',
    accentBorder: 'border-sky-200',
    ringFocus: 'focus:ring-sky-600',
    swatch: '#0369A1'
  }
}

export function getPortalTheme(key?: string | null): PortalTheme {
  if (key && key in PORTAL_THEMES) {
    return PORTAL_THEMES[key as PortalThemeKey]
  }
  return PORTAL_THEMES.navy
}
