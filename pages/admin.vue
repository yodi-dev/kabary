<script setup lang="ts">
import { KeyRound, Copy, Check, RefreshCw, ShieldCheck, Link2, Eye, EyeOff, Lock, ArrowLeft } from 'lucide-vue-next'

useSeoMeta({
  title: 'Admin Lisensi & Pemulihan | Kabary by Awanbeo',
  robots: 'noindex, nofollow'
})

const adminSecret = ref('')
const showSecret = ref(false)
const authenticated = ref(false)
const loading = ref(false)
const errorMsg = ref('')

const schools = ref<any[]>([])
const events = ref<any[]>([])
const licenses = ref<any[]>([])

const scope = ref<'PRO_ACCOUNT' | 'ADDON_PRESTIGE' | 'ADDON_WHITELABEL'>('PRO_ACCOUNT')
const note = ref('')
const count = ref(1)
const generatedCodes = ref<string[]>([])
const copiedValue = ref('')

const resetLinkResult = ref<{ resetUrl: string; expiresAt: string; schoolName: string; schoolEmail: string } | null>(
  null
)
const resetLoadingId = ref('')

function parseAddons(raw: string | null) {
  if (!raw) return {}
  try {
    return JSON.parse(raw)
  } catch {
    return {}
  }
}

function scopeLabel(val: string | null) {
  if (val === 'ADDON_PRESTIGE') return 'Add-on Prestige'
  if (val === 'ADDON_WHITELABEL') return 'Add-on White-Label'
  return 'Pro Sekolah'
}

async function fetchOverview() {
  errorMsg.value = ''
  loading.value = true
  try {
    const res = await $fetch<{ schools: any[]; events: any[]; licenses: any[] }>('/api/admin/overview', {
      headers: { 'x-admin-secret': adminSecret.value }
    })
    schools.value = res.schools || []
    events.value = res.events || []
    licenses.value = res.licenses || []
    authenticated.value = true
  } catch (err: any) {
    errorMsg.value = 'Kunci akses tidak sesuai. Periksa kembali dan coba lagi.'
    authenticated.value = false
  } finally {
    loading.value = false
  }
}

function lockAdminPanel() {
  authenticated.value = false
  adminSecret.value = ''
  showSecret.value = false
  errorMsg.value = ''
  schools.value = []
  events.value = []
  licenses.value = []
  generatedCodes.value = []
  resetLinkResult.value = null
}

