<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'

const props = defineProps<{
  serial: string
  deviceWidth: number
  deviceHeight: number
}>()

const imgEl = ref<HTMLImageElement | null>(null)
const wrapper = ref<HTMLDivElement | null>(null)
const fps = ref(0)
const connected = ref(false)

let ws: WebSocket | null = null
let ctrlWs: WebSocket | null = null
let prevUrl = ''
let frameCount = 0
let fpsInterval: ReturnType<typeof setInterval> | null = null

// Drag state
const drag = ref<{ active: boolean; x1: number; y1: number } | null>(null)

function getHost() {
  return window.location.hostname + ':' + (import.meta.env.DEV ? '3789' : window.location.port)
}

function connect(serial: string) {
  disconnect()

  ws = new WebSocket(`ws://${getHost()}/ws/stream/${serial}`)
  ws.binaryType = 'arraybuffer'

  ws.onopen = () => {
    connected.value = true
    fpsInterval = setInterval(() => {
      fps.value = frameCount
      frameCount = 0
    }, 1000)
  }

  ws.onmessage = (e) => {
    if (imgEl.value) {
      const blob = new Blob([e.data], { type: 'image/png' })
      const url = URL.createObjectURL(blob)
      imgEl.value.src = url
      if (prevUrl) URL.revokeObjectURL(prevUrl)
      prevUrl = url
      frameCount++
    }
  }

  ws.onclose = () => {
    connected.value = false
    if (fpsInterval) clearInterval(fpsInterval)
    fps.value = 0
  }

  ctrlWs = new WebSocket(`ws://${getHost()}/ws/control/${serial}`)
}

function disconnect() {
  ws?.close()
  ctrlWs?.close()
  ws = null
  ctrlWs = null
  if (fpsInterval) clearInterval(fpsInterval)
  if (prevUrl) URL.revokeObjectURL(prevUrl)
  prevUrl = ''
  connected.value = false
  fps.value = 0
}

function sendControl(msg: object) {
  if (ctrlWs?.readyState === WebSocket.OPEN) {
    ctrlWs.send(JSON.stringify(msg))
  }
}

function getDeviceCoords(e: MouseEvent) {
  const img = imgEl.value
  if (!img) return { x: 0, y: 0 }
  const rect = img.getBoundingClientRect()
  const scaleX = props.deviceWidth / rect.width
  const scaleY = props.deviceHeight / rect.height
  return {
    x: Math.round((e.clientX - rect.left) * scaleX),
    y: Math.round((e.clientY - rect.top) * scaleY),
  }
}

function onMouseDown(e: MouseEvent) {
  e.preventDefault()
  const { x, y } = getDeviceCoords(e)
  drag.value = { active: true, x1: x, y1: y }
}

function onMouseUp(e: MouseEvent) {
  e.preventDefault()
  if (!drag.value?.active) return
  const { x, y } = getDeviceCoords(e)
  const dx = Math.abs(x - drag.value.x1)
  const dy = Math.abs(y - drag.value.y1)

  if (dx < 10 && dy < 10) {
    sendControl({ type: 'tap', x, y })
  } else {
    sendControl({ type: 'swipe', x1: drag.value.x1, y1: drag.value.y1, x2: x, y2: y, duration: 300 })
  }
  drag.value = null
}

function onMouseLeave() {
  drag.value = null
}

watch(() => props.serial, (s) => { if (s) connect(s) }, { immediate: true })
onUnmounted(disconnect)
</script>

<template>
  <div class="screen-container">
    <!-- Status bar -->
    <div class="screen-status">
      <span :class="['dot', connected ? 'on' : 'off']">●</span>
      <span class="serial">{{ serial }}</span>
      <span class="fps">{{ fps }} fps</span>
      <span class="res">{{ deviceWidth }}×{{ deviceHeight }}</span>
    </div>

    <!-- Phone frame -->
    <div
      ref="wrapper"
      class="phone-frame"
      :class="{ dragging: drag?.active }"
    >
      <img
        ref="imgEl"
        class="screen-img"
        :style="{ aspectRatio: `${deviceWidth} / ${deviceHeight}` }"
        alt="Phone screen"
        draggable="false"
        @mousedown="onMouseDown"
        @mouseup="onMouseUp"
        @mouseleave="onMouseLeave"
        @contextmenu.prevent
      />
      <div v-if="!connected" class="overlay-msg">Connecting...</div>
    </div>
  </div>
</template>

<style scoped>
.screen-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.screen-status {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--muted);
  width: 100%;
  max-width: 280px;
}
.dot { font-size: 10px; }
.dot.on { color: var(--green); }
.dot.off { color: var(--red); }
.serial { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fps { color: var(--accent2); }
.res { margin-left: auto; }

.phone-frame {
  position: relative;
  background: #1a1a2e;
  border: 2px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
  width: 100%;
  max-width: 280px;
  box-shadow: 0 4px 24px rgba(124, 106, 247, 0.15);
  transition: border-color 0.2s;
}
.phone-frame:hover { border-color: var(--accent); }
.phone-frame.dragging { border-color: var(--accent2); cursor: grabbing; }

.screen-img {
  display: block;
  width: 100%;
  height: auto;
  user-select: none;
  cursor: pointer;
}

.overlay-msg {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(10, 10, 15, 0.7);
  color: var(--muted);
  font-size: 13px;
}
</style>
