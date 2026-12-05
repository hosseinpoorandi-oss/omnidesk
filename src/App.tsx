import { useEffect, useState } from 'react'
import { t } from './i18n'
import { ITEMS, Settings, useSettings, useReminders } from './data'
import { Calendar, Clock, Hardware, Market } from './modules'
import { Wealth, useAlerts } from './extra'

const THEMES: [string, string][] = [['obsidian','Obsidian Glass'],['nordic','Nordic Daylight'],['cyber','Cyber Telemetry'],['executive','Warm Executive'],['mint','Mint Studio'],['violet','Royal Violet'],['paper','Paper Editorial'],['carbon','Carbon Pro'],['sunset','Sunset Horizon'],['frost','Frost Mono']]
const MODS: Record<string, (p: { s: Settings }) => JSX.Element> = { hw: Hardware, fx: Market, pf: Wealth, clock: Clock, cal: Calendar }
const KEYS: Record<string, string> = { hw: 'hardware', fx: 'market', pf: 'wealth', clock: 'clock', cal: 'calendar' }
const omni = () => (window as any).omni

const Footer = ({ s }: { s: Settings }) => <footer className="sig"><span>{t('designer', s.lang)}</span></footer>
const Card = ({ title, children }: { title: string; children: any }) => <article className="card"><h3>{title}</h3>{children}</article>
const Seg = ({ v, opts, on }: { v: string; opts: [string, string][]; on: (v: string) => void }) =>
  <div className="seg">{opts.map(([k, label]) => <button key={k} className={k === v ? 'on' : ''} onClick={() => on(k)}>{label}</button>)}</div>
const Field = ({ label, children }: { label: string; children: any }) => <label className="field"><span>{label}</span>{children}</label>
const Toggle = ({ v, on }: { v: boolean; on: (v: boolean) => void }) => <button role="switch" aria-checked={v} className={'tgl' + (v ? ' on' : '')} onClick={() => on(!v)}><i /></button>

