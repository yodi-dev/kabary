<script setup lang="ts">
import {
  ArrowLeft,
  ExternalLink,
  Sparkles,
  Eye,
  AlertTriangle,
  CheckCircle2,
  X
} from 'lucide-vue-next'
import { normalizeThemeKey } from '~/utils/themes'
import {
  type DocTemplateKey,
  type EventTypeKey,
  type SecondaryKeyMode
} from '~/utils/eventPresets'
import {
  utcIsoToLocalDateTimeInput,
  type IndonesiaTimezone
} from '~/utils/timezone'

const route = useRoute()
const eventId = computed(() => String(route.params.id || ''))
const config = useRuntimeConfig()
const freeLimit = Number(config.public.freeStudentLimit || 50)

useSeoMeta({
  title: 'Kelola Portal Pengumuman | Kabary by Awanbeo',
  robots: 'noindex, nofollow'
})

const { data, error: loadError, refresh } = await useFetch(() => `/api/dashboard/events/${eventId.value}`)
if (loadError.value?.statusCode === 401) {
  await navigateTo('/login')
}

const school = computed(() => data.value?.school as Record<string, any> | null)
const evt = computed(() => data.value?.event as Record<string, any> | null)
const students = computed(() => (data.value?.students || []) as Record<string, any>[])

const isPro = computed(() => school.value?.plan === 'PRO' || evt.value?.plan === 'PRO')
const primaryKeyLabel = computed(() => evt.value?.primary_key_label || 'NISN')
const secondaryKeyMode = computed(
  () => (evt.value?.secondary_key_mode || 'BIRTH_DATE') as SecondaryKeyMode
)
const secondaryKeyLabel = computed(() => {
  if (secondaryKeyMode.value === 'ACCESS_CODE') {
    return evt.value?.secondary_key_label || 'PIN / Kode Akses'
  }
  if (secondaryKeyMode.value === 'BIRTH_DATE') {
    return 'Tanggal Lahir'
  }
  return ''
})

type EventTabKey = 'portal' | 'students' | 'skl' | 'pro'
const VALID_TABS = new Set<EventTabKey>(['portal', 'students', 'skl', 'pro'])
const initialTabQuery = typeof route.query.tab === 'string' ? (route.query.tab as EventTabKey) : null
const activeTab = ref<EventTabKey>(
  initialTabQuery && VALID_TABS.has(initialTabQuery)
    ? initialTabQuery
    : students.value.length === 0
      ? 'portal'
      : 'students'
)

const isKopReady = computed(() =>
  Boolean(school.value?.principal_name && school.value?.kop_header_1 && school.value?.signature_url)
)
const isScheduleReady = computed(() => Boolean(evt.value?.announcement_at && evt.value?.title))
const isStudentsReady = computed(() => students.value.length > 0)
const readinessDoneCount = computed(
  () => [isScheduleReady.value, isStudentsReady.value, isKopReady.value].filter(Boolean).length
)

const toastMsg = ref('')
const toastType = ref<'success' | 'error'>('success')
let toastTimer: ReturnType<typeof setTimeout> | null = null

function notify(msg: string, type: 'success' | 'error' = 'success') {
  toastMsg.value = msg
  toastType.value = type
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    if (toastMsg.value === msg) toastMsg.value = ''
  }, 4500)
}

function dismissToast() {
  if (toastTimer) clearTimeout(toastTimer)
  toastMsg.value = ''
}

const portalForm = reactive({
  title: '',
  slug: '',
  event_type: 'KELULUSAN' as EventTypeKey,
  academic_year: '2025/2026',
  announcement_local: '',
  timezone: 'WIB' as IndonesiaTimezone,
  theme_color: 'teal',
  status: 'PUBLISHED',
  primary_key_label: 'NISN',
  secondary_key_mode: 'BIRTH_DATE' as SecondaryKeyMode,
  secondary_key_label: 'Tanggal Lahir',
  welcome_note: '',
  graduation_note: '',
  wa_template: ''
})

const sklForm = reactive({
  schoolName: '',
  npsn: '',
  kabupaten: '',
  address: '',
  kop_header_1: '',
  kop_header_2: '',
  principal_name: '',
  principal_nip: '',
  doc_template: 'SKL' as DocTemplateKey,
  doc_number_format: '',
  skl_issue_place_date: '',
  skl_intro_text: ''
})

