<script setup lang="ts">
import {
  ArrowLeft,
  ExternalLink,
  Eye,
  Copy,
  Check,
  AlertTriangle,
  CheckCircle2,
  Settings,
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
const router = useRouter()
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

type EventTabKey = 'students' | 'skl' | 'share' | 'portal'
const VALID_TABS = new Set<EventTabKey>(['students', 'skl', 'share', 'portal'])
const initialTabQuery = typeof route.query.tab === 'string' ? (route.query.tab as EventTabKey) : null
const activeTab = ref<EventTabKey>(
  initialTabQuery && VALID_TABS.has(initialTabQuery)
    ? initialTabQuery
    : 'students'
)

function selectTab(tab: EventTabKey) {
  activeTab.value = tab
  router.replace({ query: { ...route.query, tab } })
}

const isKopReady = computed(() =>
  Boolean(school.value?.principal_name && school.value?.kop_header_1 && school.value?.signature_url)
)
const isStudentsReady = computed(() => students.value.length > 0)

const { setActiveEvent } = useActiveEventTab()
watch(
  [eventId, () => evt.value?.title, activeTab],
  ([id, title, tab]) => {
    if (id && title) {
      setActiveEvent({ id, title, tab })
    }
  },
  { immediate: true }
)

watch(
  () => route.query.tab,
  (tab) => {
    if (typeof tab === 'string' && VALID_TABS.has(tab as EventTabKey)) {
      activeTab.value = tab as EventTabKey
    }
  }
)

const planDialogRef = ref<{ open: () => void; close: () => void } | null>(null)

const copiedSlug = ref(false)
async function copyEventUrl() {
  if (!evt.value?.slug) return
  const url = `${window.location.origin}/s/${evt.value.slug}`
  try {
    await navigator.clipboard.writeText(url)
    copiedSlug.value = true
    setTimeout(() => {
      copiedSlug.value = false
    }, 2000)
  } catch {
    notify('Tidak dapat menyalin otomatis ke clipboard. Silakan salin secara manual.', 'error')
  }
}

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
  doc_template: 'SKL' as DocTemplateKey,
  doc_number_format: '',
  skl_issue_place_date: '',
  skl_intro_text: ''
})

watch(
  evt,
  (e) => {
    if (!e) return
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
  },
  { immediate: true }
)
</script>

