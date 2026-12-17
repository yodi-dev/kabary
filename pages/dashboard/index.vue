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
  Settings
} from 'lucide-vue-next'
import { formatIndonesianAnnouncementTime, type IndonesiaTimezone } from '~/utils/timezone'

const { data: meData } = await useFetch('/api/auth/me')
if (!meData.value?.school) {
  await navigateTo('/login')
}

const { data: eventsData, refresh: refreshEvents } = await useFetch('/api/dashboard/events')

const school = computed(() => meData.value?.school)
const events = computed(() => (eventsData.value?.events || []) as any[])

const totalStudents = computed(() =>
  events.value.reduce((acc, e) => acc + Number(e.total_students || 0), 0)
)
const totalChecked = computed(() =>
  events.value.reduce((acc, e) => acc + Number(e.checked_students || 0), 0)
)

const createDialogRef = ref<HTMLDialogElement | null>(null)
const { openDialog: openCreateDialog, closeDialog: closeCreateDialog } = useDialogLightDismiss(createDialogRef)

const newTitle = ref('')
const newType = ref('KELULUSAN')
const newYear = ref('2025/2026')
const newTimezone = ref<IndonesiaTimezone>('WIB')
const newDateLocal = ref('2026-06-02T20:00')
const creating = ref(false)
const createError = ref('')
const copiedSlug = ref('')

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
  <div class="min-h-screen bg-canvas text-navy-900">
    <!-- Topbar -->
    <header class="border-b border-hairline bg-white">
      <div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div class="flex items-center gap-3">
          <NuxtLink to="/" class="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-white font-serif font-semibold">
            K
          </NuxtLink>
          <div>
            <p class="text-sm font-bold text-navy-900">{{ school?.name || 'Dashboard Sekolah' }}</p>
            <p class="text-xs text-navy-500">
              {{ school?.jenjang }} {{ school?.npsn ? `· NPSN ${school.npsn}` : '' }}
            </p>
          </div>
        </div>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xl border border-hairline px-3.5 py-2 text-xs font-semibold text-navy-700 hover:bg-navy-50 transition"
          @click="handleLogout"
        >
          <LogOut class="h-4 w-4" />
          <span>Keluar</span>
        </button>
      </div>
    </header>

    <main class="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <!-- Stats -->
      <div class="grid gap-4 sm:grid-cols-3">
        <div class="rounded-2xl border border-hairline bg-white p-5">
          <p class="text-xs font-semibold uppercase tracking-wider text-navy-500">Total Portal Pengumuman</p>
          <p class="mt-2 text-3xl font-extrabold text-navy-950">{{ events.length }}</p>
        </div>
        <div class="rounded-2xl border border-hairline bg-white p-5">
          <p class="text-xs font-semibold uppercase tracking-wider text-navy-500">Total Siswa Terdaftar</p>
          <p class="mt-2 text-3xl font-extrabold text-navy-950">{{ totalStudents }}</p>
        </div>
        <div class="rounded-2xl border border-hairline bg-white p-5">
          <p class="text-xs font-semibold uppercase tracking-wider text-navy-500">Siswa Sudah Membuka</p>
          <p class="mt-2 text-3xl font-extrabold text-emerald-700">
            {{ totalChecked }}
            <span class="text-sm font-medium text-navy-500">
              ({{ totalStudents > 0 ? Math.round((totalChecked / totalStudents) * 100) : 0 }}%)
            </span>
          </p>
        </div>
      </div>

      <!-- Event List Header -->
      <div class="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="font-serif text-2xl font-medium text-navy-950">Daftar Pengumuman Sekolah</h1>
          <p class="text-sm text-navy-600">Pilih pengumuman untuk mengimpor Excel siswa, mengatur jadwal, atau cetak SKL.</p>
        </div>
        <button
          type="button"
          class="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 transition"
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
          class="rounded-2xl border border-hairline bg-white p-6 shadow-sm flex flex-col justify-between"
        >
          <div>
            <div class="flex items-start justify-between gap-3">
              <div class="flex flex-wrap items-center gap-2">
                <span
                  :class="evt.plan === 'PRO' ? 'bg-navy-900 text-white' : 'bg-navy-100 text-navy-800'"
                  class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                >
                  <Sparkles v-if="evt.plan === 'PRO'" class="h-3 w-3" />
                  {{ evt.plan === 'PRO' ? 'PRO AKTIF' : 'STARTER GRATIS' }}
                </span>
                <span
                  :class="evt.status === 'PUBLISHED' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'"
                  class="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                >
                  {{ evt.status === 'PUBLISHED' ? 'Publik' : 'Draft' }}
                </span>
                <span class="rounded-full bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-navy-600">
                  {{ evt.event_type }} · {{ evt.academic_year }}
                </span>
              </div>
            </div>

            <h2 class="mt-3 text-lg font-bold text-navy-950">{{ evt.title }}</h2>

            <div class="mt-3 space-y-1.5 text-xs text-navy-600">
              <div class="flex items-center gap-2">
                <Calendar class="h-3.5 w-3.5 text-navy-400" />
                <span>Rilis: {{ formatIndonesianAnnouncementTime(evt.announcement_at, evt.timezone) }}</span>
              </div>
              <div class="flex items-center gap-2">
                <Users class="h-3.5 w-3.5 text-navy-400" />
                <span>
                  {{ evt.checked_students || 0 }} / {{ evt.total_students || 0 }} siswa sudah membuka pengumuman
                </span>
              </div>
            </div>

            <!-- Open Rate Bar -->
            <div class="mt-3 h-2 w-full overflow-hidden rounded-full bg-navy-50">
              <div
                class="h-full rounded-full bg-emerald-600 transition-all"
                :style="{
                  width: `${evt.total_students > 0 ? Math.min(100, Math.round(((evt.checked_students || 0) / evt.total_students) * 100)) : 0}%`
                }"
              />
            </div>
          </div>

          <div class="mt-5 flex flex-wrap items-center gap-2 border-t border-hairline pt-4">
            <NuxtLink
              :to="`/dashboard/events/${evt.id}`"
              class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-navy-800 transition"
            >
              <Settings class="h-3.5 w-3.5" />
              <span>Kelola Portal &amp; Siswa</span>
            </NuxtLink>

            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-xl border border-hairline px-3 py-2.5 text-xs font-semibold text-navy-700 hover:bg-navy-50 transition"
              @click="copyPortalUrl(evt.slug)"
            >
              <Check v-if="copiedSlug === evt.slug" class="h-3.5 w-3.5 text-emerald-600" />
              <Copy v-else class="h-3.5 w-3.5" />
              <span>{{ copiedSlug === evt.slug ? 'Tersalin' : 'Salin Link' }}</span>
            </button>

            <NuxtLink
              :to="`/s/${evt.slug}`"
              target="_blank"
              class="inline-flex items-center gap-1 rounded-xl border border-hairline px-3 py-2.5 text-xs font-semibold text-navy-700 hover:bg-navy-50 transition"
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
      class="w-full max-w-lg rounded-2xl border border-hairline bg-white p-6 shadow-2xl"
    >
      <div class="flex items-center justify-between">
        <h1 id="create-event-title" class="font-serif text-xl font-medium text-navy-950">
          Buat Pengumuman Baru
        </h1>
        <button
          type="button"
          aria-label="Tutup dialog"
          class="rounded-lg p-1.5 text-navy-400 hover:bg-navy-50 hover:text-navy-900"
          @click="closeCreateDialog"
        >
          &times;
        </button>
      </div>

      <div
        v-if="createError"
        role="alert"
        class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
      >
        {{ createError }}
      </div>

      <form class="mt-4 space-y-4" @submit.prevent="handleCreateEvent">
        <div>
          <label for="evt-title" class="block text-sm font-semibold text-navy-800">Judul Pengumuman</label>
          <input
            id="evt-title"
            v-model="newTitle"
            type="text"
            required
            minlength="3"
            autofocus
            placeholder="Contoh: Pengumuman Kelulusan Kelas VI"
            class="mt-1 block w-full min-h-[48px] rounded-xl border border-navy-200 px-3.5 py-2 text-base text-navy-900"
          />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="evt-type" class="block text-sm font-semibold text-navy-800">Jenis</label>
            <select
              id="evt-type"
              v-model="newType"
              class="mt-1 block w-full min-h-[48px] rounded-xl border border-navy-200 bg-white px-3 py-2 text-base text-navy-900"
            >
              <option value="KELULUSAN">Kelulusan</option>
              <option value="PPDB">Seleksi SPMB / PPDB</option>
              <option value="PEMBAGIAN_KELAS">Pembagian Kelas</option>
              <option value="LAINNYA">Pengumuman Lainnya</option>
            </select>
          </div>
          <div>
            <label for="evt-year" class="block text-sm font-semibold text-navy-800">Tahun Ajaran</label>
            <input
              id="evt-year"
              v-model="newYear"
              type="text"
              required
              placeholder="2025/2026"
              class="mt-1 block w-full min-h-[48px] rounded-xl border border-navy-200 px-3.5 py-2 text-base text-navy-900"
            />
          </div>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div class="col-span-2">
            <label for="evt-date" class="block text-sm font-semibold text-navy-800">Jadwal Rilis</label>
            <input
              id="evt-date"
              v-model="newDateLocal"
              type="datetime-local"
              required
              class="mt-1 block w-full min-h-[48px] rounded-xl border border-navy-200 px-3 py-2 text-base text-navy-900"
            />
          </div>
          <div>
            <label for="evt-tz" class="block text-sm font-semibold text-navy-800">Zona Waktu</label>
            <select
              id="evt-tz"
              v-model="newTimezone"
              class="mt-1 block w-full min-h-[48px] rounded-xl border border-navy-200 bg-white px-3 py-2 text-base text-navy-900"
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
            class="rounded-xl border border-hairline px-4 py-2.5 text-sm font-semibold text-navy-700 hover:bg-navy-50"
            @click="closeCreateDialog"
          >
            Batal
          </button>
          <button
            type="submit"
            :disabled="creating"
            class="rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
          >
            {{ creating ? 'Menyimpan...' : 'Buat Portal' }}
          </button>
        </div>
      </form>
    </dialog>
  </div>
</template>
