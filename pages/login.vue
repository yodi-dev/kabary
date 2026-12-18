<script setup lang="ts">
import { Eye, EyeOff, ArrowLeft } from 'lucide-vue-next'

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
  <div class="min-h-screen bg-canvas flex flex-col justify-center px-4 py-10 text-ink">
    <div class="mx-auto w-full max-w-md">
      <NuxtLink to="/" class="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-primary mb-6">
        <ArrowLeft class="h-4 w-4" />
        <span>Kembali ke Beranda</span>
      </NuxtLink>

      <div class="rounded-2xl border border-hairline bg-surface p-6 sm:p-8 shadow-sm">
        <div class="mb-5 flex items-center gap-3">
          <BrandMark :size="36" />
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-secondary">Kabary by Awanbeo</p>
            <h1 class="font-serif text-2xl font-medium text-ink">Masuk Operator Sekolah</h1>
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
            class="mt-2 w-full min-h-[48px] rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 transition"
          >
            {{ loading ? 'Memverifikasi...' : 'Masuk Dashboard' }}
          </button>
        </form>

        <p class="mt-6 text-center text-sm text-ink-muted">
          Belum mendaftarkan sekolah?
          <NuxtLink to="/register" class="font-semibold text-primary hover:underline">Daftar Gratis</NuxtLink>
        </p>
      </div>
    </div>
  </div>
</template>
