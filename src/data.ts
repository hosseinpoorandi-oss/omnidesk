import { useEffect, useRef, useState, useCallback } from 'react'
import type { Lang } from './i18n'

/* ---------- Settings store (persisted; synced across windows via the storage event) ---------- */
export interface Settings { lang: Lang; theme: string; unit: 'toman' | 'rial'; temp: 'C' | 'F'; poll: number; api: string; city: string; lat: number; lon: number
  h24: boolean; seconds: boolean; analog: boolean; cal: 'jalali' | 'gregorian' | 'both'; density: 'comfy' | 'compact'; opacity: number; bg: boolean; top: boolean; lock: boolean; items: string[]; tf: string }
export const ITEMS = ['gold18','gold24','emami','half','quarter','gerami','usd','sar','aed','kwd','gbp','rub','eur','try','cad']
const DEF: Settings = { lang: 'fa', theme: 'obsidian', unit: 'toman', temp: 'C', poll: 2, api: '', city: 'Tehran', lat: 35.69, lon: 51.39, h24: true, seconds: true, analog: false,
  cal: 'both', density: 'comfy', opacity: 1, bg: false, top: false, lock: false, items: ITEMS.slice(0, 9), tf: '1W' }
const load = (): Settings => { try { return { ...DEF, ...JSON.parse(localStorage.getItem('omni') || '{}') } } catch { return DEF } }
export function useSettings() {
  const [s, set] = useState<Settings>(load)
  useEffect(() => { const f = () => set(load()); window.addEventListener('storage', f); return () => window.removeEventListener('storage', f) }, [])
  const patch = useCallback((p: Partial<Settings>) => set(o => { const n = { ...o, ...p }; localStorage.setItem('omni', JSON.stringify(n)); return n }), [])
  useEffect(() => { document.documentElement.dataset.theme = s.theme; document.documentElement.dir = s.lang === 'fa' ? 'rtl' : 'ltr'
    document.documentElement.lang = s.lang; document.documentElement.dataset.density = s.density }, [s.theme, s.lang, s.density])
  return [s, patch] as const
}

/* ---------- Hardware telemetry (Electron IPC; browser fallback so the UI still renders) ---------- */
export interface Telemetry { cpu: any; ram: any; gpu: any; disks: any[] }
export function useTelemetry(sec: number) {
  const [now, setNow] = useState<Telemetry | null>(null); const [hist, setHist] = useState<any[]>([])
  useEffect(() => {
    let dead = false
    const tick = async () => {
      let d: Telemetry
      try { d = await (window as any).omni.telemetry() } catch {
        const r = Math.random; d = { cpu: { name: 'Demo CPU', usage: 20 + r() * 40, ghz: 3.6, temp: 52, cores: [] }, ram: { total: 16e9, used: 8e9 + r() * 2e9, free: 6e9 },
          gpu: { name: 'Demo GPU', usage: r() * 60, vramUsed: 2048, vramTotal: 8192, temp: 58 }, disks: [{ mount: 'C:', size: 5e11, used: 3e11, pct: 60 }] } }
      if (dead) return; setNow(d)
      setHist(h => [...h.slice(-59), { cpu: d.cpu.usage, ram: d.ram.used / d.ram.total * 100, gpu: d.gpu.usage ?? 0 }])
    }
    tick(); const id = setInterval(tick, Math.max(1, sec) * 1000); return () => { dead = true; clearInterval(id) }
  }, [sec])
  return { now, hist }
}

/* ---------- Market service: provider -> cache -> seeded demo fallback ---------- */
const BASE: Record<string, number> = { gold18: 4_300_000, gold24: 5_730_000, emami: 52_000_000, half: 27_500_000, quarter: 15_200_000, gerami: 6_100_000,
  usd: 95_000, sar: 25_300, aed: 25_850, kwd: 309_000, gbp: 126_000, rub: 1_050, eur: 110_000, try: 2_250, cad: 68_000 }
