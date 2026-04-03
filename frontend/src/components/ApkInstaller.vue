<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{ serial: string | null }>()

const dragging = ref(false)
const installing = ref(false)
const result = ref<{ success: boolean; message: string } | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)

function onDragOver(e: DragEvent) {
  e.preventDefault()
  dragging.value = true
}
function onDragLeave() { dragging.value = false }

function onDrop(e: DragEvent) {
  e.preventDefault()
  dragging.value = false
  const file = e.dataTransfer?.files[0]
  if (file) installFile(file)
}

function onFileChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (file) installFile(file)
}

async function installFile(file: File) {
  if (!props.serial) {
    result.value = { success: false, message: 'No device selected' }
    return
  }
  if (!file.name.endsWith('.apk')) {
    result.value = { success: false, message: 'File must be .apk' }
    return
  }

  installing.value = true
  result.value = null

  try {
    const form = new FormData()
    form.append('file', file)
    const res = await fetch(`/api/device/${props.serial}/apk`, { method: 'POST', body: form })
    result.value = await res.json()
  } catch (e: any) {
    result.value = { success: false, message: e.message }
  } finally {
    installing.value = false
    if (fileInput.value) fileInput.value.value = ''
  }
}
</script>

<template>
  <div class="apk-section">
    <div class="section-title">📦 Install APK</div>

    <div
      class="drop-zone"
      :class="{ dragging, disabled: !serial || installing }"
      @dragover="onDragOver"
      @dragleave="onDragLeave"
      @drop="onDrop"
      @click="!installing && fileInput?.click()"
    >
      <input ref="fileInput" type="file" accept=".apk" hidden @change="onFileChange" />

      <div v-if="installing" class="drop-content loading">
        <div class="spinner">◌</div>
        <span>Installing...</span>
      </div>
      <div v-else class="drop-content">
        <span class="drop-icon">{{ dragging ? '📂' : '📁' }}</span>
        <span class="drop-text">{{ serial ? 'Drop APK here or click' : 'Select a device first' }}</span>
        <span class="drop-hint">.apk files only</span>
      </div>
    </div>

    <!-- Result -->
    <div v-if="result" class="install-result" :class="result.success ? 'ok' : 'err'">
      {{ result.success ? '✓' : '✗' }} {{ result.message }}
    </div>
  </div>
</template>

<style scoped>
.apk-section {
  background: var(--bg2);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.section-title {
  font-size: 14px;
  font-weight: bold;
  color: var(--accent2);
}
.drop-zone {
  border: 2px dashed var(--border);
  border-radius: 6px;
  padding: 24px 16px;
  cursor: pointer;
  transition: all 0.2s;
  text-align: center;
}
.drop-zone:not(.disabled):hover,
.drop-zone.dragging {
  border-color: var(--accent);
  background: rgba(124, 106, 247, 0.05);
}
.drop-zone.disabled { opacity: 0.5; cursor: not-allowed; }
.drop-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.drop-content.loading .spinner {
  font-size: 24px;
  animation: spin 1s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
.drop-icon { font-size: 32px; }
.drop-text { font-size: 13px; color: var(--text); }
.drop-hint { font-size: 11px; color: var(--muted); }
.install-result {
  padding: 8px 12px;
  border-radius: 4px;
  font-size: 13px;
}
.install-result.ok { background: rgba(74, 222, 128, 0.1); color: var(--green); border: 1px solid rgba(74, 222, 128, 0.3); }
.install-result.err { background: rgba(248, 113, 113, 0.1); color: var(--red); border: 1px solid rgba(248, 113, 113, 0.3); }
</style>
