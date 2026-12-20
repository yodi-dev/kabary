<script setup lang="ts">
import {
  Plus,
  ExternalLink,
  Copy,
  Check,
  Users,
  Calendar,
  Settings,
  KeyRound,
  X,
  Search,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Loader2
} from 'lucide-vue-next'
import { formatIndonesianAnnouncementTime, type IndonesiaTimezone } from '~/utils/timezone'
import { EVENT_PRESETS, type EventTypeKey } from '~/utils/eventPresets'

useSeoMeta({
  title: 'Dashboard Operator Sekolah | Kabary by Awanbeo',
  robots: 'noindex, nofollow'
})

const route = useRoute()
const router = useRouter()
const showWelcomeBanner = ref(route.query.welcome === '1')

const { data: meData, refresh: refreshMe } = await useFetch('/api/auth/me')
if (!meData.value?.school) {
  await navigateTo('/login')
}

const { data: eventsData, refresh: refreshEvents } = await useFetch('/api/dashboard/events')

const school = computed(() => meData.value?.school as any)
const events = computed(() => (eventsData.value?.events || []) as any[])
const { setCachedEventsCount } = useActiveEventTab()
watch(
  () => events.value.length,
  (count) => setCachedEventsCount(count),
  { immediate: true }
)
const quota = computed(() => (eventsData.value?.quota || {
  plan: school.value?.plan || 'FREE',
  addons: school.value?.addons || {},
  activeCount: events.value.filter((e) => e.status !== 'ARCHIVED').length,
  maxActive: (school.value?.plan || 'FREE') === 'PRO' ? null : 1,
  maxStudentsPerEvent: (school.value?.plan || 'FREE') === 'PRO' ? null : 50
}))

const isPro = computed(() => quota.value.plan === 'PRO')
const isStarterQuotaFull = computed(
  () => !isPro.value && quota.value.maxActive !== null && quota.value.activeCount >= quota.value.maxActive
)
const isSchoolProfileComplete = computed(() =>
  Boolean(school.value?.kop_header_1 && school.value?.principal_name && school.value?.signature_url)
)

type DashboardTabKey = 'events' | 'school'
const initialTab = route.query.tab === 'school' ? 'school' : 'events'
const activeTab = ref<DashboardTabKey>(initialTab)

function selectTab(tab: DashboardTabKey) {
  activeTab.value = tab
  router.replace({ query: { ...route.query, tab } })
}

watch(
  () => route.query.tab,
  (tab) => {
    activeTab.value = tab === 'school' ? 'school' : 'events'
  }
)

const eventSearch = ref('')
const eventStatusFilter = ref<'ALL' | 'PUBLISHED' | 'DRAFT' | 'ARCHIVED'>('ALL')
const filteredEvents = computed(() => {
  const q = eventSearch.value.trim().toLowerCase()
  return events.value.filter((evt) => {
    if (eventStatusFilter.value !== 'ALL' && evt.status !== eventStatusFilter.value) return false
    if (!q) return true
    return (
      String(evt.title || '').toLowerCase().includes(q) ||
      String(evt.slug || '').toLowerCase().includes(q) ||
      String(evt.event_type || '').toLowerCase().includes(q) ||
      String(evt.academic_year || '').toLowerCase().includes(q)
    )
  })
})

const totalStudents = computed(() =>
  events.value.reduce((acc, e) => acc + Number(e.total_students || 0), 0)
)
const totalChecked = computed(() =>
  events.value.reduce((acc, e) => acc + Number(e.checked_students || 0), 0)
)

const createDialogRef = ref<HTMLDialogElement | null>(null)
const { openDialog: openCreateDialog, closeDialog: closeCreateDialog } = useDialogLightDismiss(createDialogRef)

const planDialogRef = ref<{ open: () => void; close: () => void } | null>(null)

