<script setup lang="ts">
import {
  Plus,
  ExternalLink,
  Copy,
  Check,
  LogOut,
  Users,
  Calendar,
  Sparkles,
  Settings,
  KeyRound,
  Award,
  X
} from 'lucide-vue-next'
import { formatIndonesianAnnouncementTime, type IndonesiaTimezone } from '~/utils/timezone'

useSeoMeta({
  title: 'Dashboard Operator Sekolah | Kabary by Awanbeo',
  robots: 'noindex, nofollow'
})

const route = useRoute()
const showWelcomeBanner = ref(route.query.welcome === '1')

const { data: meData, refresh: refreshMe } = await useFetch('/api/auth/me')
if (!meData.value?.school) {
  await navigateTo('/login')
}

const { data: eventsData, refresh: refreshEvents } = await useFetch('/api/dashboard/events')

const school = computed(() => meData.value?.school as any)
const events = computed(() => (eventsData.value?.events || []) as any[])
const quota = computed(() => (eventsData.value?.quota || {
  plan: school.value?.plan || 'FREE',
  addons: school.value?.addons || {},
  activeCount: events.value.filter((e) => e.status !== 'ARCHIVED').length,
  maxActive: (school.value?.plan || 'FREE') === 'PRO' ? null : 1,
  maxStudentsPerEvent: (school.value?.plan || 'FREE') === 'PRO' ? null : 50
}))

const isPro = computed(() => quota.value.plan === 'PRO')

const totalStudents = computed(() =>
  events.value.reduce((acc, e) => acc + Number(e.total_students || 0), 0)
)
const totalChecked = computed(() =>
  events.value.reduce((acc, e) => acc + Number(e.checked_students || 0), 0)
)

const createDialogRef = ref<HTMLDialogElement | null>(null)
const { openDialog: openCreateDialog, closeDialog: closeCreateDialog } = useDialogLightDismiss(createDialogRef)

const redeemDialogRef = ref<HTMLDialogElement | null>(null)
const { openDialog: openRedeemDialog, closeDialog: closeRedeemDialog } = useDialogLightDismiss(redeemDialogRef)

const newTitle = ref('')
const newType = ref('KELULUSAN')
const newYear = ref('2025/2026')
const newTimezone = ref<IndonesiaTimezone>('WIB')
const newDateLocal = ref('2026-06-02T20:00')
const creating = ref(false)
const createError = ref('')
const copiedSlug = ref('')

const licenseCode = ref('')
const redeeming = ref(false)
const redeemError = ref('')
const redeemSuccess = ref('')

async function handleCreateEvent() {
  createError.value = ''
  creating.value = true
  try {
    const res = await $fetch<{ id: string }>('/api/dashboard/events', {
      method: 'POST',
      body: {
        title: newTitle.value,
        event_type: newType.value,
        academic_year: newYear.value,
        timezone: newTimezone.value,
        announcement_local: newDateLocal.value
      }
    })
    closeCreateDialog()
    await refreshEvents()
    await navigateTo(`/dashboard/events/${res.id}`)
  } catch (err: any) {
    createError.value = err?.data?.statusMessage || 'Gagal membuat event pengumuman.'
  } finally {
    creating.value = false
  }
}

async function handleRedeemLicense() {
  redeemError.value = ''
  redeemSuccess.value = ''
  redeeming.value = true
  try {
    const res = await $fetch<{ scope: string; plan: string }>('/api/dashboard/redeem', {
      method: 'POST',
      body: { code: licenseCode.value }
    })
    licenseCode.value = ''
    redeemSuccess.value =
      res.scope === 'PRO_ACCOUNT'
        ? 'Paket Pro Sekolah berhasil diaktifkan permanen untuk akun ini.'
        : 'Add-on berhasil diaktifkan untuk akun sekolah Anda.'
    await Promise.all([refreshMe(), refreshEvents()])
  } catch (err: any) {
    redeemError.value = err?.data?.statusMessage || 'Kode lisensi tidak dapat digunakan.'
  } finally {
    redeeming.value = false
  }
}

async function copyPortalUrl(slug: string) {
  const url = `${window.location.origin}/s/${slug}`
  await navigator.clipboard.writeText(url)
  copiedSlug.value = slug
  setTimeout(() => {
    copiedSlug.value = ''
  }, 2000)
}

async function handleLogout() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  await navigateTo('/login')
}
</script>

