<script setup lang="ts">
import {
  Clock,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileDown,
  ShieldCheck,
  Sparkles,
  Loader2,
  AlertCircle,
  X
} from 'lucide-vue-next'
import { getPortalTheme } from '~/utils/themes'
import { formatIndonesianAnnouncementTime, formatIndonesianBirthDate, type IndonesiaTimezone } from '~/utils/timezone'

const route = useRoute()
const config = useRuntimeConfig()
const slug = computed(() => String(route.params.slug || ''))
const previewToken = computed(() => (typeof route.query.preview === 'string' ? route.query.preview : ''))
const appUrl = String(config.public.appUrl || 'https://kabary.awanbeo.my.id').replace(/\/+$/, '')
const ogImageUrl = `${appUrl}/images/og-kabary.png`

const { data: portal, pending, error: fetchError, refresh } = await useFetch(
  () => `/api/public/events/${slug.value}`,
  {
    query: computed(() => (previewToken.value ? { preview: previewToken.value } : {}))
  }
)

const logoFailed = ref(false)
watch(() => portal.value?.school?.logoUrl, () => {
  logoFailed.value = false
})

const theme = computed(() => getPortalTheme(portal.value?.event?.themeColor))
const primaryKeyLabel = computed(() => portal.value?.event?.primaryKeyLabel || 'NISN')
const secondaryKeyMode = computed(() => portal.value?.event?.secondaryKeyMode || 'BIRTH_DATE')
const secondaryKeyLabel = computed(() =>
  secondaryKeyMode.value === 'ACCESS_CODE'
    ? portal.value?.event?.secondaryKeyLabel || 'PIN / Kode Akses'
    : 'Tanggal Lahir'
)

// Server-offset countdown
const serverOffsetMs = ref(0)
const nowTick = ref(Date.now())
let timer: ReturnType<typeof setInterval> | null = null

watch(
  () => portal.value?.serverNow,
  (serverNow) => {
    if (serverNow) {
      serverOffsetMs.value = Date.parse(serverNow) - Date.now()
    }
  },
  { immediate: true }
)

const targetMs = computed(() =>
  portal.value?.event?.announcementAt ? Date.parse(portal.value.event.announcementAt) : 0
)

const remainingMs = computed(() => {
  if (!portal.value || portal.value.isOpen) return 0
  return Math.max(0, targetMs.value - (nowTick.value + serverOffsetMs.value))
})

const countdownParts = computed(() => {
  const diff = remainingMs.value
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  const seconds = Math.floor((diff % (1000 * 60)) / 1000)
  return { days, hours, minutes, seconds }
})

const refreshingPortal = ref(false)
let nextRetryAt = 0

function stopCountdownTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

onMounted(() => {
  if (portal.value?.isOpen) return
  timer = setInterval(async () => {
    nowTick.value = Date.now()
    if (portal.value?.isOpen) {
      stopCountdownTimer()
      return
    }
    if (portal.value && remainingMs.value <= 0 && !refreshingPortal.value && Date.now() >= nextRetryAt) {
      refreshingPortal.value = true
      nextRetryAt = Date.now() + 3000
      try {
        await refresh()
        if (portal.value?.isOpen) {
          stopCountdownTimer()
        }
      } finally {
        refreshingPortal.value = false
      }
    }
  }, 1000)
})

onUnmounted(() => {
  stopCountdownTimer()
})

// Student check form
const primaryKey = ref('')
const secondaryKey = ref('')
const checking = ref(false)
const checkError = ref('')

interface CheckResult {
  student: {
    nisn: string
    name: string
    birthDate: string
    birthPlace: string | null
    className: string | null
    examNumber: string | null
    status: string
    averageScore: number | null
    grades: { subject: string; score: number | string }[]
    extraFields: Record<string, string> | null
    customNote: string | null
  }
  graduationNote: string | null
  docToken: string | null
  sklToken: string | null
  isPro: boolean
}