const newTitle = ref('')
const newType = ref<EventTypeKey>('KELULUSAN')
const newYear = ref('2025/2026')
const newTimezone = ref<IndonesiaTimezone>('WIB')
const newDateLocal = ref('2026-06-02T20:00')
const creating = ref(false)
const createError = ref('')
const createTitleError = ref('')
const copiedSlug = ref('')

const PRESET_LIST = Object.values(EVENT_PRESETS)

function selectCreatePreset(key: EventTypeKey) {
  const prevSuggested = EVENT_PRESETS[newType.value]?.suggestedTitle
  newType.value = key
  if (!newTitle.value.trim() || newTitle.value.trim() === prevSuggested) {
    newTitle.value = EVENT_PRESETS[key].suggestedTitle
  }
  createTitleError.value = ''
  createError.value = ''
}

const toastNotice = ref('')
const toastType = ref<'success' | 'error'>('success')
let toastNoticeTimer: ReturnType<typeof setTimeout> | null = null

function showNotice(msg: string, type: 'success' | 'error' = 'success') {
  toastNotice.value = msg
  toastType.value = type
  if (toastNoticeTimer) clearTimeout(toastNoticeTimer)
  toastNoticeTimer = setTimeout(() => {
    if (toastNotice.value === msg) toastNotice.value = ''
  }, 4000)
}

function dismissNotice() {
  if (toastNoticeTimer) clearTimeout(toastNoticeTimer)
  toastNotice.value = ''
}

async function handlePlanRedeemed() {
  await Promise.all([refreshMe(), refreshEvents()])
}

async function handleCreateEvent() {
  createError.value = ''
  createTitleError.value = ''
  if (newTitle.value.trim().length < 3) {
    createTitleError.value = 'Judul pengumuman minimal 3 karakter.'
    return
  }
  creating.value = true
  try {
    const res = await $fetch<{ id: string }>('/api/dashboard/events', {
      method: 'POST',
      body: {
        title: newTitle.value.trim(),
        event_type: newType.value,
        academic_year: newYear.value.trim(),
        timezone: newTimezone.value,
        announcement_local: newDateLocal.value
      }
    })
    closeCreateDialog()
    await refreshEvents()
    await navigateTo(`/dashboard/events/${res.id}?tab=students`)
  } catch (err: any) {
    createError.value = err?.data?.statusMessage || 'Gagal membuat event pengumuman.'
  } finally {
    creating.value = false
  }
}

async function copyPortalUrl(slug: string) {
  const url = `${window.location.origin}/s/${slug}`
  try {
    await navigator.clipboard.writeText(url)
    copiedSlug.value = slug
    setTimeout(() => {
      if (copiedSlug.value === slug) copiedSlug.value = ''
    }, 2000)
  } catch {
    showNotice('Tidak dapat menyalin otomatis. Silakan salin link dari halaman portal.', 'error')
  }
}
</script>

