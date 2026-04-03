// ADB helpers — thin wrappers over adb CLI

export interface Device {
  serial: string
  status: string
  model: string
  product: string
}

export async function listDevices(): Promise<Device[]> {
  const proc = Bun.spawn(['adb', 'devices', '-l'], { stderr: 'ignore' })
  const raw = await new Response(proc.stdout).text()
  await proc.exited

  return raw
    .split('\n')
    .slice(1)
    .filter(line => line.trim() && !line.startsWith('*'))
    .map(line => {
      const parts = line.trim().split(/\s+/)
      const serial = parts[0]
      const status = parts[1]
      const model = parts.find(p => p.startsWith('model:'))?.slice(6) ?? 'Unknown'
      const product = parts.find(p => p.startsWith('product:'))?.slice(8) ?? ''
      return { serial, status, model, product }
    })
    .filter(d => d.status === 'device')
}

export async function getScreenSize(serial: string): Promise<{ width: number; height: number }> {
  const proc = Bun.spawn(['adb', '-s', serial, 'shell', 'wm', 'size'], { stderr: 'ignore' })
  const out = await new Response(proc.stdout).text()
  await proc.exited

  // "Physical size: 1080x2400" or "Override size: 1080x2400"
  const match = out.match(/(\d+)x(\d+)/)
  if (match) return { width: parseInt(match[1]), height: parseInt(match[2]) }
  return { width: 1080, height: 1920 }
}

export async function captureScreen(serial: string): Promise<Uint8Array> {
  const proc = Bun.spawn(['adb', '-s', serial, 'exec-out', 'screencap', '-p'], { stderr: 'ignore' })
  const buf = await new Response(proc.stdout).arrayBuffer()
  await proc.exited
  return new Uint8Array(buf)
}

export async function shellTap(serial: string, x: number, y: number): Promise<void> {
  const proc = Bun.spawn(['adb', '-s', serial, 'shell', 'input', 'tap', x.toString(), y.toString()], { stderr: 'ignore' })
  await proc.exited
}

export async function shellSwipe(serial: string, x1: number, y1: number, x2: number, y2: number, ms = 300): Promise<void> {
  const proc = Bun.spawn(['adb', '-s', serial, 'shell', 'input', 'swipe', x1.toString(), y1.toString(), x2.toString(), y2.toString(), ms.toString()], { stderr: 'ignore' })
  await proc.exited
}

export async function shellKey(serial: string, keycode: string): Promise<void> {
  const proc = Bun.spawn(['adb', '-s', serial, 'shell', 'input', 'keyevent', keycode], { stderr: 'ignore' })
  await proc.exited
}

export async function shellText(serial: string, text: string): Promise<void> {
  const escaped = text.replace(/ /g, '%s').replace(/['"\\&;`|*?~<>^()[\]{}$]/g, '\\$&')
  const proc = Bun.spawn(['adb', '-s', serial, 'shell', 'input', 'text', escaped], { stderr: 'ignore' })
  await proc.exited
}

export async function installApk(serial: string, apkPath: string): Promise<{ success: boolean; message: string }> {
  const proc = Bun.spawn(['adb', '-s', serial, 'install', '-r', '-t', apkPath], { stderr: 'pipe' })
  const stdout = await new Response(proc.stdout).text()
  const stderr = await new Response(proc.stderr).text()
  await proc.exited

  const success = stdout.includes('Success') || proc.exitCode === 0
  return { success, message: success ? 'Installed successfully' : (stderr || stdout).trim() }
}
