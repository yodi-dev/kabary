export type PortalThemeKey = 'teal' | 'navy' | 'madrasah' | 'maroon' | 'royal'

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
  teal: {
    key: 'teal',
    label: 'Teal Kabary (Default)',
    bgPage: 'from-[#F7F5F0] via-white to-[#EDF5F6]',
    badgeBg: 'bg-[#EDF5F6]',
    badgeText: 'text-[#0F4C5C]',
    primaryBtn: 'bg-[#0F4C5C] hover:bg-[#0B3A47] text-white',
    primaryText: 'text-[#0F4C5C]',
    accentBorder: 'border-[#0F4C5C]/25',
    ringFocus: 'focus:ring-[#0F4C5C]',
    swatch: '#0F4C5C'
  },
  navy: {
    key: 'navy',
    label: 'Navy Kedinasan',
    bgPage: 'from-[#F8F4F3] via-white to-[#F0F4F9]',
    badgeBg: 'bg-navy-50',
    badgeText: 'text-navy-800',
    primaryBtn: 'bg-[#1B2C45] hover:bg-[#132033] text-white',
    primaryText: 'text-[#1B2C45]',
    accentBorder: 'border-navy-200',
    ringFocus: 'focus:ring-[#1B2C45]',
    swatch: '#1B2C45'
  },
  madrasah: {
    key: 'madrasah',
    label: 'Hijau Madrasah',
    bgPage: 'from-[#FAF8F4] via-white to-[#ECFDF5]',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-[#143D30]',
    primaryBtn: 'bg-[#143D30] hover:bg-[#0E2B22] text-white',
    primaryText: 'text-[#143D30]',
    accentBorder: 'border-emerald-200',
    ringFocus: 'focus:ring-[#143D30]',
    swatch: '#143D30'
  },
  maroon: {
    key: 'maroon',
    label: 'Marun Tut Wuri',
    bgPage: 'from-[#FAF8F6] via-white to-[#FFF1F2]',
    badgeBg: 'bg-rose-50',
    badgeText: 'text-[#7F1D1D]',
    primaryBtn: 'bg-[#7F1D1D] hover:bg-[#641616] text-white',
    primaryText: 'text-[#7F1D1D]',
    accentBorder: 'border-rose-200',
    ringFocus: 'focus:ring-[#7F1D1D]',
    swatch: '#7F1D1D'
  },
  royal: {
    key: 'royal',
    label: 'Biru Akademik',
    bgPage: 'from-[#F8FAFC] via-white to-[#EFF6FF]',
    badgeBg: 'bg-blue-50',
    badgeText: 'text-[#1E40AF]',
    primaryBtn: 'bg-[#1E40AF] hover:bg-[#17328A] text-white',
    primaryText: 'text-[#1E40AF]',
    accentBorder: 'border-blue-200',
    ringFocus: 'focus:ring-[#1E40AF]',
    swatch: '#1E40AF'
  }
}

export function normalizeThemeKey(key?: string | null): PortalThemeKey {
  if (key === 'emerald') return 'madrasah'
  if (key && key in PORTAL_THEMES) {
    return key as PortalThemeKey
  }
  return 'teal'
}

export function getPortalTheme(key?: string | null): PortalTheme {
  return PORTAL_THEMES[normalizeThemeKey(key)]
}
