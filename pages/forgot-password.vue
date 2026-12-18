<script setup lang="ts">
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Mail, MessageCircle } from 'lucide-vue-next'

useSeoMeta({
  title: 'Reset Kata Sandi Operator | Kabary by Awanbeo',
  robots: 'noindex, nofollow'
})

const route = useRoute()
const config = useRuntimeConfig()
const token = computed(() => (typeof route.query.token === 'string' ? route.query.token.trim() : ''))

const email = ref('')
const requestLoading = ref(false)
const requestError = ref('')
const requestResultMode = ref<'email' | 'admin_manual' | ''>('')

const newPassword = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const resetLoading = ref(false)
const resetError = ref('')
const resetSuccess = ref(false)

const waResetHref = computed(() => {
  const num = String(config.public.adminWa || '6281234567890').replace(/\D/g, '')
  const text = encodeURIComponent(
    `Halo Admin Kabary by Awanbeo, saya butuh bantuan tautan reset kata sandi untuk akun email: ${email.value || '-'}`
  )
  return `https://wa.me/${num}?text=${text}`
})

async function handleRequestReset() {
  requestError.value = ''
  requestResultMode.value = ''

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    requestError.value = 'Masukkan format email yang valid.'
    return
  }

  requestLoading.value = true
  try {
    const res = await $fetch<{ ok: boolean; mode: 'email' | 'admin_manual' }>('/api/auth/forgot-password', {
      method: 'POST',
      body: { email: email.value.trim() }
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

  if (newPassword.value.length < 8) {
    resetError.value = 'Kata sandi baru minimal 8 karakter.'
    return
  }
  if (newPassword.value !== confirmPassword.value) {
    resetError.value = 'Konfirmasi kata sandi tidak sama.'
    return
  }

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
  <div class="min-h-screen bg-canvas flex flex-col justify-center px-4 py-10 text-ink">
    <div class="mx-auto w-full max-w-md">
      <NuxtLink to="/login" class="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-primary mb-6">
        <ArrowLeft class="h-4 w-4" />
        <span>Kembali ke Halaman Masuk</span>
      </NuxtLink>

      <div class="rounded-2xl border border-hairline bg-surface p-6 sm:p-8 shadow-sm">
        <div class="mb-5 flex items-center gap-3">
          <BrandMark :size="36" />
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-secondary">Kabary by Awanbeo</p>
            <h1 class="font-serif text-2xl font-medium text-ink">
              {{ token ? 'Atur Kata Sandi Baru' : 'Lupa Kata Sandi' }}
            </h1>
          </div>
        </div>

        <!-- Mode 1: Request reset -->
        <template v-if="!token">
          <p class="text-sm text-ink-muted leading-relaxed">
            Masukkan email operator yang terdaftar untuk menerima tautan pemulihan kata sandi (berlaku 30 menit).
          </p>

          <div
            v-if="requestError"
            role="alert"
            aria-live="polite"
            class="mt-4 rounded-xl border border-status-negative-border bg-status-negative-bg px-4 py-3 text-sm text-status-negative"
          >
            {{ requestError }}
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
            <p class="font-semibold text-accent">Pemulihan via Admin Awanbeo</p>
            <p class="mt-1 text-xs text-ink-muted leading-relaxed">
              Pengiriman email otomatis belum aktif di server ini. Hubungi Admin Awanbeo via WhatsApp untuk mendapatkan tautan reset sekali pakai (berlaku 30 menit).
            </p>
            <a
              :href="waResetHref"
              target="_blank"
              rel="noopener noreferrer"
              class="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover transition"
            >
              <MessageCircle class="h-4 w-4" />
              <span>Minta Tautan Reset via WhatsApp</span>
            </a>
          </div>

          <form class="mt-6 space-y-4" @submit.prevent="handleRequestReset">
            <div>
              <label for="forgot-email" class="block text-sm font-semibold text-ink">Email Sekolah</label>
              <input
                id="forgot-email"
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
                @input="requestError = ''"
              />
            </div>

            <button
              type="submit"
              :disabled="requestLoading"
              class="w-full min-h-[48px] rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 transition"
            >
              {{ requestLoading ? 'Memproses...' : 'Kirim Tautan Pemulihan' }}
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
              class="mt-4 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover transition"
            >
              Masuk ke Dashboard
            </NuxtLink>
          </div>

          <template v-else>
            <p class="text-sm text-ink-muted">
              Buat kata sandi baru minimal 8 karakter untuk akun operator sekolah Anda.
            </p>

            <div
              v-if="resetError"
              role="alert"
              aria-live="polite"
              class="mt-4 rounded-xl border border-status-negative-border bg-status-negative-bg px-4 py-3 text-sm text-status-negative"
            >
              {{ resetError }}
            </div>

            <form class="mt-6 space-y-4" @submit.prevent="handleConfirmReset">
              <div>
                <label for="new-password" class="block text-sm font-semibold text-ink">Kata Sandi Baru</label>
                <div class="relative mt-1.5">
                  <input
                    id="new-password"
                    v-model="newPassword"
                    :type="showPassword ? 'text' : 'password'"
                    autocomplete="new-password"
                    minlength="8"
                    required
                    placeholder="Minimal 8 karakter"
                    class="block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3.5 py-2.5 pr-12 text-base text-ink focus:border-primary focus:outline-none"
                    @input="resetError = ''"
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

              <div>
                <label for="confirm-password" class="block text-sm font-semibold text-ink">Konfirmasi Kata Sandi Baru</label>
                <input
                  id="confirm-password"
                  v-model="confirmPassword"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="new-password"
                  minlength="8"
                  required
                  placeholder="Ulangi kata sandi baru"
                  class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3.5 py-2.5 text-base text-ink focus:border-primary focus:outline-none"
                  @input="resetError = ''"
                />
              </div>

              <button
                type="submit"
                :disabled="resetLoading"
                class="inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 transition"
              >
                <KeyRound class="h-4 w-4" />
                <span>{{ resetLoading ? 'Menyimpan...' : 'Simpan Kata Sandi Baru' }}</span>
              </button>
            </form>
          </template>
        </template>
      </div>
    </div>
  </div>
</template>
