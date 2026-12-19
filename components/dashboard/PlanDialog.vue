<script setup lang="ts">
import {
  Award,
  Sparkles,
  KeyRound,
  FileCheck2,
  MessageCircle,
  AlertCircle,
  Loader2,
  X
} from 'lucide-vue-next'

const props = defineProps<{
  school: Record<string, any> | null
  isPro: boolean
  quota?: {
    activeCount?: number
    maxActive?: number | null
    maxStudentsPerEvent?: number | null
    addons?: Record<string, boolean>
  }
  freeLimit?: number
}>()

const emit = defineEmits<{
  redeemed: []
  notify: [msg: string, type?: 'success' | 'error']
}>()

const config = useRuntimeConfig()
const resolvedFreeLimit = computed(() =>
  Number(props.freeLimit ?? props.quota?.maxStudentsPerEvent ?? config.public.freeStudentLimit ?? 50)
)
const activeAddons = computed(() => props.quota?.addons || props.school?.addons || {})

const dialogRef = ref<HTMLDialogElement | null>(null)
const { openDialog, closeDialog } = useDialogLightDismiss(dialogRef)

const licenseCode = ref('')
const redeeming = ref(false)
const redeemError = ref('')
const redeemCodeError = ref('')
const redeemSuccess = ref('')

function open() {
  redeemError.value = ''
  redeemCodeError.value = ''
  redeemSuccess.value = ''
  openDialog()
}

function close() {
  closeDialog()
}

defineExpose({ open, close })

const waOrderLink = computed(() => {
  const wa = String(config.public.adminWa || '6281234567890').replace(/\D/g, '')
  const msg = `Halo Admin Awanbeo, saya ingin mengaktifkan Paket Pro Sekolah Kabary (Rp 299.000 sekali bayar permanen) untuk:\n- Instansi: ${props.school?.name || ''}\n- Email: ${props.school?.email || ''}\n\nMohon info QRIS / pembayarannya.`
  return `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`
})

