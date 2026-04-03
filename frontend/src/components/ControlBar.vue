<script setup lang="ts">
const props = defineProps<{ serial: string }>()

function getHost() {
  return window.location.hostname + ':' + (import.meta.env.DEV ? '3789' : window.location.port)
}

async function key(keycode: string) {
  // Quick REST-style: send key via control WS
  // We use fetch for simplicity here since we don't need a persistent connection
  // Actually just open a quick WS or use a shared ctrlWs
  // For simplicity, we'll emit a custom event to ScreenView
  // Better: expose a simple API endpoint for one-shot key events
  await fetch(`/api/device/${props.serial}/key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keycode }),
  })
}
</script>

<template>
  <div class="control-bar">
    <button class="ctrl-btn" @click="key('KEYCODE_BACK')" title="Back">
      <span>◀</span><small>Back</small>
    </button>
    <button class="ctrl-btn home" @click="key('KEYCODE_HOME')" title="Home">
      <span>⊙</span><small>Home</small>
    </button>
    <button class="ctrl-btn" @click="key('KEYCODE_APP_SWITCH')" title="Recents">
      <span>⊟</span><small>Apps</small>
    </button>
    <div class="divider"></div>
    <button class="ctrl-btn" @click="key('KEYCODE_VOLUME_UP')" title="Volume Up">
      <span>▲</span><small>Vol+</small>
    </button>
    <button class="ctrl-btn" @click="key('KEYCODE_VOLUME_DOWN')" title="Volume Down">
      <span>▼</span><small>Vol-</small>
    </button>
    <div class="divider"></div>
    <button class="ctrl-btn" @click="key('KEYCODE_POWER')" title="Power">
      <span>⏻</span><small>Power</small>
    </button>
  </div>
</template>

<style scoped>
.control-bar {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 0;
  width: 100%;
  max-width: 280px;
  justify-content: center;
}
.ctrl-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  background: var(--bg3);
  border: 1px solid var(--border);
  color: var(--text);
  border-radius: 6px;
  padding: 6px 10px;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s;
  min-width: 44px;
}
.ctrl-btn span { font-size: 16px; line-height: 1; }
.ctrl-btn small { font-size: 9px; color: var(--muted); }
.ctrl-btn:hover { background: var(--bg2); border-color: var(--accent); color: var(--accent2); }
.ctrl-btn:active { transform: scale(0.95); }
.ctrl-btn.home { border-color: var(--accent); }
.divider { width: 1px; height: 32px; background: var(--border); margin: 0 2px; }
</style>
