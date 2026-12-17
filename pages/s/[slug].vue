<script setup lang="ts">
import {
  Clock,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileDown,
  ShieldCheck,
  Sparkles
} from 'lucide-vue-next'
import { getPortalTheme } from '~/utils/themes'
import { formatIndonesianAnnouncementTime, formatIndonesianBirthDate, type IndonesiaTimezone } from '~/utils/timezone'

const route = useRoute()
const slug = computed(() => String(route.params.slug || ''))
const previewToken = computed(() => (typeof route.query.preview === 'string' ? route.query.preview : ''))

const { data: portal, error: fetchError, refresh } = await useFetch(
  () => `/api/public/events/${slug.value}`,
  {
    query: computed(() => (previewToken.value ? { preview: previewToken.value } : {}))
  }
)

const theme = computed(() => getPortalTheme(portal.value?.event?.themeColor))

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

onMounted(() => {
  timer = setInterval(async () => {
    nowTick.value = Date.now()
    if (portal.value && !portal.value.isOpen && remainingMs.value <= 0) {
      await refresh()
    }
  }, 1000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})

// Student check form
const nisn = ref('')
const birthDate = ref('')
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
    status: 'LULUS' | 'TIDAK LULUS' | 'DITUNDA'
    averageScore: number | null
    grades: { subject: string; score: number | string }[]
    customNote: string | null
  }
  graduationNote: string | null
  sklToken: string | null
  isPro: boolean
}

const resultData = ref<CheckResult | null>(null)
const resultDialogRef = ref<HTMLDialogElement | null>(null)
const { openDialog: openResultDialog, closeDialog: closeResultDialog } = useDialogLightDismiss(resultDialogRef)

function applyDemoHint(hint: { nisn: string; birthDate: string }) {
  nisn.value = hint.nisn
  birthDate.value = hint.birthDate
  checkError.value = ''
}

async function handleCheck() {
  checkError.value = ''
  checking.value = true
  try {
    const res = await $fetch<CheckResult>(`/api/public/events/${slug.value}/check`, {
      method: 'POST',
      body: {
        nisn: nisn.value,
        birthDate: birthDate.value,
        previewToken: previewToken.value || undefined
      }
    })
    resultData.value = res
    openResultDialog()
  } catch (err: any) {
    checkError.value =
      err?.data?.statusMessage || err?.statusMessage || 'Data siswa tidak ditemukan. Periksa NISN dan Tanggal Lahir.'
  } finally {
    checking.value = false
  }
}

useHead({
  title: computed(() =>
    portal.value ? `${portal.value.event.title} | ${portal.value.school.name}` : 'Portal Pengumuman Sekolah'
  )
})
</script>

