<script setup lang="ts">
import { ArrowLeft, ShieldCheck, FileSpreadsheet, Clock } from 'lucide-vue-next'

withDefaults(
  defineProps<{
    backTo?: string
    backLabel?: string
    maxWidthClass?: string
    showMobileFooter?: boolean
  }>(),
  {
    backTo: '/',
    backLabel: 'Kembali ke Beranda',
    maxWidthClass: 'max-w-md',
    showMobileFooter: true
  }
)

const currentYear = new Date().getFullYear()
</script>

<template>
  <div class="min-h-screen bg-canvas text-ink flex flex-col lg:grid lg:grid-cols-12">
    <!-- Left Editorial Panel (desktop) -->
    <aside
      aria-label="Informasi Panel Operator"
      class="hidden lg:flex lg:col-span-5 flex-col justify-between border-r border-hairline bg-surface kb-paper-grid p-10 xl:p-12"
    >
      <NuxtLink to="/" class="inline-flex items-center gap-2.5 w-fit group">
        <BrandMark :size="38" class="transition-transform duration-200 group-hover:scale-105" />
        <div>
          <span class="block text-base font-bold tracking-tight text-ink leading-none">Kabary</span>
          <span class="block text-[11px] font-medium text-ink-muted">by Awanbeo</span>
        </div>
      </NuxtLink>

      <div class="max-w-sm space-y-6 my-auto py-8">
        <span class="inline-flex items-center gap-2 rounded-full border border-status-pending-border bg-accent-soft px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-800">
          Panel Operator Resmi
        </span>
        <p class="font-serif text-3xl font-semibold leading-tight text-ink [text-wrap:balance]">
          Kelola pengumuman sekolah dengan tenang, rapi, dan aman.
        </p>
        <p class="text-sm leading-relaxed text-ink-muted">
          Satu dashboard untuk mengatur kelulusan, SPMB/PPDB, pembagian kelas, serta penerbitan dokumen A4 ber-QR Code.
        </p>

        <ul class="space-y-3.5 pt-2 text-sm text-ink">
          <li class="flex items-start gap-3">
            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <FileSpreadsheet class="h-4 w-4" />
            </span>
            <div>
              <p class="font-bold">Import Excel Cepat</p>
              <p class="text-xs text-ink-muted">Template otomatis menyesuaikan kunci cek &amp; kolom nilai mapel.</p>
            </div>
          </li>
          <li class="flex items-start gap-3">
            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Clock class="h-4 w-4" />
            </span>
            <div>
              <p class="font-bold">Jadwal Rilis Terkunci Server</p>
              <p class="text-xs text-ink-muted">Mendukung WIB, WITA, dan WIT tanpa bisa dimanipulasi jam HP.</p>
            </div>
          </li>
          <li class="flex items-start gap-3">
            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <ShieldCheck class="h-4 w-4" />
            </span>
            <div>
              <p class="font-bold">Perlindungan Data Siswa (UU PDP)</p>
              <p class="text-xs text-ink-muted">Akses satu-per-satu &amp; fitur bersihkan data massal setelah acara.</p>
            </div>
          </li>
        </ul>
      </div>

      <p class="text-xs text-ink-muted">
        &copy; {{ currentYear }} Kabary by Awanbeo · Portal Resmi Sekolah Indonesia
      </p>
    </aside>

    <!-- Right Auth Form Area -->
    <main class="flex-1 lg:col-span-7 flex flex-col justify-center px-4 py-8 sm:px-8 sm:py-10">
      <div :class="['mx-auto w-full kb-enter', maxWidthClass]">
        <NuxtLink
          :to="backTo"
          class="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-primary transition-colors mb-5"
        >
          <ArrowLeft class="h-4 w-4" />
          <span>{{ backLabel }}</span>
        </NuxtLink>

        <div class="rounded-3xl border border-hairline bg-surface p-6 sm:p-8 shadow-sm">
          <slot />
        </div>

        <p v-if="showMobileFooter" class="mt-6 text-center text-xs text-ink-muted lg:hidden">
          &copy; {{ currentYear }} Kabary by Awanbeo · Portal Resmi Sekolah Indonesia
        </p>
      </div>
    </main>
  </div>
</template>
