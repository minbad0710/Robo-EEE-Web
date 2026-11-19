// Renders the posters for the 3D robot viewers (Technology page): a picture of each 3D model itself, from the
// viewer's starting view, on a transparent background. RobotViewer shows it while the model loads (and if 3D can't be
// shown), so the switch to the live model is barely visible.
//
// Run after `yarn build`, whenever a model or the viewer's look changes (tools/build-*-assets.mjs, RobotViewerCanvas):
//   yarn render:posters
// It starts `vite preview` and a headless Chrome (CHROME env var, or the usual install path), opens /technology,
// and for each viewer hides everything but its 3D canvas and
// screenshots it at 1.5× (the viewer's maximum pixel ratio), at the desktop size.
// Output: src/assets/technology/<model>-poster.webp, e.g. r1-poster.webp for /models/r1/r1.glb.

import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = join(root, 'src/assets/technology')
const PREVIEW_PORT = 4179
const DEBUG_PORT = 9339
// Desktop layout
const VIEWPORT = { width: 1280, height: 900, deviceScaleFactor: 1.5 }

const chromePaths = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
]
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function waitFor(check, what, timeout = 30000) {
  for (const end = Date.now() + timeout; Date.now() < end; await sleep(250)) {
    try {
      const value = await check()
      if (value) return value
    } catch {
      // not up yet
    }
  }
  throw new Error(`Timed out waiting for ${what}`)
}

// Minimal Chrome DevTools Protocol client for one page
async function connect() {
  const pages = await waitFor(async () => {
    const list = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json()
    return list.some((t) => t.type === 'page') && list
  }, 'Chrome')
  const ws = new WebSocket(pages.find((t) => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true })
    ws.addEventListener('error', reject, { once: true })
  })
  let id = 0
  const pending = new Map()
  ws.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data)
    if (!pending.has(message.id)) return
    const { resolve, reject } = pending.get(message.id)
    pending.delete(message.id)
    if (message.error) reject(new Error(message.error.message))
    else resolve(message.result)
  })
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      pending.set(++id, { resolve, reject })
      ws.send(JSON.stringify({ id, method, params }))
    })
  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (exceptionDetails) throw new Error(exceptionDetails.text)
    return result.value
  }
  return { send, evaluate, close: () => ws.close() }
}

async function main() {
  if (!existsSync(join(root, 'dist/index.html'))) throw new Error('Run `yarn build` first')
  const chrome = chromePaths.find((path) => path && existsSync(path))
  if (!chrome) throw new Error('Chrome not found: set the CHROME environment variable to its path')

  const profile = mkdtempSync(join(tmpdir(), 'robot-posters-'))
  const preview = spawn(`yarn vite preview --port ${PREVIEW_PORT} --strictPort`, { cwd: root, shell: true, stdio: 'ignore' })
  const browser = spawn(chrome, ['--headless=new', `--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
  let page
  try {
    const url = `http://localhost:${PREVIEW_PORT}/technology`
    await waitFor(async () => (await fetch(url)).ok, 'vite preview')
    page = await connect()
    await page.send('Emulation.setDeviceMetricsOverride', { ...VIEWPORT, mobile: false })
    await page.send('Page.navigate', { url })

    await waitFor(() => page.evaluate(`!!document.querySelector('.robot-viewer')`), 'the viewers')
    const models = await page.evaluate(`[...document.querySelectorAll('.robot-viewer')].map((viewer) => viewer.dataset.model)`)
    // Bring each viewer on screen until its 3D model is ready
    for (const model of models) {
      const viewer = `document.querySelector('.robot-viewer[data-model="${model}"]')`
      await page.evaluate(`${viewer}.scrollIntoView({ block: 'center' })`)
      await waitFor(() => page.evaluate(`!!${viewer}.querySelector('.robot-viewer__stage--ready')`), model, 60000)
    }
    // Let the fade-ins and the contact shadows finish
    await sleep(1500)

    // Transparent page, nothing visible but the canvas being captured
    await page.evaluate(`(() => {
      const style = document.createElement('style')
      style.textContent = \`
        html, body, main, section, article, div { background: transparent !important; border-image: none !important; box-shadow: none !important; }
        body * { visibility: hidden !important; }
        .robot-viewer--capture .robot-viewer__canvas, .robot-viewer--capture .robot-viewer__canvas * { visibility: visible !important; }\`
      document.head.append(style)
    })()`)
    await page.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } })

    for (const model of models) {
      const viewer = `document.querySelector('.robot-viewer[data-model="${model}"]')`
      const rect = await page.evaluate(`(() => {
        document.querySelectorAll('.robot-viewer--capture').forEach((el) => el.classList.remove('robot-viewer--capture'))
        const viewer = ${viewer}
        viewer.classList.add('robot-viewer--capture')
        viewer.scrollIntoView({ block: 'center' })
        const r = viewer.querySelector('.robot-viewer__canvas').getBoundingClientRect()
        return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }
      })()`)
      await sleep(500)
      const { data } = await page.send('Page.captureScreenshot', { format: 'webp', quality: 90, clip: { ...rect, scale: 1 }, captureBeyondViewport: false })
      const out = join(OUT_DIR, `${basename(model, '.glb')}-poster.webp`)
      writeFileSync(out, Buffer.from(data, 'base64'))
      const size = `${Math.round(rect.width * VIEWPORT.deviceScaleFactor)}×${Math.round(rect.height * VIEWPORT.deviceScaleFactor)}`
      console.log(`Wrote ${out} (${size}, ${(Buffer.from(data, 'base64').length / 1024).toFixed(0)} KB)`)
    }
  } finally {
    page?.close()
    browser.kill()
    // `yarn vite preview` runs in a shell: end the whole process tree
    if (process.platform === 'win32') spawn('taskkill', ['/pid', String(preview.pid), '/t', '/f'], { stdio: 'ignore' })
    else preview.kill()
    await sleep(500)
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