async function handleRedeemLicense() {
  redeemError.value = ''
  redeemCodeError.value = ''
  redeemSuccess.value = ''

  const cleanCode = licenseCode.value.trim()
  if (!cleanCode) {
    redeemCodeError.value = 'Masukkan kode lisensi terlebih dahulu.'
    return
  }

  redeeming.value = true
  try {
    const res = await $fetch<{ scope: string; plan: string }>('/api/dashboard/redeem', {
      method: 'POST',
      body: { code: cleanCode }
    })
    licenseCode.value = ''
    const successText =
      res.scope === 'PRO_ACCOUNT'
        ? 'Paket Pro Sekolah berhasil diaktifkan permanen untuk akun ini.'
        : 'Add-on berhasil diaktifkan untuk akun sekolah Anda.'
    redeemSuccess.value = successText
    emit('notify', successText, 'success')
    emit('redeemed')
  } catch (err: any) {
    const errMsg = err?.data?.statusMessage || 'Kode lisensi tidak dapat digunakan.'
    redeemError.value = errMsg
    emit('notify', errMsg, 'error')
  } finally {
    redeeming.value = false
  }
}
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="plan-dialog-title"
    class="w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-hairline bg-surface p-5 sm:p-6 shadow-2xl"
  >
    <div class="flex items-center justify-between gap-3">
      <h2 id="plan-dialog-title" class="font-serif text-xl font-medium text-ink">
        Paket &amp; Aktivasi Lisensi
      </h2>
      <button
        type="button"
        aria-label="Tutup dialog"
        class="flex h-9 w-9 items-center justify-center rounded-xl text-ink-muted hover:bg-canvas hover:text-ink transition-colors"
        @click="close"
      >
        <X class="h-5 w-5" />
      </button>
    </div>

    <!-- Plan Summary Card -->
    <div class="mt-4 rounded-xl border border-hairline bg-canvas p-4 space-y-3">
      <div class="flex items-start gap-3">
        <div
          :class="isPro ? 'bg-accent-soft text-accent' : 'bg-primary-soft text-primary'"
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        >
          <Award v-if="isPro" class="h-5 w-5" />
          <Sparkles v-else class="h-5 w-5" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-sm font-bold text-ink">
              {{ isPro ? 'Paket Pro Sekolah (Permanen)' : 'Paket Starter (Gratis Selamanya)' }}
            </span>
            <span
              v-if="activeAddons?.prestige"
              class="rounded-full border border-status-pending-border bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-amber-800"
            >
              Prestige Aktif
            </span>
            <span
              v-if="activeAddons?.whitelabel"
              class="rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary"
            >
              White-Label Aktif
            </span>
          </div>

          <p class="mt-1 text-xs leading-relaxed text-ink-muted tabular-nums">
            <template v-if="isPro">
              Event &amp; peserta tanpa batas (Fair Use), semua preset dokumen resmi, serta kwitansi SPJ BOS.
            </template>
            <template v-else>
              <template v-if="quota?.activeCount !== undefined && quota?.maxActive !== null && quota?.maxActive !== undefined">
                Event aktif: <strong>{{ quota.activeCount }} / {{ quota.maxActive }}</strong> ·
              </template>
              Maks. <strong>{{ resolvedFreeLimit }} peserta/event</strong> (sudah termasuk cetak PDF A4 + QR Code).
            </template>
          </p>
        </div>
      </div>

      <!-- Pro Receipt CTA -->
      <div v-if="isPro" class="pt-1">
        <NuxtLink
          to="/dashboard/receipt"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-hairline bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-primary-soft transition"
        >
          <FileCheck2 class="h-4 w-4 text-primary" />
          <span>Cetak Kwitansi SPJ BOS</span>
        </NuxtLink>
      </div>

      <!-- Starter Upgrade Guide & WhatsApp CTA -->
      <div v-else class="space-y-3 border-t border-hairline pt-3">
        <div class="text-xs text-ink-muted space-y-1 leading-relaxed">
          <p class="font-bold text-ink">Upgrade ke Pro Sekolah (Rp 299.000 sekali bayar permanen):</p>
          <p>1. Klik tombol WhatsApp di bawah untuk info QRIS / rekening Awanbeo ({{ config.public.qrisInfo }}).</p>
          <p>2. Setelah konfirmasi transfer, Admin akan mengirimkan <strong>Kode Lisensi Pro</strong>.</p>
          <p>3. Masukkan kode di kolom bawah untuk membuka semua batas event &amp; peserta.</p>
        </div>

        <a
          :href="waOrderLink"
          target="_blank"
          rel="noopener noreferrer"
          class="kb-btn inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-status-positive px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          <MessageCircle class="h-4 w-4" />
          <span>Pesan Kode Lisensi Pro via WhatsApp</span>
        </a>
      </div>
    </div>

    <!-- Redeem Code Form -->
    <form class="mt-4 space-y-3" novalidate @submit.prevent="handleRedeemLicense">
      <div
        v-if="redeemError"
        role="alert"
        class="flex items-start gap-2 rounded-xl border border-status-negative-border bg-status-negative-bg px-3.5 py-2.5 text-xs text-status-negative"
      >
        <AlertCircle class="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{{ redeemError }}</span>
      </div>

      <div
        v-if="redeemSuccess"
        role="status"
        class="rounded-xl border border-status-positive-border bg-status-positive-bg px-3.5 py-2.5 text-xs font-medium text-status-positive"
      >
        {{ redeemSuccess }}
      </div>

      <div>
        <label for="plan-license-code" class="flex items-center gap-1.5 text-sm font-semibold text-ink">
          <KeyRound class="h-4 w-4 text-primary" />
          <span>{{ isPro ? 'Aktivasi Kode Add-on Opsional' : 'Aktivasi Kode Lisensi' }}</span>
        </label>
        <input
          id="plan-license-code"
          v-model="licenseCode"
          type="text"
          :aria-invalid="!!redeemCodeError"
          :aria-describedby="redeemCodeError ? 'plan-license-error' : undefined"
          placeholder="KABARY-PRO-XXXX-XXXX"
          :class="
            redeemCodeError
              ? 'border-status-negative focus:border-status-negative focus:ring-status-negative/20'
              : 'border-hairline focus:border-primary focus:ring-primary/20'
          "
          class="mt-1.5 block w-full min-h-[44px] rounded-xl border bg-surface px-3.5 py-2 font-mono text-sm uppercase text-ink placeholder:text-ink-muted/70 transition focus:outline-none focus:ring-2"
          @input="redeemError = ''; redeemCodeError = ''"
        />
        <p v-if="redeemCodeError" id="plan-license-error" class="mt-1 text-xs font-medium text-status-negative">
          {{ redeemCodeError }}
        </p>
      </div>

      <div class="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          class="min-h-[42px] rounded-xl border border-hairline px-4 py-2 text-xs font-semibold text-ink hover:bg-canvas"
          @click="close"
        >
          Tutup
        </button>
        <button
          type="submit"
          :disabled="redeeming"
          :aria-busy="redeeming"
          class="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Loader2 v-if="redeeming" class="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>{{ redeeming ? 'Mengaktifkan...' : 'Aktifkan Kode' }}</span>
        </button>
      </div>
    </form>
  </dialog>
</template>
