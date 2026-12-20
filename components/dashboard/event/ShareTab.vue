<script setup lang="ts">
import { Copy, Check, Save, RotateCcw, MessageCircle, Loader2, ExternalLink } from 'lucide-vue-next'
import {
  WA_TEMPLATE_PRESETS,
  getWaTemplateForEventType,
  renderWaBroadcastTemplate,
  type SecondaryKeyMode,
  type WaTemplatePreset
} from '~/utils/eventPresets'
import {
  formatIndonesianAnnouncementTime,
  localDateTimeToUtcIso,
  type IndonesiaTimezone
} from '~/utils/timezone'

const props = defineProps<{
  eventId: string
  evt: Record<string, any>
  school: Record<string, any> | null
  portalForm: Record<string, any>
  sklForm: Record<string, any>
  primaryKeyLabel: string
  secondaryKeyMode: SecondaryKeyMode
  secondaryKeyLabel: string
}>()

const emit = defineEmits<{
  notify: [msg: string, type?: 'success' | 'error']
  refresh: []
}>()

const config = useRuntimeConfig()

const publicUrl = computed(() => {
  const base = String(config.public.appUrl || 'https://kabary.awanbeo.my.id').replace(/\/$/, '')
  const slug = String(props.portalForm.slug || props.evt?.slug || '').trim()
  return `${base}/s/${slug}`
})

const copiedType = ref('')
async function copyText(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text)
    copiedType.value = label
    setTimeout(() => {
      if (copiedType.value === label) copiedType.value = ''
    }, 2000)
  } catch {
    emit('notify', 'Tidak dapat menyalin otomatis ke clipboard. Silakan salin secara manual.', 'error')
  }
}

const WA_VARIABLE_CHIPS = [
  '{NAMA_SEKOLAH}',
  '{JUDUL_EVENT}',
  '{TAHUN_AJARAN}',
  '{JADWAL}',
  '{LINK_PORTAL}',
  '{KUNCI_CEK}'
]

const waTextareaRef = ref<HTMLTextAreaElement | null>(null)

const defaultEventWaTemplate = computed(() =>
  getWaTemplateForEventType(props.portalForm.event_type || props.evt?.event_type)
)

const waPresetsForEvent = computed<WaTemplatePreset[]>(() =>
  WA_TEMPLATE_PRESETS.map((p) =>
    p.key === 'release' ? { ...p, template: defaultEventWaTemplate.value } : p
  )
)

const waTemplateInput = computed({
  get: () => (props.portalForm.wa_template && String(props.portalForm.wa_template).trim()
    ? String(props.portalForm.wa_template)
    : defaultEventWaTemplate.value),
  set: (val: string) => {
    props.portalForm.wa_template = val
  }
})

const activeWaPresetKey = computed<WaTemplatePreset['key'] | null>(() => {
  const current = waTemplateInput.value.trim()
  const found = waPresetsForEvent.value.find((p) => p.template.trim() === current)
  return found ? found.key : null
})

function applyWaPreset(preset: WaTemplatePreset) {
  props.portalForm.wa_template = preset.template
  emit('notify', `Template "${preset.label}" diterapkan. Klik Simpan Template untuk menyimpan.`)
}