const resultData = ref<CheckResult | null>(null)
const resultDialogRef = ref<HTMLDialogElement | null>(null)
const { openDialog: openResultDialog, closeDialog: closeResultDialog } = useDialogLightDismiss(resultDialogRef)

function applyDemoHint(hint: { primaryKey: string; secondaryKey: string }) {
  primaryKey.value = hint.primaryKey
  secondaryKey.value = hint.secondaryKey
  checkError.value = ''
}

function getStatusVariant(status: string): 'positive' | 'pending' | 'negative' {
  const upper = (status || '').toUpperCase()
  if (['LULUS', 'DITERIMA', 'LOLOS', 'TERDAFTAR'].includes(upper)) return 'positive'
  if (['DITUNDA', 'CADANGAN', 'VERIFIKASI'].includes(upper)) return 'pending'
  return 'negative'
}

function getStatusHeadline(status: string): string {
  const upper = (status || '').toUpperCase()
  if (upper === 'LULUS') return 'SELAMAT! DINYATAKAN LULUS'
  if (upper === 'DITERIMA') return 'SELAMAT! DINYATAKAN DITERIMA'
  if (upper === 'LOLOS') return 'SELAMAT! DINYATAKAN LOLOS'
  if (upper === 'TERDAFTAR') return 'PENEMPATAN KELAS RESMI'
  if (upper === 'CADANGAN') return 'STATUS CADANGAN'
  if (upper === 'VERIFIKASI') return 'DALAM PROSES VERIFIKASI'
  if (upper === 'DITUNDA') return 'PENGUMUMAN DITUNDA'
  if (upper === 'BELUM DITERIMA') return 'BELUM DITERIMA'
  return 'MOHON MAAF, TIDAK LULUS'
}

async function handleCheck() {
  checkError.value = ''

  if (!primaryKey.value.trim()) {
    checkError.value = `${primaryKeyLabel.value} wajib diisi.`
    return
  }
  if (secondaryKeyMode.value !== 'NONE' && !secondaryKey.value.trim()) {
    checkError.value = `${secondaryKeyLabel.value} wajib diisi.`
    return
  }

  checking.value = true
  try {
    const res = await $fetch<CheckResult>(`/api/public/events/${slug.value}/check`, {
      method: 'POST',
      body: {
        primaryKey: primaryKey.value,
        secondaryKey: secondaryKeyMode.value === 'NONE' ? undefined : secondaryKey.value,
        previewToken: previewToken.value || undefined
      }
    })
    resultData.value = res
    openResultDialog()
  } catch (err: any) {
    checkError.value =
      err?.data?.statusMessage ||
      err?.statusMessage ||
      `Data tidak ditemukan. Pastikan ${primaryKeyLabel.value} sudah sesuai.`
  } finally {
    checking.value = false
  }
}

useSeoMeta({
  title: () =>
    portal.value ? `${portal.value.event.title} | ${portal.value.school.name}` : 'Portal Pengumuman Resmi | Kabary',
  description: () =>
    portal.value
      ? `Portal pengumuman resmi ${portal.value.event.title} — ${portal.value.school.name} Tahun Ajaran ${portal.value.event.academicYear}.`
      : 'Portal pengumuman resmi sekolah ber-QR Code oleh Kabary by Awanbeo.',
  ogTitle: () =>
    portal.value ? `${portal.value.event.title} — ${portal.value.school.name}` : 'Portal Pengumuman Resmi',
  ogDescription: () =>
    portal.value?.event?.welcomeNote ||
    'Masukkan data peserta untuk melihat pengumuman resmi dan mengunduh dokumen ber-QR Code.',
  ogType: 'website',
  ogUrl: () => `${appUrl}/s/${slug.value}`,
  ogImage: ogImageUrl,
  twitterCard: 'summary_large_image'
})

useHead({
  link: [{ rel: 'canonical', href: computed(() => `${appUrl}/s/${slug.value}`) }]
})
</script>

