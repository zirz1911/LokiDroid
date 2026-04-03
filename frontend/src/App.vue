<script setup lang="ts">
import { ref, onMounted } from 'vue'
import DeviceList from './components/DeviceList.vue'
import ScreenView from './components/ScreenView.vue'
import ControlBar from './components/ControlBar.vue'
import ApkInstaller from './components/ApkInstaller.vue'
import AutomationSoon from './components/AutomationSoon.vue'

interface Device { serial: string; model: string; product: string; connection?: string; hostname?: string }

const devices = ref<Device[]>([])
const selected = ref<Device | null>(null)
const deviceSize = ref({ width: 1080, height: 1920 })
const loading = ref(true)

async function fetchDevices() {
  try {
    const res = await fetch('/api/devices')
    devices.value = await res.json()
    if (devices.value.length > 0 && !selected.value) {
      selectDevice(devices.value[0])
    }
  } finally {
    loading.value = false
  }
}

async function selectDevice(d: Device) {
  selected.value = d
  const res = await fetch(`/api/device/${d.serial}/size`)
  deviceSize.value = await res.json()
}

onMounted(() => {
  fetchDevices()
  setInterval(fetchDevices, 5000)
})
</script>

<template>
  <div class="app">
    <!-- Header -->
    <header class="header">
      <span class="logo">🎭 LokiDroid</span>
      <DeviceList :devices="devices" :selected="selected" @select="selectDevice" @refresh="fetchDevices" />
    </header>

    <!-- Main content -->
    <main class="main">
      <!-- Left: Phone screen + controls -->
      <div class="phone-panel">
        <div v-if="!selected" class="no-device">
          <div class="no-device-icon">📱</div>
          <div v-if="loading">Scanning for devices...</div>
          <div v-else>No Android device found.<br>Connect via USB or ADB WiFi.</div>
        </div>

        <template v-else>
          <ScreenView
            :serial="selected.serial"
            :device-width="deviceSize.width"
            :device-height="deviceSize.height"
          />
          <ControlBar :serial="selected.serial" />
        </template>
      </div>

      <!-- Right: APK + Automation -->
      <div class="side-panel">
        <ApkInstaller :serial="selected?.serial ?? null" />
        <AutomationSoon />
      </div>
    </main>
  </div>
</template>

<style>
:root {
  --bg: #0a0a0f;
  --bg2: #12121a;
  --bg3: #1a1a25;
  --border: #2a2a3a;
  --accent: #7c6af7;
  --accent2: #a78bfa;
  --text: #e0e0f0;
  --muted: #6b7280;
  --green: #4ade80;
  --red: #f87171;
  --yellow: #fbbf24;
}

body { background: var(--bg); color: var(--text); }

.app {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
}

.header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 10px 16px;
  background: var(--bg2);
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.logo {
  font-size: 18px;
  font-weight: bold;
  color: var(--accent2);
  white-space: nowrap;
}

.main {
  display: flex;
  flex: 1;
  overflow: hidden;
  gap: 0;
}

.phone-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  padding: 16px;
  background: var(--bg);
  flex: 0 0 auto;
  min-width: 320px;
  border-right: 1px solid var(--border);
  overflow-y: auto;
}

.side-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
  overflow-y: auto;
  background: var(--bg);
}

.no-device {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  margin-top: 60px;
  color: var(--muted);
  text-align: center;
  line-height: 1.6;
}
.no-device-icon { font-size: 48px; }
</style>
