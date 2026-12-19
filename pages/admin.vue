<script setup lang="ts">
import {
  KeyRound,
  Copy,
  Check,
  RefreshCw,
  ShieldCheck,
  Link2,
  Eye,
  EyeOff,
  Lock,
  ArrowLeft,
  AlertCircle,
  Loader2,
  X,
  Search,
  ExternalLink,
  CalendarDays,
  Users,
  MessageCircle,
  Building2,
  Ticket
} from 'lucide-vue-next'
import { formatIndonesianAnnouncementTime } from '~/utils/timezone'

useSeoMeta({
  title: 'Admin Lisensi & Pemulihan | Kabary by Awanbeo',
  robots: 'noindex, nofollow'
})

type AdminTab = 'licenses' | 'schools' | 'events'

const adminSecret = ref('')
const showSecret = ref(false)
const secretError = ref('')
const authenticated = ref(false)

const authLoading = ref(false)
const refreshing = ref(false)
const generating = ref(false)
const resetLoadingId = ref('')

const errorMsg = ref('')
const activeTab = ref<AdminTab>('licenses')

const schools = ref<any[]>([])
const events = ref<any[]>([])
const licenses = ref<any[]>([])

// License generator form
const scope = ref<'PRO_ACCOUNT' | 'ADDON_PRESTIGE' | 'ADDON_WHITELABEL'>('PRO_ACCOUNT')
const note = ref('')
const count = ref(1)
const countError = ref('')
const generatedCodes = ref<string[]>([])

// Clipboard feedback
const copiedKey = ref('')
let copiedTimer: ReturnType<typeof setTimeout> | null = null

// Search & filters
const licenseSearch = ref('')
const licenseStatusFilter = ref<'ALL' | 'AVAILABLE' | 'USED'>('ALL')
const licenseScopeFilter = ref<'ALL' | 'PRO_ACCOUNT' | 'ADDON_PRESTIGE' | 'ADDON_WHITELABEL'>('ALL')

const schoolSearch = ref('')
const schoolPlanFilter = ref<'ALL' | 'PRO' | 'STARTER'>('ALL')

const eventSearch = ref('')
const showDemoEvents = ref(false)

// Reset link modal
const resetDialogRef = ref<HTMLDialogElement | null>(null)
const resetLinkResult = ref<{
  resetUrl: string
  expiresAt: string
  schoolName: string
  schoolEmail: string
} | null>(null)

function parseAddons(raw: string | null) {
  if (!raw) return {}
  try {
    return JSON.parse(raw)
  } catch {
    return {}
  }
}

function scopeLabel(val: string | null) {
  if (val === 'ADDON_PRESTIGE') return 'Add-on Prestige'
  if (val === 'ADDON_WHITELABEL') return 'Add-on White-Label'
  return 'Pro Sekolah'
}

function formatShortDate(iso: string | null | undefined) {
  if (!iso) return '-'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date)
}

function getErrorStatus(err: any): number {
  return Number(err?.statusCode || err?.response?.status || err?.data?.statusCode || 0)
}

// KPI Computeds
const proSchoolsCount = computed(() => schools.value.filter((s) => s.plan === 'PRO').length)
const starterSchoolsCount = computed(() => Math.max(0, schools.value.length - proSchoolsCount.value))
const availableLicensesCount = computed(
  () => licenses.value.filter((l) => Number(l.used_count || 0) < Number(l.max_uses || 1)).length
)
const usedLicensesCount = computed(() => Math.max(0, licenses.value.length - availableLicensesCount.value))
const demoEventsCount = computed(() => events.value.filter((e) => Number(e.is_demo) === 1).length)
const realEventsCount = computed(() => Math.max(0, events.value.length - demoEventsCount.value))
const totalStudentsCount = computed(() =>
  events.value
    .filter((e) => Number(e.is_demo) !== 1)
    .reduce((sum, e) => sum + Number(e.student_count || 0), 0)
)

// Filtered lists
const filteredLicenses = computed(() => {
  const q = licenseSearch.value.trim().toLowerCase()
  return licenses.value.filter((lic) => {
    const isUsed = Number(lic.used_count || 0) >= Number(lic.max_uses || 1)
    if (licenseStatusFilter.value === 'AVAILABLE' && isUsed) return false
    if (licenseStatusFilter.value === 'USED' && !isUsed) return false
    if (licenseScopeFilter.value !== 'ALL' && (lic.scope || 'PRO_ACCOUNT') !== licenseScopeFilter.value) {
      return false
    }
    if (!q) return true
    return (
      String(lic.code || '').toLowerCase().includes(q) ||
      String(lic.note || '').toLowerCase().includes(q) ||
      String(lic.redeemed_school_name || '').toLowerCase().includes(q) ||
      String(lic.redeemed_slug || '').toLowerCase().includes(q)
    )
  })
})

const filteredSchools = computed(() => {
  const q = schoolSearch.value.trim().toLowerCase()
  return schools.value.filter((sch) => {
    if (schoolPlanFilter.value === 'PRO' && sch.plan !== 'PRO') return false
    if (schoolPlanFilter.value === 'STARTER' && sch.plan === 'PRO') return false
    if (!q) return true
    return (
      String(sch.name || '').toLowerCase().includes(q) ||
      String(sch.email || '').toLowerCase().includes(q) ||
      String(sch.pro_receipt_number || '').toLowerCase().includes(q)
    )
  })
})