<template>
  <div
    :class="`bg-gradient-to-br ${theme.bgPage}`"
    class="min-h-screen flex flex-col items-center justify-between px-4 py-10 text-ink"
  >
    <!-- Preview Banner -->
    <div
      v-if="portal?.isPreview"
      class="mb-6 w-full max-w-xl rounded-xl border border-status-pending-border bg-status-pending-bg px-4 py-2.5 text-center text-xs font-semibold text-status-pending"
    >
      Mode Pratinjau Operator Aktif — Countdown dilewati &amp; statistik pembukaan peserta tidak dicatat.
    </div>

    <!-- Loading State -->
    <div
      v-if="pending && !portal"
      class="my-auto w-full max-w-md rounded-3xl border border-hairline bg-surface p-10 text-center shadow-sm"
    >
      <Loader2 class="mx-auto h-7 w-7 animate-spin text-primary" aria-hidden="true" />
      <p class="mt-3 text-sm font-medium text-ink-muted">Memuat portal pengumuman...</p>
    </div>

    <!-- Error 404 -->
    <div v-else-if="fetchError" class="my-auto w-full max-w-md rounded-2xl border border-hairline bg-surface p-8 text-center shadow-sm">
      <h1 class="font-serif text-2xl font-medium text-ink">Portal Tidak Ditemukan</h1>
      <p class="mt-2 text-sm text-ink-muted">
        Tautan pengumuman tidak valid atau belum dipublikasikan oleh operator sekolah.
      </p>
      <NuxtLink
        to="/"
        class="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover transition"
      >
        Kembali ke Kabary
      </NuxtLink>
    </div>

    <!-- Main Portal -->
    <main v-else-if="portal" class="my-auto w-full max-w-lg kb-enter">
      <!-- School Header -->
      <div class="text-center">
        <img
          :src="logoFailed ? '/images/tut-wuri.png' : (portal.school.logoUrl || '/images/tut-wuri.png')"
          :alt="`Logo ${portal.school.name}`"
          class="mx-auto h-20 w-20 object-contain drop-shadow-sm"
          @error="logoFailed = true"
        />
        <span
          :class="[theme.badgeBg, theme.badgeText]"
          class="mt-4 inline-block rounded-full px-3.5 py-1 text-xs font-bold tracking-wide uppercase"
        >
          Tahun Ajaran {{ portal.event.academicYear }}
        </span>
        <h1 class="mt-3 text-xl font-bold text-ink sm:text-2xl">
          {{ portal.event.title }}
        </h1>
        <h2 :class="theme.primaryText" class="mt-1 font-serif text-3xl font-semibold sm:text-4xl">
          {{ portal.school.name }}
        </h2>
        <p v-if="portal.school.kabupaten" class="mt-1 text-xs text-ink-muted">
          {{ portal.school.kabupaten }}{{ portal.school.npsn ? ` · NPSN ${portal.school.npsn}` : '' }}
        </p>
      </div>

      <!-- Locked Countdown Card -->
      <section
        v-if="!portal.isOpen"
        class="mt-8 rounded-3xl border border-hairline bg-surface p-6 sm:p-8 text-center shadow-[0_8px_24px_-8px_rgba(15,37,43,0.08)]"
      >
        <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <Clock class="h-6 w-6" />
        </div>
        <div class="mt-3 inline-flex items-center gap-2 rounded-full border border-status-pending-border bg-status-pending-bg px-3 py-1 text-[11px] font-semibold text-status-pending">
          <span class="relative flex h-2 w-2">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
            <span class="relative inline-flex rounded-full h-2 w-2 bg-accent"></span>
          </span>
          <span>Terkunci Jam Server ({{ portal.event.timezone }})</span>
        </div>
        <h3 class="mt-3 text-lg font-bold text-ink">Pengumuman Belum Dibuka</h3>
        <p class="mt-1.5 text-sm text-ink-muted">
          Portal akan terbuka otomatis sesuai jadwal resmi sekolah:
        </p>
        <p class="mt-1 text-sm font-bold text-ink">
          {{ formatIndonesianAnnouncementTime(portal.event.announcementAt, portal.event.timezone as IndonesiaTimezone) }}
        </p>

        <div class="mt-6 grid grid-cols-4 gap-2 sm:gap-3">
          <div class="rounded-2xl border border-hairline bg-canvas p-3">
            <span class="block font-mono tabular-nums text-2xl font-bold text-ink sm:text-3xl">{{ countdownParts.days }}</span>
            <span class="text-[11px] font-semibold uppercase text-ink-muted">Hari</span>
          </div>
          <div class="rounded-2xl border border-hairline bg-canvas p-3">
            <span class="block font-mono tabular-nums text-2xl font-bold text-ink sm:text-3xl">{{ String(countdownParts.hours).padStart(2, '0') }}</span>
            <span class="text-[11px] font-semibold uppercase text-ink-muted">Jam</span>
          </div>
          <div class="rounded-2xl border border-hairline bg-canvas p-3">
            <span class="block font-mono tabular-nums text-2xl font-bold text-ink sm:text-3xl">{{ String(countdownParts.minutes).padStart(2, '0') }}</span>
            <span class="text-[11px] font-semibold uppercase text-ink-muted">Menit</span>
          </div>
          <div class="rounded-2xl border border-hairline bg-canvas p-3">
            <span class="block font-mono tabular-nums text-2xl font-bold text-status-negative sm:text-3xl">{{ String(countdownParts.seconds).padStart(2, '0') }}</span>
            <span class="text-[11px] font-semibold uppercase text-ink-muted">Detik</span>
          </div>
        </div>

        <p v-if="portal.event.welcomeNote" class="mt-6 text-xs leading-relaxed text-ink-muted">
          {{ portal.event.welcomeNote }}
        </p>
      </section>

      <!-- Open Verification Form -->
      <section
        v-else
        :class="theme.accentBorder"
        class="mt-8 rounded-3xl border bg-surface p-6 sm:p-8 shadow-[0_8px_24px_-8px_rgba(15,37,43,0.08)]"
      >
        <p v-if="portal.event.welcomeNote" class="mb-5 text-sm leading-relaxed text-ink-muted">
          {{ portal.event.welcomeNote }}
        </p>

        <!-- Demo Quick Fill Pills (ONLY for Demo Events) -->
        <div v-if="portal.demoHints?.length" class="mb-5 rounded-2xl border border-hairline bg-canvas p-3.5">
          <p class="flex items-center gap-1.5 text-xs font-bold text-ink mb-2">
            <Sparkles class="h-3.5 w-3.5 text-accent" />
            <span>Isi Otomatis Data Simulasi:</span>
          </p>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="hint in portal.demoHints"
              :key="hint.primaryKey"
              type="button"
              class="kb-btn rounded-lg border border-hairline bg-surface px-2.5 py-1 text-xs font-semibold text-ink hover:border-primary hover:bg-primary-soft hover:text-primary"
              @click="applyDemoHint(hint)"
            >
              {{ hint.label }}
            </button>
          </div>
        </div>

        <div
          v-if="checkError"
          role="alert"
          aria-live="polite"
          class="mb-4 flex items-start gap-2.5 rounded-xl border border-status-negative-border bg-status-negative-bg px-4 py-3 text-sm text-status-negative"
        >
          <AlertCircle class="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{{ checkError }}</span>
        </div>

        <form class="space-y-4" novalidate @submit.prevent="handleCheck">
          <div>
            <label for="student-primary-key" class="block text-sm font-semibold text-ink">
              {{ primaryKeyLabel }}
            </label>
            <input
              id="student-primary-key"
              v-model="primaryKey"
              name="primaryKey"
              type="text"
              autocorrect="off"
              autocapitalize="none"
              spellcheck="false"
              :placeholder="primaryKeyLabel.toUpperCase().includes('NISN') ? 'Contoh: 0134567890' : `Masukkan ${primaryKeyLabel}`"
              :class="theme.ringFocus"
              class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-4 py-2.5 text-base font-mono text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2"
              @input="checkError = ''"
            />
          </div>

          <div v-if="secondaryKeyMode === 'BIRTH_DATE'">
            <label for="student-secondary-key" class="block text-sm font-semibold text-ink">
              Tanggal Lahir
            </label>
            <input
              id="student-secondary-key"
              v-model="secondaryKey"
              name="secondaryKey"
              type="date"
              :class="theme.ringFocus"
              class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-4 py-2.5 text-base text-ink focus:outline-none focus:ring-2"
              @input="checkError = ''"
            />
          </div>

          <div v-else-if="secondaryKeyMode === 'ACCESS_CODE'">
            <label for="student-secondary-pin" class="block text-sm font-semibold text-ink">
              {{ secondaryKeyLabel }}
            </label>
            <input
              id="student-secondary-pin"
              v-model="secondaryKey"
              name="secondaryKey"
              type="text"
              autocorrect="off"
              autocapitalize="none"
              spellcheck="false"
              placeholder="Masukkan PIN / Kode Akses"
              :class="theme.ringFocus"
              class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-4 py-2.5 text-base font-mono text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2"
              @input="checkError = ''"
            />
          </div>

          <button
            type="submit"
            :disabled="checking"
            :aria-busy="checking"
            :class="theme.primaryBtn"
            class="kb-btn mt-2 inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Loader2 v-if="checking" class="h-4 w-4 animate-spin" aria-hidden="true" />
            <Search v-else class="h-4 w-4" aria-hidden="true" />
            <span>{{ checking ? 'Memeriksa Data...' : 'Buka Amplop Kabar' }}</span>
          </button>
        </form>
      </section>
    </main>

    <!-- Footer -->
    <footer class="mt-12 text-center text-xs text-ink-muted">
      <p>&copy; {{ new Date().getFullYear() }} {{ portal?.school?.name || 'Portal Instansi' }}</p>
      <p v-if="!portal?.event?.isPro" class="mt-1">
        Powered by <NuxtLink to="/" class="font-semibold text-primary hover:underline">Kabary · Awanbeo</NuxtLink>
      </p>
      <p v-else class="mt-1 inline-flex items-center gap-1 text-ink-muted">
        <ShieldCheck class="h-3.5 w-3.5 text-secondary" />
        <span>Terverifikasi oleh Kabary Digital</span>
      </p>
    </footer>

    <!-- Native Modal "Amplop Kabar" -->
    <dialog
      ref="resultDialogRef"
      closedby="any"
      aria-labelledby="result-modal-title"
      class="w-[calc(100%-1.5rem)] max-w-lg rounded-3xl border border-hairline border-t-4 border-t-accent bg-surface p-5 sm:p-8 shadow-2xl"
    >
      <div v-if="resultData" class="space-y-5">
        <div class="flex items-start justify-between gap-4">
          <div class="flex items-center gap-2.5">
            <BrandMark :size="28" />
            <div>
              <p class="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                {{ portal?.school?.name }}
              </p>
              <h2 id="result-modal-title" class="font-serif text-xl font-medium text-ink">
                Kabar Resmi Peserta
              </h2>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup hasil pengumuman"
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-ink-muted hover:bg-canvas hover:text-ink transition-colors"
            @click="closeResultDialog"
          >
            <X class="h-5 w-5" />
          </button>
        </div>

        <!-- Status Banner (WCAG AA locked semantic colors) -->
        <div
          v-if="getStatusVariant(resultData.student.status) === 'positive'"
          class="flex items-center gap-3 rounded-2xl border border-status-positive-border bg-status-positive-bg px-4 py-3.5 text-status-positive"
        >
          <CheckCircle2 class="h-7 w-7 shrink-0" />
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-wider">Hasil Resmi</p>
            <p class="text-base font-extrabold sm:text-lg">{{ getStatusHeadline(resultData.student.status) }}</p>
          </div>
        </div>
        <div
          v-else-if="getStatusVariant(resultData.student.status) === 'pending'"
          class="flex items-center gap-3 rounded-2xl border border-status-pending-border bg-status-pending-bg px-4 py-3.5 text-status-pending"
        >
          <AlertTriangle class="h-7 w-7 shrink-0" />
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-wider">Status Pengumuman</p>
            <p class="text-base font-extrabold sm:text-lg">{{ getStatusHeadline(resultData.student.status) }}</p>
          </div>
        </div>
        <div
          v-else
          class="flex items-center gap-3 rounded-2xl border border-status-negative-border bg-status-negative-bg px-4 py-3.5 text-status-negative"
        >
          <XCircle class="h-7 w-7 shrink-0" />
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-wider">Hasil Resmi</p>
            <p class="text-base font-extrabold sm:text-lg">{{ getStatusHeadline(resultData.student.status) }}</p>
          </div>
        </div>

        <!-- Student Biodata -->
        <div class="rounded-2xl border border-hairline bg-canvas p-4 text-sm">
          <dl class="grid grid-cols-3 gap-y-2">
            <dt class="font-semibold text-ink-muted">Nama Peserta</dt>
            <dd class="col-span-2 font-bold text-ink">{{ resultData.student.name }}</dd>

            <dt class="font-semibold text-ink-muted">{{ primaryKeyLabel }}</dt>
            <dd class="col-span-2 font-mono text-ink">{{ resultData.student.nisn }}</dd>

            <template v-if="resultData.student.birthDate">
              <dt class="font-semibold text-ink-muted">Tanggal Lahir</dt>
              <dd class="col-span-2 text-ink">{{ formatIndonesianBirthDate(resultData.student.birthDate) }}</dd>
            </template>

            <template v-if="resultData.student.className">
              <dt class="font-semibold text-ink-muted">Kelas / Kelompok</dt>
              <dd class="col-span-2 text-ink">{{ resultData.student.className }}</dd>
            </template>

            <template v-if="resultData.student.averageScore !== null">
              <dt class="font-semibold text-ink-muted">Rata-rata</dt>
              <dd class="col-span-2 font-bold text-ink tabular-nums">{{ resultData.student.averageScore }}</dd>
            </template>

            <template v-for="(val, key) in resultData.student.extraFields || {}" :key="key">
              <dt class="font-semibold text-ink-muted">{{ key }}</dt>
              <dd class="col-span-2 text-ink">{{ val }}</dd>
            </template>
          </dl>
        </div>

        <!-- Grades Table if available -->
        <div v-if="resultData.student.grades.length > 0" class="max-h-48 overflow-y-auto rounded-2xl border border-hairline">
          <table class="w-full text-left text-xs">
            <thead class="bg-canvas text-ink-muted">
              <tr>
                <th class="px-3.5 py-2 font-semibold">Mata Pelajaran</th>
                <th class="px-3.5 py-2 text-right font-semibold">Nilai</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-hairline">
              <tr v-for="g in resultData.student.grades" :key="g.subject">
                <td class="px-3.5 py-2 text-ink">{{ g.subject }}</td>
                <td class="px-3.5 py-2 text-right font-mono font-semibold text-ink tabular-nums">{{ g.score }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Custom / School Note -->
        <div
          v-if="resultData.student.customNote || resultData.graduationNote"
          class="rounded-xl border border-hairline bg-canvas px-4 py-3 text-xs leading-relaxed text-ink"
        >
          {{ resultData.student.customNote || resultData.graduationNote }}
        </div>

        <!-- Actions -->
        <div class="flex flex-col gap-2.5 sm:flex-row">
          <NuxtLink
            v-if="resultData.docToken || resultData.sklToken"
            :to="`/doc/${resultData.docToken || resultData.sklToken}${previewToken ? `?preview=${previewToken}` : ''}`"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover transition"
          >
            <FileDown class="h-4 w-4" />
            <span>Cetak / Unduh Dokumen Resmi (PDF)</span>
          </NuxtLink>
          <button
            type="button"
            class="min-h-[48px] rounded-xl border border-hairline px-5 py-3 text-sm font-semibold text-ink hover:bg-canvas"
            @click="closeResultDialog"
          >
            Tutup
          </button>
        </div>
      </div>
    </dialog>
  </div>
</template>
