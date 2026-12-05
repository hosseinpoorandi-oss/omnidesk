import { useEffect, useState } from 'react'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { t, num } from './i18n'
import { Settings, useTelemetry, useMarket, useWeather, wmo, fmtPrice, series, cal, monthGrid, dk, daysUntil, loadNotes, saveNotes, Note } from './data'
type P = { s: Settings }
const gb = (b: number, l: any) => num(b / 1073741824, l, 1)
const Spark = ({ data, k, h = 54 }: { data: any[]; k: string; h?: number }) => (
  <ResponsiveContainer width="100%" height={h}><AreaChart data={data} margin={{ top: 2, bottom: 0, left: 0, right: 0 }}>
    <defs><linearGradient id={'g' + k} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".5" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient></defs>
    <YAxis hide domain={[0, 100]} /><Area dataKey={k} stroke="var(--accent)" strokeWidth={2} fill={`url(#g${k})`} isAnimationActive={false} /></AreaChart></ResponsiveContainer>)
const Bar = ({ pct }: { pct: number }) => <div className="bar"><i style={{ width: Math.min(100, pct) + '%' }} /></div>
const Row = ({ k, v }: { k: string; v: string }) => <div className="row"><span>{k}</span><b>{v}</b></div>

export function Hardware({ s }: P) {
  const { now: n, hist } = useTelemetry(s.poll), l = s.lang; if (!n) return <p className="muted">{t('noData', l)}</p>
  const T = (v: number | null) => v == null ? '—' : num(s.temp === 'C' ? v : v * 9 / 5 + 32, l) + '°' + s.temp
  return <div className="stack">
    <section><h4>{t('cpu', l)} <em>{num(n.cpu.usage, l)}%</em></h4><small className="muted">{n.cpu.name}</small><Spark data={hist} k="cpu" />
      <Row k="GHz" v={num(n.cpu.ghz, l, 2)} /><Row k={t('temp', l)} v={T(n.cpu.temp)} /></section>
    <section><h4>{t('ram', l)} <em>{num(n.ram.used / n.ram.total * 100, l)}%</em></h4><Spark data={hist} k="ram" h={40} />
      <Row k={t('used', l)} v={`${gb(n.ram.used, l)} / ${gb(n.ram.total, l)} GB`} /><Row k={t('free', l)} v={gb(n.ram.free, l) + ' GB'} /></section>
    <section><h4>{t('gpu', l)} <em>{n.gpu.usage == null ? '—' : num(n.gpu.usage, l) + '%'}</em></h4><small className="muted">{n.gpu.name}</small><Spark data={hist} k="gpu" h={40} />
      <Row k="VRAM" v={n.gpu.vramTotal ? `${num(n.gpu.vramUsed ?? 0, l)} / ${num(n.gpu.vramTotal, l)} MB` : '—'} /><Row k={t('temp', l)} v={T(n.gpu.temp)} /></section>
    <section><h4>{t('storage', l)}</h4>{n.disks.map(d => <div key={d.mount}><Row k={d.mount} v={`${gb(d.used, l)} / ${gb(d.size, l)} GB`} /><Bar pct={d.pct} /></div>)}</section></div>
}

