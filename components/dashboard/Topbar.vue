<script setup lang="ts">
import { Award, Sparkles, LogOut } from 'lucide-vue-next'

defineProps<{
  school: Record<string, any> | null
  isPro: boolean
  linkSchoolToDashboard?: boolean
}>()

defineEmits<{
  openPlan: []
}>()

async function handleLogout() {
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

    <slot name="tabs" />
  </header>
</template>
