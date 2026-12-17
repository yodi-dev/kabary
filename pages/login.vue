<script setup lang="ts">
import { Eye, EyeOff, ArrowLeft } from 'lucide-vue-next'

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
  <div class="min-h-screen bg-canvas flex flex-col justify-center px-4 py-10">
    <div class="mx-auto w-full max-w-md">
      <NuxtLink to="/" class="inline-flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900 mb-6">
        <ArrowLeft class="h-4 w-4" />
        <span>Kembali ke Beranda</span>
      </NuxtLink>

      <div class="rounded-2xl border border-hairline bg-white p-6 sm:p-8 shadow-sm">
        <h1 class="font-serif text-2xl font-medium text-navy-950">Masuk Operator Sekolah</h1>
        <p class="mt-1.5 text-sm text-navy-600">
          Kelola data siswa, jadwal rilis, kop surat SKL, dan statistik pembukaan.
        </p>

        <div
          v-if="errorMsg"
          role="alert"
          aria-live="polite"
          class="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {{ errorMsg }}
        </div>

        <form class="mt-6 space-y-4" @submit.prevent="handleLogin">
          <div>
            <label for="login-email" class="block text-sm font-semibold text-navy-800">Email Sekolah</label>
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
              class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-navy-200 px-3.5 py-2.5 text-base text-navy-900 focus:border-navy-600 focus:outline-none"
            />
          </div>

          <div>
            <label for="login-password" class="block text-sm font-semibold text-navy-800">Kata Sandi</label>
            <div class="relative mt-1.5">
              <input
                id="login-password"
                v-model="password"
                name="password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                required
                placeholder="Masukkan kata sandi"
                class="block w-full min-h-[48px] rounded-xl border border-navy-200 px-3.5 py-2.5 pr-12 text-base text-navy-900 focus:border-navy-600 focus:outline-none"
              />
              <button
                type="button"
                :aria-pressed="showPassword"
                :aria-label="showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                class="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-navy-500 hover:bg-navy-50"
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
            class="mt-2 w-full min-h-[48px] rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60 transition"
          >
            {{ loading ? 'Memverifikasi...' : 'Masuk Dashboard' }}
          </button>
        </form>

        <p class="mt-6 text-center text-sm text-navy-600">
          Belum mendaftarkan sekolah?
          <NuxtLink to="/register" class="font-semibold text-navy-900 hover:underline">Daftar Gratis</NuxtLink>
        </p>
      </div>
    </div>
  </div>
</template>
