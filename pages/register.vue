<script setup lang="ts">
import { Eye, EyeOff, Check, AlertCircle, Loader2 } from 'lucide-vue-next'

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

const fieldErrors = reactive({
  schoolName: '',
  email: '',
  password: ''
})

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateForm() {
  fieldErrors.schoolName = ''
  fieldErrors.email = ''
  fieldErrors.password = ''

  const cleanSchool = schoolName.value.trim()
  if (!cleanSchool) {
    fieldErrors.schoolName = 'Nama sekolah atau instansi wajib diisi.'
  } else if (cleanSchool.length < 3) {
    fieldErrors.schoolName = 'Nama sekolah atau instansi minimal 3 karakter.'
  }

  const cleanEmail = email.value.trim()
  if (!cleanEmail) {
    fieldErrors.email = 'Email operator atau instansi wajib diisi.'
  } else if (!EMAIL_RE.test(cleanEmail)) {
    fieldErrors.email = 'Format email tidak valid. Contoh: operator@sekolah.sch.id'
  }

  if (!password.value) {
    fieldErrors.password = 'Kata sandi wajib diisi.'
  } else if (password.value.length < 8) {
    fieldErrors.password = 'Kata sandi minimal 8 karakter.'
  }

  return !fieldErrors.schoolName && !fieldErrors.email && !fieldErrors.password
}

async function handleRegister() {
  errorMsg.value = ''
  if (!validateForm()) return

  loading.value = true
  try {
    await $fetch<{ starterEventId: string }>('/api/auth/register', {
      method: 'POST',
      body: {
        schoolName: schoolName.value.trim(),
        orgType: orgType.value,
        jenjang: jenjang.value,
        npsn: npsn.value.trim(),
        kabupaten: kabupaten.value.trim(),
        email: email.value.trim(),
        password: password.value
      }
    })
    await navigateTo('/dashboard?welcome=1')
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || err?.statusMessage || 'Gagal mendaftar. Periksa kembali isian Anda.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthShell back-to="/" back-label="Kembali ke Beranda" max-width-class="max-w-lg">
    <div class="mb-4 flex items-center gap-3">
      <BrandMark :size="36" class="lg:hidden shrink-0" />
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-secondary lg:hidden">Kabary by Awanbeo</p>
        <h1 class="font-serif text-2xl sm:text-3xl font-medium text-ink">Daftarkan Instansi</h1>
      </div>
    </div>
    <p class="text-sm leading-relaxed text-ink-muted">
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
      class="mt-4 flex items-start gap-2.5 rounded-xl border border-status-negative-border bg-status-negative-bg px-4 py-3 text-sm text-status-negative"
    >
      <AlertCircle class="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
      <span>{{ errorMsg }}</span>
    </div>

    <form class="mt-6 space-y-4" novalidate @submit.prevent="handleRegister">
      <div>
        <label for="schoolName" class="block text-sm font-semibold text-ink">
          Nama Sekolah / Instansi <span class="text-status-negative" aria-hidden="true">*</span>
        </label>
        <input
          id="schoolName"
          v-model="schoolName"
          name="schoolName"
          type="text"
          :aria-invalid="!!fieldErrors.schoolName"
          :aria-describedby="fieldErrors.schoolName ? 'register-school-error' : undefined"
          placeholder="Contoh: SD Negeri 206 Simpang Nibung"
          :class="
            fieldErrors.schoolName
              ? 'border-status-negative focus:border-status-negative focus:ring-status-negative/20'
              : 'border-hairline focus:border-primary focus:ring-primary/20'
          "
          class="mt-1.5 block w-full min-h-[48px] rounded-xl border bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted/70 transition focus:outline-none focus:ring-2"
          @input="fieldErrors.schoolName = ''; errorMsg = ''"
        />
        <p v-if="fieldErrors.schoolName" id="register-school-error" class="mt-1.5 text-xs font-medium text-status-negative">
          {{ fieldErrors.schoolName }}
        </p>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label for="orgType" class="block text-sm font-semibold text-ink">Jenis Instansi</label>
          <select
            id="orgType"
            v-model="orgType"
            name="orgType"
            class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3 py-2.5 text-base text-ink transition focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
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
            class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3 py-2.5 text-base text-ink transition focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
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

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
            class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted/70 transition focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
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
            class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted/70 transition focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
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
          inputmode="email"
          autocomplete="username"
          autocorrect="off"
          autocapitalize="none"
          spellcheck="false"
          :aria-invalid="!!fieldErrors.email"
          :aria-describedby="fieldErrors.email ? 'register-email-error' : undefined"
          placeholder="operator@sekolah.sch.id"
          :class="
            fieldErrors.email
              ? 'border-status-negative focus:border-status-negative focus:ring-status-negative/20'
              : 'border-hairline focus:border-primary focus:ring-primary/20'
          "
          class="mt-1.5 block w-full min-h-[48px] rounded-xl border bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted/70 transition focus:outline-none focus:ring-2"
          @input="fieldErrors.email = ''; errorMsg = ''"
        />
        <p v-if="fieldErrors.email" id="register-email-error" class="mt-1.5 text-xs font-medium text-status-negative">
          {{ fieldErrors.email }}
        </p>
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
            :aria-invalid="!!fieldErrors.password"
            :aria-describedby="fieldErrors.password ? 'register-password-error' : undefined"
            placeholder="Minimal 8 karakter"
            :class="
              fieldErrors.password
                ? 'border-status-negative focus:border-status-negative focus:ring-status-negative/20'
                : 'border-hairline focus:border-primary focus:ring-primary/20'
            "
            class="block w-full min-h-[48px] rounded-xl border bg-surface px-3.5 py-2.5 pr-12 text-base text-ink placeholder:text-ink-muted/70 transition focus:outline-none focus:ring-2"
            @input="fieldErrors.password = ''; errorMsg = ''"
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
        <p v-if="fieldErrors.password" id="register-password-error" class="mt-1.5 text-xs font-medium text-status-negative">
          {{ fieldErrors.password }}
        </p>
      </div>

      <button
        type="submit"
        :disabled="loading"
        :aria-busy="loading"
        class="kb-btn mt-2 inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <Loader2 v-if="loading" class="h-4 w-4 animate-spin" aria-hidden="true" />
        <span>{{ loading ? 'Membuat Portal Instansi...' : 'Daftar & Masuk ke Dashboard' }}</span>
      </button>
    </form>

    <p class="mt-6 border-t border-hairline pt-5 text-center text-sm text-ink-muted">
      Sudah punya akun sekolah?
      <NuxtLink to="/login" class="font-semibold text-primary hover:underline">Masuk di sini</NuxtLink>
    </p>
  </AuthShell>
</template>
