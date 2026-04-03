import { Elysia } from 'elysia'
import { cors } from '@elysiajs/cors'
import { existsSync } from 'fs'
import { unlink, writeFile } from 'fs/promises'
import { join, extname } from 'path'
import {
  listDevices,
  getScreenSize,
  captureScreen,
  shellTap,
  shellSwipe,
  shellKey,
  shellText,
  installApk,
} from './adb'

const PORT = 3789

// ── Remote USB agents ────────────────────────────────────────
// serial → { ws, model, hostname, viewers }
interface AgentEntry { ws: any; model: string; hostname: string; viewers: Set<any> }
const remoteAgents = new Map<string, AgentEntry>()
const wsSerialMap = new Map<any, string>() // ws → serial (for cleanup)

// ── Local stream loops ────────────────────────────────────────
const activeStreams = new Map<string, boolean>()

async function streamLoop(ws: any, serial: string, wsId: string) {
  while (activeStreams.get(wsId)) {
    try {
      const frame = await captureScreen(serial)
      if (!activeStreams.get(wsId)) break
      ws.send(frame)
    } catch (err) {
      console.error('[stream] error:', err)
    }
    await Bun.sleep(200) // 5 FPS
  }
}

// ── App ───────────────────────────────────────────────────────
const app = new Elysia()
  .use(cors())

  // ── REST API ─────────────────────────────────────────────────

  .get('/api/devices', async () => {
    const local = await listDevices()
    const remote = Array.from(remoteAgents.entries()).map(([serial, a]) => ({
      serial,
      status: 'device',
      model: a.model,
      product: '',
      connection: 'usb-remote',
      hostname: a.hostname,
    }))
    return [...local, ...remote]
  })

  .get('/api/device/:serial/size', async ({ params }) => {
    // Remote agents: return default (agent doesn't expose size endpoint)
    if (remoteAgents.has(params.serial)) return { width: 1080, height: 1920 }
    return getScreenSize(params.serial)
  })

  .post('/api/device/:serial/key', async ({ params, request }) => {
    const { keycode } = await request.json() as { keycode: string }
    const agent = remoteAgents.get(params.serial)
    if (agent) {
      agent.ws.send(JSON.stringify({ type: 'key', keycode }))
    } else {
      await shellKey(params.serial, keycode)
    }
    return { ok: true }
  })

  .post('/api/device/:serial/apk', async ({ params, request }) => {
    if (remoteAgents.has(params.serial)) {
      return { success: false, message: 'APK install over remote agent not supported yet' }
    }
    const form = await request.formData()
    const file = form.get('file') as File | null
    if (!file) return { success: false, message: 'No file uploaded' }

    const tmpPath = `/tmp/lokidroid_${Date.now()}.apk`
    try {
      await writeFile(tmpPath, Buffer.from(await file.arrayBuffer()))
      return await installApk(params.serial, tmpPath)
    } finally {
      if (existsSync(tmpPath)) await unlink(tmpPath)
    }
  })

  // ── WebSocket: Remote USB Agent ───────────────────────────────

  .ws('/ws/agent', {
    open(ws) {
      console.log('[agent] new connection')
    },
    message(ws, rawMsg) {
      if (typeof rawMsg === 'string') {
        try {
          const msg = JSON.parse(rawMsg)
          if (msg.type === 'register') {
            const { serial, model, hostname } = msg
            remoteAgents.set(serial, { ws, model, hostname, viewers: new Set() })
            wsSerialMap.set(ws, serial)
            console.log(`[agent] registered serial=${serial} model=${model} host=${hostname}`)
          }
        } catch {}
      } else {
        // Binary = PNG frame → relay to all viewers of this agent
        const serial = wsSerialMap.get(ws)
        if (!serial) return
        const agent = remoteAgents.get(serial)
        if (!agent) return
        for (const viewer of agent.viewers) {
          try { viewer.send(rawMsg) } catch {}
        }
      }
    },
    close(ws) {
      const serial = wsSerialMap.get(ws)
      if (serial) {
        remoteAgents.delete(serial)
        wsSerialMap.delete(ws)
        console.log(`[agent] disconnected serial=${serial}`)
      }
    },
  })

  // ── WebSocket: Screen Stream ──────────────────────────────────

  .ws('/ws/stream/:serial', {
    open(ws) {
      const { serial } = ws.data.params
      const agent = remoteAgents.get(serial)
      if (agent) {
        // Remote device — subscribe to agent relay
        agent.viewers.add(ws)
        console.log(`[stream] subscribed to remote agent serial=${serial}`)
      } else {
        // Local device — start screencap loop
        const id = String(ws.id)
        activeStreams.set(id, true)
        console.log(`[stream] local serial=${serial}`)
        void streamLoop(ws, serial, id)
      }
    },
    close(ws) {
      const { serial } = ws.data.params
      const agent = remoteAgents.get(serial)
      if (agent) {
        agent.viewers.delete(ws)
      } else {
        activeStreams.delete(String(ws.id))
      }
    },
    message() {},
  })

  // ── WebSocket: Control ────────────────────────────────────────

  .ws('/ws/control/:serial', {
    async message(ws, rawMsg) {
      const { serial } = ws.data.params
      let msg: any
      try {
        msg = typeof rawMsg === 'string' ? JSON.parse(rawMsg) : rawMsg
      } catch { return }

      const agent = remoteAgents.get(serial)
      if (agent) {
        // Forward control to remote agent
        agent.ws.send(JSON.stringify(msg))
        return
      }

      // Local device
      try {
        switch (msg.type) {
          case 'tap':   await shellTap(serial, msg.x, msg.y); break
          case 'swipe': await shellSwipe(serial, msg.x1, msg.y1, msg.x2, msg.y2, msg.duration ?? 300); break
          case 'key':   await shellKey(serial, msg.keycode); break
          case 'text':  await shellText(serial, msg.text); break
        }
      } catch (err) {
        console.error('[control] error:', err)
      }
    },
    open(ws) { console.log(`[control] connected serial=${ws.data.params.serial}`) },
    close(ws) { console.log(`[control] disconnected serial=${ws.data.params.serial}`) },
  })

// ── Serve frontend (built) ────────────────────────────────────
const DIST = join(import.meta.dir, '..', 'frontend', 'dist')
const MIME: Record<string, string> = {
  '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.json': 'application/json',
}

if (existsSync(DIST)) {
  app.get('/*', async ({ request }) => {
    const url = new URL(request.url)
    const candidate = join(DIST, url.pathname)
    const f = Bun.file(candidate)
    const filePath = (await f.exists()) && url.pathname !== '/'
      ? candidate
      : join(DIST, 'index.html')
    const ext = extname(filePath)
    const mime = MIME[ext] ?? 'application/octet-stream'
    return new Response(Bun.file(filePath), { headers: { 'Content-Type': mime } })
  })
}

app.listen(PORT)
console.log(`🎭 LokiDroid running on http://0.0.0.0:${PORT}`)