async function insertWaVariable(token: string) {
  const el = waTextareaRef.value
  const current = waTemplateInput.value
  if (el && typeof el.selectionStart === 'number' && typeof el.selectionEnd === 'number') {
    const start = el.selectionStart
    const end = el.selectionEnd
    const before = current.slice(0, start)
    const after = current.slice(end)
    const needsLeadingSpace = before.length > 0 && !/[\s\n(*_]$/.test(before)
    const insertion = `${needsLeadingSpace ? ' ' : ''}${token}`
    props.portalForm.wa_template = `${before}${insertion}${after}`
    const caret = start + insertion.length
    await nextTick()
    el.focus()
    el.setSelectionRange(caret, caret)
    return
  }
  const sep = current.endsWith(' ') || current.endsWith('\n') || !current ? '' : ' '
  props.portalForm.wa_template = `${current}${sep}${token}`
}

function resetWaTemplate() {
  props.portalForm.wa_template = defaultEventWaTemplate.value
  emit('notify', 'Template pesan WA dikembalikan ke format bawaan jenis event ini. Klik Simpan Template untuk menerapkan.')
}

const savingWa = ref(false)
async function saveWaTemplateOnly() {
  savingWa.value = true
  try {
    await $fetch(`/api/dashboard/events/${props.eventId}`, {
      method: 'PUT',
      body: {
        ...props.portalForm,
        wa_template: props.portalForm.wa_template || null,
        doc_template: props.sklForm.doc_template,
        doc_number_format: props.sklForm.doc_number_format,
        skl_number_format: props.sklForm.doc_number_format,
        skl_issue_place_date: props.sklForm.skl_issue_place_date,
        skl_intro_text: props.sklForm.skl_intro_text
      }
    })
    emit('notify', 'Template pesan WhatsApp berhasil disimpan.')
    emit('refresh')
  } catch (err: any) {
    emit('notify', err?.data?.statusMessage || 'Gagal menyimpan template pesan WA.', 'error')
  } finally {
    savingWa.value = false
  }
}

const liveScheduleText = computed(() => {
  const tz = (props.portalForm.timezone || props.evt?.timezone || 'WIB') as IndonesiaTimezone
  const localVal = String(props.portalForm.announcement_local || '').trim()
  if (localVal) {
    return formatIndonesianAnnouncementTime(localDateTimeToUtcIso(localVal, tz), tz)
  }
  return formatIndonesianAnnouncementTime(props.evt?.announcement_at || '', tz)
})

const waBroadcastText = computed(() => {
  if (!props.evt || !props.school) return ''
  const liveSecondaryMode = (props.portalForm.secondary_key_mode || props.secondaryKeyMode) as SecondaryKeyMode
  const livePrimaryLabel = String(props.portalForm.primary_key_label || props.primaryKeyLabel || 'NISN').trim()
  const liveSecondaryLabel =
    liveSecondaryMode === 'ACCESS_CODE'
      ? String(props.portalForm.secondary_key_label || props.secondaryKeyLabel || 'PIN / Kode Akses').trim()
      : 'Tanggal Lahir'
  const keyInstruction =
    liveSecondaryMode === 'NONE'
      ? `Siapkan ${livePrimaryLabel} peserta.`
      : `Siapkan ${livePrimaryLabel} dan ${liveSecondaryLabel} peserta.`
  return renderWaBroadcastTemplate(props.portalForm.wa_template || defaultEventWaTemplate.value, {
    schoolName: props.school.name || '',
    eventTitle: props.portalForm.title || props.evt.title || '',
    academicYear: props.portalForm.academic_year || props.evt.academic_year || '',
    schedule: liveScheduleText.value,
    portalUrl: publicUrl.value,
    keyInstruction
  })
})

type WaSpan = { text: string; style: 'plain' | 'bold' | 'italic' }

function parseWaLine(line: string): WaSpan[] {
  const spans: WaSpan[] = []
  const regex = /(\*[^*\n]+\*|_[^_\n]+_)/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      spans.push({ text: line.slice(lastIndex, match.index), style: 'plain' })
    }
    const token = match[0]
    if (token.startsWith('*') && token.endsWith('*')) {
      spans.push({ text: token.slice(1, -1), style: 'bold' })
    } else if (token.startsWith('_') && token.endsWith('_')) {
      spans.push({ text: token.slice(1, -1), style: 'italic' })
    }
    lastIndex = regex.lastIndex
  }
  if (lastIndex < line.length) {
    spans.push({ text: line.slice(lastIndex), style: 'plain' })
  }
  return spans
}

const waPreviewLines = computed(() =>
  waBroadcastText.value.split('\n').map((line) => parseWaLine(line))
)

