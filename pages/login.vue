<script setup lang="ts">
import { Eye, EyeOff, ArrowLeft, ShieldCheck, FileSpreadsheet, Clock } from 'lucide-vue-next'

useSeoMeta({
  title: 'Masuk Operator Sekolah | Kabary by Awanbeo',
  robots: 'noindex, nofollow'
})

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const loading = ref(false)
const errorMsg = ref('')

async function handleLogin() {
  errorMsg.value = ''
  loading.value = true
  try {
    await $fetch('/api/auth/login', {
      method: 'POST',
      body: {
        email: email.value,
        password: password.value
      }
    })
    await navigateTo('/dashboard')
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || err?.statusMessage || 'Email atau kata sandi tidak sesuai.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-canvas text-ink flex flex-col lg:grid lg:grid-cols-12">
    <!-- Left Editorial Panel (desktop) -->
    <aside class="hidden lg:flex lg:col-span-5 xl:col-span-6 flex-col justify-between border-r border-hairline bg-surface kb-paper-grid p-10 xl:p-14">
      <NuxtLink to="/" class="inline-flex items-center gap-2.5 w-fit group">
        <BrandMark :size="38" class="transition-transform duration-200 group-hover:scale-105" />
        <div>
          <span class="block text-base font-bold tracking-tight text-ink leading-none">Kabary</span>
          <span class="block text-[11px] font-medium text-ink-muted">by Awanbeo</span>
        </div>
      </NuxtLink>

      <div class="max-w-md space-y-6">
        <span class="inline-flex items-center gap-2 rounded-full border border-status-pending-border bg-accent-soft px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
          Panel Operator Resmi
        </span>
        <h2 class="font-serif text-3xl xl:text-4xl font-semibold leading-tight text-ink">
          Kelola pengumuman sekolah dengan tenang, rapi, dan aman.
        </h2>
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
        &copy; {{ new Date().getFullYear() }} Kabary by Awanbeo · Portal Resmi Sekolah Indonesia
      </p>
    </aside>

    <!-- Right Login Form -->
    <main class="flex-1 lg:col-span-7 xl:col-span-6 flex flex-col justify-center px-4 py-10 sm:px-8">
      <div class="mx-auto w-full max-w-md kb-enter">
        <NuxtLink to="/" class="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-primary mb-6">
          <ArrowLeft class="h-4 w-4" />
          <span>Kembali ke Beranda</span>
        </NuxtLink>

        <div class="rounded-3xl border border-hairline bg-surface p-6 sm:p-8 shadow-sm">
          <div class="mb-5 flex items-center gap-3">
            <BrandMark :size="36" class="lg:hidden" />
            <div>
              <p class="text-xs font-semibold uppercase tracking-wider text-secondary">Kabary by Awanbeo</p>
              <h1 class="font-serif text-2xl sm:text-3xl font-medium text-ink">Masuk Operator Sekolah</h1>
            </div>
          </div>
          <p class="text-sm text-ink-muted">
            Kelola data peserta, jadwal rilis, kop surat dokumen resmi, dan statistik pembukaan.
          </p>

          <div
            v-if="errorMsg"
            role="alert"
            aria-live="polite"
            class="mt-4 rounded-xl border border-status-negative-border bg-status-negative-bg px-4 py-3 text-sm text-status-negative"
          >
            {{ errorMsg }}
          </div>

          <form class="mt-6 space-y-4" @submit.prevent="handleLogin">
            <div>
              <label for="login-email" class="block text-sm font-semibold text-ink">Email Sekolah</label>
              <input
                id="login-email"
                v-model="email"
                name="email"
                type="email"
                autocomplete="username"
                autocorrect="off"
                autocapitalize="none"
                spellcheck="false"
                required
                placeholder="operator@sekolah.sch.id"
                class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3.5 py-2.5 text-base text-ink focus:border-primary focus:outline-none"
                @input="errorMsg = ''"
              />
            </div>

            <div>
              <div class="flex items-center justify-between">
                <label for="login-password" class="block text-sm font-semibold text-ink">Kata Sandi</label>
                <NuxtLink to="/forgot-password" class="text-xs font-semibold text-secondary hover:text-primary hover:underline">
                  Lupa kata sandi?
                </NuxtLink>
              </div>
              <div class="relative mt-1.5">
                <input
                  id="login-password"
                  v-model="password"
                  name="password"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="current-password"
                  required
                  placeholder="Masukkan kata sandi"
                  class="block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3.5 py-2.5 pr-12 text-base text-ink focus:border-primary focus:outline-none"
                  @input="errorMsg = ''"
                />
                <button
                  type="button"
                  :aria-pressed="showPassword"
                  :aria-label="showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                  class="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-ink-muted hover:bg-canvas"
                  @click="showPassword = !showPassword"
                >
                  <EyeOff v-if="showPassword" class="h-5 w-5" />
                  <Eye v-else class="h-5 w-5" />
                </button>
              </div>
            </div>

            <button
              type="submit"
              :disabled="loading"
              class="kb-btn mt-2 w-full min-h-[48px] rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
            >
              {{ loading ? 'Memverifikasi...' : 'Masuk Dashboard' }}
            </button>
          </form>

          <p class="mt-6 border-t border-hairline pt-5 text-center text-sm text-ink-muted">
            Belum mendaftarkan sekolah?
            <NuxtLink to="/register" class="font-semibold text-primary hover:underline">Daftar Gratis</NuxtLink>
          </p>
        </div>
      </div>
    </main>
  </div>
</template>
