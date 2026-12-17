<script setup lang="ts">
import { KeyRound, Copy, Check, RefreshCw } from 'lucide-vue-next'

const adminSecret = ref('')
const authenticated = ref(false)
const loading = ref(false)
const errorMsg = ref('')

const events = ref<any[]>([])
const licenses = ref<any[]>([])

const note = ref('')
const count = ref(1)
const generatedCodes = ref<string[]>([])
const copiedCode = ref('')

async function fetchOverview() {
  errorMsg.value = ''
  loading.value = true
  try {
    const res = await $fetch<{ events: any[]; licenses: any[] }>('/api/admin/overview', {
      headers: { 'x-admin-secret': adminSecret.value }
    })
    events.value = res.events
    licenses.value = res.licenses
    authenticated.value = true
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || 'Secret admin tidak valid.'
    authenticated.value = false
  } finally {
    loading.value = false
  }
}

async function generateLicense() {
  loading.value = true
  try {
    const res = await $fetch<{ codes: string[] }>('/api/admin/licenses', {
      method: 'POST',
      headers: { 'x-admin-secret': adminSecret.value },
      body: {
        count: count.value,
        note: note.value
      }
    })
    generatedCodes.value = res.codes
    note.value = ''
    await fetchOverview()
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || 'Gagal membuat kode lisensi.'
  } finally {
    loading.value = false
  }
}

async function copyCode(code: string) {
  await navigator.clipboard.writeText(code)
  copiedCode.value = code
  setTimeout(() => {
    copiedCode.value = ''
  }, 2000)
}
</script>

