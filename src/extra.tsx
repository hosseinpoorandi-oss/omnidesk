import { useEffect, useState } from 'react'
import { t, Lang } from './i18n'
import { ITEMS, Settings, useMarket, fmtPrice } from './data'

/* Portfolio ("My wealth") + price alerts. Data stays local (localStorage); alerts use the same market scraper as the price card. */
type Alert = { id: string; item: string; dir: 'above' | 'below'; price: number; fired: boolean } // price stored in Toman
const ld = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) || '') ?? d } catch { return d } }
const sv = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v))

/** Runs in the main window (also while hidden in the tray): checks prices every minute and fires a notification when a target is crossed. */
export function useAlerts(lang: Lang, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    const run = async () => {
      let p: Record<string, number>; try { p = (await (window as any).omni.market()).prices } catch { return }
      const al = ld<Alert[]>('omni-alerts', []); let changed = false
      for (const a of al) {
        const v = p[a.item]; if (a.fired || !v || !(a.dir === 'above' ? v >= a.price : v <= a.price)) continue
        a.fired = changed = true
        const f = (n: number) => n.toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US')
        new Notification(t('alerts', lang), { body: `${t(a.item, lang)}: ${f(v)} (${t(a.dir, lang)} ${f(a.price)})` })
      }
      if (changed) sv('omni-alerts', al)
    }
    run(); const id = setInterval(run, 60_000); return () => clearInterval(id)
  }, [lang, enabled])
}

const Bar = ({ pct }: { pct: number }) => <div className="bar"><i style={{ width: Math.min(100, pct) + '%' }} /></div>

export function Wealth({ s }: { s: Settings }) {
  const l = s.lang, { prices } = useMarket(s.api)
  const [pf, setPf] = useState<Record<string, number>>(() => ld('omni-pf', {}))
  const [al, setAl] = useState<Alert[]>(() => ld('omni-alerts', []))
  const [add, setAdd] = useState('usd'), [ai, setAi] = useState('usd'), [dir, setDir] = useState<'above' | 'below'>('above'), [tp, setTp] = useState('')
  const savePf = (n: Record<string, number>) => { setPf(n); sv('omni-pf', n) }
  const saveAl = (n: Alert[]) => { setAl(n); sv('omni-alerts', n) }
  const owned = Object.keys(pf), total = owned.reduce((a, k) => a + pf[k] * (prices[k] || 0), 0)
  const opts = ITEMS.map(i => <option key={i} value={i}>{t(i, l)}</option>)
  return <div className="stack">
    <section><h4>{t('total', l)}</h4>
      <div className="bigtime sm">{fmtPrice(total, s.unit, l)} <small className="muted">{t(s.unit, l)}</small></div>
      {owned.map(k => { const v = pf[k] * (prices[k] || 0)
        return <div key={k}><div className="row"><span>{t(k, l)}</span>
          <span className="qty"><input type="number" min="0" value={pf[k]} onChange={e => savePf({ ...pf, [k]: +e.target.value })} />
            <button className="nav" onClick={() => { const n = { ...pf }; delete n[k]; savePf(n) }}>✕</button></span><b>{fmtPrice(v, s.unit, l)}</b></div>
          <Bar pct={total ? v / total * 100 : 0} /></div> })}
      <div className="two"><select value={add} onChange={e => setAdd(e.target.value)}>{opts}</select>
        <button className="chips-btn" onClick={() => !(add in pf) && savePf({ ...pf, [add]: 1 })}>+ {t('addAsset', l)}</button></div></section>
    <section><h4>{t('alerts', l)}</h4>
      <div className="two"><select value={ai} onChange={e => setAi(e.target.value)}>{opts}</select>
        <select value={dir} onChange={e => setDir(e.target.value as 'above' | 'below')}><option value="above">{t('above', l)}</option><option value="below">{t('below', l)}</option></select></div>
      <input dir="ltr" type="number" value={tp} placeholder={fmtPrice(prices[ai] || 0, s.unit, l)} onChange={e => setTp(e.target.value)} />
      <button className="chips-btn" onClick={() => { const v = +tp; if (!v) return
        saveAl([...al, { id: String(Date.now()), item: ai, dir, price: s.unit === 'rial' ? v / 10 : v, fired: false }]); setTp('') }}>{t('addAlert', l)}</button>
      {al.map(a => <div className="row" key={a.id}><span>{t(a.item, l)} {t(a.dir, l)} {fmtPrice(a.price, s.unit, l)}</span>
        <span>{a.fired ? <button className="nav" onClick={() => saveAl(al.map(x => x.id === a.id ? { ...x, fired: false } : x))}>↻</button> : <i className="muted">●</i>}
          <button className="nav" onClick={() => saveAl(al.filter(x => x.id !== a.id))}>✕</button></span></div>)}</section></div>
}
