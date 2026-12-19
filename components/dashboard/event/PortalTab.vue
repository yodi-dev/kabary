<script setup lang="ts">
import { Copy, Check, Save, RotateCcw, MessageCircle, Loader2 } from 'lucide-vue-next'
import { PORTAL_THEMES, normalizeThemeKey } from '~/utils/themes'
import {
  EVENT_PRESETS,
  DEFAULT_WA_TEMPLATE,
  getEventPreset,
  renderWaBroadcastTemplate,
  type SecondaryKeyMode
} from '~/utils/eventPresets'
import { formatIndonesianAnnouncementTime } from '~/utils/timezone'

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

function applyEventPresetDefaults() {
  const preset = getEventPreset(props.portalForm.event_type)
  props.portalForm.primary_key_label = preset.defaultPrimaryKeyLabel
  props.portalForm.secondary_key_mode = preset.defaultSecondaryKeyMode
  props.portalForm.secondary_key_label = preset.defaultSecondaryKeyLabel
  props.portalForm.welcome_note = preset.defaultWelcomeNote
  props.portalForm.graduation_note = preset.defaultGraduationNote
  props.sklForm.doc_template = preset.defaultDocTemplate
  props.sklForm.doc_number_format = props.sklForm.doc_number_format || ''
  props.sklForm.skl_intro_text = preset.defaultDocIntroText
  emit('notify', `Preset "${preset.label}" diterapkan. Klik Simpan untuk menyimpan perubahan.`)
}

const savingPortal = ref(false)
async function savePortalSettings() {
  savingPortal.value = true
  try {
    await $fetch(`/api/dashboard/events/${props.eventId}`, {
      method: 'PUT',
      body: {
        ...props.portalForm,
        doc_template: props.sklForm.doc_template,
        doc_number_format: props.sklForm.doc_number_format,
        skl_number_format: props.sklForm.doc_number_format,
        skl_issue_place_date: props.sklForm.skl_issue_place_date,
        skl_intro_text: props.sklForm.skl_intro_text
      }
    })
    emit('notify', 'Pengaturan portal, jadwal, dan kunci cek berhasil disimpan.')
    emit('refresh')
  } catch (err: any) {
    emit('notify', err?.data?.statusMessage || 'Gagal menyimpan pengaturan portal.', 'error')
  } finally {
    savingPortal.value = false
  }
}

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

const publicUrl = computed(() => {
  const base = String(config.public.appUrl || 'https://kabary.awanbeo.my.id').replace(/\/$/, '')
  return `${base}/s/${props.evt?.slug || ''}`
})

const WA_VARIABLE_CHIPS = [
  '{NAMA_SEKOLAH}',
  '{JUDUL_EVENT}',
  '{TAHUN_AJARAN}',
  '{JADWAL}',
  '{LINK_PORTAL}',
  '{KUNCI_CEK}'
]

const waTemplateInput = computed({
  get: () => (props.portalForm.wa_template && String(props.portalForm.wa_template).trim()
    ? String(props.portalForm.wa_template)
    : DEFAULT_WA_TEMPLATE),
  set: (val: string) => {
    props.portalForm.wa_template = val
  }
})

function insertWaVariable(token: string) {
  const current = waTemplateInput.value
  const sep = current.endsWith(' ') || current.endsWith('\n') || !current ? '' : ' '
  props.portalForm.wa_template = `${current}${sep}${token}`
}