const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const TF: Record<string, number> = { '1D': 24, '1W': 7 * 4, '1M': 30, '3M': 90, '1Y': 120 }
export function series(id: string, tf: string, last: number) {
  const n = TF[tf] || 28, r = rng([...id].reduce((a, c) => a + c.charCodeAt(0), 7)), out: number[] = [last]
  for (let i = 1; i < n; i++) out.unshift(out[0] / (1 + (r() - 0.48) * 0.012)); return out.map((v, i) => ({ i, v: Math.round(v) }))
}
export type Status = 'live' | 'cached' | 'demo'
export function useMarket(_api: string) {
  const [d, setD] = useState<{ prices: Record<string, number>; status: Status; source: string; from: Record<string, string> }>({ prices: BASE, status: 'demo', source: '', from: {} })
  useEffect(() => {
    let dead = false
    const run = async () => {
      try { const r = await (window as any).omni.market() // main process tries arzdigital -> alanchand -> tala
        if (Object.keys(r.prices).length) { localStorage.setItem('omni-mkt', JSON.stringify(r.prices)); return !dead && setD({ prices: { ...BASE, ...r.prices }, status: 'live', source: r.sources.join(' + '), from: r.from || {} }) } } catch {}
      const c = localStorage.getItem('omni-mkt'); if (c && !dead) return setD({ prices: { ...BASE, ...JSON.parse(c) }, status: 'cached', source: '', from: {} })
      !dead && setD(o => ({ ...o, status: 'demo' }))
    }
    run(); const id = setInterval(run, 60_000); return () => { dead = true; clearInterval(id) }
  }, [])
  return d
}
export const fmtPrice = (toman: number, unit: string, lang: Lang) => (unit === 'rial' ? toman * 10 : toman).toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US')

/* ---------- Weather (Open-Meteo, no key needed; offline -> null) ---------- */
export function useWeather(lat: number, lon: number) {
  const [w, setW] = useState<any>(null)
  useEffect(() => { const run = () => fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4`)
      .then(r => r.json()).then(setW).catch(() => setW(null)); run(); const id = setInterval(run, 600_000); return () => clearInterval(id) }, [lat, lon])
  return w
}
export const wmo = (c: number) => c === 0 ? '☀️' : c < 3 ? '⛅' : c < 49 ? '🌫️' : c < 70 ? '🌧️' : c < 80 ? '❄️' : '⛈️'

/* ---------- Calendars via Intl (Solar Hijri + Gregorian) ---------- */
export const cal = (d: Date, lang: Lang, kind: 'jalali' | 'gregorian', o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(`${lang === 'fa' ? 'fa-IR' : 'en-US'}-u-ca-${kind === 'jalali' ? 'persian' : 'gregory'}`, o).format(d)
export function monthGrid(base: Date, kind: 'jalali' | 'gregorian') {
  const key = (d: Date) => cal(d, 'en', kind, { year: 'numeric', month: 'numeric' }), k = key(base), days: Date[] = []
  const s = new Date(base); while (key(new Date(s.getTime() - 864e5)) === k) s.setTime(s.getTime() - 864e5)
  for (const d = new Date(s); key(d) === k; d.setDate(d.getDate() + 1)) days.push(new Date(d))
  return days
}

/* ---------- Notes + reminders ---------- */
export interface Note { text: string; remind: number | null } // remind = days before the date; null = no reminder
export const dk = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const loadNotes = (): Record<string, Note> => { try { return JSON.parse(localStorage.getItem('omni-notes2') || '{}') } catch { return {} } }
export const saveNotes = (n: Record<string, Note>) => localStorage.setItem('omni-notes2', JSON.stringify(n))
export const daysUntil = (key: string) => { const [y, m, d] = key.split('-').map(Number), n = new Date(); return Math.round((new Date(y, m - 1, d).getTime() - new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime()) / 864e5) }
/** Fires a desktop notification once per day for every note whose date is within its "remind N days before" window (N, N-1, ... 0). */
export function useReminders(lang: Lang) {
  useEffect(() => {
    const check = () => {
      let fired: string[] = []; try { fired = JSON.parse(localStorage.getItem('omni-fired') || '[]') } catch {}
      for (const [key, n] of Object.entries(loadNotes())) {
        if (n.remind == null || !n.text) continue
        const left = daysUntil(key), id = `${key}|${left}`
        if (left < 0 || left > n.remind || fired.includes(id)) continue
        fired.push(id); localStorage.setItem('omni-fired', JSON.stringify(fired.slice(-300)))
        const when = left === 0 ? (lang === 'fa' ? 'امروز' : 'Today') : lang === 'fa' ? `${left.toLocaleString('fa-IR')} روز مانده` : `${left} day${left > 1 ? 's' : ''} left`
        new Notification(lang === 'fa' ? 'یادآوری OmniDesk' : 'OmniDesk reminder', { body: `${n.text}\n${when}` })
      }
    }
    check(); const id = setInterval(check, 60_000); return () => clearInterval(id)
  }, [lang])
}
