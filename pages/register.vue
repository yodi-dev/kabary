<script setup lang="ts">
import { Eye, EyeOff, ArrowLeft } from 'lucide-vue-next'

const schoolName = ref('')
const jenjang = ref('SD')
const npsn = ref('')
const kabupaten = ref('')
const email = ref('')
const password = ref('')
const showPassword = ref(false)
const loading = ref(false)
const errorMsg = ref('')

async function handleRegister() {
  errorMsg.value = ''
  loading.value = true
  try {
    const res = await $fetch<{ starterEventId: string }>('/api/auth/register', {
      method: 'POST',
      body: {
        schoolName: schoolName.value,
        jenjang: jenjang.value,
        npsn: npsn.value,
        kabupaten: kabupaten.value,
        email: email.value,
        password: password.value
      }
    })
    await navigateTo(`/dashboard/events/${res.starterEventId}`)
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || err?.statusMessage || 'Gagal mendaftar. Periksa kembali isian Anda.'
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
        <h1 class="font-serif text-2xl font-medium text-navy-950">Daftarkan Sekolah</h1>
        <p class="mt-1.5 text-sm text-navy-600">
          Buat portal pengumuman resmi sekolah Anda secara mandiri dan gratis.
        </p>

        <div
          v-if="errorMsg"
          role="alert"
          aria-live="polite"
          class="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {{ errorMsg }}
        </div>

        <form class="mt-6 space-y-4" @submit.prevent="handleRegister">
          <div>
            <label for="schoolName" class="block text-sm font-semibold text-navy-800">
              Nama Sekolah <span class="text-red-600" aria-hidden="true">*</span>
            </label>
            <input
              id="schoolName"
              v-model="schoolName"
              name="schoolName"
              type="text"
              required
              minlength="3"
              placeholder="Contoh: SD Negeri 206 Simpang Nibung"
              class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-navy-200 px-3.5 py-2.5 text-base text-navy-900 focus:border-navy-600 focus:outline-none focus:ring-2 focus:ring-navy-500/20"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label for="jenjang" class="block text-sm font-semibold text-navy-800">Jenjang</label>
              <select
                id="jenjang"
                v-model="jenjang"
                name="jenjang"
                class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-navy-200 bg-white px-3 py-2.5 text-base text-navy-900 focus:border-navy-600 focus:outline-none"
              >
                <option value="SD">SD / MI</option>
                <option value="SMP">SMP / MTs</option>
                <option value="SMA">SMA / MA</option>
                <option value="SMK">SMK</option>
                <option value="PAUD">PAUD / TK</option>
              </select>
            </div>
            <div>
              <label for="npsn" class="block text-sm font-semibold text-navy-800">NPSN (Opsional)</label>
              <input
                id="npsn"
                v-model="npsn"
                name="npsn"
                type="text"
                inputmode="numeric"
                autocorrect="off"
                spellcheck="false"
                placeholder="1050xxxx"
                class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-navy-200 px-3.5 py-2.5 text-base text-navy-900 focus:border-navy-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label for="kabupaten" class="block text-sm font-semibold text-navy-800">Kabupaten / Kota</label>
            <input
              id="kabupaten"
              v-model="kabupaten"
              name="kabupaten"
              type="text"
              placeholder="Contoh: Kabupaten Sarolangun"
              class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-navy-200 px-3.5 py-2.5 text-base text-navy-900 focus:border-navy-600 focus:outline-none"
            />
          </div>

          <div>
            <label for="email" class="block text-sm font-semibold text-navy-800">
              Email Operator / Sekolah <span class="text-red-600" aria-hidden="true">*</span>
            </label>
            <input
              id="email"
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
            <label for="password" class="block text-sm font-semibold text-navy-800">
              Kata Sandi <span class="text-red-600" aria-hidden="true">*</span>
            </label>
            <div class="relative mt-1.5">
              <input
                id="password"
                v-model="password"
                name="password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="new-password"
                minlength="8"
                required
                placeholder="Minimal 8 karakter"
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
            {{ loading ? 'Membuat Portal Sekolah...' : 'Daftar & Masuk ke Dashboard' }}
          </button>
        </form>

        <p class="mt-6 text-center text-sm text-navy-600">
          Sudah punya akun sekolah?
          <NuxtLink to="/login" class="font-semibold text-navy-900 hover:underline">Masuk di sini</NuxtLink>
        </p>
      </div>
    </div>
  </div>
</template>
