<script setup lang="ts">
import { FileCheck2, MessageCircle, KeyRound } from 'lucide-vue-next'

const props = defineProps<{
  school: Record<string, any> | null
  isPro: boolean
  freeLimit: number
}>()

const emit = defineEmits<{
  notify: [msg: string, type?: 'success' | 'error']
  refresh: []
}>()

const config = useRuntimeConfig()
const licenseInput = ref('')
const redeeming = ref(false)

async function handleRedeem() {
  if (!licenseInput.value.trim()) return
  redeeming.value = true
  try {
    const res = await $fetch<{ scope: string }>('/api/dashboard/redeem', {
      method: 'POST',
      body: { code: licenseInput.value }
    })
    licenseInput.value = ''
    emit(
      'notify',
      res.scope === 'PRO_ACCOUNT'
        ? 'Selamat! Paket Pro Sekolah permanen berhasil diaktifkan untuk akun Anda.'
        : 'Add-on berhasil diaktifkan untuk akun sekolah Anda.'
    )
    emit('refresh')
  } catch (err: any) {
    emit('notify', err?.data?.statusMessage || 'Kode lisensi tidak valid.', 'error')
  } finally {
    redeeming.value = false
  }
}

const waOrderLink = computed(() => {
  const wa = String(config.public.adminWa || '6281234567890').replace(/\D/g, '')
  const msg = `Halo Admin Awanbeo, saya ingin mengaktifkan Paket Pro Sekolah Kabary (Rp 299.000 sekali bayar permanen) untuk:\n- Instansi: ${props.school?.name || ''}\n- Email: ${props.school?.email || ''}\n\nMohon info QRIS / pembayarannya.`
  return `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`
})
</script>

<template>
  <div class="grid gap-6 md:grid-cols-2">
    <div class="rounded-2xl border border-hairline bg-surface p-6 shadow-sm">
      <span
        :class="isPro ? 'bg-status-positive text-white' : 'bg-canvas border border-hairline text-ink'"
        class="inline-block rounded-full px-3 py-1 text-xs font-bold"
      >
        {{ isPro ? 'PAKET PRO SEKOLAH AKTIF' : 'PAKET STARTER (GRATIS)' }}
      </span>
      <h2 class="mt-3 font-serif text-2xl font-medium text-ink">
        {{ isPro ? 'Semua Fitur Pro Terbuka Permanen' : 'Upgrade ke Pro Sekolah — Rp 299.000' }}
      </h2>
      <p class="mt-2 text-sm text-ink-muted leading-relaxed">
        {{
          isPro
            ? 'Akun sekolah ini sudah mendukung event & peserta tanpa batas (Fair Use), semua preset dokumen, badge minimal, dan kwitansi SPJ BOS.'
            : `Paket Starter gratis selamanya untuk 1 event aktif dan maksimal ${freeLimit} peserta (sudah termasuk cetak PDF A4 + QR Code). Upgrade sekali bayar permanen per akun sekolah untuk membuka seluruh batasan.`
        }}
      </p>

      <div v-if="isPro" class="mt-6">
        <NuxtLink
          to="/dashboard/receipt"
          target="_blank"
          class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-hairline bg-canvas px-4 py-2.5 text-xs font-semibold text-ink hover:bg-primary-soft transition"
        >
          <FileCheck2 class="h-4 w-4 text-primary" />
          <span>Cetak Kwitansi SPJ BOS (Rp 299.000)</span>
        </NuxtLink>
      </div>

      <div v-if="!isPro" class="mt-6 space-y-4">
        <div class="rounded-xl border border-hairline bg-canvas p-4 text-xs text-ink space-y-1.5">
          <p class="font-bold">Cara Aktivasi Cepat:</p>
          <p>1. Klik tombol WhatsApp di bawah untuk mendapatkan QRIS / Rekening Awanbeo ({{ config.public.qrisInfo }}).</p>
          <p>2. Setelah transfer, Admin Awanbeo akan mengirimkan <strong>Kode Lisensi Pro</strong>.</p>
          <p>3. Masukkan kode di kolom sebelah untuk mengaktifkan Pro Sekolah secara instan.</p>
        </div>

        <a
          :href="waOrderLink"
          target="_blank"
          class="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-status-positive px-5 py-3 text-sm font-semibold text-white hover:opacity-90 transition"
        >
          <MessageCircle class="h-4 w-4" />
          <span>Pesan Kode Lisensi Pro via WhatsApp</span>
        </a>
      </div>
    </div>

    <div class="rounded-2xl border border-hairline bg-surface p-6 shadow-sm">
      <h3 class="flex items-center gap-2 text-base font-bold text-ink">
        <KeyRound class="h-5 w-5 text-primary" />
        <span>{{ isPro ? 'Aktivasi Kode Add-on Opsional' : 'Aktivasi Kode Lisensi' }}</span>
      </h3>
      <p class="mt-1.5 text-sm text-ink-muted">
        Masukkan kode lisensi <strong>Pro Sekolah</strong> atau <strong>Add-on (Prestige / White-Label)</strong> dari Awanbeo.
      </p>

      <form class="mt-5 space-y-4" @submit.prevent="handleRedeem">
        <div>
          <label for="license-code" class="block text-sm font-semibold text-ink">Kode Lisensi</label>
          <input
            id="license-code"
            v-model="licenseInput"
            type="text"
            required
            placeholder="KABARY-PRO-XXXX-XXXX"
            class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-4 font-mono text-base uppercase text-ink focus:border-primary focus:outline-none"
          />
        </div>
        <button
          type="submit"
          :disabled="redeeming"
          class="w-full min-h-[48px] rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 transition"
        >
          {{ redeeming ? 'Memverifikasi Kode...' : 'Aktifkan Kode Sekarang' }}
        </button>
      </form>
    </div>
  </div>
</template>