const filteredEvents = computed(() => {
  const q = eventSearch.value.trim().toLowerCase()
  return events.value.filter((ev) => {
    if (!showDemoEvents.value && Number(ev.is_demo) === 1) return false
    if (!q) return true
    return (
      String(ev.title || '').toLowerCase().includes(q) ||
      String(ev.slug || '').toLowerCase().includes(q) ||
      String(ev.school_name || '').toLowerCase().includes(q) ||
      String(ev.school_email || '').toLowerCase().includes(q)
    )
  })
})

const resetWaMessage = computed(() => {
  if (!resetLinkResult.value) return ''
  const expText = formatIndonesianAnnouncementTime(resetLinkResult.value.expiresAt, 'WIB')
  return [
    `Halo Operator *${resetLinkResult.value.schoolName}*,`,
    '',
    'Berikut tautan sekali pakai untuk mengatur ulang kata sandi akun Kabary Anda:',
    resetLinkResult.value.resetUrl,
    '',
    `Berlaku hingga: ${expText}.`,
    'Mohon segera ganti kata sandi dan jangan bagikan tautan ini ke pihak lain.'
  ].join('\n')
})

async function fetchOverview(isInitialLogin = false) {
  errorMsg.value = ''
  if (isInitialLogin) {
    secretError.value = ''
    if (!adminSecret.value.trim()) {
      secretError.value = 'Kunci akses administrator wajib diisi.'
      return
    }
    authLoading.value = true
  } else {
    refreshing.value = true
  }

  try {
    const res = await $fetch<{ schools: any[]; events: any[]; licenses: any[] }>('/api/admin/overview', {
      headers: { 'x-admin-secret': adminSecret.value }
    })
    schools.value = res.schools || []
    events.value = res.events || []
    licenses.value = res.licenses || []
    authenticated.value = true
  } catch (err: any) {
    const status = getErrorStatus(err)
    if (isInitialLogin || status === 401 || status === 403) {
      authenticated.value = false
      errorMsg.value =
        status === 401 || status === 403
          ? 'Kunci akses tidak sesuai. Periksa kembali dan coba lagi.'
          : err?.data?.statusMessage || 'Gagal terhubung ke server. Silakan coba beberapa saat lagi.'
    } else {
      errorMsg.value = err?.data?.statusMessage || 'Gagal memuat ulang data. Silakan coba lagi.'
    }
  } finally {
    authLoading.value = false
    refreshing.value = false
  }
}

function lockAdminPanel() {
  closeResetDialog()
  authenticated.value = false
  adminSecret.value = ''
  showSecret.value = false
  secretError.value = ''
  errorMsg.value = ''
  schools.value = []
  events.value = []
  licenses.value = []
  generatedCodes.value = []
  resetLinkResult.value = null
  activeTab.value = 'licenses'
}

async function generateLicense() {
  errorMsg.value = ''
  countError.value = ''

  const parsedCount = Number(count.value)
  if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > 20) {
    countError.value = 'Masukkan angka 1 sampai 20.'
    return
  }

  generating.value = true
  try {
    const res = await $fetch<{ codes: string[] }>('/api/admin/licenses', {
      method: 'POST',
      headers: { 'x-admin-secret': adminSecret.value },
      body: {
        scope: scope.value,
        count: parsedCount,
        note: note.value.trim()
      }
    })
    generatedCodes.value = res.codes
    note.value = ''
    count.value = 1
    await fetchOverview(false)
  } catch (err: any) {
    const status = getErrorStatus(err)
    if (status === 401 || status === 403) {
      authenticated.value = false
      errorMsg.value = 'Sesi admin ditolak. Silakan masukkan kembali kunci akses.'
    } else {
      errorMsg.value = err?.data?.statusMessage || 'Gagal membuat kode lisensi.'
    }
  } finally {
    generating.value = false
  }
}

function openResetDialog() {
  if (resetDialogRef.value && !resetDialogRef.value.open) {
    resetDialogRef.value.showModal()
  }
}

function closeResetDialog() {
  if (resetDialogRef.value && resetDialogRef.value.open) {
    resetDialogRef.value.close()
  }
}

function handleDialogBackdropClick(e: MouseEvent) {
  if (e.target === resetDialogRef.value) {
    closeResetDialog()
  }
}

async function createResetLink(schoolId: string) {
  errorMsg.value = ''
  resetLoadingId.value = schoolId
  try {
    const res = await $fetch<{ resetUrl: string; expiresAt: string; schoolName: string; schoolEmail: string }>(
      '/api/admin/reset-link',
      {
        method: 'POST',
        headers: { 'x-admin-secret': adminSecret.value },
        body: { schoolId }
      }
    )
    resetLinkResult.value = res
    await nextTick()
    openResetDialog()
  } catch (err: any) {
    const status = getErrorStatus(err)
    if (status === 401 || status === 403) {
      authenticated.value = false
      errorMsg.value = 'Sesi admin ditolak. Silakan masukkan kembali kunci akses.'
    } else {
      errorMsg.value = err?.data?.statusMessage || 'Gagal membuat tautan reset sandi.'
    }
  } finally {
    resetLoadingId.value = ''
  }
}

async function copyText(val: string, key?: string) {
  try {
    await navigator.clipboard.writeText(val)
    copiedKey.value = key || val
    if (copiedTimer) clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => {
      copiedKey.value = ''
    }, 2000)
  } catch {
    errorMsg.value = 'Tidak dapat menyalin otomatis ke clipboard. Silakan salin secara manual.'
  }
}

onBeforeUnmount(() => {
  if (copiedTimer) clearTimeout(copiedTimer)
})
</script>

