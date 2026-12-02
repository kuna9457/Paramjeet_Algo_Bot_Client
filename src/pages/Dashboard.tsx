import { useState } from 'react'
import { Play, ShieldAlert, Square } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Any, ago, api, dt, num, rs, tm, tone, useAges, useMe, useOver, usePoll } from '../lib'
import { Confirm, Err, Head, Panel, Stat, Table, Tag } from '../ui'
import { OpenTable, tradeCols } from '../parts'
export default function Dashboard() {
  const { data: d, err, reload } = useOver(), me = useMe(), [dlg, setDlg] = useState('')
  const log = usePoll('/logs?important=true&lines=60', 8000), a = useAges()
  if (!d) return <><Err m={err} /><p className="text-mut">Loading…</p></>
  const b = d.bot, p = d.pnl, day = p.realized + p.open, pos = b.position || {}, on = me.control
  const en = Object.entries(d.brokers).filter(([, x]: Any) => x.enabled).map(([n]) => n)
  const act = async (u: string, body?: Any) => { await api(u, 'POST', body); setTimeout(reload, 1200) }
  const traded = d.signals.filter((s: Any) => s.action === 'TRADED').length
  const close = () => setDlg('')
  return <>
    <Head title="Dashboard" sub={<>{d.day} · {b.running ? `bot started ${tm(b.started_at)}` : 'bot is stopped'}{b.last_bar && ` · last candle ${dt(b.last_bar)}`}</>}>
      {b.running ? <button className="btn" disabled={!on} onClick={() => setDlg('stop')}><Square size={16} />Stop bot</button>
        : <><button className="btn" disabled={!on || b.kill} onClick={() => setDlg('paper')}><Play size={16} />Start paper</button><button className="btn btn-blue" disabled={!on || b.kill} onClick={() => setDlg('live')}><Play size={16} />Start live</button>
          <button className="btn" disabled={!on} onClick={() => setDlg('force')}>Force stop</button></>}
      <button className="btn btn-red" disabled={!on} onClick={() => setDlg(b.kill ? 'unkill' : 'kill')}><ShieldAlert size={16} />{b.kill ? 'Clear kill switch' : 'Kill switch'}</button>
    </Head>
    <Err m={err} />
    {b.running && <div role="status" className={`mb-4 flex flex-wrap items-center gap-x-6 gap-y-1 rounded-lg border px-4 py-2 text-sm ${a.ok ? 'border-green-900 bg-green-950/40' : a.live ? 'border-red-900 bg-red-950/50' : 'border-line bg-panel'}`}>
      <b className={a.ok ? 'text-up' : a.live ? 'text-down' : 'text-mut'}>{a.ok ? '📡 LIVE: data flowing' : a.live ? '⚠ NO FRESH DATA' : d.market_open ? `Bot state: ${b.state}` : 'Market closed: bot idle'}</b>
      <span className="text-mut">Last tick <b className="text-white">{ago(a.tick)}</b>{b.ltp_at && ` (${tm(b.ltp_at)})`}</span>
      <span className="text-mut">Newest 1m candle <b className="text-white">{b.last_candle_at ? tm(b.last_candle_at).slice(0, 5) : '—'}</b></span>
      <span className="text-mut">Last 5m bar processed <b className="text-white">{b.last_bar ? tm(b.last_bar).slice(0, 5) : '—'}</b></span>
      <span className="text-mut">Bot heartbeat <b className="text-white">{ago(a.beat)}</b></span>
      <span className="text-mut">via {b.data_source || d.data_source}</span></div>}
    {b.running && b.state === 'WAITING_LOGIN' && <Err m={`Waiting for broker login: ${b.msg || ''} — open the Broker page.`} />}
    {b.running && b.data_err && <Err m={`Market data problem: ${b.data_err}`} />}
    {d.open.some((c: Any) => ['CHECK_BROKER', 'CLOSE_FAILED'].includes(c.status)) && <Err m="🚨 A trade needs attention: check the positions in your broker app now." />}
    <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
      <Stat label="Balance (Upstox)" value={d.funds ? rs(d.funds.available) : '—'} sub={d.funds ? 'Available margin' : 'Log in to Upstox'} />
      <Stat label="Margin used" value={d.funds ? rs(d.funds.used) : '—'} />
      <Stat label="Today P&L" value={rs(day, 2)} cls={tone(day)} sub={`Realized ${num(p.realized)} · Open ${num(p.open)}`} />
      <Stat label="Trades today" value={d.today.filter((c: Any) => c.status !== 'FAILED').length} sub={`${p.wins} winners · ${d.open.length} open`} />
      <Stat label="Signals today" value={d.signals.length} sub={`${traded} traded · ${d.signals.length - traded} not traded`} />
      <Stat label="Bot" value={b.state} cls={b.running ? 'text-up' : 'text-down'} sub={b.running ? `${(b.mode || '').toUpperCase()} · trend ${b.trend === 1 ? 'Bull' : b.trend === -1 ? 'Bear' : '—'}` : 'Not running'} />
    </div>
    {b.running && !!pos.dir && <Panel className="mb-6" title={<>Strategy position <Tag v={pos.dir === 1 ? 'BUY' : 'SELL'} /></>}><div className="grid grid-cols-3 gap-4 md:grid-cols-6 text-sm">{[['Trigger', pos.trigger], ['Entry', num(pos.entry)], ['Stop loss', num(pos.sl)], ['TP1', num(pos.tp1) + (pos.tp1Hit ? ' ✓' : '')], ['Target', num(pos.target)], ['R:R', num(pos.rr)]].map(([k, v]) => <div key={k}><div className="text-mut">{k}</div><div className="font-mono font-semibold">{v}</div></div>)}</div></Panel>}
    <div className="mb-6 grid gap-6 xl:grid-cols-[3fr_2fr]">
      <Panel title="Open positions (live P&L)"><OpenTable d={d} /></Panel>
      <Panel title="Intraday P&L">{d.series.length > 1 ? <div className="h-64"><ResponsiveContainer><AreaChart data={d.series}><CartesianGrid stroke="#1f2940" vertical={false} /><XAxis dataKey="t" stroke="#8a97b0" fontSize={11} minTickGap={50} /><YAxis stroke="#8a97b0" fontSize={11} width={64} /><ReferenceLine y={0} stroke="#8a97b0" /><Tooltip contentStyle={{ background: '#111726', border: '1px solid #1f2940' }} formatter={(v: Any) => [rs(v, 2), 'P&L']} /><Area dataKey="v" stroke="#3b82f6" fill="#3b82f6" fillOpacity={.15} isAnimationActive={false} /></AreaChart></ResponsiveContainer></div> : <p className="py-16 text-center text-mut">Fills in while the market is open and the bot runs</p>}</Panel>
    </div>
    <Panel className="mb-6" title={`Trades today (${d.today.length})`}><Table rows={d.today} cols={tradeCols} empty="No trades today" /></Panel>
    <Panel className="mb-6" title={`Signals today (${d.signals.length})`}><Table rows={d.signals} empty="No signals today" cols={[{ h: 'Time', f: r => tm(r.time) }, { h: 'Signal', f: r => <Tag v={r.signal} /> }, { h: 'Trigger', f: r => r.trigger }, { h: 'Nifty', num: true, f: r => num(r.Nifty) }, { h: 'Action', f: r => <Tag v={r.action} /> }, { h: 'SELL leg', f: r => r['SELL leg'] }, { h: 'BUY leg', f: r => r['BUY leg'] }, { h: 'Net premium', f: r => r['net premium'] }, { h: 'P&L', num: true, f: r => rs(r['P&L ₹']) }, { h: 'Reason', f: r => <span className="block max-w-md truncate" title={r['why / note']}>{r['why / note']}</span> }]} /></Panel>
    <Panel title="Activity log"><Err m={log.err} /><pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words text-xs text-slate-300">{log.data?.lines?.join('\n') || 'No log lines yet'}</pre></Panel>
    {dlg === 'paper' && <Confirm title="Start in paper mode" text="No real orders are placed." onClose={close} onYes={() => act('/bot/start', { mode: 'paper' })} />}
    {dlg === 'live' && <Confirm red title="Start LIVE trading" word="LIVE" text={<>Real orders will be placed on <b>{en.join(', ') || 'no broker'}</b> with {en.map(n => `${d.lots?.[n] ?? 1} lot on ${n}`).join(', ')}.</>} onClose={close} onYes={() => act('/bot/start', { mode: 'live', confirm: 'LIVE' })} />}
    {dlg === 'stop' && <Confirm title="Stop the bot" text="Open positions stay open and are NOT monitored while the bot is stopped." onClose={close} onYes={() => act('/bot/stop')} />}
    {dlg === 'force' && <Confirm red title="Force stop" text="Kills a hung bot process. Open positions stay open." onClose={close} onYes={() => act('/bot/stop?force=true')} />}
    {dlg === 'kill' && <Confirm red title="Kill switch" word="KILL" text={b.running ? 'The bot exits ALL its open trades at the broker, then stops.' : 'The bot is not running, so nothing is exited now. It will exit all its open trades when it next starts, and cannot be started from here until this is cleared.'} onClose={close} onYes={() => act('/bot/kill', { on: true, confirm: 'KILL' })} />}
    {dlg === 'unkill' && <Confirm title="Clear the kill switch" text="The bot can be started again." onClose={close} onYes={() => act('/bot/kill', { on: false })} />}
  </>
}