watch(
  [evt, school],
  ([e, s]) => {
    if (e) {
      portalForm.title = e.title || ''
      portalForm.slug = e.slug || ''
      portalForm.event_type = (e.event_type || 'KELULUSAN') as EventTypeKey
      portalForm.academic_year = e.academic_year || '2025/2026'
      portalForm.timezone = (e.timezone || 'WIB') as IndonesiaTimezone
      portalForm.announcement_local = utcIsoToLocalDateTimeInput(e.announcement_at, portalForm.timezone)
      portalForm.theme_color = normalizeThemeKey(e.theme_color)
      portalForm.status = e.status || 'PUBLISHED'
      portalForm.primary_key_label = e.primary_key_label || 'NISN'
      portalForm.secondary_key_mode = (e.secondary_key_mode || 'BIRTH_DATE') as SecondaryKeyMode
      portalForm.secondary_key_label = e.secondary_key_label || ''
      portalForm.welcome_note = e.welcome_note || ''
      portalForm.graduation_note = e.graduation_note || ''
      portalForm.wa_template = e.wa_template || ''

      sklForm.doc_template = (e.doc_template || 'SKL') as DocTemplateKey
      sklForm.doc_number_format = e.doc_number_format || e.skl_number_format || ''
      sklForm.skl_issue_place_date = e.skl_issue_place_date || ''
      sklForm.skl_intro_text = e.skl_intro_text || ''
    }
    if (s) {
      sklForm.schoolName = s.name || ''
      sklForm.npsn = s.npsn || ''
      sklForm.kabupaten = s.kabupaten || ''
      sklForm.address = s.address || ''
      sklForm.kop_header_1 = s.kop_header_1 || ''
      sklForm.kop_header_2 = s.kop_header_2 || ''
      sklForm.principal_name = s.principal_name || ''
      sklForm.principal_nip = s.principal_nip || ''
    }
  },
  { immediate: true }
)
</script>