function SettingsPanel({ s, set }: { s: Settings; set: (p: Partial<Settings>) => void }) {
  const l = s.lang
  const push = (p: Partial<Settings>) => { set(p); ['hw', 'fx', 'pf', 'clock', 'cal'].forEach(n => omni()?.setWidget(n, { top: p.top, opacity: p.opacity })) }
  return <div className="settings">
    <Card title={t('language', l)}><Seg v={s.lang} opts={[['en', 'English'], ['fa', 'فارسی']]} on={v => set({ lang: v as any })} /></Card>
    <Card title={t('theme', l)}><div className="themes">{THEMES.map(([k, n]) => <button key={k} data-theme={k} className={'swatch' + (s.theme === k ? ' on' : '')} onClick={() => set({ theme: k })}><i />{n}</button>)}</div></Card>
    <Card title={t('market', l)}>
      <Field label={t('unit', l)}><Seg v={s.unit} opts={[['toman', t('toman', l)], ['rial', t('rial', l)]]} on={v => set({ unit: v as any })} /></Field>
      <Field label={t('api', l)}><input dir="ltr" value={s.api} placeholder="https://…/prices.json" onChange={e => set({ api: e.target.value })} /></Field>
      <Field label="Range"><Seg v={s.tf} opts={['1D', '1W', '1M', '3M', '1Y'].map(x => [x, x])} on={v => set({ tf: v })} /></Field>
      <div className="chips">{ITEMS.map(i => <button key={i} className={s.items.includes(i) ? 'on' : ''} onClick={() => set({ items: s.items.includes(i) ? s.items.filter(x => x !== i) : [...s.items, i] })}>{t(i, l)}</button>)}</div></Card>
    <Card title={t('hardware', l)}><Field label={t('poll', l)}><input type="range" min={1} max={10} value={s.poll} onChange={e => set({ poll: +e.target.value })} /></Field>
      <Field label={t('temperature', l)}><Seg v={s.temp} opts={[['C', '°C'], ['F', '°F']]} on={v => set({ temp: v as any })} /></Field></Card>
    <Card title={t('clock', l)}>
      <Field label={t('h24', l)}><Toggle v={s.h24} on={v => set({ h24: v })} /></Field><Field label={t('seconds', l)}><Toggle v={s.seconds} on={v => set({ seconds: v })} /></Field>
      <Field label={t('analog', l)}><Toggle v={s.analog} on={v => set({ analog: v })} /></Field>
      <Field label={t('city', l)}><input value={s.city} onChange={e => set({ city: e.target.value })} /></Field>
      <Field label="Lat / Lon"><div className="two"><input dir="ltr" type="number" value={s.lat} onChange={e => set({ lat: +e.target.value })} /><input dir="ltr" type="number" value={s.lon} onChange={e => set({ lon: +e.target.value })} /></div></Field>
      <Field label={t('calMode', l)}><Seg v={s.cal} opts={[['jalali', t('jalali', l)], ['gregorian', t('gregorian', l)], ['both', t('both', l)]]} on={v => set({ cal: v as any })} /></Field></Card>
    <Card title={t('widgets', l)}>
      <Field label={t('density', l)}><Seg v={s.density} opts={[['comfy', t('comfy', l)], ['compact', t('compact', l)]]} on={v => set({ density: v as any })} /></Field>
      <Field label={t('bg', l)}><Toggle v={s.bg} on={v => set({ bg: v })} /></Field><small className="muted">{t('bgHint', l)}</small>
      <Field label={t('top', l)}><Toggle v={s.top} on={v => push({ top: v })} /></Field><Field label={t('lock', l)}><Toggle v={s.lock} on={v => set({ lock: v })} /></Field>
      <Field label={t('opacity', l)}><input type="range" min={0.3} max={1} step={0.05} value={s.opacity} onChange={e => push({ opacity: +e.target.value })} /></Field>
      <div className="chips">{Object.keys(KEYS).map(k => <button key={k} onClick={() => omni()?.openWidget(k, { top: s.top })}>{t(KEYS[k], l)} ⧉</button>)}</div></Card>
  </div>
}

function Hub({ s, set }: { s: Settings; set: (p: Partial<Settings>) => void }) {
  const [tab, setTab] = useState('dash'), l = s.lang
  return <div className="hub"><nav>{[['dash', t('hardware', l).slice(0, 0) + '▦'], ['set', '⚙']].map(([k, i]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)} aria-label={k}>{i}</button>)}</nav>
    <main>{tab === 'dash' ? <div className="dash">{Object.keys(MODS).map(k => { const M = MODS[k]; return <Card key={k} title={t(KEYS[k], l)}><M s={s} /></Card> })}</div> : <SettingsPanel s={s} set={set} />}</main>
    <Footer s={s} /></div>
}

function Widget({ name, s }: { name: string; s: Settings }) {
  const M = MODS[name]; if (!M) return null
  return <div className="widget" style={{ opacity: 1 }}><header className={s.lock ? 'nodrag' : ''}><b>{t(KEYS[name], s.lang)}</b>
    <span><button onClick={() => omni()?.focusHub?.()} title={t('openHub', s.lang)}>⚙</button><button onClick={() => omni()?.closeWidget(name)}>✕</button></span></header>
    <div className="wbody"><M s={s} /></div><Footer s={s} /></div>
}

export function App() {
  const [s, set] = useSettings(), route = location.hash.replace('#', '')
  useReminders(s.lang); useAlerts(s.lang, !route.startsWith('/w/'))
  useEffect(() => { if (!route.startsWith('/w/')) omni()?.setBg(s.bg) }, [s.bg])
  useEffect(() => { if (route.startsWith('/w/')) document.body.classList.add('transparent') }, [route])
  return route.startsWith('/w/') ? <Widget name={route.slice(3)} s={s} /> : <Hub s={s} set={set} />
}
