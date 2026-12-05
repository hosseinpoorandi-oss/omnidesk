// Main process: window management + hardware telemetry via systeminformation.
const { app, BrowserWindow, ipcMain, net, Tray, Menu, globalShortcut } = require('electron')
const fs = require('fs')
const si = require('systeminformation'), path = require('path')
const DEV = !!process.env.VITE_DEV, widgets = {}
function open(hash, o = {}) {
  const w = new BrowserWindow({ backgroundColor: o.frame ? '#0b0d12' : '#00000000', transparent: !o.frame, frame: !!o.frame,
    width: o.w || 1180, height: o.h || 760, minWidth: o.frame ? 900 : 180, minHeight: o.frame ? 600 : 120, alwaysOnTop: !!o.top, show: !o.hidden,
    skipTaskbar: !o.frame, title: o.frame ? 'OmniDesk' : 'OmniDesk Widget', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true } })
  DEV ? w.loadURL('http://localhost:5173/#' + hash) : w.loadFile(path.join(__dirname, '../dist/index.html'), { hash })
  return w
}
app.setAppUserModelId('com.poorandi.omnidesk') // needed for Windows toast notifications

/* ---------- Background mode: tray icon, start with Windows, Ctrl+Alt+O widget hotkey ---------- */
const cfgFile = () => path.join(app.getPath('userData'), 'bg.json')
let cfg = { bg: false }; try { cfg = JSON.parse(fs.readFileSync(cfgFile(), 'utf8')) } catch {}
let mainWin, tray, quitting = false
if (!app.requestSingleInstanceLock()) app.quit()
app.on('second-instance', () => { mainWin?.show(); mainWin?.focus() })
app.on('before-quit', () => (quitting = true))
const showHub = () => { mainWin.show(); mainWin.focus() }
function toggleWidgets() { const ws = Object.values(widgets).filter(w => !w.isDestroyed()), any = ws.some(w => w.isVisible()); ws.forEach(w => (any ? w.hide() : w.show())) }
function applyBg() {
  if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: !!cfg.bg, args: ['--hidden'] })
  if (cfg.bg && !tray) {
    tray = new Tray(path.join(__dirname, 'tray.png')); tray.setToolTip('OmniDesk')
    tray.setContextMenu(Menu.buildFromTemplate([{ label: 'OmniDesk', click: showHub }, { label: 'Widgets  (Ctrl+Alt+O)', click: toggleWidgets }, { type: 'separator' }, { label: 'Quit', click: () => { quitting = true; app.quit() } }]))
    tray.on('click', () => (mainWin.isVisible() ? mainWin.hide() : showHub()))
  } else if (!cfg.bg && tray) { tray.destroy(); tray = null }
}
app.whenReady().then(() => {
  mainWin = open('/hub', { frame: true, hidden: cfg.bg && process.argv.includes('--hidden') })
  mainWin.on('close', e => { if (cfg.bg && !quitting) { e.preventDefault(); mainWin.hide() } }) // keep running in tray so reminders still fire
  globalShortcut.register('CommandOrControl+Alt+O', toggleWidgets); applyBg()
})
app.on('window-all-closed', () => { if (!cfg.bg) app.quit() })
ipcMain.handle('bg:set', (_e, v) => { cfg.bg = !!v; fs.writeFileSync(cfgFile(), JSON.stringify(cfg)); applyBg() })
ipcMain.handle('telemetry', async () => {
  const [load, cpu, speed, temp, mem, gfx, fs] = await Promise.all([si.currentLoad(), si.cpu(), si.cpuCurrentSpeed(), si.cpuTemperature().catch(() => ({})),
    si.mem(), si.graphics().catch(() => ({ controllers: [] })), si.fsSize().catch(() => [])])
  const g = (gfx.controllers || [])[0] || {}
  return { cpu: { name: `${cpu.manufacturer} ${cpu.brand}`, usage: load.currentLoad, cores: load.cpus.map(c => c.load), ghz: speed.avg, temp: temp.main ?? null },
    ram: { total: mem.total, used: mem.active, free: mem.available },
    gpu: { name: g.model || 'N/A', usage: g.utilizationGpu ?? null, vramUsed: g.memoryUsed ?? null, vramTotal: g.vram ?? null, temp: g.temperatureGpu ?? null },
    disks: fs.map(d => ({ mount: d.mount, type: d.type, size: d.size, used: d.used, pct: d.use })) }
})
ipcMain.handle('widget:open', (_e, name, o) => { if (widgets[name] && !widgets[name].isDestroyed()) return widgets[name].focus()
  widgets[name] = open('/w/' + name, { w: 340, h: 300, top: o?.top }) })