<template>
  <div class="min-h-screen bg-canvas text-ink">
    <!-- Global Topbar (Identical to /dashboard with contextual event tab) -->
    <DashboardTopbar
      :school="school"
      :is-pro="isPro"
      active-section="event"
      :is-school-profile-complete="isKopReady"
      :link-school-to-dashboard="true"
      @open-plan="planDialogRef?.open()"
    />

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
      <!-- Event Context Header -->
      <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div class="min-w-0 space-y-1.5">
            <div class="flex flex-wrap items-center gap-2.5">
              <h1 class="font-serif text-2xl font-medium text-ink sm:text-3xl">
                {{ evt.title }}
              </h1>
              <span
                :class="
                  evt.status === 'PUBLISHED'
                    ? 'bg-status-positive-bg text-status-positive'
                    : evt.status === 'ARCHIVED'
                      ? 'bg-surface border border-hairline text-ink-muted'
                      : 'bg-status-pending-bg text-status-pending'
                "
                class="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
              >
                {{ evt.status === 'PUBLISHED' ? 'Publik' : evt.status === 'ARCHIVED' ? 'Arsip' : 'Draft' }}
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <span>{{ evt.event_type }} · {{ evt.academic_year }}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-2 py-1 font-mono text-[11px] text-ink-muted hover:border-primary/40 hover:text-primary transition"
                title="Klik untuk menyalin link portal publik"
                @click="copyEventUrl"
              >
                <span>/s/{{ evt.slug }}</span>
                <Check v-if="copiedSlug" class="h-3 w-3 text-status-positive" aria-hidden="true" />
                <Copy v-else class="h-3 w-3" aria-hidden="true" />
                <span v-if="copiedSlug" class="font-sans text-[10px] font-semibold text-status-positive">Tersalin</span>
              </button>
            </div>
          </div>

          <div class="flex shrink-0 items-center gap-2">
            <NuxtLink
              :to="`/s/${evt.slug}?preview=${evt.preview_token}`"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-primary-soft transition"
            >
              <Eye class="h-4 w-4" aria-hidden="true" />
              <span>Pratinjau</span>
            </NuxtLink>
            <NuxtLink
              :to="`/s/${evt.slug}`"
              target="_blank"
              rel="noopener noreferrer"
              class="kb-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover transition"
            >
              <ExternalLink class="h-4 w-4" aria-hidden="true" />
              <span>Buka Portal</span>
            </NuxtLink>
          </div>
      </div>

      <!-- Workflow Tabs (1-3) + Dedicated Settings Tab -->
      <div class="sticky top-0 z-10 -mx-4 border-b border-hairline bg-canvas/95 px-4 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div
          role="tablist"
          aria-label="Langkah pengelolaan portal pengumuman"
          class="flex items-stretch gap-1 overflow-x-auto"
        >
          <button
            id="event-tab-students"
            type="button"
            role="tab"
            :aria-selected="activeTab === 'students'"
            aria-controls="event-panel-students"
            :class="activeTab === 'students' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
            class="inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm whitespace-nowrap transition tabular-nums"
            @click="selectTab('students')"
          >
            <CheckCircle2 v-if="isStudentsReady" class="h-4 w-4 text-status-positive shrink-0" aria-hidden="true" />
            <span
              v-else
              class="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-surface border border-hairline text-[10px] font-bold text-ink-muted"
              aria-hidden="true"
            >1</span>
            <span>Data Peserta ({{ students.length }}{{ !isPro ? `/${freeLimit}` : '' }})</span>
          </button>

          <button
            id="event-tab-skl"
            type="button"
            role="tab"
            :aria-selected="activeTab === 'skl'"
            aria-controls="event-panel-skl"
            :class="activeTab === 'skl' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
            class="inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm whitespace-nowrap transition"
            @click="selectTab('skl')"
          >
            <CheckCircle2 v-if="isKopReady" class="h-4 w-4 text-status-positive shrink-0" aria-hidden="true" />
            <span
              v-else
              class="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-surface border border-hairline text-[10px] font-bold text-ink-muted"
              aria-hidden="true"
            >2</span>
            <span>Dokumen &amp; Cetak</span>
          </button>

          <button
            id="event-tab-share"
            type="button"
            role="tab"
            :aria-selected="activeTab === 'share'"
            aria-controls="event-panel-share"
            :class="activeTab === 'share' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
            class="inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm whitespace-nowrap transition"
            @click="selectTab('share')"
          >
            <span
              class="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-surface border border-hairline text-[10px] font-bold text-ink-muted"
              aria-hidden="true"
            >3</span>
            <span>Bagikan &amp; WA</span>
          </button>

          <div class="my-2.5 ml-auto hidden w-px bg-hairline sm:block" aria-hidden="true" />

          <button
            id="event-tab-portal"
            type="button"
            role="tab"
            :aria-selected="activeTab === 'portal'"
            aria-controls="event-panel-portal"
            :class="activeTab === 'portal' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
            class="inline-flex items-center gap-1.5 border-b-2 px-4 py-3 text-sm whitespace-nowrap transition"
            @click="selectTab('portal')"
          >
            <Settings class="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Pengaturan</span>
          </button>
        </div>
      </div>

      <div
        v-show="activeTab === 'students'"
        id="event-panel-students"
        role="tabpanel"
        aria-labelledby="event-tab-students"
      >
        <DashboardEventStudentsTab
          :event-id="eventId"
          :evt="evt"
          :students="students"
          :primary-key-label="primaryKeyLabel"
          :secondary-key-mode="secondaryKeyMode"
          :secondary-key-label="secondaryKeyLabel"
          @notify="notify"
          @refresh="refresh"
          @open-pro-tab="planDialogRef?.open()"
          @open-portal-tab="selectTab('portal')"
        />
      </div>

      <div
        v-show="activeTab === 'skl'"
        id="event-panel-skl"
        role="tabpanel"
        aria-labelledby="event-tab-skl"
      >
        <DashboardEventDocTab
          :event-id="eventId"
          :evt="evt"
          :school="school"
          :students="students"
          :portal-form="portalForm"
          :skl-form="sklForm"
          @notify="notify"
          @refresh="refresh"
        />
      </div>

      <div
        v-show="activeTab === 'share'"
        id="event-panel-share"
        role="tabpanel"
        aria-labelledby="event-tab-share"
      >
        <DashboardEventShareTab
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
      </div>

      <div
        v-show="activeTab === 'portal'"
        id="event-panel-portal"
        role="tabpanel"
        aria-labelledby="event-tab-portal"
      >
        <DashboardEventPortalTab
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
      </div>
    </main>

    <!-- Plan & License Dialog -->
    <DashboardPlanDialog
      ref="planDialogRef"
      :school="school"
      :is-pro="isPro"
      :free-limit="freeLimit"
      @redeemed="refresh"
      @notify="notify"
    />
  </div>
</template>