<template>
  <div class="min-h-screen bg-canvas text-ink">
    <!-- Topbar -->
    <DashboardTopbar
      :school="school"
      :is-pro="isPro"
      :active-section="activeTab"
      :events-count="events.length"
      :is-school-profile-complete="isSchoolProfileComplete"
      @open-plan="planDialogRef?.open()"
      @select-section="selectTab"
    />

    <main class="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <!-- Tab 1: Daftar Pengumuman -->
      <div
        v-show="activeTab === 'events'"
        id="dashboard-panel-events"
        role="tabpanel"
        aria-labelledby="dashboard-tab-events"
      >
        <!-- Welcome Banner after registration -->
        <div
          v-if="showWelcomeBanner"
          role="status"
          class="mb-6 flex items-start justify-between gap-4 rounded-2xl border border-status-positive-border bg-status-positive-bg p-4 sm:p-5 text-ink"
        >
          <div>
            <p class="text-sm font-bold text-status-positive">Selamat datang di Kabary by Awanbeo!</p>
            <p class="mt-1 text-xs leading-relaxed text-ink-muted">
              Akun sekolah Anda (Paket Starter) sudah siap digunakan. Lengkapi kop surat di tab <strong>Profil &amp; Kop Sekolah</strong>, lalu klik <strong>Buat Pengumuman Pertama</strong> di bawah untuk memilih preset (Kelulusan, SPMB/PPDB, Pembagian Kelas, atau Seleksi Umum).
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup pesan selamat datang"
            class="rounded-lg p-1 text-ink-muted hover:bg-surface hover:text-ink"
            @click="showWelcomeBanner = false"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <!-- Stats -->
        <div class="grid gap-4 sm:grid-cols-3">
          <div class="rounded-2xl border border-hairline bg-surface p-5">
            <p class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Total Portal Pengumuman</p>
            <p class="mt-2 text-3xl font-extrabold text-ink tabular-nums">{{ events.length }}</p>
          </div>
          <div class="rounded-2xl border border-hairline bg-surface p-5">
            <p class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Total Peserta Terdaftar</p>
            <p class="mt-2 text-3xl font-extrabold text-ink tabular-nums">{{ totalStudents }}</p>
          </div>
          <div class="rounded-2xl border border-hairline bg-surface p-5">
            <p class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Peserta Sudah Membuka</p>
            <p class="mt-2 text-3xl font-extrabold text-status-positive tabular-nums">
              {{ totalChecked }}
              <span class="text-sm font-medium text-ink-muted">
                ({{ totalStudents > 0 ? Math.round((totalChecked / totalStudents) * 100) : 0 }}%)
              </span>
            </p>
          </div>
        </div>

        <!-- Event List Header -->
        <div class="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 class="font-serif text-2xl font-medium text-ink">Daftar Pengumuman Sekolah</h1>
            <p class="text-sm text-ink-muted">Pilih pengumuman untuk mengimpor Excel peserta, mengatur jadwal, atau cetak dokumen resmi.</p>
          </div>
          <button
            type="button"
            class="kb-btn inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            @click="openCreateDialog"
          >
            <Plus class="h-4 w-4" />
            <span>Buat Pengumuman Baru</span>
          </button>
        </div>

        <!-- Search & Filter Bar (for accounts with multiple events) -->
        <div v-if="events.length > 0" class="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div class="relative flex-1 sm:max-w-xs">
            <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
            <input
              v-model="eventSearch"
              type="search"
              aria-label="Cari pengumuman"
              placeholder="Cari judul, jenis, atau slug..."
              class="block w-full min-h-[40px] rounded-xl border border-hairline bg-surface pl-9 pr-3 text-xs text-ink placeholder:text-ink-muted/70 transition focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>

          <div class="inline-flex flex-wrap rounded-xl border border-hairline bg-surface p-0.5 text-xs font-semibold">
            <button
              v-for="opt in [
                { key: 'ALL', label: 'Semua' },
                { key: 'PUBLISHED', label: 'Publik' },
                { key: 'DRAFT', label: 'Draft' },
                { key: 'ARCHIVED', label: 'Arsip' }
              ]"
              :key="opt.key"
              type="button"
              :class="eventStatusFilter === opt.key ? 'bg-primary text-white shadow-sm' : 'text-ink-muted hover:text-ink'"
              class="rounded-lg px-3 py-1.5 transition"
              @click="eventStatusFilter = opt.key as any"
            >
              {{ opt.label }}
            </button>
          </div>
        </div>

        <!-- Empty State -->
        <div
          v-if="events.length === 0"
          class="mt-6 rounded-2xl border border-dashed border-hairline bg-surface px-6 py-12 text-center"
        >
          <p class="font-serif text-xl font-medium text-ink">Belum Ada Portal Pengumuman</p>
          <p class="mt-2 text-sm text-ink-muted">
            Buat portal pengumuman pertama Anda untuk mengatur jadwal rilis, mengimpor data Excel, dan mencetak dokumen ber-QR Code.
          </p>
          <button
            type="button"
            class="kb-btn mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            @click="openCreateDialog"
          >
            <Plus class="h-4 w-4" />
            <span>Buat Pengumuman Pertama</span>
          </button>
        </div>

        <div
          v-else-if="filteredEvents.length === 0"
          class="mt-6 rounded-2xl border border-dashed border-hairline bg-surface px-6 py-10 text-center"
        >
          <p class="text-sm font-semibold text-ink">Tidak ada pengumuman yang cocok</p>
          <p class="mt-1 text-xs text-ink-muted">Coba ubah kata kunci pencarian atau filter status.</p>
        </div>

        <!-- Event Cards -->
        <div v-else class="mt-6 grid gap-5 md:grid-cols-2">
          <div
            v-for="evt in filteredEvents"
            :key="evt.id"
            class="kb-card-hover rounded-2xl border border-hairline bg-surface p-6 shadow-sm flex flex-col justify-between"
          >
            <div>
              <div class="flex items-start justify-between gap-3">
                <div class="flex flex-wrap items-center gap-2">
                  <span
                    :class="
                      evt.status === 'PUBLISHED'
                        ? 'bg-status-positive-bg text-status-positive'
                        : evt.status === 'ARCHIVED'
                          ? 'bg-canvas text-ink-muted border border-hairline'
                          : 'bg-status-pending-bg text-status-pending'
                    "
                    class="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  >
                    {{ evt.status === 'PUBLISHED' ? 'Publik' : evt.status === 'ARCHIVED' ? 'Arsip' : 'Draft' }}
                  </span>
                  <span class="rounded-full bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                    {{ evt.event_type }} · {{ evt.academic_year }}
                  </span>
                </div>
              </div>

              <h2 class="mt-3 text-lg font-bold text-ink">{{ evt.title }}</h2>

              <div class="mt-3 space-y-1.5 text-xs text-ink-muted">
                <div class="flex items-center gap-2">
                  <Calendar class="h-3.5 w-3.5 text-secondary" />
                  <span>Rilis: {{ formatIndonesianAnnouncementTime(evt.announcement_at, evt.timezone) }}</span>
                </div>
                <div class="flex items-center gap-2">
                  <Users class="h-3.5 w-3.5 text-secondary" />
                  <span class="tabular-nums">
                    {{ evt.checked_students || 0 }} / {{ evt.total_students || 0 }} peserta sudah membuka pengumuman
                  </span>
                </div>
              </div>

              <!-- Open Rate Bar -->
              <div class="mt-3 h-2 w-full overflow-hidden rounded-full bg-canvas">
                <div
                  class="h-full rounded-full bg-secondary transition-all"
                  :style="{
                    width: `${evt.total_students > 0 ? Math.min(100, Math.round(((evt.checked_students || 0) / evt.total_students) * 100)) : 0}%`
                  }"
                />
              </div>
            </div>

            <div class="mt-5 flex flex-wrap items-center gap-2 border-t border-hairline pt-4">
              <NuxtLink
                :to="`/dashboard/events/${evt.id}`"
                class="kb-btn inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-primary-hover"
              >
                <Settings class="h-3.5 w-3.5" />
                <span>Kelola Portal &amp; Peserta</span>
              </NuxtLink>

              <button
                type="button"
                class="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-hairline px-3 py-2.5 text-xs font-semibold text-ink hover:bg-canvas transition"
                @click="copyPortalUrl(evt.slug)"
              >
                <Check v-if="copiedSlug === evt.slug" class="h-3.5 w-3.5 text-status-positive" />
                <Copy v-else class="h-3.5 w-3.5" />
                <span>{{ copiedSlug === evt.slug ? 'Tersalin' : 'Salin Link' }}</span>
              </button>

              <NuxtLink
                :to="`/s/${evt.slug}`"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-hairline px-3 py-2.5 text-xs font-semibold text-ink hover:bg-canvas transition"
                title="Buka Portal Publik"
              >
                <ExternalLink class="h-3.5 w-3.5" />
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>

      <!-- Tab 2: Profil & Kop Sekolah -->
      <div
        v-show="activeTab === 'school'"
        id="dashboard-panel-school"
        role="tabpanel"
        aria-labelledby="dashboard-tab-school"
      >
        <DashboardSchoolProfilePanel
          :school="school"
          @notify="showNotice"
          @refresh="refreshMe"
        />
      </div>
    </main>

    <!-- Create Event Native Dialog -->
    <dialog
      ref="createDialogRef"
      closedby="any"
      aria-labelledby="create-event-title"
      class="w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-hairline bg-surface p-5 sm:p-6 shadow-2xl"
    >
      <div class="flex items-center justify-between">
        <h2 id="create-event-title" class="font-serif text-xl font-medium text-ink">
          Buat Pengumuman Baru
        </h2>
        <button
          type="button"
          aria-label="Tutup dialog"
          class="flex h-9 w-9 items-center justify-center rounded-xl text-ink-muted hover:bg-canvas hover:text-ink transition-colors"
          @click="closeCreateDialog"
        >
          <X class="h-5 w-5" />
        </button>
      </div>

      <div
        v-if="isStarterQuotaFull"
        role="status"
        class="mt-3 rounded-xl border border-status-pending-border bg-status-pending-bg px-3.5 py-3 text-xs leading-relaxed text-ink"
      >
        <p class="font-bold text-amber-800">Kuota Event Aktif Starter Penuh ({{ quota.activeCount }}/{{ quota.maxActive }})</p>
        <p class="mt-0.5 text-ink-muted">
          Untuk membuat pengumuman baru, arsipkan event lama di menu pengaturannya atau aktifkan Paket Pro Sekolah.
        </p>
        <button
          type="button"
          class="mt-2 inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
          @click="closeCreateDialog(); planDialogRef?.open()"
        >
          <KeyRound class="h-3.5 w-3.5" />
          <span>Aktivasi Kode Lisensi Pro</span>
        </button>
      </div>

      <div
        v-if="createError"
        role="alert"
        class="mt-3 flex items-start gap-2 rounded-xl border border-status-negative-border bg-status-negative-bg px-3.5 py-2.5 text-xs text-status-negative"
      >
        <AlertCircle class="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{{ createError }}</span>
      </div>

      <form class="mt-4 space-y-5" novalidate @submit.prevent="handleCreateEvent">
        <!-- Step 1: Visual Preset Selection -->
        <div>
          <p class="block text-sm font-semibold text-ink">1. Pilih Jenis Pengumuman (Preset)</p>
          <p class="mt-0.5 text-xs text-ink-muted">Kunci cek, template Excel, dokumen A4, dan pesan WA akan disesuaikan otomatis.</p>
          <div class="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Pilih jenis pengumuman">
            <button
              v-for="preset in PRESET_LIST"
              :key="preset.key"
              type="button"
              role="radio"
              :aria-checked="newType === preset.key"
              :class="
                newType === preset.key
                  ? 'border-primary bg-primary-soft/80 ring-2 ring-primary/20'
                  : 'border-hairline bg-canvas/50 hover:border-primary/40 hover:bg-surface'
              "
              class="rounded-xl border p-3.5 text-left transition"
              @click="selectCreatePreset(preset.key)"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-sm font-bold text-ink">{{ preset.shortLabel }}</span>
                <span
                  :class="newType === preset.key ? 'border-primary bg-primary text-white' : 'border-hairline bg-surface'"
                  class="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                  aria-hidden="true"
                >
                  <Check v-if="newType === preset.key" class="h-2.5 w-2.5" />
                </span>
              </div>
              <p class="mt-1 text-[11px] leading-snug text-ink-muted">{{ preset.shortDescription }}</p>
            </button>
          </div>
        </div>

        <!-- Step 2: Basic Event Info -->
        <div class="space-y-4 border-t border-hairline pt-4">
          <p class="block text-sm font-semibold text-ink">2. Informasi Dasar Event</p>

          <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div class="sm:col-span-2">
              <label for="evt-title" class="block text-xs font-semibold text-ink">Judul Pengumuman</label>
              <input
                id="evt-title"
                v-model="newTitle"
                type="text"
                :aria-invalid="!!createTitleError"
                :aria-describedby="createTitleError ? 'evt-title-error' : undefined"
                :placeholder="`Contoh: ${EVENT_PRESETS[newType].suggestedTitle}`"
                :class="
                  createTitleError
                    ? 'border-status-negative focus:border-status-negative focus:ring-status-negative/20'
                    : 'border-hairline focus:border-primary focus:ring-primary/20'
                "
                class="mt-1 block w-full min-h-[46px] rounded-xl border bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70 transition focus:outline-none focus:ring-2"
                @input="createTitleError = ''; createError = ''"
              />
              <p v-if="createTitleError" id="evt-title-error" class="mt-1 text-xs font-medium text-status-negative">
                {{ createTitleError }}
              </p>
            </div>
            <div>
              <label for="evt-year" class="block text-xs font-semibold text-ink">Tahun Ajaran</label>
              <input
                id="evt-year"
                v-model="newYear"
                type="text"
                placeholder="2025/2026"
                class="mt-1 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70 transition focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div class="sm:col-span-2">
              <label for="evt-date" class="block text-xs font-semibold text-ink">Jadwal Rilis</label>
              <input
                id="evt-date"
                v-model="newDateLocal"
                type="datetime-local"
                class="mt-1 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3 py-2 text-sm text-ink transition focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </div>
            <div>
              <label for="evt-tz" class="block text-xs font-semibold text-ink">Zona Waktu</label>
              <select
                id="evt-tz"
                v-model="newTimezone"
                class="mt-1 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3 py-2 text-sm text-ink transition focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              >
                <option value="WIB">WIB</option>
                <option value="WITA">WITA</option>
                <option value="WIT">WIT</option>
              </select>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            class="min-h-[44px] rounded-xl border border-hairline px-4 py-2.5 text-sm font-semibold text-ink hover:bg-canvas"
            @click="closeCreateDialog"
          >
            Batal
          </button>
          <button
            type="submit"
            :disabled="creating || isStarterQuotaFull"
            :aria-busy="creating"
            class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Loader2 v-if="creating" class="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{{ creating ? 'Menyimpan...' : 'Buat Portal' }}</span>
          </button>
        </div>
      </form>
    </dialog>

    <!-- Plan & License Dialog -->
    <DashboardPlanDialog
      ref="planDialogRef"
      :school="school"
      :is-pro="isPro"
      :quota="quota"
      @redeemed="handlePlanRedeemed"
      @notify="showNotice"
    />

    <!-- Floating Toast Notification -->
    <Transition name="kb-toast">
      <div
        v-if="toastNotice"
        role="status"
        aria-live="polite"
        class="fixed inset-x-4 bottom-4 z-50 sm:left-auto sm:right-6 sm:bottom-6 sm:w-full sm:max-w-md"
      >
        <div
          :class="
            toastType === 'error'
              ? 'border-status-negative-border bg-status-negative-bg text-status-negative'
              : 'border-status-positive-border bg-status-positive-bg text-status-positive'
          "
          class="flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm font-medium shadow-xl"
        >
          <AlertTriangle v-if="toastType === 'error'" class="mt-0.5 h-5 w-5 shrink-0" />
          <CheckCircle2 v-else class="mt-0.5 h-5 w-5 shrink-0" />
          <p class="flex-1 leading-snug">{{ toastNotice }}</p>
          <button
            type="button"
            aria-label="Tutup notifikasi"
            class="shrink-0 rounded-lg p-0.5 opacity-70 hover:opacity-100"
            @click="dismissNotice"
          >
            <X class="h-4 w-4" />
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>