<template>
  <div
    :class="`bg-gradient-to-br ${theme.bgPage}`"
    class="min-h-screen flex flex-col items-center justify-between px-4 py-10"
  >
    <!-- Preview Banner -->
    <div
      v-if="portal?.isPreview"
      class="mb-6 w-full max-w-xl rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-center text-xs font-semibold text-amber-900"
    >
      Mode Pratinjau Operator Aktif — Countdown dilewati &amp; statistik pembukaan siswa tidak dicatat.
    </div>

    <!-- Error 404 -->
    <div v-if="fetchError" class="my-auto w-full max-w-md rounded-2xl border border-hairline bg-white p-8 text-center shadow-sm">
      <h1 class="font-serif text-2xl font-medium text-navy-950">Portal Tidak Ditemukan</h1>
      <p class="mt-2 text-sm text-navy-600">
        Tautan pengumuman sekolah tidak valid atau belum dipublikasikan oleh operator sekolah.
      </p>
      <NuxtLink
        to="/"
        class="mt-6 inline-block rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white"
      >
        Kembali ke Kabary
      </NuxtLink>
    </div>

    <!-- Main Portal -->
    <main v-else-if="portal" class="my-auto w-full max-w-lg">
      <!-- School Header -->
      <div class="text-center">
        <img
          :src="portal.school.logoUrl || '/images/tut-wuri.png'"
          :alt="`Logo ${portal.school.name}`"
          class="mx-auto h-20 w-20 object-contain drop-shadow-sm"
        />
        <span
          :class="[theme.badgeBg, theme.badgeText]"
          class="mt-4 inline-block rounded-full px-3.5 py-1 text-xs font-bold tracking-wide uppercase"
        >
          Tahun Ajaran {{ portal.event.academicYear }}
        </span>
        <h1 class="mt-3 text-xl font-bold text-navy-700 sm:text-2xl">
          {{ portal.event.title }}
        </h1>
        <h2 :class="theme.primaryText" class="mt-1 font-serif text-3xl font-semibold sm:text-4xl">
          {{ portal.school.name }}
        </h2>
        <p v-if="portal.school.kabupaten" class="mt-1 text-xs text-navy-500">
          {{ portal.school.kabupaten }}{{ portal.school.npsn ? ` · NPSN ${portal.school.npsn}` : '' }}
        </p>
      </div>

      <!-- Locked Countdown Card -->
      <section
        v-if="!portal.isOpen"
        class="mt-8 rounded-3xl border border-hairline bg-white p-6 sm:p-8 text-center shadow-xl"
      >
        <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
          <Clock class="h-6 w-6" />
        </div>
        <h3 class="mt-4 text-lg font-bold text-navy-950">Pengumuman Belum Dibuka</h3>
        <p class="mt-1.5 text-sm text-navy-600">
          Portal akan dibuka serentak oleh server pada:
        </p>
        <p class="mt-1 text-sm font-bold text-navy-900">
          {{ formatIndonesianAnnouncementTime(portal.event.announcementAt, portal.event.timezone as IndonesiaTimezone) }}
        </p>

        <div class="mt-6 grid grid-cols-4 gap-2 sm:gap-3">
          <div class="rounded-2xl bg-canvas p-3">
            <span class="block font-mono text-2xl font-bold text-navy-950 sm:text-3xl">{{ countdownParts.days }}</span>
            <span class="text-[11px] font-semibold uppercase text-navy-500">Hari</span>
          </div>
          <div class="rounded-2xl bg-canvas p-3">
            <span class="block font-mono text-2xl font-bold text-navy-950 sm:text-3xl">{{ String(countdownParts.hours).padStart(2, '0') }}</span>
            <span class="text-[11px] font-semibold uppercase text-navy-500">Jam</span>
          </div>
          <div class="rounded-2xl bg-canvas p-3">
            <span class="block font-mono text-2xl font-bold text-navy-950 sm:text-3xl">{{ String(countdownParts.minutes).padStart(2, '0') }}</span>
            <span class="text-[11px] font-semibold uppercase text-navy-500">Menit</span>
          </div>
          <div class="rounded-2xl bg-canvas p-3">
            <span class="block font-mono text-2xl font-bold text-red-600 sm:text-3xl">{{ String(countdownParts.seconds).padStart(2, '0') }}</span>
            <span class="text-[11px] font-semibold uppercase text-navy-500">Detik</span>
          </div>
        </div>

        <p v-if="portal.event.welcomeNote" class="mt-6 text-xs leading-relaxed text-navy-500">
          {{ portal.event.welcomeNote }}
        </p>
      </section>

      <!-- Open Verification Form -->
      <section
        v-else
        :class="theme.accentBorder"
        class="mt-8 rounded-3xl border bg-white p-6 sm:p-8 shadow-xl"
      >
        <p v-if="portal.event.welcomeNote" class="mb-5 text-sm leading-relaxed text-navy-600">
          {{ portal.event.welcomeNote }}
        </p>

        <!-- Demo Quick Fill Pills (ONLY for Demo Events) -->
        <div v-if="portal.demoHints?.length" class="mb-5 rounded-2xl border border-navy-100 bg-navy-50/60 p-3.5">
          <p class="flex items-center gap-1.5 text-xs font-bold text-navy-800 mb-2">
            <Sparkles class="h-3.5 w-3.5" />
            <span>Isi Otomatis Data Simulasi:</span>
          </p>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="hint in portal.demoHints"
              :key="hint.nisn"
              type="button"
              class="rounded-lg border border-navy-200 bg-white px-2.5 py-1 text-xs font-semibold text-navy-800 hover:bg-navy-100 transition"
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
          class="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {{ checkError }}
        </div>

        <form class="space-y-4" @submit.prevent="handleCheck">
          <div>
            <label for="student-nisn" class="block text-sm font-semibold text-navy-800">
              NISN / Nomor Peserta
            </label>
            <input
              id="student-nisn"
              v-model="nisn"
              name="nisn"
              type="text"
              inputmode="numeric"
              autocorrect="off"
              autocapitalize="none"
              spellcheck="false"
              required
              placeholder="Contoh: 0134567890"
              :class="theme.ringFocus"
              class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-navy-200 px-4 py-2.5 text-base font-mono text-navy-900 focus:outline-none focus:ring-2"
              @input="checkError = ''"
            />
          </div>

          <div>
            <label for="student-birthdate" class="block text-sm font-semibold text-navy-800">
              Tanggal Lahir
            </label>
            <input
              id="student-birthdate"
              v-model="birthDate"
              name="birthDate"
              type="date"
              required
              :class="theme.ringFocus"
              class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-navy-200 px-4 py-2.5 text-base text-navy-900 focus:outline-none focus:ring-2"
              @input="checkError = ''"
            />
          </div>

          <button
            type="submit"
            :disabled="checking"
            :class="theme.primaryBtn"
            class="mt-2 inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold shadow-sm disabled:opacity-60 transition"
          >
            <Search class="h-4 w-4" />
            <span>{{ checking ? 'Memeriksa Data...' : 'Lihat Hasil Pengumuman' }}</span>
          </button>
        </form>
      </section>
    </main>

    <!-- Footer -->
    <footer class="mt-12 text-center text-xs text-navy-500">
      <p>&copy; {{ new Date().getFullYear() }} {{ portal?.school?.name || 'Portal Sekolah' }}</p>
      <p v-if="portal?.event?.plan !== 'PRO'" class="mt-1">
        Powered by <NuxtLink to="/" class="font-semibold text-navy-800 hover:underline">Kabary · Awanbeo</NuxtLink>
      </p>
      <p v-else class="mt-1 inline-flex items-center gap-1 text-navy-400">
        <ShieldCheck class="h-3.5 w-3.5" />
        <span>Terverifikasi oleh Kabary Digital</span>
      </p>
    </footer>

    <!-- Native Result Modal -->
    <dialog
      ref="resultDialogRef"
      closedby="any"
      aria-labelledby="result-modal-title"
      class="w-full max-w-lg rounded-3xl border border-hairline bg-white p-6 sm:p-8 shadow-2xl"
    >
      <div v-if="resultData" class="space-y-5">
        <div class="flex items-start justify-between gap-4">
          <h1 id="result-modal-title" class="font-serif text-2xl font-medium text-navy-950">
            Hasil Pengumuman
          </h1>
          <button
            type="button"
            aria-label="Tutup hasil pengumuman"
            class="rounded-xl p-1.5 text-navy-400 hover:bg-navy-50 hover:text-navy-900 text-xl leading-none"
            @click="closeResultDialog"
          >
            &times;
          </button>
        </div>

        <!-- Status Banner -->
        <div
          v-if="resultData.student.status === 'LULUS'"
          class="flex items-center gap-3 rounded-2xl bg-emerald-600 px-4 py-3.5 text-white"
        >
          <CheckCircle2 class="h-7 w-7 shrink-0" />
          <div>
            <p class="text-xs uppercase tracking-wider opacity-90">Status Kelulusan</p>
            <p class="text-lg font-extrabold">SELAMAT! ANDA DINYATAKAN LULUS</p>
          </div>
        </div>
        <div
          v-else-if="resultData.student.status === 'DITUNDA'"
          class="flex items-center gap-3 rounded-2xl bg-amber-500 px-4 py-3.5 text-white"
        >
          <AlertTriangle class="h-7 w-7 shrink-0" />
          <div>
            <p class="text-xs uppercase tracking-wider opacity-90">Status Pengumuman</p>
            <p class="text-lg font-extrabold">PENGUMUMAN DITUNDA</p>
          </div>
        </div>
        <div
          v-else
          class="flex items-center gap-3 rounded-2xl bg-red-600 px-4 py-3.5 text-white"
        >
          <XCircle class="h-7 w-7 shrink-0" />
          <div>
            <p class="text-xs uppercase tracking-wider opacity-90">Status Kelulusan</p>
            <p class="text-lg font-extrabold">MOHON MAAF, TIDAK LULUS</p>
          </div>
        </div>

        <!-- Student Biodata -->
        <div class="rounded-2xl border border-hairline bg-canvas/50 p-4 text-sm">
          <dl class="grid grid-cols-3 gap-y-2">
            <dt class="font-semibold text-navy-600">Nama Siswa</dt>
            <dd class="col-span-2 font-bold text-navy-950">{{ resultData.student.name }}</dd>

            <dt class="font-semibold text-navy-600">NISN</dt>
            <dd class="col-span-2 font-mono text-navy-900">{{ resultData.student.nisn }}</dd>

            <dt class="font-semibold text-navy-600">Tanggal Lahir</dt>
            <dd class="col-span-2 text-navy-900">{{ formatIndonesianBirthDate(resultData.student.birthDate) }}</dd>

            <template v-if="resultData.student.className">
              <dt class="font-semibold text-navy-600">Kelas</dt>
              <dd class="col-span-2 text-navy-900">{{ resultData.student.className }}</dd>
            </template>

            <template v-if="resultData.student.averageScore !== null">
              <dt class="font-semibold text-navy-600">Rata-rata</dt>
              <dd class="col-span-2 font-bold text-navy-950">{{ resultData.student.averageScore }}</dd>
            </template>
          </dl>
        </div>

        <!-- Grades Table if available -->
        <div v-if="resultData.student.grades.length > 0" class="max-h-48 overflow-y-auto rounded-2xl border border-hairline">
          <table class="w-full text-left text-xs">
            <thead class="bg-canvas text-navy-600">
              <tr>
                <th class="px-3.5 py-2 font-semibold">Mata Pelajaran</th>
                <th class="px-3.5 py-2 text-right font-semibold">Nilai</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-hairline">
              <tr v-for="g in resultData.student.grades" :key="g.subject">
                <td class="px-3.5 py-2 text-navy-900">{{ g.subject }}</td>
                <td class="px-3.5 py-2 text-right font-mono font-semibold text-navy-950">{{ g.score }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Custom / School Note -->
        <div
          v-if="resultData.student.customNote || resultData.graduationNote"
          class="rounded-xl border border-navy-100 bg-navy-50/50 px-4 py-3 text-xs leading-relaxed text-navy-800"
        >
          {{ resultData.student.customNote || resultData.graduationNote }}
        </div>

        <!-- Actions -->
        <div class="flex flex-col gap-2.5 sm:flex-row">
          <NuxtLink
            v-if="resultData.sklToken"
            :to="`/skl/${resultData.sklToken}${previewToken ? `?preview=${previewToken}` : ''}`"
            target="_blank"
            class="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white hover:bg-navy-800 transition"
          >
            <FileDown class="h-4 w-4" />
            <span>Cetak / Unduh PDF SKL Resmi</span>
          </NuxtLink>
          <button
            type="button"
            class="rounded-xl border border-hairline px-5 py-3 text-sm font-semibold text-navy-700 hover:bg-navy-50"
            @click="closeResultDialog"
          >
            Tutup
          </button>
        </div>
      </div>
    </dialog>
  </div>
</template>