<template>
  <!-- Centered Admin Gate (when unauthenticated) -->
  <div
    v-if="!authenticated"
    class="min-h-screen bg-canvas kb-paper-grid flex flex-col items-center justify-center px-4 py-10 text-ink"
  >
    <div class="w-full max-w-md kb-enter">
      <NuxtLink
        to="/"
        class="mb-5 inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-primary transition-colors"
      >
        <ArrowLeft class="h-4 w-4" />
        <span>Kembali ke Beranda</span>
      </NuxtLink>

      <div class="rounded-3xl border border-hairline bg-surface p-6 sm:p-8 shadow-sm">
        <div class="mb-5 flex items-center gap-3">
          <BrandMark :size="38" class="shrink-0" />
          <div>
            <p class="text-[11px] font-bold uppercase tracking-wider text-secondary">Akses Internal Awanbeo</p>
            <h1 class="font-serif text-2xl sm:text-3xl font-medium text-ink">Panel Admin Kabary</h1>
          </div>
        </div>
        <p class="text-sm leading-relaxed text-ink-muted">
          Area khusus pengelola untuk menerbitkan kode lisensi Pro Sekolah dan tautan pemulihan kata sandi operator.
        </p>

        <div
          v-if="errorMsg"
          role="alert"
          aria-live="polite"
          class="mt-4 flex items-start gap-2.5 rounded-xl border border-status-negative-border bg-status-negative-bg px-4 py-3 text-sm text-status-negative"
        >
          <AlertCircle class="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{{ errorMsg }}</span>
        </div>

        <form class="mt-6 space-y-4" novalidate @submit.prevent="fetchOverview(true)">
          <div>
            <label for="admin-secret" class="block text-sm font-semibold text-ink">Kunci Akses Admin</label>
            <div class="relative mt-1.5">
              <input
                id="admin-secret"
                v-model="adminSecret"
                :type="showSecret ? 'text' : 'password'"
                autocomplete="current-password"
                :aria-invalid="!!secretError"
                :aria-describedby="secretError ? 'admin-secret-error' : undefined"
                placeholder="Masukkan kunci akses administrator"
                :class="
                  secretError
                    ? 'border-status-negative focus:border-status-negative focus:ring-status-negative/20'
                    : 'border-hairline focus:border-primary focus:ring-primary/20'
                "
                class="block w-full min-h-[48px] rounded-xl border bg-surface px-3.5 py-2.5 pr-12 text-base text-ink placeholder:text-ink-muted/70 transition focus:outline-none focus:ring-2"
                @input="secretError = ''; errorMsg = ''"
              />
              <button
                type="button"
                :aria-pressed="showSecret"
                :aria-label="showSecret ? 'Sembunyikan kunci akses' : 'Tampilkan kunci akses'"
                class="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted hover:bg-canvas hover:text-ink transition-colors"
                @click="showSecret = !showSecret"
              >
                <EyeOff v-if="showSecret" class="h-5 w-5" />
                <Eye v-else class="h-5 w-5" />
              </button>
            </div>
            <p v-if="secretError" id="admin-secret-error" class="mt-1.5 text-xs font-medium text-status-negative">
              {{ secretError }}
            </p>
          </div>

          <button
            type="submit"
            :disabled="authLoading"
            :aria-busy="authLoading"
            class="kb-btn inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Loader2 v-if="authLoading" class="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{{ authLoading ? 'Memeriksa Akses...' : 'Masuk ke Panel Admin' }}</span>
          </button>
        </form>

        <p class="mt-5 border-t border-hairline pt-4 text-center text-xs text-ink-muted">
          Demi keamanan, kunci akses hanya disimpan di memori dan panel terkunci otomatis saat halaman dimuat ulang.
        </p>
      </div>
    </div>
  </div>

  <!-- Authenticated Admin Dashboard -->
  <div v-else class="min-h-screen bg-canvas text-ink">
    <!-- Sticky Top Header -->
    <header class="sticky top-0 z-30 border-b border-hairline bg-surface/95 backdrop-blur-md">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div class="flex items-center gap-3 min-w-0">
          <BrandMark :size="34" class="shrink-0" />
          <div class="min-w-0">
            <h1 class="font-serif text-lg sm:text-xl font-semibold text-ink leading-tight truncate">
              Panel Admin Kabary
            </h1>
            <p class="text-[11px] sm:text-xs text-ink-muted truncate">
              Lisensi Pro, akun sekolah &amp; tautan pemulihan sandi
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            :disabled="refreshing"
            class="kb-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-primary-soft hover:text-primary disabled:opacity-60 disabled:cursor-not-allowed"
            @click="fetchOverview(false)"
          >
            <RefreshCw :class="refreshing ? 'animate-spin' : ''" class="h-3.5 w-3.5" aria-hidden="true" />
            <span class="hidden sm:inline">{{ refreshing ? 'Memuat...' : 'Muat Ulang' }}</span>
          </button>
          <NuxtLink
            to="/"
            class="kb-btn inline-flex min-h-[38px] items-center rounded-xl border border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-primary-soft"
          >
            Beranda
          </NuxtLink>
          <button
            type="button"
            class="kb-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-status-negative-bg hover:text-status-negative hover:border-status-negative-border"
            @click="lockAdminPanel"
          >
            <Lock class="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kunci</span>
          </button>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <!-- Dismissible Error Banner -->
      <div
        v-if="errorMsg"
        role="alert"
        aria-live="polite"
        class="flex items-start justify-between gap-3 rounded-xl border border-status-negative-border bg-status-negative-bg px-4 py-3 text-sm text-status-negative"
      >
        <div class="flex items-start gap-2.5">
          <AlertCircle class="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{{ errorMsg }}</span>
        </div>
        <button
          type="button"
          aria-label="Tutup pesan error"
          class="rounded-lg p-1 hover:bg-status-negative/10 transition-colors"
          @click="errorMsg = ''"
        >
          <X class="h-4 w-4" />
        </button>
      </div>

      <!-- KPI Strip -->
      <section aria-label="Ringkasan statistik" class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div class="rounded-2xl border border-hairline bg-surface p-4 sm:p-5 shadow-sm">
          <div class="flex items-center justify-between text-ink-muted">
            <span class="text-xs font-semibold">Akun Sekolah</span>
            <Building2 class="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p class="mt-2 font-mono text-2xl sm:text-3xl font-bold text-ink tabular-nums">
            {{ schools.length }}
          </p>
          <p class="mt-1 text-[11px] text-ink-muted">
            <span class="font-semibold text-primary">{{ proSchoolsCount }} Pro</span> · {{ starterSchoolsCount }} Starter
          </p>
        </div>

        <div class="rounded-2xl border border-hairline bg-surface p-4 sm:p-5 shadow-sm">
          <div class="flex items-center justify-between text-ink-muted">
            <span class="text-xs font-semibold">Lisensi Tersedia</span>
            <Ticket class="h-4 w-4 text-status-positive" aria-hidden="true" />
          </div>
          <p class="mt-2 font-mono text-2xl sm:text-3xl font-bold text-ink tabular-nums">
            {{ availableLicensesCount }}
          </p>
          <p class="mt-1 text-[11px] text-ink-muted">
            dari {{ licenses.length }} kode · {{ usedLicensesCount }} terpakai
          </p>
        </div>

        <div class="rounded-2xl border border-hairline bg-surface p-4 sm:p-5 shadow-sm">
          <div class="flex items-center justify-between text-ink-muted">
            <span class="text-xs font-semibold">Event Aktif</span>
            <CalendarDays class="h-4 w-4 text-secondary" aria-hidden="true" />
          </div>
          <p class="mt-2 font-mono text-2xl sm:text-3xl font-bold text-ink tabular-nums">
            {{ realEventsCount }}
          </p>
          <p class="mt-1 text-[11px] text-ink-muted">
            {{ demoEventsCount }} event demo terpisah
          </p>
        </div>

        <div class="rounded-2xl border border-hairline bg-surface p-4 sm:p-5 shadow-sm">
          <div class="flex items-center justify-between text-ink-muted">
            <span class="text-xs font-semibold">Total Peserta</span>
            <Users class="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <p class="mt-2 font-mono text-2xl sm:text-3xl font-bold text-ink tabular-nums">
            {{ totalStudentsCount.toLocaleString('id-ID') }}
          </p>
          <p class="mt-1 text-[11px] text-ink-muted">
            Di luar data demo
          </p>
        </div>
      </section>

      <!-- Tabs Navigation -->
      <div
        role="tablist"
        aria-label="Navigasi panel admin"
        class="flex flex-wrap items-center gap-2 border-b border-hairline pb-3"
      >
        <button
          id="tab-licenses"
          type="button"
          role="tab"
          :aria-selected="activeTab === 'licenses'"
          aria-controls="panel-licenses"
          :class="
            activeTab === 'licenses'
              ? 'bg-primary text-white border-primary shadow-sm'
              : 'bg-surface text-ink-muted border-hairline hover:text-ink hover:border-primary/40'
          "
          class="kb-btn inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-xs sm:text-sm font-semibold"
          @click="activeTab = 'licenses'"
        >
          <KeyRound class="h-4 w-4" aria-hidden="true" />
          <span>Kode Lisensi</span>
          <span
            :class="activeTab === 'licenses' ? 'bg-white/20 text-white' : 'bg-canvas text-ink-muted'"
            class="rounded-full px-2 py-0.5 font-mono text-[11px] tabular-nums"
          >
            {{ licenses.length }}
          </span>
        </button>

        <button
          id="tab-schools"
          type="button"
          role="tab"
          :aria-selected="activeTab === 'schools'"
          aria-controls="panel-schools"
          :class="
            activeTab === 'schools'
              ? 'bg-primary text-white border-primary shadow-sm'
              : 'bg-surface text-ink-muted border-hairline hover:text-ink hover:border-primary/40'
          "
          class="kb-btn inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-xs sm:text-sm font-semibold"
          @click="activeTab = 'schools'"
        >
          <ShieldCheck class="h-4 w-4" aria-hidden="true" />
          <span>Akun Sekolah</span>
          <span
            :class="activeTab === 'schools' ? 'bg-white/20 text-white' : 'bg-canvas text-ink-muted'"
            class="rounded-full px-2 py-0.5 font-mono text-[11px] tabular-nums"
          >
            {{ schools.length }}
          </span>
        </button>

        <button
          id="tab-events"
          type="button"
          role="tab"
          :aria-selected="activeTab === 'events'"
          aria-controls="panel-events"
          :class="
            activeTab === 'events'
              ? 'bg-primary text-white border-primary shadow-sm'
              : 'bg-surface text-ink-muted border-hairline hover:text-ink hover:border-primary/40'
          "
          class="kb-btn inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-xs sm:text-sm font-semibold"
          @click="activeTab = 'events'"
        >
          <CalendarDays class="h-4 w-4" aria-hidden="true" />
          <span>Event Terdaftar</span>
          <span
            :class="activeTab === 'events' ? 'bg-white/20 text-white' : 'bg-canvas text-ink-muted'"
            class="rounded-full px-2 py-0.5 font-mono text-[11px] tabular-nums"
          >
            {{ realEventsCount }}
          </span>
        </button>
      </div>

      <!-- Tab Panel 1: Licenses -->
      <section
        v-show="activeTab === 'licenses'"
        id="panel-licenses"
        role="tabpanel"
        aria-labelledby="tab-licenses"
        class="space-y-6"
      >
        <!-- Generator Card -->
        <div class="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 shadow-sm">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h2 class="flex items-center gap-2 text-base sm:text-lg font-bold text-ink">
                <KeyRound class="h-5 w-5 text-primary" aria-hidden="true" />
                <span>Buat Kode Lisensi Baru</span>
              </h2>
              <p class="mt-0.5 text-xs text-ink-muted">
                Terbitkan 1–20 kode aktivasi sekali pakai untuk dikirim ke operator sekolah.
              </p>
            </div>
          </div>

          <form class="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-12" novalidate @submit.prevent="generateLicense">
            <div class="lg:col-span-3">
              <label for="lic-scope" class="block text-xs font-semibold text-ink">Jenis Lisensi</label>
              <select
                id="lic-scope"
                v-model="scope"
                class="mt-1.5 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink transition focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              >
                <option value="PRO_ACCOUNT">Pro Sekolah (Rp 299K Permanen)</option>
                <option value="ADDON_PRESTIGE">Add-on Prestige</option>
                <option value="ADDON_WHITELABEL">Add-on White-Label</option>
              </select>
            </div>

            <div class="lg:col-span-4">
              <label for="lic-note" class="block text-xs font-semibold text-ink">Catatan Sekolah / Pembayaran</label>
              <input
                id="lic-note"
                v-model="note"
                type="text"
                placeholder="Contoh: SDN 206 Simpang Nibung - QRIS"
                class="mt-1.5 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted/70 transition focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </div>

            <div class="lg:col-span-2">
              <label for="lic-count" class="block text-xs font-semibold text-ink">Jumlah (1–20)</label>
              <input
                id="lic-count"
                v-model.number="count"
                type="number"
                min="1"
                max="20"
                :aria-invalid="!!countError"
                :class="
                  countError
                    ? 'border-status-negative focus:border-status-negative focus:ring-status-negative/20'
                    : 'border-hairline focus:border-primary focus:ring-primary/20'
                "
                class="mt-1.5 block w-full min-h-[46px] rounded-xl border bg-surface px-3.5 font-mono text-sm text-ink tabular-nums transition focus:outline-none focus:ring-2"
                @input="countError = ''"
              />
              <p v-if="countError" class="mt-1 text-[11px] font-medium text-status-negative">
                {{ countError }}
              </p>
            </div>

            <div class="flex items-end lg:col-span-3">
              <button
                type="submit"
                :disabled="generating"
                :aria-busy="generating"
                class="kb-btn inline-flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Loader2 v-if="generating" class="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{{ generating ? 'Menerbitkan...' : 'Terbitkan Kode' }}</span>
              </button>
            </div>
          </form>

          <!-- Generated Codes Result -->
          <div
            v-if="generatedCodes.length"
            class="mt-5 rounded-xl border border-status-positive-border bg-status-positive-bg p-4"
          >
            <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
              <p class="text-xs font-bold text-status-positive">
                {{ generatedCodes.length }} Kode Siap Kirim ke Operator Sekolah:
              </p>
              <div class="flex items-center gap-2">
                <button
                  v-if="generatedCodes.length > 1"
                  type="button"
                  class="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-status-positive-border bg-surface px-2.5 py-1 text-xs font-semibold text-status-positive hover:bg-status-positive hover:text-white transition"
                  @click="copyText(generatedCodes.join('\n'), 'all-generated')"
                >
                  <Check v-if="copiedKey === 'all-generated'" class="h-3.5 w-3.5" />
                  <Copy v-else class="h-3.5 w-3.5" />
                  <span>{{ copiedKey === 'all-generated' ? 'Semua Tersalin' : 'Salin Semua' }}</span>
                </button>
                <button
                  type="button"
                  aria-label="Tutup daftar kode baru"
                  class="flex h-8 w-8 items-center justify-center rounded-lg text-status-positive hover:bg-status-positive/10 transition"
                  @click="generatedCodes = []"
                >
                  <X class="h-4 w-4" />
                </button>
              </div>
            </div>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="c in generatedCodes"
                :key="c"
                type="button"
                class="inline-flex items-center gap-2 rounded-lg border border-status-positive-border bg-surface px-3 py-1.5 font-mono text-sm font-bold text-ink hover:border-status-positive transition"
                @click="copyText(c, `gen-${c}`)"
              >
                <span>{{ c }}</span>
                <Check v-if="copiedKey === `gen-${c}`" class="h-4 w-4 text-status-positive" />
                <Copy v-else class="h-4 w-4 text-ink-muted" />
              </button>
            </div>
          </div>
        </div>

        <!-- License History -->
        <div class="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 shadow-sm">
          <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between mb-5">
            <h2 class="text-base sm:text-lg font-bold text-ink">
              Riwayat Kode Lisensi
              <span class="ml-1 font-mono text-sm font-normal text-ink-muted">({{ filteredLicenses.length }})</span>
            </h2>

            <div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <div class="relative">
                <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
                <input
                  v-model="licenseSearch"
                  type="search"
                  placeholder="Cari kode / catatan / sekolah..."
                  class="block w-full sm:w-56 min-h-[38px] rounded-xl border border-hairline bg-canvas pl-9 pr-3 text-xs text-ink placeholder:text-ink-muted/70 focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </div>

              <select
                v-model="licenseScopeFilter"
                aria-label="Filter jenis lisensi"
                class="min-h-[38px] rounded-xl border border-hairline bg-canvas px-3 text-xs font-medium text-ink focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/20 focus:outline-none"
              >
                <option value="ALL">Semua Jenis</option>
                <option value="PRO_ACCOUNT">Pro Sekolah</option>
                <option value="ADDON_PRESTIGE">Add-on Prestige</option>
                <option value="ADDON_WHITELABEL">Add-on White-Label</option>
              </select>

              <div class="inline-flex rounded-xl border border-hairline bg-canvas p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  :class="licenseStatusFilter === 'ALL' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'"
                  class="rounded-lg px-2.5 py-1.5 transition"
                  @click="licenseStatusFilter = 'ALL'"
                >
                  Semua
                </button>
                <button
                  type="button"
                  :class="licenseStatusFilter === 'AVAILABLE' ? 'bg-surface text-status-positive shadow-sm' : 'text-ink-muted hover:text-ink'"
                  class="rounded-lg px-2.5 py-1.5 transition"
                  @click="licenseStatusFilter = 'AVAILABLE'"
                >
                  Tersedia
                </button>
                <button
                  type="button"
                  :class="licenseStatusFilter === 'USED' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'"
                  class="rounded-lg px-2.5 py-1.5 transition"
                  @click="licenseStatusFilter = 'USED'"
                >
                  Terpakai
                </button>
              </div>
            </div>
          </div>

          <div v-if="filteredLicenses.length" tabindex="0" role="region" aria-label="Tabel riwayat kode lisensi" class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="border-b border-hairline text-ink-muted">
                <tr>
                  <th class="py-2.5 pr-4 font-semibold">Kode</th>
                  <th class="py-2.5 pr-4 font-semibold">Jenis Lisensi</th>
                  <th class="py-2.5 pr-4 font-semibold">Catatan</th>
                  <th class="py-2.5 pr-4 font-semibold">Status</th>
                  <th class="py-2.5 pr-4 font-semibold">Dibuat</th>
                  <th class="py-2.5 font-semibold">Teraktivasi Oleh</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-hairline">
                <tr v-for="lic in filteredLicenses" :key="lic.code" class="hover:bg-canvas/60 transition-colors">
                  <td class="py-3 pr-4 font-mono font-bold whitespace-nowrap">
                    <button
                      type="button"
                      class="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 -mx-1.5 hover:bg-primary-soft hover:text-primary transition"
                      :title="`Salin ${lic.code}`"
                      @click="copyText(lic.code, `row-${lic.code}`)"
                    >
                      <span>{{ lic.code }}</span>
                      <Check v-if="copiedKey === `row-${lic.code}`" class="h-3.5 w-3.5 text-status-positive" />
                      <Copy v-else class="h-3.5 w-3.5 text-ink-muted" />
                      <span v-if="copiedKey === `row-${lic.code}`" class="font-sans text-[11px] font-semibold text-status-positive">
                        Tersalin
                      </span>
                    </button>
                  </td>
                  <td class="py-3 pr-4 whitespace-nowrap">
                    <span class="rounded-full bg-canvas border border-hairline px-2.5 py-0.5 font-semibold text-ink">
                      {{ scopeLabel(lic.scope) }}
                    </span>
                  </td>
                  <td class="py-3 pr-4 text-ink-muted max-w-[220px] truncate" :title="lic.note || ''">
                    {{ lic.note || '-' }}
                  </td>
                  <td class="py-3 pr-4 whitespace-nowrap">
                    <span
                      :class="
                        lic.used_count >= lic.max_uses
                          ? 'bg-canvas text-ink-muted border border-hairline'
                          : 'bg-status-positive-bg text-status-positive border border-status-positive-border'
                      "
                      class="rounded-full px-2.5 py-0.5 font-semibold tabular-nums"
                    >
                      {{ lic.used_count >= lic.max_uses ? 'Terpakai' : 'Tersedia' }} ({{ lic.used_count }}/{{ lic.max_uses }})
                    </span>
                  </td>
                  <td class="py-3 pr-4 text-ink-muted whitespace-nowrap">
                    {{ formatShortDate(lic.created_at) }}
                  </td>
                  <td class="py-3 text-ink-muted">
                    {{ lic.redeemed_school_name || lic.redeemed_slug || '-' }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-else class="rounded-xl border border-dashed border-hairline bg-canvas/50 px-4 py-10 text-center">
            <p class="text-sm font-semibold text-ink">Tidak ada kode lisensi yang cocok</p>
            <p class="mt-1 text-xs text-ink-muted">
              Coba ubah kata kunci pencarian/filter, atau terbitkan kode baru di form di atas.
            </p>
          </div>
        </div>
      </section>

      <!-- Tab Panel 2: Schools & Reset Password -->
      <section
        v-show="activeTab === 'schools'"
        id="panel-schools"
        role="tabpanel"
        aria-labelledby="tab-schools"
        class="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 shadow-sm"
      >
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
          <div>
            <h2 class="flex items-center gap-2 text-base sm:text-lg font-bold text-ink">
              <ShieldCheck class="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Akun Sekolah &amp; Reset Sandi Manual</span>
              <span class="font-mono text-sm font-normal text-ink-muted">({{ filteredSchools.length }})</span>
            </h2>
            <p class="mt-0.5 text-xs text-ink-muted">
              Buat tautan reset sekali pakai (berlaku 30 menit) jika operator lupa kata sandi.
            </p>
          </div>

          <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div class="relative">
              <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
              <input
                v-model="schoolSearch"
                type="search"
                placeholder="Cari nama / email / no. kuitansi..."
                class="block w-full sm:w-60 min-h-[38px] rounded-xl border border-hairline bg-canvas pl-9 pr-3 text-xs text-ink placeholder:text-ink-muted/70 focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </div>

            <div class="inline-flex rounded-xl border border-hairline bg-canvas p-0.5 text-xs font-semibold">
              <button
                type="button"
                :class="schoolPlanFilter === 'ALL' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'"
                class="rounded-lg px-2.5 py-1.5 transition"
                @click="schoolPlanFilter = 'ALL'"
              >
                Semua
              </button>
              <button
                type="button"
                :class="schoolPlanFilter === 'PRO' ? 'bg-surface text-primary shadow-sm' : 'text-ink-muted hover:text-ink'"
                class="rounded-lg px-2.5 py-1.5 transition"
                @click="schoolPlanFilter = 'PRO'"
              >
                Pro
              </button>
              <button
                type="button"
                :class="schoolPlanFilter === 'STARTER' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'"
                class="rounded-lg px-2.5 py-1.5 transition"
                @click="schoolPlanFilter = 'STARTER'"
              >
                Starter
              </button>
            </div>
          </div>
        </div>

        <div v-if="filteredSchools.length" tabindex="0" role="region" aria-label="Tabel akun sekolah terdaftar" class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead class="border-b border-hairline text-ink-muted">
              <tr>
                <th class="py-2.5 pr-4 font-semibold">Instansi</th>
                <th class="py-2.5 pr-4 font-semibold">Paket &amp; Add-on</th>
                <th class="py-2.5 pr-4 font-semibold">Event</th>
                <th class="py-2.5 pr-4 font-semibold">Terdaftar</th>
                <th class="py-2.5 font-semibold text-right">Pemulihan Sandi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-hairline">
              <tr v-for="sch in filteredSchools" :key="sch.id" class="hover:bg-canvas/60 transition-colors">
                <td class="py-3 pr-4">
                  <p class="font-bold text-ink">{{ sch.name }}</p>
                  <p class="text-ink-muted">
                    {{ sch.email }} · {{ sch.org_type || 'SEKOLAH' }} ({{ sch.jenjang }})
                  </p>
                  <p v-if="sch.pro_receipt_number" class="mt-0.5 font-mono text-[11px] text-secondary">
                    Kuitansi: {{ sch.pro_receipt_number }}
                  </p>
                </td>
                <td class="py-3 pr-4">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span
                      :class="
                        sch.plan === 'PRO'
                          ? 'bg-primary text-white'
                          : 'bg-canvas text-ink-muted border border-hairline'
                      "
                      class="rounded-full px-2.5 py-0.5 font-bold whitespace-nowrap"
                    >
                      {{ sch.plan === 'PRO' ? 'PRO SEKOLAH' : 'STARTER' }}
                    </span>
                    <span
                      v-if="parseAddons(sch.addons_json).prestige"
                      class="rounded-full border border-status-pending-border bg-accent-soft px-2 py-0.5 font-semibold text-amber-800 whitespace-nowrap"
                    >
                      Prestige
                    </span>
                    <span
                      v-if="parseAddons(sch.addons_json).whitelabel"
                      class="rounded-full bg-primary-soft px-2 py-0.5 font-semibold text-primary whitespace-nowrap"
                    >
                      White-Label
                    </span>
                  </div>
                </td>
                <td class="py-3 pr-4 font-mono tabular-nums text-ink">{{ sch.event_count || 0 }}</td>
                <td class="py-3 pr-4 text-ink-muted whitespace-nowrap">{{ formatShortDate(sch.created_at) }}</td>
                <td class="py-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    :disabled="resetLoadingId === sch.id"
                    class="kb-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 py-1.5 font-semibold text-primary hover:bg-primary-soft hover:border-primary/40 disabled:opacity-60 disabled:cursor-not-allowed"
                    @click="createResetLink(sch.id)"
                  >
                    <Loader2 v-if="resetLoadingId === sch.id" class="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <Link2 v-else class="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{{ resetLoadingId === sch.id ? 'Membuat...' : 'Reset Sandi' }}</span>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-else class="rounded-xl border border-dashed border-hairline bg-canvas/50 px-4 py-10 text-center">
          <p class="text-sm font-semibold text-ink">Tidak ada akun sekolah yang cocok</p>
          <p class="mt-1 text-xs text-ink-muted">Coba ubah kata kunci pencarian atau filter paket.</p>
        </div>
      </section>

      <!-- Tab Panel 3: Events -->
      <section
        v-show="activeTab === 'events'"
        id="panel-events"
        role="tabpanel"
        aria-labelledby="tab-events"
        class="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 shadow-sm"
      >
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
          <div>
            <h2 class="flex items-center gap-2 text-base sm:text-lg font-bold text-ink">
              <CalendarDays class="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Event Terdaftar</span>
              <span class="font-mono text-sm font-normal text-ink-muted">({{ filteredEvents.length }})</span>
            </h2>
            <p class="mt-0.5 text-xs text-ink-muted">
              Event demo disembunyikan secara default agar daftar sekolah asli lebih fokus.
            </p>
          </div>

          <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div class="relative">
              <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
              <input
                v-model="eventSearch"
                type="search"
                placeholder="Cari event / slug / sekolah..."
                class="block w-full sm:w-56 min-h-[38px] rounded-xl border border-hairline bg-canvas pl-9 pr-3 text-xs text-ink placeholder:text-ink-muted/70 focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </div>

            <label class="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-xl border border-hairline bg-canvas px-3 text-xs font-medium text-ink select-none">
              <input
                v-model="showDemoEvents"
                type="checkbox"
                class="h-4 w-4 rounded border-hairline text-primary focus:ring-primary/20"
              />
              <span>Tampilkan demo ({{ demoEventsCount }})</span>
            </label>
          </div>
        </div>

        <div v-if="filteredEvents.length" tabindex="0" role="region" aria-label="Tabel event sekolah" class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead class="border-b border-hairline text-ink-muted">
              <tr>
                <th class="py-2.5 pr-4 font-semibold">Sekolah</th>
                <th class="py-2.5 pr-4 font-semibold">Event &amp; Portal</th>
                <th class="py-2.5 pr-4 font-semibold">Paket</th>
                <th class="py-2.5 pr-4 font-semibold">Peserta</th>
                <th class="py-2.5 font-semibold">Dibuat</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-hairline">
              <tr v-for="ev in filteredEvents" :key="ev.id" class="hover:bg-canvas/60 transition-colors">
                <td class="py-3 pr-4">
                  <p class="font-bold text-ink">{{ ev.school_name }}</p>
                  <p class="text-ink-muted">{{ ev.school_email }}</p>
                </td>
                <td class="py-3 pr-4">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <p class="font-semibold text-ink">{{ ev.title }}</p>
                    <span
                      v-if="Number(ev.is_demo) === 1"
                      class="rounded-full border border-status-pending-border bg-accent-soft px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800"
                    >
                      Demo
                    </span>
                  </div>
                  <NuxtLink
                    :to="`/s/${ev.slug}`"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mt-0.5 inline-flex items-center gap-1 font-mono text-secondary hover:text-primary hover:underline"
                  >
                    <span>/s/{{ ev.slug }}</span>
                    <ExternalLink class="h-3 w-3" aria-hidden="true" />
                  </NuxtLink>
                </td>
                <td class="py-3 pr-4 whitespace-nowrap">
                  <span
                    :class="
                      ev.school_plan === 'PRO' || ev.plan === 'PRO'
                        ? 'bg-primary text-white'
                        : 'bg-canvas border border-hairline text-ink-muted'
                    "
                    class="rounded-full px-2.5 py-0.5 font-bold"
                  >
                    {{ ev.school_plan === 'PRO' || ev.plan === 'PRO' ? 'PRO' : 'STARTER' }}
                  </span>
                </td>
                <td class="py-3 pr-4 font-mono tabular-nums text-ink">
                  {{ Number(ev.student_count || 0).toLocaleString('id-ID') }}
                </td>
                <td class="py-3 text-ink-muted whitespace-nowrap">
                  {{ formatShortDate(ev.created_at) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-else class="rounded-xl border border-dashed border-hairline bg-canvas/50 px-4 py-10 text-center">
          <p class="text-sm font-semibold text-ink">Belum ada event yang cocok</p>
          <p class="mt-1 text-xs text-ink-muted">
            Coba aktifkan <strong>Tampilkan demo</strong> atau ubah kata kunci pencarian.
          </p>
        </div>
      </section>
    </main>

    <!-- Native Modal Dialog for One-Time Reset Link -->
    <dialog
      ref="resetDialogRef"
      aria-labelledby="reset-dialog-title"
      class="w-full max-w-lg rounded-3xl border border-hairline bg-surface p-0 text-ink shadow-xl"
      @click="handleDialogBackdropClick"
    >
      <div v-if="resetLinkResult" class="p-6 sm:p-7">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              Tautan Sekali Pakai · Berlaku 30 Menit
            </p>
            <h3 id="reset-dialog-title" class="mt-1 font-serif text-2xl font-medium text-ink">
              Reset Sandi Siap Dikirim
            </h3>
          </div>
          <button
            type="button"
            aria-label="Tutup modal tautan reset"
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-ink-muted hover:bg-canvas hover:text-ink transition-colors"
            @click="closeResetDialog"
          >
            <X class="h-5 w-5" />
          </button>
        </div>

        <div class="mt-4 rounded-xl border border-hairline bg-canvas px-4 py-3 text-xs">
          <p class="font-bold text-ink">{{ resetLinkResult.schoolName }}</p>
          <p class="text-ink-muted">{{ resetLinkResult.schoolEmail }}</p>
          <p class="mt-1.5 text-ink-muted">
            Berlaku hingga:
            <span class="font-semibold text-ink">
              {{ formatIndonesianAnnouncementTime(resetLinkResult.expiresAt, 'WIB') }}
            </span>
          </p>
        </div>

        <div class="mt-4">
          <label for="reset-url-box" class="block text-xs font-semibold text-ink mb-1.5">Tautan Reset Kata Sandi</label>
          <input
            id="reset-url-box"
            :value="resetLinkResult.resetUrl"
            type="text"
            readonly
            class="block w-full min-h-[44px] rounded-xl border border-hairline bg-canvas px-3 font-mono text-xs text-ink focus:border-primary focus:outline-none"
            @focus="($event.target as HTMLInputElement).select()"
          />
        </div>

        <div class="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            class="kb-btn inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-primary-hover"
            @click="copyText(resetLinkResult.resetUrl, 'reset-url')"
          >
            <Check v-if="copiedKey === 'reset-url'" class="h-4 w-4" />
            <Copy v-else class="h-4 w-4" />
            <span>{{ copiedKey === 'reset-url' ? 'Tautan Tersalin' : 'Salin Tautan Reset' }}</span>
          </button>

          <button
            type="button"
            class="kb-btn inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-hairline bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:bg-primary-soft hover:border-primary/40"
            @click="copyText(resetWaMessage, 'reset-wa')"
          >
            <Check v-if="copiedKey === 'reset-wa'" class="h-4 w-4 text-status-positive" />
            <MessageCircle v-else class="h-4 w-4 text-secondary" />
            <span>{{ copiedKey === 'reset-wa' ? 'Pesan WA Tersalin' : 'Salin Pesan WA' }}</span>
          </button>
        </div>
      </div>
    </dialog>
  </div>
</template>
