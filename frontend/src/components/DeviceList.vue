<script setup lang="ts">
interface Device { serial: string; model: string; product: string; connection?: string; hostname?: string }

const props = defineProps<{
  devices: Device[]
  selected: Device | null
}>()

const emit = defineEmits<{
  select: [d: Device]
  refresh: []
}>()
</script>

<template>
  <div class="device-list">
    <span class="label">Device:</span>
    <select
      v-if="devices.length > 0"
      class="device-select"
      :value="selected?.serial"
      @change="e => {
        const d = devices.find(d => d.serial === (e.target as HTMLSelectElement).value)
        if (d) emit('select', d)
      }"
    >
      <option v-for="d in devices" :key="d.serial" :value="d.serial">
        {{ d.connection === 'usb-remote' ? '🔌' : '📱' }}
        {{ d.model || d.serial }}
        {{ d.hostname ? `@ ${d.hostname}` : '' }}
      </option>
    </select>

    <span v-else class="no-dev">No devices</span>

    <button class="btn-refresh" @click="emit('refresh')" title="Refresh">↺</button>

    <span v-if="selected" class="status-dot online">●</span>
  </div>
</template>

<style scoped>
.device-list {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}
.label { color: var(--muted); font-size: 13px; }
.device-select {
  background: var(--bg3);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 4px;
  padding: 4px 8px;
  font-family: inherit;
  font-size: 13px;
  cursor: pointer;
  flex: 1;
  max-width: 320px;
}
.device-select:focus { outline: 1px solid var(--accent); }
.no-dev { color: var(--muted); font-size: 13px; }
.btn-refresh {
  background: transparent;
  border: 1px solid var(--border);
  color: var(--muted);
  border-radius: 4px;
  padding: 2px 8px;
  cursor: pointer;
  font-size: 16px;
  transition: color 0.2s;
}
.btn-refresh:hover { color: var(--accent2); border-color: var(--accent); }
.status-dot.online { color: var(--green); font-size: 10px; }
</style>