export function Market({ s }: P) {
  const { prices, status, source, from } = useMarket(s.api), l = s.lang, [sel, setSel] = useState('usd')
  const data = series(sel, s.tf, prices[sel]), first = data[0].v, last = data[data.length - 1].v, up = last >= first
  return <div className="stack">
    <div className="between"><span className={'pill ' + status}>● {t(status, l)}{source && ` · ${source}`}</span><span className="muted">{t(s.unit, l)}</span></div>
    <div className="chartbox"><div className="between"><b>{t(sel, l)}</b><em className={up ? 'up' : 'down'}>{num((last / first - 1) * 100, l, 2)}%</em></div>
      <ResponsiveContainer width="100%" height={110}><AreaChart data={data}><defs><linearGradient id="gm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".45" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient></defs>
        <XAxis hide dataKey="i" /><YAxis hide domain={['dataMin', 'dataMax']} /><Tooltip formatter={(v: number) => fmtPrice(v, s.unit, l)} labelFormatter={() => ''} contentStyle={{ background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)' }} />
        <Area dataKey="v" stroke="var(--accent)" strokeWidth={2} fill="url(#gm)" /></AreaChart></ResponsiveContainer></div>
    {s.items.map(id => <button key={id} className={'row item' + (id === sel ? ' on' : '')} onClick={() => setSel(id)}><span>{t(id, l)}</span><b>{fmtPrice(prices[id], s.unit, l)}{from[id] && <small className="muted src"> {from[id]}</small>}</b></button>)}</div>
}

export function Clock({ s }: P) {
  const [d, setD] = useState(new Date()); useEffect(() => { const id = setInterval(() => setD(new Date()), 1000); return () => clearInterval(id) }, [])
  const w = useWeather(s.lat, s.lon), l = s.lang
  const time = new Intl.DateTimeFormat(l === 'fa' ? 'fa-IR' : 'en-US', { hour: '2-digit', minute: '2-digit', second: s.seconds ? '2-digit' : undefined, hour12: !s.h24 }).format(d)
  const a = (v: number, m: number) => `rotate(${v / m * 360} 50 50)`
  const tc = (v: number) => s.temp === 'C' ? v : v * 9 / 5 + 32
  return <div className="stack">
    {s.analog ? <svg viewBox="0 0 100 100" className="analog"><circle cx="50" cy="50" r="46" fill="none" stroke="var(--border)" strokeWidth="2" />
      <line x1="50" y1="50" x2="50" y2="28" stroke="var(--text)" strokeWidth="3" strokeLinecap="round" transform={a(d.getHours() % 12 * 60 + d.getMinutes(), 720)} />
      <line x1="50" y1="50" x2="50" y2="16" stroke="var(--text)" strokeWidth="2" strokeLinecap="round" transform={a(d.getMinutes() * 60 + d.getSeconds(), 3600)} />
      {s.seconds && <line x1="50" y1="56" x2="50" y2="12" stroke="var(--accent)" strokeWidth="1" transform={a(d.getSeconds(), 60)} />}</svg> : <div className="bigtime">{time}</div>}
    {(s.cal !== 'gregorian') && <div>{cal(d, l, 'jalali', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>}
    {(s.cal !== 'jalali') && <div className="muted">{cal(d, l, 'gregorian', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>}
    <section>{w?.current ? <><div className="between"><span className="bigtime sm">{wmo(w.current.weather_code)} {num(tc(w.current.temperature_2m), l)}°{s.temp}</span><span className="muted">{s.city}</span></div>
      <Row k={t('humidity', l)} v={num(w.current.relative_humidity_2m, l) + '%'} /><Row k={t('wind', l)} v={num(w.current.wind_speed_10m, l) + ' km/h'} />
      <div className="fc">{w.daily.time.slice(1).map((x: string, i: number) => <span key={x}>{cal(new Date(x), l, 'gregorian', { weekday: 'short' })}<b>{num(tc(w.daily.temperature_2m_max[i + 1]), l)}°</b></span>)}</div></> : <p className="muted">{t('offline', l)}</p>}</section></div>
}

export function Calendar({ s }: P) {
  const l = s.lang, [anchor, setAnchor] = useState(new Date()), [sel, setSel] = useState(new Date()), [notes, setNotes] = useState(loadNotes)
  const kinds = s.cal === 'both' ? ['jalali', 'gregorian'] as const : [s.cal] as const, key = dk(sel), n: Note = notes[key] || { text: '', remind: null }
  const save = (p: Partial<Note>) => { const nn = { ...notes, [key]: { ...n, ...p } }; if (!nn[key].text && nn[key].remind == null) delete nn[key]; setNotes(nn); saveNotes(nn) }
  const move = (k: 'jalali' | 'gregorian', dir: number) => { const days = monthGrid(anchor, k), d = new Date(dir > 0 ? days[days.length - 1] : days[0]); d.setDate(d.getDate() + dir); setAnchor(d) }
  const up = Object.entries(notes).filter(([k, v]) => v.remind != null && v.text && daysUntil(k) >= 0).sort().slice(0, 3)
  const [pv, nx] = l === 'fa' ? ['›', '‹'] : ['‹', '›']
  return <div className="stack">{kinds.map(k => { const days = monthGrid(anchor, k); const pad = (days[0].getDay() + (k === 'jalali' ? 1 : 0)) % 7
    return <section key={k}><div className="between"><button className="nav" onClick={() => move(k, -1)}>{pv}</button><h4 style={{ flex: 1, justifyContent: 'center', gap: 8 }}>{cal(anchor, l, k, { month: 'long', year: 'numeric' })}</h4>
        <button className="nav" onClick={() => move(k, 1)}>{nx}</button></div>
      <div className="grid7">{Array.from({ length: pad }).map((_, i) => <i key={'p' + i} />)}{days.map(d => <button key={+d} className={'day' + (dk(d) === dk(new Date()) ? ' today' : '') + (dk(d) === key ? ' sel' : '') + (notes[dk(d)] ? ' has' : '')} onClick={() => setSel(d)}>{cal(d, l, k, { day: 'numeric' })}</button>)}</div></section> })}
    <button className="chips-btn" onClick={() => { setAnchor(new Date()); setSel(new Date()) }}>{t('goToday', l)}</button>
    <section><h4>{cal(sel, l, 'jalali', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h4><small className="muted">{cal(sel, l, 'gregorian', { day: 'numeric', month: 'long', year: 'numeric' })}</small>
      <textarea placeholder={t('notes', l)} value={n.text} onChange={e => save({ text: e.target.value })} />
      <label className="field"><span>{t('remind', l)}</span><select value={n.remind ?? ''} onChange={e => save({ remind: e.target.value === '' ? null : +e.target.value })}>
        <option value="">{t('none', l)}</option>{[0, 1, 2, 3, 5, 7, 14].map(d => <option key={d} value={d}>{num(d, l)} {t('days', l)}</option>)}</select></label></section>
    {up.length > 0 && <section><h4>{t('upcoming', l)}</h4>{up.map(([k, v]) => <Row key={k} k={v.text.slice(0, 28)} v={`${num(daysUntil(k), l)} ${t('days', l)} ${t('left', l)}`} />)}</section>}</div>
}
