<script setup lang="ts">
import { ArrowLeft, ExternalLink, Sparkles, Eye } from 'lucide-vue-next'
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

const activeTab = ref<'students' | 'portal' | 'skl' | 'pro'>('students')
const toastMsg = ref('')
const toastType = ref<'success' | 'error'>('success')

function notify(msg: string, type: 'success' | 'error' = 'success') {
  toastMsg.value = msg
  toastType.value = type
  setTimeout(() => {
    if (toastMsg.value === msg) toastMsg.value = ''
  }, 4500)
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
  graduation_note: ''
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
    <!-- Header -->
    <header class="border-b border-hairline bg-surface">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div class="flex items-center gap-3">
          <NuxtLink
            to="/dashboard"
            class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-hairline px-3 py-2 text-xs font-semibold text-ink hover:bg-canvas"
          >
            <ArrowLeft class="h-3.5 w-3.5" />
            <span>Dashboard</span>
          </NuxtLink>
          <div>
            <div class="flex items-center gap-2">
              <h1 class="text-sm font-bold text-ink sm:text-base">{{ evt?.title || 'Memuat...' }}</h1>
              <span
                v-if="evt"
                :class="isPro ? 'bg-primary text-white' : 'bg-canvas border border-hairline text-ink'"
                class="rounded-full px-2 py-0.5 text-[10px] font-bold"
              >
                {{ isPro ? 'PRO' : 'STARTER' }}
              </span>
            </div>
            <p class="text-xs text-ink-muted">{{ school?.name }} · /s/{{ evt?.slug }}</p>
          </div>
        </div>

        <div v-if="evt" class="flex items-center gap-2">
          <NuxtLink
            :to="`/s/${evt.slug}?preview=${evt.preview_token}`"
            target="_blank"
            class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-xs font-semibold text-ink hover:bg-primary-soft"
          >
            <Eye class="h-3.5 w-3.5" />
            <span>Pratinjau Portal</span>
          </NuxtLink>
          <NuxtLink
            :to="`/s/${evt.slug}`"
            target="_blank"
            class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
          >
            <ExternalLink class="h-3.5 w-3.5" />
            <span>Link Publik</span>
          </NuxtLink>
        </div>
      </div>

      <!-- Tabs -->
      <div class="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 sm:px-6">
        <button
          type="button"
          :class="activeTab === 'students' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
          class="border-b-2 px-4 py-3 text-sm whitespace-nowrap transition tabular-nums"
          @click="activeTab = 'students'"
        >
          1. Data Peserta ({{ students.length }}{{ !isPro ? `/${freeLimit}` : '' }})
        </button>
        <button
          type="button"
          :class="activeTab === 'portal' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
          class="border-b-2 px-4 py-3 text-sm whitespace-nowrap transition"
          @click="activeTab = 'portal'"
        >
          2. Jadwal &amp; Kunci Cek
        </button>
        <button
          type="button"
          :class="activeTab === 'skl' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
          class="border-b-2 px-4 py-3 text-sm whitespace-nowrap transition"
          @click="activeTab = 'skl'"
        >
          3. Kop Surat &amp; Dokumen
        </button>
        <button
          type="button"
          :class="activeTab === 'pro' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
          class="border-b-2 px-4 py-3 text-sm whitespace-nowrap transition flex items-center gap-1.5"
          @click="activeTab = 'pro'"
        >
          <Sparkles class="h-3.5 w-3.5" />
          <span>4. Paket &amp; Aktivasi</span>
        </button>
      </div>
    </header>

    <!-- Toast -->
    <Transition name="kb-toast">
      <div v-if="toastMsg" class="mx-auto mt-4 max-w-6xl px-4 sm:px-6">
        <div
          role="status"
          aria-live="polite"
          :class="
            toastType === 'error'
              ? 'border-status-negative-border bg-status-negative-bg text-status-negative'
              : 'border-status-positive-border bg-status-positive-bg text-status-positive'
          "
          class="rounded-xl border px-4 py-3 text-sm font-medium"
        >
          {{ toastMsg }}
        </div>
      </div>
    </Transition>

    <main v-if="evt" class="mx-auto max-w-6xl px-4 py-7 sm:px-6">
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
      />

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
