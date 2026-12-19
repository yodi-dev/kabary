<script setup lang="ts">
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Mail, MessageCircle } from 'lucide-vue-next'

useSeoMeta({
  title: 'Reset Kata Sandi Operator | Kabary by Awanbeo',
  robots: 'noindex, nofollow'
})

const route = useRoute()
const config = useRuntimeConfig()
const token = computed(() => (typeof route.query.token === 'string' ? route.query.token.trim() : ''))

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const email = ref('')
const requestLoading = ref(false)
const requestError = ref('')
const requestEmailError = ref('')
const requestResultMode = ref<'email' | 'admin_manual' | ''>('')

const newPassword = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const resetLoading = ref(false)
const resetError = ref('')
const newPasswordError = ref('')
const confirmPasswordError = ref('')
const resetSuccess = ref(false)

const waResetHref = computed(() => {
  const num = String(config.public.adminWa || '6281234567890').replace(/\D/g, '')
  const text = encodeURIComponent(
    `Halo Admin Kabary by Awanbeo, saya butuh bantuan tautan reset kata sandi untuk akun email: ${email.value.trim() || '-'}`
  )
  return `https://wa.me/${num}?text=${text}`
})

async function handleRequestReset() {
  requestError.value = ''
  requestEmailError.value = ''
  requestResultMode.value = ''

  const cleanEmail = email.value.trim()
  if (!cleanEmail) {
    requestEmailError.value = 'Email sekolah wajib diisi.'
    return
  }
  if (!EMAIL_RE.test(cleanEmail)) {
    requestEmailError.value = 'Format email tidak valid. Contoh: operator@sekolah.sch.id'
    return
  }

  requestLoading.value = true
  try {
    const res = await $fetch<{ ok: boolean; mode: 'email' | 'admin_manual' }>('/api/auth/forgot-password', {
      method: 'POST',
      body: { email: cleanEmail }
    })
    requestResultMode.value = res.mode || 'admin_manual'
  } catch (err: any) {
    requestError.value = err?.data?.statusMessage || 'Gagal memproses permintaan reset sandi.'
  } finally {
    requestLoading.value = false
  }
}

async function handleConfirmReset() {
  resetError.value = ''
  newPasswordError.value = ''
  confirmPasswordError.value = ''

  if (!newPassword.value) {
    newPasswordError.value = 'Kata sandi baru wajib diisi.'
  } else if (newPassword.value.length < 8) {
    newPasswordError.value = 'Kata sandi baru minimal 8 karakter.'
  }

  if (!confirmPassword.value) {
    confirmPasswordError.value = 'Konfirmasi kata sandi wajib diisi.'
  } else if (newPassword.value !== confirmPassword.value) {
    confirmPasswordError.value = 'Konfirmasi kata sandi tidak sama.'
  }

  if (newPasswordError.value || confirmPasswordError.value) return

  resetLoading.value = true
  try {
    await $fetch('/api/auth/reset-password', {
      method: 'POST',
      body: {
        token: token.value,
        newPassword: newPassword.value
      }
    })
    resetSuccess.value = true
  } catch (err: any) {
    resetError.value = err?.data?.statusMessage || 'Tautan reset kata sandi tidak valid atau sudah kadaluarsa.'
  } finally {
    resetLoading.value = false
  }
}
</script>