ipcMain.handle('widget:set', (_e, name, o) => { const w = widgets[name]; if (!w || w.isDestroyed()) return
  if (o.top !== undefined) w.setAlwaysOnTop(o.top); if (o.opacity !== undefined) w.setOpacity(o.opacity) })
ipcMain.handle('widget:close', (_e, name) => widgets[name]?.close())

/* ---------- Market scraper: sources tried in order; missing items are filled from the next source ---------- */
// Order = priority. alanchand's page layout was verified; the other two are generic parsers, so they are fallbacks.
const SRC = [['alanchand', 'https://alanchand.com/'], ['tala', 'https://www.tala.ir/'], ['arzdigital', 'https://arzdigital.com/currencies/']]
const LABELS = { gold18: ['طلای 18 عیار', 'طلای 18'], gold24: ['طلای 24 عیار', 'طلای 24'], emami: ['سکه امامی'], half: ['نیم سکه', 'نیم‌سکه'], quarter: ['ربع سکه', 'ربع‌سکه'],
  gerami: ['سکه گرمی'], usd: ['دلار آمریکا', 'دلار'], sar: ['ریال سعودی'], aed: ['درهم امارات', 'درهم'], kwd: ['دینار کویت'], gbp: ['پوند انگلیس', 'پوند'],
  rub: ['روبل روسیه', 'روبل'], eur: ['یورو'], try: ['لیر ترکیه', 'لیر'], cad: ['دلار کانادا'] }
const latin = s => s.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٬/g, ',')
const NUM = /\d{1,3}(?:,\d{3})+(?:\.\d+)?/ // prices always use thousand separators; this skips dates and "18 ayar"
function parse(html) {
  const tx = latin(html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|\s+/g, ' ')), out = {}
  for (const [k, ls] of Object.entries(LABELS)) for (const l of ls) {
    const re = new RegExp(l + '(?!\\s*(?:کانادا|استرالیا|هنگ))', 'g'); let m
    while ((m = re.exec(tx))) { const n = tx.slice(m.index + l.length, m.index + l.length + 80).match(NUM); if (n) { out[k] = +n[0].replace(/,/g, ''); break } }
    if (out[k]) break }
  if (out.usd > 1e6) for (const k in out) out[k] = Math.round(out[k] / 10) // site quoted Rial -> convert to Toman
  return out
}
async function get(u) {
  const c = new AbortController(), id = setTimeout(() => c.abort(), 8000)
  try { const r = await net.fetch(u, { signal: c.signal, headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126 Safari/537.36', 'Accept-Language': 'fa-IR,fa;q=0.9' } }); return r.ok ? await r.text() : '' }
  catch { return '' } finally { clearTimeout(id) }
}
ipcMain.handle('market', async () => {
  const prices = {}, from = {}, used = []
  for (const [name, url] of SRC) {
    const got = parse(await get(url)), add = Object.keys(got).filter(k => !(k in prices))
    if (add.length) { add.forEach(k => { prices[k] = got[k]; from[k] = name }); used.push(name) }
    if (Object.keys(LABELS).every(k => k in prices)) break }
  if (!prices.gold24 && prices.gold18) prices.gold24 = Math.round(prices.gold18 * 4 / 3)
  return { prices, sources: used, from }
})