const waShareLink = computed(() => `https://wa.me/?text=${encodeURIComponent(waBroadcastText.value)}`)
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-12">
    <!-- Left Column: URL + WA Template Editor -->
    <div class="lg:col-span-7 space-y-5">
      <!-- URL Portal Resmi -->
      <div class="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 shadow-sm">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0 flex-1">
            <h2 class="text-base font-bold text-ink">Tautan Portal Resmi</h2>
            <p class="mt-0.5 text-xs text-ink-muted">Bagikan tautan ini ke grup kelas atau wali murid.</p>
          </div>
          <div class="flex shrink-0 items-center gap-2">
            <button
              type="button"
              class="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-hairline bg-canvas px-3 py-1.5 text-xs font-semibold text-ink hover:bg-primary-soft hover:text-primary transition"
              @click="copyText(publicUrl, 'url')"
            >
              <Check v-if="copiedType === 'url'" class="h-3.5 w-3.5 text-status-positive" />
              <Copy v-else class="h-3.5 w-3.5" />
              <span>{{ copiedType === 'url' ? 'Tersalin!' : 'Salin Link' }}</span>
            </button>
            <NuxtLink
              :to="`/s/${portalForm.slug || evt.slug}`"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-canvas transition"
              title="Buka Portal Publik"
            >
              <ExternalLink class="h-3.5 w-3.5" />
              <span class="hidden sm:inline">Buka</span>
            </NuxtLink>
          </div>
        </div>
        <div class="mt-3 rounded-xl border border-hairline bg-canvas px-3.5 py-2.5">
          <p class="font-mono text-xs sm:text-sm text-ink break-all">{{ publicUrl }}</p>
        </div>
      </div>

      <!-- WA Template Editor -->
      <div class="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 shadow-sm space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-bold text-ink">Editor Template WhatsApp</h2>
            <p class="mt-0.5 text-xs text-ink-muted">Pilih situasi atau sesuaikan teks pesan sesuai gaya sekolah.</p>
          </div>
          <button
            type="button"
            class="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:text-primary transition"
            @click="resetWaTemplate"
          >
            <RotateCcw class="h-3.5 w-3.5" />
            <span>Reset Default</span>
          </button>
        </div>

        <!-- Quick Situation Presets -->
        <div class="space-y-1.5">
          <p class="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Preset Situasi</p>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="preset in waPresetsForEvent"
              :key="preset.key"
              type="button"
              :class="
                activeWaPresetKey === preset.key
                  ? 'border-primary bg-primary text-white shadow-sm'
                  : 'border-hairline bg-canvas text-ink hover:border-primary/40 hover:bg-primary-soft hover:text-primary'
              "
              class="rounded-full border px-3 py-1.5 text-xs font-semibold transition"
              @click="applyWaPreset(preset)"
            >
              {{ preset.label }}
            </button>
          </div>
        </div>

        <!-- Variable Chips -->
        <div class="space-y-1.5">
          <p class="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Sisipkan Variabel (di posisi kursor)</p>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="chip in WA_VARIABLE_CHIPS"
              :key="chip"
              type="button"
              class="rounded-lg border border-hairline bg-canvas px-2.5 py-1 font-mono text-[11px] font-semibold text-ink hover:border-primary hover:bg-primary-soft hover:text-primary transition"
              @click="insertWaVariable(chip)"
            >
              + {{ chip }}
            </button>
          </div>
        </div>

        <div>
          <textarea
            ref="waTextareaRef"
            v-model="waTemplateInput"
            rows="9"
            aria-label="Template pesan WhatsApp"
            class="block w-full rounded-xl border border-hairline bg-canvas/40 p-3.5 text-xs sm:text-sm leading-relaxed text-ink focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20 transition"
          />
          <div class="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
            <span>Gunakan <code>*tebal*</code> dan <code>_miring_</code> untuk format WhatsApp.</span>
            <span class="tabular-nums font-medium">{{ waBroadcastText.length }} karakter</span>
          </div>
        </div>

        <button
          type="button"
          :disabled="savingWa"
          :aria-busy="savingWa"
          class="kb-btn inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed"
          @click="saveWaTemplateOnly"
        >
          <Loader2 v-if="savingWa" class="h-4 w-4 animate-spin" aria-hidden="true" />
          <Save v-else class="h-4 w-4" aria-hidden="true" />
          <span>{{ savingWa ? 'Menyimpan...' : 'Simpan Template WA' }}</span>
        </button>
      </div>
    </div>

    <!-- Right Column: Spacious WhatsApp Bubble Preview + Share CTAs -->
    <div class="lg:col-span-5 h-fit space-y-4">
      <div class="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 shadow-sm space-y-4">
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-sm font-bold text-ink">Pratinjau Pesan WhatsApp</h3>
          <span class="rounded-full bg-status-positive-bg px-2.5 py-0.5 text-[10px] font-bold text-status-positive">
            Live Preview
          </span>
        </div>

        <!-- Safe WhatsApp Chat Bubble Preview (no v-html) -->
        <div class="rounded-2xl border border-hairline bg-[#EFEAE2] p-4 sm:p-5">
          <div class="rounded-xl rounded-tl-sm border border-[#CBE8BA] bg-[#E7FFDB] p-4 shadow-sm">
            <div class="text-xs sm:text-[13px] leading-relaxed text-ink break-words space-y-0.5">
              <template v-for="(line, lIdx) in waPreviewLines" :key="lIdx">
                <div v-if="line.length === 0" class="h-2.5" />
                <p v-else class="min-h-[1em]">
                  <template v-for="(span, sIdx) in line" :key="sIdx">
                    <strong v-if="span.style === 'bold'" class="font-bold">{{ span.text }}</strong>
                    <em v-else-if="span.style === 'italic'" class="italic text-ink-muted">{{ span.text }}</em>
                    <span v-else>{{ span.text }}</span>
                  </template>
                </p>
              </template>
            </div>
            <p class="mt-2.5 text-right text-[10px] text-[#5F7262] tabular-nums">
              {{ waBroadcastText.length }} karakter
            </p>
          </div>
        </div>

        <div class="grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            class="kb-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-status-positive px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90"
            @click="copyText(waBroadcastText, 'wa')"
          >
            <Check v-if="copiedType === 'wa'" class="h-4 w-4" />
            <Copy v-else class="h-4 w-4" />
            <span>{{ copiedType === 'wa' ? 'Tersalin!' : 'Salin Pesan WA' }}</span>
          </button>

          <a
            :href="waShareLink"
            target="_blank"
            rel="noopener noreferrer"
            class="kb-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-status-positive-border bg-status-positive-bg px-4 py-2.5 text-xs font-semibold text-status-positive hover:opacity-90"
          >
            <MessageCircle class="h-4 w-4" />
            <span>Kirim via WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  </div>
</template>