async function generateLicense() {
  errorMsg.value = ''
  loading.value = true
  try {
    const res = await $fetch<{ codes: string[] }>('/api/admin/licenses', {
      method: 'POST',
      headers: { 'x-admin-secret': adminSecret.value },
      body: {
        scope: scope.value,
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

async function createResetLink(schoolId: string) {
  errorMsg.value = ''
  resetLoadingId.value = schoolId
  try {
    const res = await $fetch<{ resetUrl: string; expiresAt: string; schoolName: string; schoolEmail: string }>(
      '/api/admin/reset-link',
      {
        method: 'POST',
        headers: { 'x-admin-secret': adminSecret.value },
        body: { schoolId }
      }
    )
    resetLinkResult.value = res
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || 'Gagal membuat tautan reset sandi.'
  } finally {
    resetLoadingId.value = ''
  }
}

async function copyText(val: string) {
  await navigator.clipboard.writeText(val)
  copiedValue.value = val
  setTimeout(() => {
    copiedValue.value = ''
  }, 2000)
}
</script>

<template>
  <!-- Centered Admin Gate (when unauthenticated) -->
  <div v-if="!authenticated" class="min-h-screen bg-canvas kb-paper-grid flex flex-col items-center justify-center px-4 py-10 text-ink">
    <div class="w-full max-w-md kb-enter">
      <NuxtLink to="/" class="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-primary">
        <ArrowLeft class="h-4 w-4" />
        <span>Kembali ke Beranda</span>
      </NuxtLink>

      <div class="rounded-3xl border border-hairline bg-surface p-7 sm:p-8 shadow-sm">
        <div class="mb-5 flex items-center gap-3">
          <BrandMark :size="38" />
          <div>
            <p class="text-[11px] font-bold uppercase tracking-wider text-secondary">Akses Internal Awanbeo</p>
            <h1 class="font-serif text-2xl font-medium text-ink">Panel Admin Kabary</h1>
          </div>
        </div>
        <p class="text-sm leading-relaxed text-ink-muted">
          Area khusus pengelola untuk menerbitkan kode lisensi Pro Sekolah dan tautan pemulihan kata sandi operator.
        </p>

        <div
          v-if="errorMsg"
          role="alert"
          aria-live="polite"
          class="mt-4 rounded-xl border border-status-negative-border bg-status-negative-bg px-4 py-3 text-sm text-status-negative"
        >
          {{ errorMsg }}
        </div>

        <form class="mt-6 space-y-4" @submit.prevent="fetchOverview">
          <div>
            <label for="admin-secret" class="block text-sm font-semibold text-ink">Kunci Akses Admin</label>
            <div class="relative mt-1.5">
              <input
                id="admin-secret"
                v-model="adminSecret"
                :type="showSecret ? 'text' : 'password'"
                required
                autocomplete="current-password"
                placeholder="Masukkan kunci akses administrator"
                class="block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3.5 py-2 pr-12 text-base text-ink focus:border-primary focus:outline-none"
                @input="errorMsg = ''"
              />
              <button
                type="button"
                :aria-pressed="showSecret"
                :aria-label="showSecret ? 'Sembunyikan kunci akses' : 'Tampilkan kunci akses'"
                class="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-ink-muted hover:bg-canvas"
                @click="showSecret = !showSecret"
              >
                <EyeOff v-if="showSecret" class="h-5 w-5" />
                <Eye v-else class="h-5 w-5" />
              </button>
            </div>
          </div>
          <button
            type="submit"
            :disabled="loading"
            class="kb-btn w-full min-h-[48px] rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {{ loading ? 'Memeriksa Akses...' : 'Masuk ke Panel Admin' }}
          </button>
        </form>
      </div>
    </div>
  </div>

  <!-- Authenticated Admin Dashboard -->
  <div v-else class="min-h-screen bg-canvas px-4 py-8 text-ink">
    <div class="mx-auto max-w-6xl">
      <div class="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div class="flex items-center gap-3">
          <BrandMark :size="36" />
          <div>
            <h1 class="font-serif text-2xl font-medium text-ink">Panel Lisensi &amp; Pemulihan Kabary</h1>
            <p class="text-sm text-ink-muted">
              Kelola kode aktivasi Pro Sekolah, Add-on, serta tautan reset kata sandi sekali pakai (30 menit).
            </p>
          </div>
        </div>
        <div class="flex items-center gap-2.5">
          <NuxtLink
            to="/"
            class="inline-flex min-h-[40px] items-center rounded-xl border border-hairline bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-primary-soft"
          >
            Beranda
          </NuxtLink>
          <button
            type="button"
            class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-status-negative-bg hover:text-status-negative hover:border-status-negative-border transition"
            @click="lockAdminPanel"
          >
            <Lock class="h-3.5 w-3.5" />
            <span>Kunci Panel</span>
          </button>
        </div>
      </div>

      <div class="space-y-8">
        <div
          v-if="errorMsg"
          role="alert"
          class="rounded-xl border border-status-negative-border bg-status-negative-bg px-4 py-3 text-sm text-status-negative"
        >
          {{ errorMsg }}
        </div>

        <!-- Generator Card -->
        <div class="rounded-2xl border border-hairline bg-surface p-6 shadow-sm">
          <h2 class="flex items-center gap-2 text-lg font-bold text-ink">
            <KeyRound class="h-5 w-5 text-primary" />
            <span>Buat Kode Lisensi Baru</span>
          </h2>

          <form class="mt-4 grid gap-3 sm:grid-cols-6" @submit.prevent="generateLicense">
            <div class="sm:col-span-2">
              <label for="lic-scope" class="block text-xs font-semibold text-ink">Jenis Lisensi</label>
              <select
                id="lic-scope"
                v-model="scope"
                class="mt-1 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
              >
                <option value="PRO_ACCOUNT">Pro Sekolah (Rp 299K Permanen)</option>
                <option value="ADDON_PRESTIGE">Add-on Prestige</option>
                <option value="ADDON_WHITELABEL">Add-on White-Label</option>
              </select>
            </div>
            <div class="sm:col-span-2">
              <label for="lic-note" class="block text-xs font-semibold text-ink">Catatan Sekolah / Pembayaran</label>
              <input
                id="lic-note"
                v-model="note"
                type="text"
                placeholder="Contoh: SDN 206 Simpang Nibung - QRIS"
                class="mt-1 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label for="lic-count" class="block text-xs font-semibold text-ink">Jumlah</label>
              <input
                id="lic-count"
                v-model.number="count"
                type="number"
                min="1"
                max="20"
                class="mt-1 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>
            <div class="flex items-end">
              <button
                type="submit"
                :disabled="loading"
                class="w-full min-h-[48px] rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 transition"
              >
                Terbitkan Kode Lisensi
              </button>
            </div>
          </form>

          <div v-if="generatedCodes.length" class="mt-4 rounded-xl border border-status-positive-border bg-status-positive-bg p-4">
            <p class="text-xs font-bold text-status-positive mb-2">Kode Siap Kirim ke Operator Sekolah:</p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="c in generatedCodes"
                :key="c"
                type="button"
                class="inline-flex items-center gap-2 rounded-lg border border-status-positive-border bg-surface px-3 py-1.5 font-mono text-sm font-bold text-ink"
                @click="copyText(c)"
              >
                <span>{{ c }}</span>
                <Check v-if="copiedValue === c" class="h-4 w-4 text-status-positive" />
                <Copy v-else class="h-4 w-4 text-ink-muted" />
              </button>
            </div>
          </div>
        </div>

        <!-- One-Time Reset Link Result -->
        <div
          v-if="resetLinkResult"
          class="rounded-2xl border border-status-pending-border bg-status-pending-bg p-5 shadow-sm"
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p class="text-xs font-bold uppercase tracking-wider text-accent">Tautan Reset Sandi Sekali Pakai (30 Menit)</p>
              <p class="mt-1 text-sm font-semibold text-ink">
                {{ resetLinkResult.schoolName }} ({{ resetLinkResult.schoolEmail }})
              </p>
              <p class="mt-0.5 text-xs text-ink-muted">Berlaku hingga: {{ resetLinkResult.expiresAt }}</p>
            </div>
            <button
              type="button"
              class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-hover transition"
              @click="copyText(resetLinkResult.resetUrl)"
            >
              <Check v-if="copiedValue === resetLinkResult.resetUrl" class="h-4 w-4" />
              <Copy v-else class="h-4 w-4" />
              <span>{{ copiedValue === resetLinkResult.resetUrl ? 'Tautan Tersalin' : 'Salin Tautan Reset' }}</span>
            </button>
          </div>
          <p class="mt-3 break-all rounded-lg border border-hairline bg-surface px-3 py-2 font-mono text-xs text-ink">
            {{ resetLinkResult.resetUrl }}
          </p>
        </div>

        <!-- Schools & Manual Password Reset -->
        <div class="rounded-2xl border border-hairline bg-surface p-6 shadow-sm">
          <div class="flex items-center justify-between mb-4">
            <h2 class="flex items-center gap-2 text-lg font-bold text-ink">
              <ShieldCheck class="h-5 w-5 text-primary" />
              <span>Akun Sekolah &amp; Reset Sandi Manual ({{ schools.length }})</span>
            </h2>
            <button
              type="button"
              class="text-xs font-semibold text-secondary hover:text-primary inline-flex items-center gap-1"
              @click="fetchOverview"
            >
              <RefreshCw class="h-3.5 w-3.5" />
              Muat Ulang Data
            </button>
          </div>
          <div tabindex="0" role="region" aria-label="Tabel akun sekolah terdaftar" class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="border-b border-hairline text-ink-muted">
                <tr>
                  <th class="py-2 pr-4">Instansi</th>
                  <th class="py-2 pr-4">Paket &amp; Add-on</th>
                  <th class="py-2 pr-4">Event</th>
                  <th class="py-2">Pemulihan Sandi</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-hairline">
                <tr v-for="sch in schools" :key="sch.id">
                  <td class="py-2.5 pr-4">
                    <p class="font-bold text-ink">{{ sch.name }}</p>
                    <p class="text-ink-muted">{{ sch.email }} · {{ sch.org_type || 'SEKOLAH' }} ({{ sch.jenjang }})</p>
                  </td>
                  <td class="py-2.5 pr-4">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span
                        :class="sch.plan === 'PRO' ? 'bg-primary text-white' : 'bg-canvas text-ink-muted border border-hairline'"
                        class="rounded-full px-2.5 py-0.5 font-bold"
                      >
                        {{ sch.plan === 'PRO' ? 'PRO SEKOLAH' : 'STARTER' }}
                      </span>
                      <span
                        v-if="parseAddons(sch.addons_json).prestige"
                        class="rounded-full bg-accent-soft px-2 py-0.5 font-semibold text-accent"
                      >
                        Prestige
                      </span>
                      <span
                        v-if="parseAddons(sch.addons_json).whitelabel"
                        class="rounded-full bg-primary-soft px-2 py-0.5 font-semibold text-primary"
                      >
                        White-Label
                      </span>
                    </div>
                  </td>
                  <td class="py-2.5 pr-4 font-mono tabular-nums">{{ sch.event_count || 0 }}</td>
                  <td class="py-2.5">
                    <button
                      type="button"
                      :disabled="resetLoadingId === sch.id"
                      class="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-hairline px-3 py-1.5 font-semibold text-primary hover:bg-primary-soft disabled:opacity-60 transition"
                      @click="createResetLink(sch.id)"
                    >
                      <Link2 class="h-3.5 w-3.5" />
                      <span>{{ resetLoadingId === sch.id ? 'Membuat...' : 'Buat Tautan Reset (30 mnt)' }}</span>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- License History -->
        <div class="rounded-2xl border border-hairline bg-surface p-6 shadow-sm">
          <h2 class="text-lg font-bold text-ink mb-4">Riwayat Kode Lisensi ({{ licenses.length }})</h2>
          <div tabindex="0" role="region" aria-label="Tabel riwayat kode lisensi" class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="border-b border-hairline text-ink-muted">
                <tr>
                  <th class="py-2 pr-4">Kode</th>
                  <th class="py-2 pr-4">Jenis Lisensi</th>
                  <th class="py-2 pr-4">Catatan</th>
                  <th class="py-2 pr-4">Status</th>
                  <th class="py-2">Sekolah / Event Teraktivasi</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-hairline">
                <tr v-for="lic in licenses" :key="lic.code">
                  <td class="py-2.5 pr-4 font-mono font-bold">
                    <button type="button" class="hover:text-primary hover:underline" @click="copyText(lic.code)">
                      {{ lic.code }}
                    </button>
                  </td>
                  <td class="py-2.5 pr-4">
                    <span class="rounded-full bg-canvas border border-hairline px-2 py-0.5 font-semibold text-ink">
                      {{ scopeLabel(lic.scope) }}
                    </span>
                  </td>
                  <td class="py-2.5 pr-4 text-ink-muted">{{ lic.note || '-' }}</td>
                  <td class="py-2.5 pr-4">
                    <span
                      :class="lic.used_count >= lic.max_uses ? 'bg-canvas text-ink-muted' : 'bg-status-positive-bg text-status-positive'"
                      class="rounded-full px-2 py-0.5 font-semibold tabular-nums"
                    >
                      {{ lic.used_count }}/{{ lic.max_uses }} Terpakai
                    </span>
                  </td>
                  <td class="py-2.5 font-mono text-ink-muted">
                    {{ lic.redeemed_school_name || lic.redeemed_slug || '-' }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Registered Events -->
        <div class="rounded-2xl border border-hairline bg-surface p-6 shadow-sm">
          <h2 class="text-lg font-bold text-ink mb-4">Event Terdaftar ({{ events.length }})</h2>
          <div tabindex="0" role="region" aria-label="Tabel event sekolah" class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="border-b border-hairline text-ink-muted">
                <tr>
                  <th class="py-2 pr-4">Sekolah</th>
                  <th class="py-2 pr-4">Event &amp; Slug</th>
                  <th class="py-2 pr-4">Paket</th>
                  <th class="py-2">Peserta</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-hairline">
                <tr v-for="ev in events" :key="ev.id">
                  <td class="py-2.5 pr-4">
                    <p class="font-bold text-ink">{{ ev.school_name }}</p>
                    <p class="text-ink-muted">{{ ev.school_email }}</p>
                  </td>
                  <td class="py-2.5 pr-4">
                    <p class="font-semibold text-ink">{{ ev.title }}</p>
                    <NuxtLink :to="`/s/${ev.slug}`" target="_blank" class="font-mono text-secondary hover:underline">
                      /s/{{ ev.slug }}
                    </NuxtLink>
                  </td>
                  <td class="py-2.5 pr-4">
                    <span
                      :class="(ev.school_plan === 'PRO' || ev.plan === 'PRO') ? 'bg-primary text-white' : 'bg-canvas border border-hairline text-ink-muted'"
                      class="rounded-full px-2 py-0.5 font-bold"
                    >
                      {{ (ev.school_plan === 'PRO' || ev.plan === 'PRO') ? 'PRO' : 'STARTER' }}
                    </span>
                  </td>
                  <td class="py-2.5 font-mono tabular-nums">{{ ev.student_count }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
