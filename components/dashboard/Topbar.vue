<script setup lang="ts">
import { Award, Sparkles, LogOut, Building2, X } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    school: Record<string, any> | null
    isPro: boolean
    activeSection?: 'events' | 'school' | 'event'
    eventsCount?: number | null
    isSchoolProfileComplete?: boolean
    linkSchoolToDashboard?: boolean
  }>(),
  {
    activeSection: 'events',
    eventsCount: null,
    isSchoolProfileComplete: true,
    linkSchoolToDashboard: false
  }
)

const emit = defineEmits<{
  openPlan: []
  selectSection: [section: 'events' | 'school']
}>()

const { activeEvent, cachedEventsCount, clearActiveEvent, hydrateFromStorage } = useActiveEventTab()

onMounted(() => {
  hydrateFromStorage()
})

const displayEventsCount = computed(() => {
  if (props.eventsCount !== null && props.eventsCount !== undefined) return props.eventsCount
  return cachedEventsCount.value
})

const activeEventUrl = computed(() => {
  if (!activeEvent.value) return '/dashboard'
  const base = `/dashboard/events/${activeEvent.value.id}`
  return activeEvent.value.tab ? `${base}?tab=${activeEvent.value.tab}` : base
})

function handleSectionClick(section: 'events' | 'school') {
  if (props.activeSection === 'event') {
    navigateTo(section === 'school' ? '/dashboard?tab=school' : '/dashboard')
    return
  }
  emit('selectSection', section)
}

async function handleCloseEventTab() {
  const wasOnEventPage = props.activeSection === 'event'
  clearActiveEvent()
  if (wasOnEventPage) {
    await navigateTo('/dashboard')
  }
}

async function handleLogout() {
  clearActiveEvent()
  await $fetch('/api/auth/logout', { method: 'POST' })
  await navigateTo('/login')
}
</script>

<template>
  <header class="border-b border-hairline bg-surface">
    <div class="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
      <!-- Left: BrandMark + School Identity -->
      <NuxtLink
        v-if="linkSchoolToDashboard"
        to="/dashboard"
        class="group flex min-w-0 items-center gap-3 rounded-xl py-0.5 pr-2 transition hover:opacity-90"
        title="Kembali ke Dashboard Sekolah"
      >
        <BrandMark :size="36" />
        <div class="min-w-0">
          <p class="truncate text-sm font-bold text-ink group-hover:text-primary transition-colors">
            {{ school?.name || 'Dashboard Sekolah' }}
          </p>
          <p class="truncate text-xs text-ink-muted">
            {{ school?.jenjang }} {{ school?.npsn ? `· NPSN ${school.npsn}` : '' }}
          </p>
        </div>
      </NuxtLink>

      <div v-else class="flex min-w-0 items-center gap-3">
        <NuxtLink to="/" class="inline-flex shrink-0 items-center" aria-label="Beranda Kabary">
          <BrandMark :size="36" />
        </NuxtLink>
        <div class="min-w-0">
          <p class="truncate text-sm font-bold text-ink">{{ school?.name || 'Dashboard Sekolah' }}</p>
          <p class="truncate text-xs text-ink-muted">
            {{ school?.jenjang }} {{ school?.npsn ? `· NPSN ${school.npsn}` : '' }}
          </p>
        </div>
      </div>

      <!-- Right: Plan Badge + Logout -->
      <div class="flex shrink-0 items-center gap-2">
        <button
          type="button"
          :title="isPro ? 'Lihat info Paket Pro & Kwitansi BOS' : 'Lihat kuota Starter atau aktivasi kode Pro'"
          :class="
            isPro
              ? 'border-status-pending-border bg-accent-soft text-amber-800 hover:bg-amber-100/80'
              : 'border-primary/25 bg-primary-soft text-primary hover:bg-primary hover:text-white'
          "
          class="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition"
          @click="$emit('openPlan')"
        >
          <Award v-if="isPro" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <Sparkles v-else class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span v-if="isPro">Paket Pro</span>
          <template v-else>
            <span class="sm:hidden">Starter</span>
            <span class="hidden sm:inline">Paket Starter</span>
          </template>
        </button>

        <button
          type="button"
          class="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-hairline px-3 py-1.5 text-xs font-semibold text-ink hover:bg-canvas transition"
          @click="handleLogout"
        >
          <LogOut class="h-4 w-4" aria-hidden="true" />
          <span class="hidden sm:inline">Keluar</span>
        </button>
      </div>
    </div>

    <!-- Unified Navigation & Contextual Event Tabs -->
    <nav
      aria-label="Navigasi dashboard sekolah"
      class="mx-auto flex max-w-6xl items-stretch gap-1 overflow-x-auto px-4 sm:px-6"
    >
      <button
        id="dashboard-tab-events"
        type="button"
        :aria-current="activeSection === 'events' ? 'page' : undefined"
        :class="activeSection === 'events' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
        class="border-b-2 px-4 py-2.5 text-sm whitespace-nowrap transition tabular-nums"
        @click="handleSectionClick('events')"
      >
        Daftar Pengumuman<template v-if="displayEventsCount !== null"> ({{ displayEventsCount }})</template>
      </button>

      <button
        id="dashboard-tab-school"
        type="button"
        :aria-current="activeSection === 'school' ? 'page' : undefined"
        :class="activeSection === 'school' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
        class="inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm whitespace-nowrap transition"
        @click="handleSectionClick('school')"
      >
        <Building2 class="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Profil &amp; Kop Sekolah</span>
        <span
          v-if="!isSchoolProfileComplete"
          class="inline-flex items-center gap-1 rounded-full bg-status-pending-bg px-2 py-0.5 text-[10px] font-bold text-status-pending"
        >
          <span class="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
          <span class="hidden sm:inline">Perlu dilengkapi</span>
        </span>
      </button>

      <!-- Contextual Active Event Tab -->
      <div
        v-if="activeEvent"
        :class="activeSection === 'event' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
        class="inline-flex shrink-0 items-center border-b-2 transition"
      >
        <NuxtLink
          :to="activeEventUrl"
          :aria-current="activeSection === 'event' ? 'page' : undefined"
          class="inline-flex max-w-[180px] sm:max-w-[240px] items-center gap-1.5 py-2.5 pl-4 pr-1.5 text-sm whitespace-nowrap"
          :title="`Kelola: ${activeEvent.title}`"
        >
          <span
            :class="activeSection === 'event' ? 'bg-primary' : 'bg-ink-muted/40'"
            class="h-1.5 w-1.5 shrink-0 rounded-full"
            aria-hidden="true"
          />
          <span class="truncate">{{ activeEvent.title }}</span>
        </NuxtLink>
        <button
          type="button"
          aria-label="Tutup tab event"
          title="Tutup tab event"
          class="mr-2 flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-canvas hover:text-ink transition"
          @click="handleCloseEventTab"
        >
          <X class="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  </header>
</template>