<template>
  <AuthShell back-to="/login" back-label="Kembali ke Halaman Masuk">
    <div class="mb-5 flex items-center gap-3">
      <BrandMark :size="36" class="lg:hidden shrink-0" />
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-secondary lg:hidden">Kabary by Awanbeo</p>
        <h1 class="font-serif text-2xl sm:text-3xl font-medium text-ink">
          {{ token ? 'Atur Kata Sandi Baru' : 'Lupa Kata Sandi' }}
        </h1>
      </div>
    </div>

    <!-- Mode 1: Request reset -->
    <template v-if="!token">
      <p class="text-sm leading-relaxed text-ink-muted">
        Masukkan email operator yang terdaftar untuk menerima tautan pemulihan kata sandi (berlaku 30 menit).
      </p>

      <div
        v-if="requestError"
        role="alert"
        aria-live="polite"
        class="mt-4 flex items-start gap-2.5 rounded-xl border border-status-negative-border bg-status-negative-bg px-4 py-3 text-sm text-status-negative"
      >
        <AlertCircle class="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{{ requestError }}</span>
      </div>

      <div
        v-if="requestResultMode === 'email'"
        role="status"
        aria-live="polite"
        class="mt-4 rounded-xl border border-status-positive-border bg-status-positive-bg p-4 text-sm text-status-positive"
      >
        <div class="flex items-start gap-2.5">
          <Mail class="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p class="font-semibold">Permintaan dikirim</p>
            <p class="mt-1 text-xs leading-relaxed">
              Jika email terdaftar, tautan reset sandi sudah dikirim ke kotak masuk Anda. Periksa juga folder spam.
            </p>
          </div>
        </div>
      </div>

      <div
        v-else-if="requestResultMode === 'admin_manual'"
        role="status"
        aria-live="polite"
        class="mt-4 rounded-xl border border-status-pending-border bg-status-pending-bg p-4 text-sm text-ink"
      >
        <p class="font-semibold text-amber-800">Pemulihan via Admin Awanbeo</p>
        <p class="mt-1 text-xs text-ink-muted leading-relaxed">
          Pengiriman email otomatis belum aktif di server ini. Hubungi Admin Awanbeo via WhatsApp untuk mendapatkan tautan reset sekali pakai (berlaku 30 menit).
        </p>
        <a
          :href="waResetHref"
          target="_blank"
          rel="noopener noreferrer"
          class="kb-btn mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
        >
          <MessageCircle class="h-4 w-4" />
          <span>Minta Tautan Reset via WhatsApp</span>
        </a>
      </div>

      <form class="mt-6 space-y-4" novalidate @submit.prevent="handleRequestReset">
        <div>
          <label for="forgot-email" class="block text-sm font-semibold text-ink">Email Sekolah</label>
          <input
            id="forgot-email"
            v-model="email"
            name="email"
            type="email"
            inputmode="email"
            autocomplete="username"
            autocorrect="off"
            autocapitalize="none"
            spellcheck="false"
            :aria-invalid="!!requestEmailError"
            :aria-describedby="requestEmailError ? 'forgot-email-error' : undefined"
            placeholder="operator@sekolah.sch.id"
            :class="
              requestEmailError
                ? 'border-status-negative focus:border-status-negative focus:ring-status-negative/20'
                : 'border-hairline focus:border-primary focus:ring-primary/20'
            "
            class="mt-1.5 block w-full min-h-[48px] rounded-xl border bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted/70 transition focus:outline-none focus:ring-2"
            @input="requestEmailError = ''; requestError = ''"
          />
          <p v-if="requestEmailError" id="forgot-email-error" class="mt-1.5 text-xs font-medium text-status-negative">
            {{ requestEmailError }}
          </p>
        </div>

        <button
          type="submit"
          :disabled="requestLoading"
          :aria-busy="requestLoading"
          class="kb-btn inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Loader2 v-if="requestLoading" class="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>{{ requestLoading ? 'Memproses...' : 'Kirim Tautan Pemulihan' }}</span>
        </button>
      </form>
    </template>

    <!-- Mode 2: Confirm reset with ?token= -->
    <template v-else>
      <div
        v-if="resetSuccess"
        role="status"
        aria-live="polite"
        class="mt-2 rounded-xl border border-status-positive-border bg-status-positive-bg p-5 text-status-positive"
      >
        <div class="flex items-start gap-2.5">
          <CheckCircle2 class="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p class="font-semibold">Kata sandi berhasil diperbarui</p>
            <p class="mt-1 text-xs leading-relaxed">
              Silakan masuk kembali ke dashboard menggunakan kata sandi baru Anda.
            </p>
          </div>
        </div>
        <NuxtLink
          to="/login"
          class="kb-btn mt-4 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Masuk ke Dashboard
        </NuxtLink>
      </div>

      <template v-else>
        <p class="text-sm leading-relaxed text-ink-muted">
          Buat kata sandi baru minimal 8 karakter untuk akun operator sekolah Anda.
        </p>

        <div
          v-if="resetError"
          role="alert"
          aria-live="polite"
          class="mt-4 flex items-start gap-2.5 rounded-xl border border-status-negative-border bg-status-negative-bg px-4 py-3 text-sm text-status-negative"
        >
          <AlertCircle class="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{{ resetError }}</span>
        </div>

        <form class="mt-6 space-y-4" novalidate @submit.prevent="handleConfirmReset">
          <div>
            <label for="new-password" class="block text-sm font-semibold text-ink">Kata Sandi Baru</label>
            <div class="relative mt-1.5">
              <input
                id="new-password"
                v-model="newPassword"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="new-password"
                :aria-invalid="!!newPasswordError"
                :aria-describedby="newPasswordError ? 'new-password-error' : undefined"
                placeholder="Minimal 8 karakter"
                :class="
                  newPasswordError
                    ? 'border-status-negative focus:border-status-negative focus:ring-status-negative/20'
                    : 'border-hairline focus:border-primary focus:ring-primary/20'
                "
                class="block w-full min-h-[48px] rounded-xl border bg-surface px-3.5 py-2.5 pr-12 text-base text-ink placeholder:text-ink-muted/70 transition focus:outline-none focus:ring-2"
                @input="newPasswordError = ''; resetError = ''"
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
            <p v-if="newPasswordError" id="new-password-error" class="mt-1.5 text-xs font-medium text-status-negative">
              {{ newPasswordError }}
            </p>
          </div>

          <div>
            <label for="confirm-password" class="block text-sm font-semibold text-ink">Konfirmasi Kata Sandi Baru</label>
            <input
              id="confirm-password"
              v-model="confirmPassword"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="new-password"
              :aria-invalid="!!confirmPasswordError"
              :aria-describedby="confirmPasswordError ? 'confirm-password-error' : undefined"
              placeholder="Ulangi kata sandi baru"
              :class="
                confirmPasswordError
                  ? 'border-status-negative focus:border-status-negative focus:ring-status-negative/20'
                  : 'border-hairline focus:border-primary focus:ring-primary/20'
              "
              class="mt-1.5 block w-full min-h-[48px] rounded-xl border bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted/70 transition focus:outline-none focus:ring-2"
              @input="confirmPasswordError = ''; resetError = ''"
            />
            <p v-if="confirmPasswordError" id="confirm-password-error" class="mt-1.5 text-xs font-medium text-status-negative">
              {{ confirmPasswordError }}
            </p>
          </div>

          <button
            type="submit"
            :disabled="resetLoading"
            :aria-busy="resetLoading"
            class="kb-btn inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Loader2 v-if="resetLoading" class="h-4 w-4 animate-spin" aria-hidden="true" />
            <KeyRound v-else class="h-4 w-4" aria-hidden="true" />
            <span>{{ resetLoading ? 'Menyimpan...' : 'Simpan Kata Sandi Baru' }}</span>
          </button>
        </form>
      </template>
    </template>
  </AuthShell>
</template>