<template>
  <div class="min-h-screen bg-canvas px-4 py-10 text-navy-900">
    <div class="mx-auto max-w-5xl">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="font-serif text-2xl font-medium text-navy-950">Admin Lisensi Kabary (Awanbeo)</h1>
          <p class="text-sm text-navy-600">Generate kode aktivasi Pro setelah menerima pembayaran QRIS sekolah.</p>
        </div>
        <NuxtLink to="/" class="text-sm font-semibold text-navy-700 hover:underline">Beranda</NuxtLink>
      </div>

      <!-- Secret Gate -->
      <div v-if="!authenticated" class="mx-auto max-w-md rounded-2xl border border-hairline bg-white p-6 shadow-sm">
        <div v-if="errorMsg" role="alert" class="mb-4 rounded-xl bg-red-50 p-3 text-xs text-red-700">
          {{ errorMsg }}
        </div>
        <form class="space-y-4" @submit.prevent="fetchOverview">
          <div>
            <label for="admin-secret" class="block text-sm font-semibold text-navy-800">Admin Secret</label>
            <input
              id="admin-secret"
              v-model="adminSecret"
              type="password"
              required
              placeholder="Masukkan NUXT_ADMIN_SECRET"
              class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-navy-200 px-3.5 py-2 text-base"
            />
          </div>
          <button
            type="submit"
            :disabled="loading"
            class="w-full min-h-[48px] rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"
          >
            {{ loading ? 'Memeriksa...' : 'Buka Panel Admin' }}
          </button>
        </form>
      </div>

      <!-- Authenticated Panel -->
      <div v-else class="space-y-8">
        <!-- Generator Card -->
        <div class="rounded-2xl border border-hairline bg-white p-6 shadow-sm">
          <h2 class="flex items-center gap-2 text-lg font-bold text-navy-950">
            <KeyRound class="h-5 w-5 text-navy-700" />
            <span>Buat Kode Lisensi Pro Baru</span>
          </h2>

          <form class="mt-4 grid gap-3 sm:grid-cols-4" @submit.prevent="generateLicense">
            <div class="sm:col-span-2">
              <label for="lic-note" class="block text-xs font-semibold text-navy-700">Catatan Sekolah / Pembayaran</label>
              <input
                id="lic-note"
                v-model="note"
                type="text"
                placeholder="Contoh: SDN 206 Simpang Nibung - QRIS"
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-navy-200 px-3 text-sm"
              />
            </div>
            <div>
              <label for="lic-count" class="block text-xs font-semibold text-navy-700">Jumlah Kode</label>
              <input
                id="lic-count"
                v-model.number="count"
                type="number"
                min="1"
                max="20"
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-navy-200 px-3 text-sm"
              />
            </div>
            <div class="flex items-end">
              <button
                type="submit"
                :disabled="loading"
                class="w-full min-h-[44px] rounded-xl bg-navy-900 px-4 text-sm font-semibold text-white hover:bg-navy-800"
              >
                Generate Kode
              </button>
            </div>
          </form>

          <div v-if="generatedCodes.length" class="mt-4 rounded-xl bg-emerald-50 p-4">
            <p class="text-xs font-bold text-emerald-800 mb-2">Kode Siap Kirim ke Operator Sekolah:</p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="c in generatedCodes"
                :key="c"
                type="button"
                class="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 font-mono text-sm font-bold text-navy-950"
                @click="copyCode(c)"
              >
                <span>{{ c }}</span>
                <Check v-if="copiedCode === c" class="h-4 w-4 text-emerald-600" />
                <Copy v-else class="h-4 w-4 text-navy-400" />
              </button>
            </div>
          </div>
        </div>

        <!-- License History -->
        <div class="rounded-2xl border border-hairline bg-white p-6 shadow-sm">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-lg font-bold text-navy-950">Riwayat Kode Lisensi ({{ licenses.length }})</h2>
            <button type="button" class="text-xs font-semibold text-navy-600 hover:text-navy-900 inline-flex items-center gap-1" @click="fetchOverview">
              <RefreshCw class="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>
          <div tabindex="0" role="region" aria-label="Tabel riwayat kode lisensi" class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="border-b border-hairline text-navy-500">
                <tr>
                  <th class="py-2 pr-4">Kode</th>
                  <th class="py-2 pr-4">Catatan</th>
                  <th class="py-2 pr-4">Status</th>
                  <th class="py-2">Event Teraktivasi</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-hairline">
                <tr v-for="lic in licenses" :key="lic.code">
                  <td class="py-2.5 pr-4 font-mono font-bold">
                    <button type="button" class="hover:underline" @click="copyCode(lic.code)">
                      {{ lic.code }}
                    </button>
                  </td>
                  <td class="py-2.5 pr-4 text-navy-700">{{ lic.note || '-' }}</td>
                  <td class="py-2.5 pr-4">
                    <span
                      :class="lic.used_count >= lic.max_uses ? 'bg-stone-100 text-stone-600' : 'bg-emerald-50 text-emerald-700'"
                      class="rounded-full px-2 py-0.5 font-semibold"
                    >
                      {{ lic.used_count }}/{{ lic.max_uses }} Terpakai
                    </span>
                  </td>
                  <td class="py-2.5 font-mono text-navy-600">{{ lic.redeemed_slug || '-' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Registered Events -->
        <div class="rounded-2xl border border-hairline bg-white p-6 shadow-sm">
          <h2 class="text-lg font-bold text-navy-950 mb-4">Sekolah &amp; Event Terdaftar ({{ events.length }})</h2>
          <div tabindex="0" role="region" aria-label="Tabel event sekolah" class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="border-b border-hairline text-navy-500">
                <tr>
                  <th class="py-2 pr-4">Sekolah</th>
                  <th class="py-2 pr-4">Event &amp; Slug</th>
                  <th class="py-2 pr-4">Paket</th>
                  <th class="py-2">Siswa</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-hairline">
                <tr v-for="ev in events" :key="ev.id">
                  <td class="py-2.5 pr-4">
                    <p class="font-bold text-navy-900">{{ ev.school_name }}</p>
                    <p class="text-navy-500">{{ ev.school_email }}</p>
                  </td>
                  <td class="py-2.5 pr-4">
                    <p class="font-semibold">{{ ev.title }}</p>
                    <NuxtLink :to="`/s/${ev.slug}`" target="_blank" class="font-mono text-navy-600 hover:underline">
                      /s/{{ ev.slug }}
                    </NuxtLink>
                  </td>
                  <td class="py-2.5 pr-4">
                    <span
                      :class="ev.plan === 'PRO' ? 'bg-navy-900 text-white' : 'bg-navy-100 text-navy-800'"
                      class="rounded-full px-2 py-0.5 font-bold"
                    >
                      {{ ev.plan }}
                    </span>
                  </td>
                  <td class="py-2.5 font-mono">{{ ev.student_count }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