function resetWaTemplate() {
  props.portalForm.wa_template = DEFAULT_WA_TEMPLATE
  emit('notify', 'Template pesan WA dikembalikan ke format bawaan. Klik Simpan Template untuk menerapkan.')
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

const waBroadcastText = computed(() => {
  if (!props.evt || !props.school) return ''
  const schedule = formatIndonesianAnnouncementTime(props.evt.announcement_at, props.evt.timezone)
  const keyInstruction =
    props.secondaryKeyMode === 'NONE'
      ? `Siapkan ${props.primaryKeyLabel} peserta.`
      : `Siapkan ${props.primaryKeyLabel} dan ${props.secondaryKeyLabel} peserta.`
  return renderWaBroadcastTemplate(props.portalForm.wa_template, {
    schoolName: props.school.name || '',
    eventTitle: props.portalForm.title || props.evt.title || '',
    academicYear: props.portalForm.academic_year || props.evt.academic_year || '',
    schedule,
    portalUrl: publicUrl.value,
    keyInstruction
  })
})

const waShareLink = computed(() => `https://wa.me/?text=${encodeURIComponent(waBroadcastText.value)}`)
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-3">
    <form class="lg:col-span-2 rounded-2xl border border-hairline bg-surface p-6 shadow-sm space-y-5" novalidate @submit.prevent="savePortalSettings">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-lg font-bold text-ink">Pengaturan Portal, Jadwal &amp; Kunci Cek</h2>
      </div>

      <div class="grid gap-3 sm:grid-cols-3">
        <div class="sm:col-span-2">
          <label for="p-type" class="block text-sm font-semibold text-ink">Jenis Event / Pengumuman</label>
          <select
            id="p-type"
            v-model="portalForm.event_type"
            class="mt-1 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
          >
            <option v-for="preset in Object.values(EVENT_PRESETS)" :key="preset.key" :value="preset.key">
              {{ preset.label }}
            </option>
          </select>
        </div>
        <div class="flex items-end">
          <button
            type="button"
            class="w-full min-h-[46px] rounded-xl border border-hairline bg-canvas px-3 text-xs font-semibold text-primary hover:bg-primary-soft transition"
            @click="applyEventPresetDefaults"
          >
            Terapkan Default Preset
          </button>
        </div>
      </div>

      <div>
        <label for="p-title" class="block text-sm font-semibold text-ink">Judul Pengumuman</label>
        <input
          id="p-title"
          v-model="portalForm.title"
          type="text"
          required
          class="mt-1 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
        />
      </div>

      <div class="grid gap-3 sm:grid-cols-2">
        <div>
          <label for="p-slug" class="block text-sm font-semibold text-ink">Slug URL Sekolah</label>
          <input
            id="p-slug"
            v-model="portalForm.slug"
            type="text"
            required
            class="mt-1 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3.5 font-mono text-sm text-ink focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label for="p-year" class="block text-sm font-semibold text-ink">Tahun Ajaran / Periode</label>
          <input
            id="p-year"
            v-model="portalForm.academic_year"
            type="text"
            required
            class="mt-1 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      <div class="grid gap-3 sm:grid-cols-3">
        <div class="sm:col-span-2">
          <label for="p-date" class="block text-sm font-semibold text-ink">Waktu Rilis Pengumuman</label>
          <input
            id="p-date"
            v-model="portalForm.announcement_local"
            type="datetime-local"
            required
            class="mt-1 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label for="p-tz" class="block text-sm font-semibold text-ink">Zona Waktu</label>
          <select
            id="p-tz"
            v-model="portalForm.timezone"
            class="mt-1 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
          >
            <option value="WIB">WIB (+07:00)</option>
            <option value="WITA">WITA (+08:00)</option>
            <option value="WIT">WIT (+09:00)</option>
          </select>
        </div>
      </div>

      <!-- Flexible Check Key Config -->
      <div class="rounded-xl border border-hairline bg-canvas p-4 space-y-3">
        <p class="text-sm font-bold text-ink">Kunci Verifikasi Peserta</p>
        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <label for="p-pk-label" class="block text-xs font-semibold text-ink">Label Kunci Primer</label>
            <input
              id="p-pk-label"
              v-model="portalForm.primary_key_label"
              type="text"
              required
              placeholder="NISN / No. Pendaftaran / ID Peserta"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label for="p-sk-mode" class="block text-xs font-semibold text-ink">Kunci Sekunder</label>
            <select
              id="p-sk-mode"
              v-model="portalForm.secondary_key_mode"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            >
              <option value="BIRTH_DATE">Tanggal Lahir</option>
              <option value="ACCESS_CODE">PIN / Kode Akses</option>
              <option value="NONE">Tanpa Kunci Kedua (Cukup Primer)</option>
            </select>
          </div>
        </div>
        <div v-if="portalForm.secondary_key_mode === 'ACCESS_CODE'">
          <label for="p-sk-label" class="block text-xs font-semibold text-ink">Label Input PIN / Kode Akses</label>
          <input
            id="p-sk-label"
            v-model="portalForm.secondary_key_label"
            type="text"
            placeholder="Contoh: PIN Ujian / Kode Akses"
            class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      <div class="grid gap-3 sm:grid-cols-2">
        <div>
          <label for="p-status" class="block text-sm font-semibold text-ink">Status Publikasi</label>
          <select
            id="p-status"
            v-model="portalForm.status"
            class="mt-1 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
          >
            <option value="PUBLISHED">Publik (Aktif)</option>
            <option value="DRAFT">Draft (Disembunyikan)</option>
            <option value="ARCHIVED">Arsip (Bebaskan Slot Starter)</option>
          </select>
        </div>
        <div>
          <span class="block text-sm font-semibold text-ink">Preset Tema Portal (5 Pilihan)</span>
          <div class="mt-2 flex flex-wrap gap-2.5">
            <button
              v-for="t in Object.values(PORTAL_THEMES)"
              :key="t.key"
              type="button"
              :title="t.label"
              :aria-label="t.label"
              :class="portalForm.theme_color === t.key ? 'ring-2 ring-offset-2 ring-primary' : ''"
              class="h-8 w-8 rounded-full border border-white shadow-sm transition"
              :style="{ backgroundColor: t.swatch }"
              @click="portalForm.theme_color = t.key"
            />
          </div>
          <p class="mt-1 text-[11px] text-ink-muted">
            Dipilih: {{ PORTAL_THEMES[normalizeThemeKey(portalForm.theme_color)].label }}
          </p>
        </div>
      </div>

      <div>
        <label for="p-welcome" class="block text-sm font-semibold text-ink">Sambutan / Petunjuk di Halaman Awal</label>
        <textarea
          id="p-welcome"
          v-model="portalForm.welcome_note"
          rows="2"
          class="mt-1 block w-full rounded-xl border border-hairline bg-surface p-3 text-sm text-ink focus:border-primary focus:outline-none"
        />
      </div>

      <div>
        <label for="p-gradnote" class="block text-sm font-semibold text-ink">Pesan / Himbauan Setelah Hasil Muncul</label>
        <textarea
          id="p-gradnote"
          v-model="portalForm.graduation_note"
          rows="2"
          class="mt-1 block w-full rounded-xl border border-hairline bg-surface p-3 text-sm text-ink focus:border-primary focus:outline-none"
        />
      </div>

      <button
        type="submit"
        :disabled="savingPortal"
        :aria-busy="savingPortal"
        class="kb-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <Loader2 v-if="savingPortal" class="h-4 w-4 animate-spin" aria-hidden="true" />
        <Save v-else class="h-4 w-4" aria-hidden="true" />
        <span>{{ savingPortal ? 'Menyimpan...' : 'Simpan Pengaturan Portal' }}</span>
      </button>
    </form>

    <!-- Share & WA Broadcast Helper -->
    <div class="rounded-2xl border border-hairline bg-surface p-6 shadow-sm space-y-5 h-fit">
      <div>
        <h3 class="text-base font-bold text-ink">Bagikan ke Wali Murid</h3>
        <p class="mt-1 text-xs text-ink-muted">Salin tautan atau format pesan WhatsApp siap kirim ke grup kelas.</p>
      </div>

      <div class="rounded-xl border border-hairline bg-canvas p-3">
        <p class="text-[11px] font-semibold text-ink-muted">URL Portal Resmi:</p>
        <p class="mt-1 font-mono text-xs text-ink break-all">{{ publicUrl }}</p>
        <button
          type="button"
          class="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-surface border border-hairline px-3 py-1.5 text-xs font-semibold text-ink hover:bg-primary-soft"
          @click="copyText(publicUrl, 'url')"
        >
          <Check v-if="copiedType === 'url'" class="h-3.5 w-3.5 text-status-positive" />
          <Copy v-else class="h-3.5 w-3.5" />
          <span>{{ copiedType === 'url' ? 'Tersalin!' : 'Salin Link' }}</span>
        </button>
      </div>

      <div class="rounded-xl border border-hairline bg-canvas p-3.5 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <p class="text-[11px] font-bold uppercase tracking-wide text-ink-muted">Template Pesan WhatsApp (Custom)</p>
          <button
            type="button"
            class="inline-flex items-center gap-1 text-[11px] font-semibold text-secondary hover:text-primary"
            @click="resetWaTemplate"
          >
            <RotateCcw class="h-3 w-3" />
            <span>Reset Default</span>
          </button>
        </div>

        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="chip in WA_VARIABLE_CHIPS"
            :key="chip"
            type="button"
            class="rounded-md border border-hairline bg-surface px-2 py-1 font-mono text-[10px] font-semibold text-ink hover:border-primary hover:bg-primary-soft hover:text-primary transition"
            @click="insertWaVariable(chip)"
          >
            + {{ chip }}
          </button>
        </div>

        <textarea
          v-model="waTemplateInput"
          rows="5"
          aria-label="Template pesan WhatsApp"
          class="block w-full rounded-xl border border-hairline bg-surface p-2.5 text-xs leading-relaxed text-ink focus:border-primary focus:outline-none"
        />

        <div class="rounded-lg border border-hairline bg-surface p-2.5">
          <p class="text-[10px] font-bold uppercase tracking-wider text-ink-muted mb-1">Pratinjau Pesan</p>
          <pre class="whitespace-pre-wrap font-sans text-xs leading-relaxed text-ink">{{ waBroadcastText }}</pre>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            :disabled="savingWa"
            :aria-busy="savingWa"
            class="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-primary-soft disabled:opacity-60 disabled:cursor-not-allowed"
            @click="saveWaTemplateOnly"
          >
            <Loader2 v-if="savingWa" class="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <Save v-else class="h-3.5 w-3.5" aria-hidden="true" />
            <span>{{ savingWa ? 'Menyimpan...' : 'Simpan Template' }}</span>
          </button>
          <button
            type="button"
            class="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-status-positive px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
            @click="copyText(waBroadcastText, 'wa')"
          >
            <Check v-if="copiedType === 'wa'" class="h-3.5 w-3.5" />
            <Copy v-else class="h-3.5 w-3.5" />
            <span>{{ copiedType === 'wa' ? 'Tersalin!' : 'Salin Pesan WA' }}</span>
          </button>
          <a
            :href="waShareLink"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-status-positive-border bg-status-positive-bg px-3 py-1.5 text-xs font-semibold text-status-positive hover:opacity-90"
          >
            <MessageCircle class="h-3.5 w-3.5" />
            <span>Kirim WA</span>
          </a>
        </div>
      </div>
    </div>
  </div>
</template>