<template>
  <div class="min-h-screen bg-canvas text-ink">
    <!-- Sticky Header -->
    <header class="sticky top-0 z-20 border-b border-hairline bg-surface/95 backdrop-blur-md">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div class="flex min-w-0 items-center gap-3">
          <NuxtLink
            to="/dashboard"
            class="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-canvas"
          >
            <ArrowLeft class="h-3.5 w-3.5" />
            <span class="hidden sm:inline">Dashboard</span>
          </NuxtLink>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-1.5">
              <h1 class="truncate text-sm font-bold text-ink sm:text-base">
                {{ evt?.title || (loadError ? 'Akses Tidak Tersedia' : 'Memuat...') }}
              </h1>
              <span
                v-if="evt"
                :class="
                  evt.status === 'PUBLISHED'
                    ? 'bg-status-positive-bg text-status-positive'
                    : evt.status === 'ARCHIVED'
                      ? 'bg-canvas border border-hairline text-ink-muted'
                      : 'bg-status-pending-bg text-status-pending'
                "
                class="rounded-full px-2 py-0.5 text-[10px] font-bold"
              >
                {{ evt.status === 'PUBLISHED' ? 'Publik' : evt.status === 'ARCHIVED' ? 'Arsip' : 'Draft' }}
              </span>
              <span
                v-if="evt"
                :class="isPro ? 'bg-primary text-white' : 'bg-canvas border border-hairline text-ink'"
                class="rounded-full px-2 py-0.5 text-[10px] font-bold"
              >
                {{ isPro ? 'PRO' : 'STARTER' }}
              </span>
            </div>
            <p v-if="evt" class="truncate text-xs text-ink-muted">
              {{ school?.name }} · <span class="font-mono">/s/{{ evt?.slug }}</span>
            </p>
            <p v-else-if="loadError" class="text-xs text-ink-muted">Halaman pengumuman tidak dapat diakses</p>
          </div>
        </div>

        <div v-if="evt" class="flex shrink-0 items-center gap-2">
          <NuxtLink
            :to="`/s/${evt.slug}?preview=${evt.preview_token}`"
            target="_blank"
            class="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-hairline bg-canvas px-3 py-1.5 text-xs font-semibold text-ink hover:bg-primary-soft"
          >
            <Eye class="h-3.5 w-3.5" />
            <span class="hidden sm:inline">Pratinjau Portal</span>
          </NuxtLink>
          <NuxtLink
            :to="`/s/${evt.slug}`"
            target="_blank"
            class="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover"
          >
            <ExternalLink class="h-3.5 w-3.5" />
            <span>Link Publik</span>
          </NuxtLink>
        </div>
      </div>

      <!-- Tabs (Chronological Order) -->
      <div v-if="evt && !loadError" class="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 sm:px-6">
        <button
          type="button"
          :class="activeTab === 'portal' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
          class="border-b-2 px-4 py-2.5 text-sm whitespace-nowrap transition"
          @click="activeTab = 'portal'"
        >
          1. Pengaturan &amp; Kunci Cek
        </button>
        <button
          type="button"
          :class="activeTab === 'students' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
          class="border-b-2 px-4 py-2.5 text-sm whitespace-nowrap transition tabular-nums"
          @click="activeTab = 'students'"
        >
          2. Data Peserta ({{ students.length }}{{ !isPro ? `/${freeLimit}` : '' }})
        </button>
        <button
          type="button"
          :class="activeTab === 'skl' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
          class="border-b-2 px-4 py-2.5 text-sm whitespace-nowrap transition"
          @click="activeTab = 'skl'"
        >
          3. Kop Surat &amp; Dokumen
        </button>
        <button
          type="button"
          :class="activeTab === 'pro' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
          class="border-b-2 px-4 py-2.5 text-sm whitespace-nowrap transition flex items-center gap-1.5"
          @click="activeTab = 'pro'"
        >
          <Sparkles class="h-3.5 w-3.5" />
          <span>4. Paket &amp; Aktivasi</span>
        </button>
      </div>
    </header>

    <!-- Floating Toast Notification -->
    <Transition name="kb-toast">
      <div
        v-if="toastMsg"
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
          <p class="flex-1 leading-snug">{{ toastMsg }}</p>
          <button
            type="button"
            aria-label="Tutup notifikasi"
            class="shrink-0 rounded-lg p-0.5 opacity-70 hover:opacity-100"
            @click="dismissToast"
          >
            <X class="h-4 w-4" />
          </button>
        </div>
      </div>
    </Transition>

    <main v-if="loadError && !evt" class="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <div
        role="alert"
        class="rounded-2xl border border-status-negative-border bg-surface p-8 text-center shadow-sm"
      >
        <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-status-negative-bg text-status-negative">
          <AlertTriangle class="h-6 w-6" />
        </div>
        <p class="mt-4 font-mono text-xs font-bold uppercase tracking-wider text-status-negative">
          HTTP {{ loadError.statusCode || 404 }}
        </p>
        <h2 class="mt-1 font-serif text-2xl font-medium text-ink">
          Event Tidak Ditemukan atau Akses Ditolak
        </h2>
        <p class="mt-2 text-sm leading-relaxed text-ink-muted">
          {{
            loadError.data?.statusMessage ||
            'Event pengumuman ini tidak tersedia atau bukan milik akun sekolah Anda.'
          }}
        </p>
        <NuxtLink
          to="/dashboard"
          class="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover transition"
        >
          <ArrowLeft class="h-4 w-4" />
          <span>Kembali ke Dashboard</span>
        </NuxtLink>
      </div>
    </main>

    <main v-else-if="evt" class="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-5">
      <!-- Mini Readiness Checklist Bar -->
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline bg-surface px-4 py-3 text-xs">
        <div class="flex flex-wrap items-center gap-2 sm:gap-4">
          <span class="font-bold text-ink">Kesiapan Portal ({{ readinessDoneCount }}/3):</span>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 font-medium transition hover:text-primary"
            :class="isScheduleReady ? 'text-status-positive' : 'text-ink-muted'"
            @click="activeTab = 'portal'"
          >
            <CheckCircle2 class="h-3.5 w-3.5" />
            <span>Jadwal &amp; Kunci</span>
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 font-medium transition hover:text-primary"
            :class="isStudentsReady ? 'text-status-positive' : 'text-ink-muted'"
            @click="activeTab = 'students'"
          >
            <CheckCircle2 class="h-3.5 w-3.5" />
            <span>Data Peserta ({{ students.length }})</span>
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 font-medium transition hover:text-primary"
            :class="isKopReady ? 'text-status-positive' : 'text-ink-muted'"
            @click="activeTab = 'skl'"
          >
            <CheckCircle2 class="h-3.5 w-3.5" />
            <span>Kop &amp; TTD</span>
          </button>
        </div>
      </div>

      <DashboardEventPortalTab
        v-show="activeTab === 'portal'"
        :event-id="eventId"
        :evt="evt"
        :school="school"
        :portal-form="portalForm"
        :skl-form="sklForm"
        :primary-key-label="primaryKeyLabel"
        :secondary-key-mode="secondaryKeyMode"
        :secondary-key-label="secondaryKeyLabel"
        @notify="notify"
        @refresh="refresh"
      />

      <DashboardEventStudentsTab
        v-show="activeTab === 'students'"
        :event-id="eventId"
        :evt="evt"
        :students="students"
        :primary-key-label="primaryKeyLabel"
        :secondary-key-mode="secondaryKeyMode"
        :secondary-key-label="secondaryKeyLabel"
        @notify="notify"
        @refresh="refresh"
        @open-pro-tab="activeTab = 'pro'"
        @open-portal-tab="activeTab = 'portal'"
      />

      <DashboardEventDocTab
        v-show="activeTab === 'skl'"
        :event-id="eventId"
        :evt="evt"
        :school="school"
        :students="students"
        :portal-form="portalForm"
        :skl-form="sklForm"
        @notify="notify"
        @refresh="refresh"
      />

      <DashboardEventProTab
        v-show="activeTab === 'pro'"
        :school="school"
        :is-pro="isPro"
        :free-limit="freeLimit"
        @notify="notify"
        @refresh="refresh"
      />
    </main>
  </div>
</template>
