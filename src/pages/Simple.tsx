import { useEffect, useRef, useState } from 'react'
import { Any, api, csv, dt, num, rs, tm, tone, useMe, useOver, usePoll } from '../lib'
import { Err, Head, Ok, Panel, Table, Tag } from '../ui'
import { LegTable, OpenTable } from '../parts'
const Pick = ({ v, set, opts }: Any) => <select className="inp !w-auto" value={v} onChange={e => set(e.target.value)}>{opts.map(([a, b]: Any) => <option key={a} value={a}>{b}</option>)}</select>
export function Signals() {
  const [days, setDays] = useState('7'), [act, setAct] = useState('all'), { data, err } = usePoll(`/signals?days=${days}`, 10000)
  const rows = (data?.rows || []).filter((r: Any) => act === 'all' || (act === 'TRADED' ? r.action === 'TRADED' : r.action !== 'TRADED'))
  return <><Head title="Signals" sub="Every strategy signal and what the bot did. Click a row for details."><Pick v={act} set={setAct} opts={[['all', 'All'], ['TRADED', 'Traded'], ['no', 'Not traded']]} /><Pick v={days} set={setDays} opts={[['0', 'Today'], ['7', '7 days'], ['30', '30 days'], ['365', '1 year']]} /><button className="btn" onClick={() => csv('signals.csv', rows)}>CSV</button></Head><Err m={err} />
    <Panel className="mb-6"><Table rows={rows} empty="No signals" cols={[{ h: 'Time', f: r => dt(r.time) }, { h: 'Signal', f: r => <Tag v={r.signal} /> }, { h: 'Trigger', f: r => r.trigger }, { h: 'Mode', f: r => <Tag v={r.mode} /> }, { h: 'Nifty', num: true, f: r => num(r.Nifty) }, { h: 'SL', num: true, f: r => num(r.SL) }, { h: 'Target', num: true, f: r => num(r.target) }, { h: 'Action', f: r => <Tag v={r.action} /> }, { h: 'SELL leg', f: r => r['SELL leg'] }, { h: 'Sell premium', f: r => r['SELL premium (scan → fill)'] }, { h: 'BUY leg', f: r => r['BUY leg'] }, { h: 'Buy premium', f: r => r['BUY premium (scan → fill)'] }, { h: 'Exit', f: r => r['exit reason'] }, { h: 'P&L', num: true, f: r => <span className={tone(r['P&L ₹'])}>{rs(r['P&L ₹'])}</span> }]}
      detail={r => <div className="space-y-3 text-sm"><ul className="list-disc pl-5">{r.timeline.map((x: string, i: number) => <li key={i} className="break-words">{x}</li>)}</ul>{r.legs.length > 0 && <LegTable rows={r.legs} />}{r.candidates.length > 0 && <p className="text-mut">Pairs found: {r.candidates.map((c: Any) => `SELL ${c.sell} @ ${num(c.sell_ltp)} + BUY ${c.buy} @ ${num(c.buy_ltp)}`).join(' · ')}</p>}</div>} /></Panel>
    <Panel title="Exits, TP1 and stop-loss moves"><Table rows={data?.events || []} cols={[{ h: 'Time', f: e => dt(e.time) }, { h: 'Event', f: e => e.kind }, { h: 'Trade', f: e => e.tid }, { h: 'Price', num: true, f: e => num(e.price) }, { h: 'SL', num: true, f: e => num(e.sl) }, { h: 'Reason', f: e => e.reason }, { h: 'Points', num: true, f: e => num(e.pnl_points) }, { h: 'Mode', f: e => <Tag v={e.mode} /> }]} /></Panel></>
}
export function Scanner() {
  const me = useMe(), [d, setD] = useState<Any>(null), [err, setErr] = useState(''), [busy, setBusy] = useState('')
  const go = async (s: string) => { setBusy(s); setErr(''); setD(null); try { setD({ ...(await api('/scan/' + s, 'POST')), side: s }) } catch (e: Any) { setErr(e.message) } finally { setBusy('') } }
  return <><Head title="Option Scanner" sub="The pair the bot would choose right now. No orders are placed.">{['BUY', 'SELL'].map(s => <button key={s} className="btn" disabled={!me.control || !!busy} onClick={() => go(s)}>{busy === s ? 'Scanning…' : `Scan for ${s} signal`}</button>)}</Head><Err m={err} />
    <Panel title={d ? `${d.side} signal · Nifty ${num(d.ref)} · expiry ${d.expiry || '—'}` : 'Result'}>{d ? <><p className="mb-3 text-sm text-mut">{d.rules} {d.quotes && `· ${d.quotes} quotes`}</p><Err m={d.note} /><Table rows={d.pairs} empty="No pair matches the rules right now: this signal would be skipped" cols={[{ h: 'SELL', f: p => p.sell }, { h: 'Premium', num: true, f: p => num(p.sell_ltp) }, { h: 'Bid-ask', num: true, f: p => num(p.sell_spread) }, { h: 'BUY (hedge)', f: p => p.buy }, { h: 'Premium ', num: true, f: p => num(p.buy_ltp) }, { h: 'Bid-ask ', num: true, f: p => num(p.buy_spread) }, { h: 'Net', num: true, f: p => num(p.net) }]} /></> : <p className="py-8 text-center text-mut">Choose a side to scan</p>}</Panel></>
}
export function Positions() {
  const { data: o } = useOver(), { data, err } = usePoll('/broker-account', 5000), br = Object.entries(data?.brokers || {})
  const old = data?.at && String(data.at).slice(0, 10) !== o?.day
  return <><Head title="Positions & Orders" sub={data?.at ? `Broker data as of ${dt(data.at)}:${String(data.at).slice(17, 19)}${old ? ' (not from today)' : ''}` : 'Broker data appears while the bot runs in live mode during market hours'} /><Err m={err} />
    <Panel className="mb-6" title="Bot trades open now"><OpenTable d={o} /></Panel>
    {br.map(([n, x]: Any) => <div key={n} className="mb-6 space-y-6"><Err m={x.error && `${n}: ${x.error}`} /><Panel title={`${n} positions`}><Table rows={x.positions} empty="No positions" cols={[{ h: 'Symbol', f: r => r.symbol }, { h: 'Qty', num: true, f: r => r.qty }, { h: 'Avg', num: true, f: r => num(r.avg) }, { h: 'LTP', num: true, f: r => num(r.ltp) }, { h: 'P&L', num: true, f: r => <span className={tone(r.pnl)}>{rs(r.pnl, 2)}</span> }]} /></Panel>
      <Panel title={`${n} orders`}><Table rows={[...(x.orders || [])].sort((a, b) => b.time.localeCompare(a.time))} empty="No orders" cols={[{ h: 'Time', f: r => dt(r.time) + ':' + String(r.time).slice(17, 19) }, { h: 'By', f: r => <Tag v={r.by} /> }, { h: 'Side', f: r => <Tag v={r.side} /> }, { h: 'Symbol', f: r => r.symbol }, { h: 'Qty', num: true, f: r => r.qty }, { h: 'Filled', num: true, f: r => r.filled }, { h: 'Avg', num: true, f: r => num(r.avg) }, { h: 'Status', f: r => r.status }, { h: 'Message', f: r => r.message }]} /></Panel></div>)}</>
}
const FIELD: Any = { UPSTOX_API_KEY: 'API key', UPSTOX_API_SECRET: 'API secret', UPSTOX_REDIRECT_URI: 'Redirect URL', KITE_API_KEY: 'API key', KITE_API_SECRET: 'API secret' }
export function BrokerPage() {
  const { data, err, reload } = usePoll('/brokers', 15000), me = useMe(), admin = me.role === 'admin'
  const [url, setUrl] = useState<Any>({}), [keys, setKeys] = useState<Any>({}), [msg, setMsg] = useState(''), [bad, setBad] = useState(''), [busy, setBusy] = useState('')
  const run = async (k: string, f: () => Promise<string>) => { setBusy(k); setMsg(''); setBad(''); try { setMsg(await f()); reload() } catch (e: Any) { setBad(e.message) } finally { setBusy('') } }
  const done = useRef(false)
  useEffect(() => {   // the broker sends the browser back here with ?code= (Upstox) or ?request_token= (Zerodha)
    const q = new URLSearchParams(window.location.search), code = q.get('code'), rt = q.get('request_token')
    if (done.current || !admin || !(code || rt)) return
    done.current = true
    window.history.replaceState(null, '', window.location.pathname)          // codes work only once
    const name = code ? 'upstox' : 'zerodha'
    run(name, async () => { await api(`/brokers/${name}/token`, 'POST', { url: code || rt }); return `${name} logged in. Token saved for today ✅` })
  }, [admin])
  const here = `${window.location.origin}/broker`
  return <><Head title="Broker" sub="Log in every trading morning before 9:15." /><Err m={err || bad} /><Ok m={msg} />
    <div className="grid gap-6 lg:grid-cols-2">{(data || []).map((b: Any) => <Panel key={b.name} title={<span className="capitalize">{b.name}</span>} right={<span className={b.ok ? 'text-up' : 'text-down'}>● {b.text}</span>}>
      <p className="mb-4 text-sm text-mut">{b.enabled ? `Enabled for trading · ${b.lots ?? 1} lot(s)` : 'Not enabled'}{b.data_source && ' · data source'}</p>
      {!admin ? <p className="text-sm text-mut">Broker login is for the admin login only.</p> : <div className="space-y-5 text-sm">
        <div><h3 className="mb-2 font-semibold">Daily login</h3>
          {!b.configured ? <p className="text-amb">Save the API keys below first.</p> : <>
            <a className={`btn btn-blue ${busy ? 'pointer-events-none opacity-40' : ''}`} href={b.login_url}>🔐 Authenticate {b.name}</a>
            <p className="mt-2 text-mut">{b.name === 'upstox' && b.keys.UPSTOX_REDIRECT_URI?.hint === here ? 'You come back here and the token is saved automatically.' : 'After login, if you do not come back to this page, copy the address of the page you land on and paste it here:'}</p>
            {!(b.name === 'upstox' && b.keys.UPSTOX_REDIRECT_URI?.hint === here) && <div className="mt-2 flex gap-2"><input className="inp" value={url[b.name] || ''} onChange={e => setUrl({ ...url, [b.name]: e.target.value })} placeholder="https://…?code=…" /><button className="btn" disabled={!url[b.name] || !!busy} onClick={() => run(b.name, async () => { await api(`/brokers/${b.name}/token`, 'POST', { url: url[b.name] }); setUrl({}); return `${b.name} token saved for today ✅` })}>Save</button></div>}
            <button className="btn mt-3" disabled={!!busy} onClick={() => run(b.name + 't', async () => (await api(`/brokers/${b.name}/test`, 'POST')).text)}>{busy === b.name + 't' ? 'Testing…' : 'Test connection'}</button></>}
        </div>
        <form className="border-t border-line pt-4" onSubmit={e => { e.preventDefault(); const v = keys[b.name] || {}; run(b.name + 'k', async () => { const r = await api(`/brokers/${b.name}/keys`, 'PUT', { values: v }); setKeys({ ...keys, [b.name]: {} }); return `Saved ${r.saved.length} value(s). ${r.note}` }) }}>
          <h3 className="mb-1 font-semibold">API keys</h3><p className="mb-3 text-mut">Saved on the server. Leave a box empty to keep the saved value.</p>
          {Object.entries(b.keys).map(([f, s]: Any) => <label key={f} className="mb-3 block">{FIELD[f]} <span className="text-mut">{s.set ? `(saved: ${s.hint})` : '(not set)'}</span>
            <input className="inp mt-1" type={f.includes('SECRET') ? 'password' : 'text'} autoComplete="off" value={keys[b.name]?.[f] || ''} placeholder={f.includes('REDIRECT') ? here : s.set ? 'enter a new value to replace' : ''} onChange={e => setKeys({ ...keys, [b.name]: { ...(keys[b.name] || {}), [f]: e.target.value } })} /></label>)}
          {b.name === 'upstox' && <p className="mb-3 text-xs text-mut">The redirect URL must be exactly the same in your Upstox app. To log in from this page, use <b>{here}</b>.</p>}
          <button className="btn btn-blue" disabled={!!busy || !Object.values(keys[b.name] || {}).some((x: Any) => x?.trim())}>{busy === b.name + 'k' ? 'Saving…' : 'Save keys'}</button>
        </form>
      </div>}
    </Panel>)}</div>
    {admin && <StrategySetup />}</>
}
function StrategySetup() {
  const { data, err, reload } = usePoll('/strategy-setup', 30000)
  const [form, setForm] = useState<Any>({}), [msg, setMsg] = useState(''), [bad, setBad] = useState(''), [busy, setBusy] = useState('')
  const run = async (k: string, f: () => Promise<string>) => { setBusy(k); setMsg(''); setBad(''); try { setMsg(await f()); reload() } catch (e: Any) { setBad(e.message) } finally { setBusy('') } }
  if (!data) return null                                     // hidden until the server has this feature
  return <><h2 className="mb-1 mt-8 text-lg font-semibold">Broker and Telegram for each strategy</h2>
    <p className="mb-4 text-sm text-mut">Changes apply after that strategy is stopped and started. Each ticked broker needs its daily login.</p>
    <Err m={err || bad} /><Ok m={msg} />
    <div className="grid gap-6 lg:grid-cols-3">{(data || []).map((s: Any) => {
      const f = form[s.key] || {}, put = (v: Any) => setForm({ ...form, [s.key]: { ...f, ...v } }), picked: string[] = f.brokers ?? s.brokers
      const save = (extra: Any, done: string) => run(s.key, async () => { await api(`/strategy-setup/${s.key}`, 'PUT', extra); setForm({ ...form, [s.key]: {} }); return `${s.label}: ${done}` })
      return <Panel key={s.key} title={s.label}><div className="space-y-4 text-sm">
        <div><h3 className="mb-2 font-semibold">Orders go to</h3>
          <div className="flex gap-4">{['upstox', 'zerodha'].map(b => <label key={b} className="flex items-center gap-2 capitalize"><input type="checkbox" checked={picked.includes(b)} onChange={e => put({ brokers: e.target.checked ? [...picked, b] : picked.filter(x => x !== b) })} />{b}</label>)}</div>
          <p className="mt-1 text-xs text-mut">{picked.length ? `New trades: ${picked.join(' + ')}` : `Nothing ticked: every enabled broker${s.brokers.length ? '' : ` (${s.uses.join(', ')})`}`}</p></div>
        <div className="space-y-2"><h3 className="font-semibold">Telegram bot <span className="font-normal text-mut">{s.telegram.own ? '(own bot)' : '(common bot)'}</span></h3>
          <input className="inp" type="password" autoComplete="off" value={f.token || ''} placeholder={s.telegram.token_set ? 'Token saved - enter a new one to replace' : 'Bot token from BotFather'} onChange={e => put({ token: e.target.value })} />
          <input className="inp" autoComplete="off" value={f.chat_id || ''} placeholder={s.telegram.chat_id ? `Chat id saved: ${s.telegram.chat_id}` : 'Chat id'} onChange={e => put({ chat_id: e.target.value })} /></div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-blue" disabled={!!busy || !(f.brokers || f.token?.trim() || f.chat_id?.trim())} onClick={() => save({ brokers: f.brokers ?? null, token: f.token || '', chat_id: f.chat_id || '' }, 'saved. Stop and start it to apply.')}>Save</button>
          <button className="btn" disabled={!!busy} onClick={() => run(s.key + 't', async () => (await api(`/strategy-setup/${s.key}/test`, 'POST')).text)}>Send test</button>
          {s.telegram.own && <button className="btn" disabled={!!busy} onClick={() => save({ use_common: true }, 'uses the common Telegram bot again.')}>Use common bot</button>}
        </div>
      </div></Panel>
    })}</div></>
}
export function Logs() {
  const [file, setFile] = useState('bot'), [n, setN] = useState('300'), [q, setQ] = useState(''), [imp, setImp] = useState(false)
  const { data, err } = usePoll(`/logs?file=${file}&lines=${n}&important=${imp}&q=${encodeURIComponent(q)}`, 5000)
  return <><Head title="Logs" sub="Newest first"><input className="inp !w-48" placeholder="Filter text" value={q} onChange={e => setQ(e.target.value)} /><Pick v={file} set={setFile} opts={[['bot', 'Nexus bot log'], ['v5', 'Direction V5 log'], ['sixm', 'Six-Monthly log'], ['console', 'Console']]} /><Pick v={n} set={setN} opts={['100', '300', '1000', '3000'].map(x => [x, x + ' lines'])} /><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={imp} onChange={e => setImp(e.target.checked)} />Important only</label></Head><Err m={err} />
    <Panel><pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap break-words text-xs">{data?.lines?.map((l: string, i: number) => <div key={i} className={/ERROR|Traceback|🚨/.test(l) ? 'text-down' : /WARN|⚠/.test(l) ? 'text-amb' : 'text-slate-300'}>{l}</div>)}{data && !data.lines.length && 'No lines'}</pre></Panel></>
}
