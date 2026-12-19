<script setup lang="ts">
import { Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-vue-next'

useSeoMeta({
  title: 'Masuk Operator Sekolah | Kabary by Awanbeo',
  robots: 'noindex, nofollow'
})

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const loading = ref(false)
const errorMsg = ref('')
const emailError = ref('')
const passwordError = ref('')

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateForm() {
  emailError.value = ''
  passwordError.value = ''

  const cleanEmail = email.value.trim()
  if (!cleanEmail) {
    emailError.value = 'Email sekolah wajib diisi.'
  } else if (!EMAIL_RE.test(cleanEmail)) {
    emailError.value = 'Format email tidak valid. Contoh: operator@sekolah.sch.id'
  }

  if (!password.value) {
    passwordError.value = 'Kata sandi wajib diisi.'
  }

  return !emailError.value && !passwordError.value
}

async function handleLogin() {
  errorMsg.value = ''
  if (!validateForm()) return

  loading.value = true
  try {
    await $fetch('/api/auth/login', {
      method: 'POST',
      body: {
        email: email.value.trim(),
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
  <AuthShell back-to="/" back-label="Kembali ke Beranda">
    <div class="mb-5 flex items-center gap-3">
      <BrandMark :size="36" class="lg:hidden shrink-0" />
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-secondary lg:hidden">Kabary by Awanbeo</p>
        <h1 class="font-serif text-2xl sm:text-3xl font-medium text-ink">Masuk Operator Sekolah</h1>
      </div>
    </div>
    <p class="text-sm leading-relaxed text-ink-muted">
      Kelola data peserta, jadwal rilis, kop surat dokumen resmi, dan statistik pembukaan.
    </p>

    <div
      v-if="errorMsg"
      role="alert"
      aria-live="polite"
      class="mt-4 flex items-start gap-2.5 rounded-xl border border-status-negative-border bg-status-negative-bg px-4 py-3 text-sm text-status-negative"
    >
      <AlertCircle class="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
      <span>{{ errorMsg }}</span>
    </div>

    <form class="mt-6 space-y-4" novalidate @submit.prevent="handleLogin">
      <div>
        <label for="login-email" class="block text-sm font-semibold text-ink">Email Sekolah</label>
        <input
          id="login-email"
          v-model="email"
          name="email"
          type="email"
          inputmode="email"
          autocomplete="username"
          autocorrect="off"
          autocapitalize="none"
          spellcheck="false"
          :aria-invalid="!!emailError"
          :aria-describedby="emailError ? 'login-email-error' : undefined"
          placeholder="operator@sekolah.sch.id"
          :class="
            emailError
              ? 'border-status-negative focus:border-status-negative focus:ring-status-negative/20'
              : 'border-hairline focus:border-primary focus:ring-primary/20'
          "
          class="mt-1.5 block w-full min-h-[48px] rounded-xl border bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted/70 transition focus:outline-none focus:ring-2"
          @input="emailError = ''; errorMsg = ''"
        />
        <p v-if="emailError" id="login-email-error" class="mt-1.5 text-xs font-medium text-status-negative">
          {{ emailError }}
        </p>
      </div>

      <div>
        <div class="flex items-center justify-between gap-2">
          <label for="login-password" class="block text-sm font-semibold text-ink">Kata Sandi</label>
          <NuxtLink
            to="/forgot-password"
            class="-my-1 py-1 text-xs font-semibold text-secondary hover:text-primary hover:underline transition-colors"
          >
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
            :aria-invalid="!!passwordError"
            :aria-describedby="passwordError ? 'login-password-error' : undefined"
            placeholder="Masukkan kata sandi"
            :class="
              passwordError
                ? 'border-status-negative focus:border-status-negative focus:ring-status-negative/20'
                : 'border-hairline focus:border-primary focus:ring-primary/20'
            "
            class="block w-full min-h-[48px] rounded-xl border bg-surface px-3.5 py-2.5 pr-12 text-base text-ink placeholder:text-ink-muted/70 transition focus:outline-none focus:ring-2"
            @input="passwordError = ''; errorMsg = ''"
          />
          <button
            type="button"
            :aria-pressed="showPassword"
            :aria-label="showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
            class="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted hover:bg-canvas hover:text-ink transition-colors"
            @click="showPassword = !showPassword"
          >
            <EyeOff v-if="showPassword" class="h-5 w-5" />
            <Eye v-else class="h-5 w-5" />
          </button>
        </div>
        <p v-if="passwordError" id="login-password-error" class="mt-1.5 text-xs font-medium text-status-negative">
          {{ passwordError }}
        </p>
      </div>

      <button
        type="submit"
        :disabled="loading"
        :aria-busy="loading"
        class="kb-btn mt-2 inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <Loader2 v-if="loading" class="h-4 w-4 animate-spin" aria-hidden="true" />
        <span>{{ loading ? 'Memverifikasi...' : 'Masuk Dashboard' }}</span>
      </button>
    </form>

    <p class="mt-6 border-t border-hairline pt-5 text-center text-sm text-ink-muted">
      Belum mendaftarkan instansi?
      <NuxtLink to="/register" class="font-semibold text-primary hover:underline">Daftar Gratis</NuxtLink>
    </p>
  </AuthShell>
</template>
