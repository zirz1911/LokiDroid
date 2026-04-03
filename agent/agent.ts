#!/usr/bin/env bun
// LokiDroid USB Agent
// Run this on ANY machine that has a phone plugged via USB
// Usage: bun run agent/agent.ts ws://<linux-server-ip>:3789
//        SERVER=ws://100.x.x.x:3789 bun run agent/agent.ts

import { hostname } from 'os'

const SERVER = process.argv[2] ?? process.env.SERVER ?? 'ws://localhost:3789'

// ── ADB helpers ──────────────────────────────────────────────

async function getUsbDevices(): Promise<string[]> {
  const proc = Bun.spawn(['adb', 'devices'], { stderr: 'ignore' })
  const out = await new Response(proc.stdout).text()
  await proc.exited
  return out.split('\n')
    .slice(1)
    .filter(l => l.includes('\tdevice'))
    .map(l => l.split('\t')[0].trim())
    .filter(Boolean)
}

async function getModel(serial: string): Promise<string> {
  const proc = Bun.spawn(['adb', '-s', serial, 'shell', 'getprop', 'ro.product.model'], { stderr: 'ignore' })
  const out = await new Response(proc.stdout).text()
  await proc.exited
  return out.trim() || 'Unknown'
}

async function captureScreen(serial: string): Promise<Uint8Array> {
  const proc = Bun.spawn(['adb', '-s', serial, 'exec-out', 'screencap', '-p'], { stderr: 'ignore' })
  const buf = await new Response(proc.stdout).arrayBuffer()
  await proc.exited
  return new Uint8Array(buf)
}

function shellInput(serial: string, args: string[]) {
  Bun.spawn(['adb', '-s', serial, 'shell', 'input', ...args], { stderr: 'ignore' })
}

function handleControl(serial: string, msg: any) {
  switch (msg.type) {
    case 'tap':
      shellInput(serial, ['tap', msg.x.toString(), msg.y.toString()])
      break
    case 'swipe':
      shellInput(serial, ['swipe', msg.x1.toString(), msg.y1.toString(), msg.x2.toString(), msg.y2.toString(), (msg.duration ?? 300).toString()])
      break
    case 'key':
      shellInput(serial, ['keyevent', msg.keycode])
      break
    case 'text':
      shellInput(serial, ['text', msg.text])
      break
  }
}

// ── Per-device connection ─────────────────────────────────────

function connectDevice(serial: string, model: string) {
  const wsUrl = `${SERVER}/ws/agent`
  const host = hostname()
  let active = false

  function connect() {
    console.log(`[${serial}] connecting to ${wsUrl}`)
    const ws = new WebSocket(wsUrl)

    ws.onopen = () => {
      active = true
      ws.send(JSON.stringify({ type: 'register', serial, model, hostname: host }))
      console.log(`[${serial}] registered — ${model} @ ${host}`)
      void stream()
    }

    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(typeof e.data === 'string' ? e.data : new TextDecoder().decode(e.data as ArrayBuffer))
        handleControl(serial, msg)
      } catch {}
    }

    ws.onclose = () => {
      active = false
      console.log(`[${serial}] disconnected — retry in 3s`)
      setTimeout(connect, 3000)
    }

    ws.onerror = () => {} // onclose fires too

    async function stream() {
      while (active && ws.readyState === WebSocket.OPEN) {
        try {
          const frame = await captureScreen(serial)
          if (ws.readyState === WebSocket.OPEN) ws.send(frame)
        } catch (e) {
          console.error(`[${serial}] capture error:`, e)
        }
        await Bun.sleep(200)
      }
    }
  }

  connect()
}

// ── Main ─────────────────────────────────────────────────────

const serials = await getUsbDevices()

if (serials.length === 0) {
  console.error('No USB devices found.\nConnect a phone and enable USB Debugging.')
  process.exit(1)
}

console.log(`LokiDroid Agent — server: ${SERVER}`)
console.log(`Found ${serials.length} device(s):`)

for (const serial of serials) {
  const model = await getModel(serial)
  console.log(`  ${serial} — ${model}`)
  connectDevice(serial, model)
}
