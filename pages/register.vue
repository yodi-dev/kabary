<script setup lang="ts">
import { Eye, EyeOff, ArrowLeft, Check } from 'lucide-vue-next'

useSeoMeta({
  title: 'Daftar Akun Sekolah Gratis | Kabary by Awanbeo',
  robots: 'noindex, nofollow'
})

const schoolName = ref('')
const orgType = ref('SEKOLAH')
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
        orgType: orgType.value,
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
  <div class="min-h-screen bg-canvas flex flex-col justify-center px-4 py-10 text-ink">
    <div class="mx-auto w-full max-w-md">
      <NuxtLink to="/" class="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-primary mb-6">
        <ArrowLeft class="h-4 w-4" />
        <span>Kembali ke Beranda</span>
      </NuxtLink>

      <div class="rounded-2xl border border-hairline bg-surface p-6 sm:p-8 shadow-sm">
        <div class="mb-4 flex items-center gap-3">
          <BrandMark :size="36" />
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-secondary">Kabary by Awanbeo</p>
            <h1 class="font-serif text-2xl font-medium text-ink">Daftarkan Instansi</h1>
          </div>
        </div>
        <p class="text-sm text-ink-muted">
          Buat portal pengumuman resmi sekolah atau instansi Anda secara mandiri.
        </p>

        <div class="mt-4 rounded-xl border border-hairline bg-canvas px-4 py-3 text-xs text-ink-muted">
          <p class="font-semibold text-ink">Termasuk Paket Starter (Gratis Selamanya):</p>
          <ul class="mt-1.5 space-y-1">
            <li class="flex items-center gap-1.5">
              <Check class="h-3.5 w-3.5 text-secondary shrink-0" />
              <span>1 event aktif &amp; maksimal 50 peserta per event</span>
            </li>
            <li class="flex items-center gap-1.5">
              <Check class="h-3.5 w-3.5 text-secondary shrink-0" />
              <span>Sudah termasuk cetak dokumen PDF A4 + QR Code verifikasi</span>
            </li>
          </ul>
        </div>

        <div
          v-if="errorMsg"
          role="alert"
          aria-live="polite"
          class="mt-4 rounded-xl border border-status-negative-border bg-status-negative-bg px-4 py-3 text-sm text-status-negative"
        >
          {{ errorMsg }}
        </div>

        <form class="mt-6 space-y-4" @submit.prevent="handleRegister">
          <div>
            <label for="schoolName" class="block text-sm font-semibold text-ink">
              Nama Sekolah / Instansi <span class="text-status-negative" aria-hidden="true">*</span>
            </label>
            <input
              id="schoolName"
              v-model="schoolName"
              name="schoolName"
              type="text"
              required
              minlength="3"
              placeholder="Contoh: SD Negeri 206 Simpang Nibung"
              class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3.5 py-2.5 text-base text-ink focus:border-primary focus:outline-none"
              @input="errorMsg = ''"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label for="orgType" class="block text-sm font-semibold text-ink">Jenis Instansi</label>
              <select
                id="orgType"
                v-model="orgType"
                name="orgType"
                class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3 py-2.5 text-base text-ink focus:border-primary focus:outline-none"
              >
                <option value="SEKOLAH">Sekolah</option>
                <option value="MADRASAH">Madrasah</option>
                <option value="LEMBAGA">Lembaga / Kursus</option>
                <option value="INSTANSI">Instansi / Panitia</option>
              </select>
            </div>
            <div>
              <label for="jenjang" class="block text-sm font-semibold text-ink">Jenjang</label>
              <select
                id="jenjang"
                v-model="jenjang"
                name="jenjang"
                class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3 py-2.5 text-base text-ink focus:border-primary focus:outline-none"
              >
                <option value="SD">SD / MI</option>
                <option value="SMP">SMP / MTs</option>
                <option value="SMA">SMA / MA</option>
                <option value="SMK">SMK</option>
                <option value="PAUD">PAUD / TK</option>
                <option value="UMUM">Umum / Lainnya</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label for="npsn" class="block text-sm font-semibold text-ink">NPSN (Opsional)</label>
              <input
                id="npsn"
                v-model="npsn"
                name="npsn"
                type="text"
                inputmode="numeric"
                autocorrect="off"
                spellcheck="false"
                placeholder="1050xxxx"
                class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3.5 py-2.5 text-base text-ink focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label for="kabupaten" class="block text-sm font-semibold text-ink">Kabupaten / Kota</label>
              <input
                id="kabupaten"
                v-model="kabupaten"
                name="kabupaten"
                type="text"
                placeholder="Kab. Sleman"
                class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3.5 py-2.5 text-base text-ink focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label for="email" class="block text-sm font-semibold text-ink">
              Email Operator / Instansi <span class="text-status-negative" aria-hidden="true">*</span>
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
              class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3.5 py-2.5 text-base text-ink focus:border-primary focus:outline-none"
              @input="errorMsg = ''"
            />
          </div>

          <div>
            <label for="password" class="block text-sm font-semibold text-ink">
              Kata Sandi <span class="text-status-negative" aria-hidden="true">*</span>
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
            {{ loading ? 'Membuat Portal Instansi...' : 'Daftar & Masuk ke Dashboard' }}
          </button>
        </form>

        <p class="mt-6 text-center text-sm text-ink-muted">
          Sudah punya akun sekolah?
          <NuxtLink to="/login" class="font-semibold text-primary hover:underline">Masuk di sini</NuxtLink>
        </p>
      </div>
    </div>
  </div>
</template>
