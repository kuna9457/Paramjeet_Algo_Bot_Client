import { useState } from 'react'
import { Any, api, useMe, useOver, usePoll } from '../lib'
import { Confirm, Err, Head, Ok, Panel } from '../ui'
const HIDE: Any = { atm: ['sell_strike_rule', 'sell_min_premium', 'sell_max_premium', 'buy_strike_rule', 'hedge_diff_min', 'hedge_diff_max'], prem: ['sell_strike_rule', 'sell_min_premium', 'sell_max_premium', 'buy_strike_rule', 'hedge_diff_min', 'hedge_diff_max', 'sell_otm_points', 'hedge_otm_points'], band: ['sell_otm_points', 'hedge_otm_points', 'atm_sell_min_premium', 'atm_sell_max_premium', 'atm_sell_strike_rule', 'atm_buy_strike_rule'] }
function Field({ it, v, set, dis, data, val }: Any) {
  const k = it.key
  if (k === 'hedge.expiry_mode') return <select className="inp" disabled={dis} value={v === 'fixed_date' ? 'fixed:' + val('hedge.expiry_date') : v} onChange={e => { const x = e.target.value; if (x.startsWith('fixed:')) { set(k, 'fixed_date'); set('hedge.expiry_date', x.slice(6)) } else set(k, x) }}>{Object.entries(data.expiry_modes).map(([a, b]: Any) => <option key={a} value={a}>{b}</option>)}{data.expiries.map((e: Any) => <option key={e.date} value={'fixed:' + e.date}>Exact date: {e.label}</option>)}{v === 'fixed_date' && !data.expiries.some((e: Any) => e.date === val('hedge.expiry_date')) && <option value={'fixed:' + val('hedge.expiry_date')}>Exact date: {val('hedge.expiry_date')} (not in broker list)</option>}</select>
  if (it.kind === 'bool') return <input type="checkbox" className="h-5 w-5" disabled={dis} checked={!!v} onChange={e => set(k, e.target.checked)} />
  if (it.kind === 'multi') return <div className="flex gap-4">{it.options.map((o: string) => <label key={o} className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={dis} checked={(v || []).includes(o)} onChange={e => set(k, it.options.filter((x: string) => x === o ? e.target.checked : (v || []).includes(x)))} />{o}</label>)}</div>
  if (it.kind === 'choice') return <select className="inp" disabled={dis} value={String(v ?? '')} onChange={e => set(k, e.target.value)}>{it.options.map((o: Any) => <option key={o} value={String(o)}>{o === '' ? '(chart timeframe)' : String(o)}</option>)}</select>
  return <input className="inp" disabled={dis} type={it.kind === 'text' ? 'text' : 'number'} step="any" value={v ?? ''} onChange={e => set(k, e.target.value)} />
}
export default function Settings() {
  const { data, err, reload } = usePoll('/settings'), me = useMe(), { data: o } = useOver()
  const [tab, setTab] = useState('hedge'), [ch, setCh] = useState<Any>({}), [msg, setMsg] = useState(''), [bad, setBad] = useState(''), [dlg, setDlg] = useState(''), [ver, setVer] = useState('v9.2')
  if (!data) return <Err m={err} />
  const items: Any = Object.fromEntries(data.items.map((i: Any) => [i.key, i])), val = (k: string) => k in ch ? ch[k] : items[k]?.value
  const set = (k: string, v: Any) => setCh((c: Any) => { const n = { ...c, [k]: v }; if (JSON.stringify(v) === JSON.stringify(items[k]?.value) || String(v) === String(items[k]?.value ?? '')) delete n[k]; return n })
  const n = Object.keys(ch).length, hidden = HIDE[({ atm_offset: 'atm', atm_premium: 'prem' } as Any)[val('hedge.strike_mode')] || 'band']
  const list = data.items.filter((i: Any) => i.section === tab && i.key !== 'hedge.expiry_date' && !(tab === 'hedge' && hidden.includes(i.key.slice(6))) && !(/hedge\.m(in|ax)_days/.test(i.key) && val('hedge.expiry_mode') !== 'min_days'))
  const groups = [...new Set<string>(list.map((i: Any) => i.group))]
  const save = async () => { const r = await api('/settings', 'PUT', { changes: ch }); setCh({}); setBad(''); setMsg(r.saved.length ? 'Saved. Stop and start the bot to apply: ' + r.saved.join(', ') : 'Nothing changed'); await reload() }
  const other = (u: string, t: string) => async () => { await api(u, 'POST'); setCh({}); setMsg(t); await reload() }
  return <><Head title="Settings" sub={o?.bot?.running ? 'The bot is running. Saved changes apply after Stop → Start.' : 'Changes apply when the bot starts.'}><button className="btn" disabled={!me.control || !data.backup} onClick={() => setDlg('restore')}>Undo last save</button><button className="btn" disabled={!n} onClick={() => setCh({})}>Discard</button><button className="btn btn-blue" disabled={!me.control || !n} onClick={() => setDlg('save')}>Save {n || ''}</button></Head>
    <Err m={err || bad} /><Ok m={msg} />
    <div className="mb-5 flex flex-wrap gap-2">{Object.entries(data.sections).map(([k, t]: Any) => <button key={k} className={`btn ${tab === k ? '!bg-sel !border-acc' : ''}`} onClick={() => setTab(k)}>{t}</button>)}</div>
    {tab === 'strategy' && <Panel className="mb-5" title="Version defaults"><div className="flex flex-wrap items-center gap-3 text-sm"><select className="inp !w-auto" value={ver} onChange={e => setVer(e.target.value)}>{data.versions.map((v: string) => <option key={v}>{v}</option>)}</select><button className="btn" disabled={!me.control} onClick={() => setDlg('preset')}>Load {ver} defaults</button><span className="text-mut">Replaces every strategy setting</span></div></Panel>}
    {tab === 'hedge' && <div className="mb-5"><button className="btn" disabled={!me.control} onClick={async () => { setBad(''); try { await api('/expiries/refresh', 'POST'); setMsg('Expiry dates refreshed'); reload() } catch (e: Any) { setBad(e.message) } }}>Refresh expiry dates from broker</button></div>}
    {groups.map(g => <Panel key={g} className="mb-5" title={g || data.sections[tab]}><div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{list.filter((i: Any) => i.group === g).map((it: Any) => <label key={it.key} className="block text-sm"><span className={it.key in ch ? 'text-amb' : ''}>{it.label}</span><div className="mt-1"><Field it={it} v={val(it.key)} set={set} dis={!me.control} data={data} val={val} /></div>{it.help && <p className="mt-1 text-xs text-mut">{it.help}</p>}</label>)}</div></Panel>)}
    {dlg === 'save' && <Confirm title={`Save ${n} change(s)`} text={<ul className="max-h-60 list-disc overflow-auto pl-5">{Object.entries(ch).map(([k, v]: Any) => <li key={k}>{items[k]?.label}: <b>{String(items[k]?.value)}</b> → <b className="text-amb">{String(v)}</b></li>)}</ul>} onClose={() => setDlg('')} onYes={save} />}
    {dlg === 'restore' && <Confirm title="Undo last save" text="Restores the settings from before the last save." onClose={() => setDlg('')} onYes={other('/settings/restore', 'Previous settings restored')} />}
    {dlg === 'preset' && <Confirm red title={`Load ${ver} defaults`} text="Every strategy setting is replaced. Broker, hedge and safety settings stay." onClose={() => setDlg('')} onYes={other('/settings/preset/' + ver, ver + ' defaults loaded')} />}
  </>
}