<template>
  <div class="min-h-screen bg-canvas text-ink">
    <!-- Topbar -->
    <header class="border-b border-hairline bg-surface">
      <div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div class="flex items-center gap-3">
          <NuxtLink to="/" class="inline-flex items-center" aria-label="Beranda Kabary">
            <BrandMark :size="36" />
          </NuxtLink>
          <div>
            <p class="text-sm font-bold text-ink">{{ school?.name || 'Dashboard Sekolah' }}</p>
            <p class="text-xs text-ink-muted">
              {{ school?.jenjang }} {{ school?.npsn ? `· NPSN ${school.npsn}` : '' }}
            </p>
          </div>
        </div>

        <button
          type="button"
          class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-hairline px-3.5 py-2 text-xs font-semibold text-ink hover:bg-canvas transition"
          @click="handleLogout"
        >
          <LogOut class="h-4 w-4" />
          <span>Keluar</span>
        </button>
      </div>
    </header>

    <main class="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <!-- Welcome Banner after registration -->
      <div
        v-if="showWelcomeBanner"
        role="status"
        class="mb-6 flex items-start justify-between gap-4 rounded-2xl border border-status-positive-border bg-status-positive-bg p-4 sm:p-5 text-ink"
      >
        <div>
          <p class="text-sm font-bold text-status-positive">Selamat datang di Kabary by Awanbeo!</p>
          <p class="mt-1 text-xs leading-relaxed text-ink-muted">
            Akun sekolah dan 1 portal pengumuman awal (Paket Starter) sudah siap digunakan. Klik <strong>Kelola Portal &amp; Peserta</strong> di bawah untuk mengatur jadwal rilis, kunci cek, dan mengunggah data Excel.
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

      <!-- Account License Status Bar -->
      <div class="mb-6 flex flex-col gap-4 rounded-2xl border border-hairline bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex flex-wrap items-start gap-3">
          <div
            :class="isPro ? 'bg-accent-soft text-accent' : 'bg-primary-soft text-primary'"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          >
            <Award v-if="isPro" class="h-5 w-5" />
            <Sparkles v-else class="h-5 w-5" />
          </div>
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-sm font-bold text-ink">
                {{ isPro ? 'Paket Pro Sekolah (Permanen)' : 'Paket Starter (Gratis Selamanya)' }}
              </span>
              <span
                v-if="quota.addons?.prestige"
                class="rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent"
              >
                Prestige Aktif
              </span>
              <span
                v-if="quota.addons?.whitelabel"
                class="rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary"
              >
                White-Label Aktif
              </span>
            </div>
            <p class="mt-1 text-xs text-ink-muted tabular-nums">
              <template v-if="isPro">
                Event &amp; peserta tanpa batas (Fair Use), semua preset dokumen, serta kwitansi SPJ BOS.
              </template>
              <template v-else>
                Event aktif: <strong>{{ quota.activeCount }} / {{ quota.maxActive }}</strong> · Maks. {{ quota.maxStudentsPerEvent }} peserta/event (termasuk PDF A4 + QR Code).
              </template>
            </p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <NuxtLink
            v-if="isPro"
            to="/dashboard/receipt"
            target="_blank"
            class="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-hairline bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:bg-primary-soft transition"
          >
            <span>Kwitansi SPJ BOS</span>
          </NuxtLink>
          <button
            type="button"
            class="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary-soft px-4 py-2 text-xs font-semibold text-primary hover:bg-primary hover:text-white transition"
            @click="openRedeemDialog"
          >
            <KeyRound class="h-4 w-4" />
            <span>{{ isPro ? 'Aktivasi Kode Add-on' : 'Aktivasi Kode Lisensi Pro' }}</span>
          </button>
        </div>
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

      <!-- Event Cards -->
      <div class="mt-6 grid gap-5 md:grid-cols-2">
        <div
          v-for="evt in events"
          :key="evt.id"
          class="kb-card-hover rounded-2xl border border-hairline bg-surface p-6 shadow-sm flex flex-col justify-between"
        >
          <div>
            <div class="flex items-start justify-between gap-3">
              <div class="flex flex-wrap items-center gap-2">
                <span
                  :class="(isPro || evt.plan === 'PRO') ? 'bg-primary text-white' : 'bg-canvas border border-hairline text-ink'"
                  class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                >
                  <Sparkles v-if="isPro || evt.plan === 'PRO'" class="h-3 w-3" />
                  {{ (isPro || evt.plan === 'PRO') ? 'PRO AKTIF' : 'STARTER GRATIS' }}
                </span>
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
              class="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-hairline px-3 py-2.5 text-xs font-semibold text-ink hover:bg-canvas transition"
              title="Buka Portal Publik"
            >
              <ExternalLink class="h-3.5 w-3.5" />
            </NuxtLink>
          </div>
        </div>
      </div>
    </main>

    <!-- Create Event Native Dialog -->
    <dialog
      ref="createDialogRef"
      closedby="any"
      aria-labelledby="create-event-title"
      class="w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-hairline bg-surface p-5 sm:p-6 shadow-2xl"
    >
      <div class="flex items-center justify-between">
        <h1 id="create-event-title" class="font-serif text-xl font-medium text-ink">
          Buat Pengumuman Baru
        </h1>
        <button
          type="button"
          aria-label="Tutup dialog"
          class="rounded-lg p-1.5 text-ink-muted hover:bg-canvas hover:text-ink"
          @click="closeCreateDialog"
        >
          &times;
        </button>
      </div>

      <div
        v-if="createError"
        role="alert"
        class="mt-3 rounded-xl border border-status-negative-border bg-status-negative-bg px-3.5 py-2.5 text-xs text-status-negative"
      >
        {{ createError }}
      </div>

      <form class="mt-4 space-y-4" @submit.prevent="handleCreateEvent">
        <div>
          <label for="evt-title" class="block text-sm font-semibold text-ink">Judul Pengumuman</label>
          <input
            id="evt-title"
            v-model="newTitle"
            type="text"
            required
            minlength="3"
            autofocus
            placeholder="Contoh: Pengumuman Kelulusan Kelas VI"
            class="mt-1 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3.5 py-2 text-base text-ink focus:border-primary focus:outline-none"
          />
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label for="evt-type" class="block text-sm font-semibold text-ink">Jenis</label>
            <select
              id="evt-type"
              v-model="newType"
              class="mt-1 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3 py-2 text-base text-ink focus:border-primary focus:outline-none"
            >
              <option value="KELULUSAN">Kelulusan</option>
              <option value="PPDB">Seleksi SPMB / PPDB</option>
              <option value="PEMBAGIAN_KELAS">Pembagian Kelas</option>
              <option value="SELEKSI_UMUM">Seleksi Umum</option>
            </select>
          </div>
          <div>
            <label for="evt-year" class="block text-sm font-semibold text-ink">Tahun Ajaran</label>
            <input
              id="evt-year"
              v-model="newYear"
              type="text"
              required
              placeholder="2025/2026"
              class="mt-1 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3.5 py-2 text-base text-ink focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div class="col-span-2">
            <label for="evt-date" class="block text-sm font-semibold text-ink">Jadwal Rilis</label>
            <input
              id="evt-date"
              v-model="newDateLocal"
              type="datetime-local"
              required
              class="mt-1 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3 py-2 text-base text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label for="evt-tz" class="block text-sm font-semibold text-ink">Zona Waktu</label>
            <select
              id="evt-tz"
              v-model="newTimezone"
              class="mt-1 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3 py-2 text-base text-ink focus:border-primary focus:outline-none"
            >
              <option value="WIB">WIB</option>
              <option value="WITA">WITA</option>
              <option value="WIT">WIT</option>
            </select>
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
            :disabled="creating"
            class="min-h-[44px] rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {{ creating ? 'Menyimpan...' : 'Buat Portal' }}
          </button>
        </div>
      </form>
    </dialog>

    <!-- Redeem License Native Dialog -->
    <dialog
      ref="redeemDialogRef"
      closedby="any"
      aria-labelledby="redeem-license-title"
      class="w-[calc(100%-2rem)] max-w-md rounded-2xl border border-hairline bg-surface p-5 sm:p-6 shadow-2xl"
    >
      <div class="flex items-center justify-between">
        <h1 id="redeem-license-title" class="font-serif text-xl font-medium text-ink">
          Aktivasi Kode Lisensi
        </h1>
        <button
          type="button"
          aria-label="Tutup dialog"
          class="rounded-lg p-1.5 text-ink-muted hover:bg-canvas hover:text-ink"
          @click="closeRedeemDialog"
        >
          &times;
        </button>
      </div>

      <p class="mt-2 text-xs text-ink-muted leading-relaxed">
        Masukkan kode aktivasi <strong>Pro Sekolah</strong> (Rp 299.000 sekali bayar permanen) atau kode <strong>Add-on</strong> dari Admin Awanbeo.
      </p>

      <div
        v-if="redeemError"
        role="alert"
        class="mt-3 rounded-xl border border-status-negative-border bg-status-negative-bg px-3.5 py-2.5 text-xs text-status-negative"
      >
        {{ redeemError }}
      </div>

      <div
        v-if="redeemSuccess"
        role="status"
        class="mt-3 rounded-xl border border-status-positive-border bg-status-positive-bg px-3.5 py-2.5 text-xs text-status-positive"
      >
        {{ redeemSuccess }}
      </div>

      <form class="mt-4 space-y-4" @submit.prevent="handleRedeemLicense">
        <div>
          <label for="account-license-code" class="block text-sm font-semibold text-ink">Kode Lisensi</label>
          <input
            id="account-license-code"
            v-model="licenseCode"
            type="text"
            required
            placeholder="KABARY-PRO-XXXX-XXXX"
            class="mt-1 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3.5 py-2 font-mono text-base uppercase text-ink focus:border-primary focus:outline-none"
            @input="redeemError = ''"
          />
        </div>

        <div class="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            class="min-h-[44px] rounded-xl border border-hairline px-4 py-2.5 text-sm font-semibold text-ink hover:bg-canvas"
            @click="closeRedeemDialog"
          >
            Tutup
          </button>
          <button
            type="submit"
            :disabled="redeeming"
            class="min-h-[44px] rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {{ redeeming ? 'Mengaktifkan...' : 'Aktifkan Kode' }}
          </button>
        </div>
      </form>
    </dialog>
  </div>
</template>
