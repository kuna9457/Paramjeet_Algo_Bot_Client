import { useState } from 'react'
import { Play, Square } from 'lucide-react'
import { Any, api, dt, num, rs, tm, tone, useMe, usePoll } from '../lib'
import { Confirm, Err, Head, Panel, Stat, Table, Tag } from '../ui'
import { OpenTable, total } from '../parts'

const ABOUT: Any = {
  nexus: 'SMC engine on NIFTY 5m · ATR SL · break-even at TP1 · premium-based option pair (Options hedge settings)',
  v5: 'NIFTY 30m 10/30 EMA trend · crossover or pullback breakout · sells the spread at candle close · half booked at TP1, rest at cost / 9 EMA / reversal',
  sixm: 'Charts a six-monthly ITM CE and PE (150m) side by side, each traded on its own signal · sells on a break of the previous low after close ≤ 50 EMA and RSI < its SMA · far OTM hedge · TP1 12% then break-even',
}

function Position({ s }: Any) {
  const p = s.bot.position || {}
  if (s.key === 'v5') {
    if (!p.dir) return <p className="text-sm text-mut">Flat · trend {s.bot.trend === 1 ? 'bullish' : s.bot.trend === -1 ? 'bearish' : 'none (gap filter)'} · next entry {s.bot.lots_now || '—'} lots</p>
    const pl = p.plan || {}
    return <div className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">{[['Side', p.dir === 1 ? 'BULL · sell PE' : 'BEAR · sell CE'], ['Entry (NIFTY)', num(p.entry)], ['Stop', num(p.sl) + (p.tp1_hit ? ' (cost)' : '')], ['TP1', num(p.target) + (p.tp1_hit ? ' ✓' : '')], ['Lots', p.lots], ['Sold', `${pl.sell_strike} ${pl.opt_type}`], ['Hedge', `${pl.buy_strike} ${pl.opt_type}`], ['Since', dt(p.entry_time)]].map(([k, v]) => <div key={k}><div className="text-mut">{k}</div><div className="font-mono font-semibold">{v}</div></div>)}</div>
  }
  if (s.key === 'sixm') {
    const sides: Any = s.bot.sides || { [(s.bot.contract || {}).opt_type || '']: { position: p, contract: s.bot.contract, chart_symbol: s.bot.chart_symbol, ltp: s.bot.ltp } }
    return <div className="grid gap-4 md:grid-cols-2">{Object.entries(sides).map(([ot, d]: Any) => {
      const q = d.position || {}, k = d.contract || {}
      return <div key={ot} className="rounded-lg border border-line p-3"><div className="mb-2 text-sm font-semibold">{ot} side {k.note && <span className="text-xs text-mut">· {k.note}</span>}</div>
        <div className="grid grid-cols-2 gap-3 text-sm">{[['Chart', d.chart_symbol || '—'], ['Hedge', k.buy_strike ? `${k.buy_strike} ${k.opt_type}` : '—'], ['Option price', num(d.ltp)], ['Short lots', q.lots ?? 0],
          [q.lots ? 'Entry' : 'Entry stop', num(q.lots ? q.entry : q.entry_stop)], ['Stop', num(q.sl) + (q.tp1_hit ? ' (BE)' : '')], ['TP1', q.tp1_hit ? 'done ✓' : num(q.tp1)], ['EMA exit at next open', q.close_next_open ? 'YES' : 'no']].map(([a, v]) => <div key={a}><div className="text-mut">{a}</div><div className="font-mono font-semibold">{v}</div></div>)}</div></div>
    })}</div>
  }
  if (!p.dir) return <p className="text-sm text-mut">Flat</p>
  return <div className="grid grid-cols-2 gap-3 text-sm md:grid-cols-5">{[['Side', p.dir === 1 ? 'BUY' : 'SELL'], ['Trigger', p.trigger], ['Entry', num(p.entry)], ['Stop', num(p.sl)], ['Target', num(p.target)]].map(([a, v]) => <div key={a}><div className="text-mut">{a}</div><div className="font-mono font-semibold">{v}</div></div>)}</div>
}

function Card({ s, on, kill, act }: Any) {
  const b = s.bot, t = s.today, day = t.realized + t.open_pnl, [dlg, setDlg] = useState(''), close = () => setDlg('')
  const go = (u: string, body?: Any) => act(u, body)
  return <Panel className="mb-6" title={<span className="flex flex-wrap items-center gap-2">{s.label} <Tag v={b.running ? (b.mode || '') : undefined} /> <span className={`text-sm ${b.running ? 'text-up' : 'text-down'}`}>{b.state}</span></span>}
    right={b.running ? <>started {tm(b.started_at)}{b.last_bar && ` · last candle ${dt(b.last_bar)}`}</> : 'stopped'}>
    <p className="mb-4 text-sm text-mut">{ABOUT[s.key]}</p>
    <div className="mb-4 flex flex-wrap gap-3">
      {b.running ? <button className="btn" disabled={!on} onClick={() => setDlg('stop')}><Square size={16} />Stop</button>
        : <><button className="btn" disabled={!on || kill} onClick={() => setDlg('paper')}><Play size={16} />Start paper</button><button className="btn btn-blue" disabled={!on || kill} onClick={() => setDlg('live')}><Play size={16} />Start live</button><button className="btn" disabled={!on} onClick={() => setDlg('force')}>Force stop</button></>}
    </div>
    {b.running && b.state === 'WAITING_LOGIN' && <Err m={`Waiting for broker login: ${b.msg || ''}`} />}
    {b.running && b.data_err && <Err m={`Market data problem: ${b.data_err}`} />}
    {s.open.some((c: Any) => ['CHECK_BROKER', 'CLOSE_FAILED'].includes(c.status)) && <Err m="🚨 A trade of this strategy needs attention: check the broker app now." />}
    <div className="mb-4 grid grid-cols-2 gap-4 md:grid-cols-4">
      <Stat label="Today P&L" value={rs(day, 2)} cls={tone(day)} sub={`Realized ${num(t.realized)} · Open ${num(t.open_pnl)}`} />
      <Stat label="Closed today" value={t.closed} sub={`${s.open.length} open`} />
      <Stat label="Backtest since warm-up" value={b.stats ? `${b.stats.trades ?? '—'} trades` : '—'} sub={b.stats && b.stats.points !== undefined ? `${b.stats.wins} wins · ${num(b.stats.points)} pts` : ''} />
      <Stat label="Timeframe" value={b.tf ? `${b.tf}m` : '—'} sub={b.brokers?.join(', ')} />
    </div>
    {b.running && <div className="mb-4 rounded-lg border border-line p-4"><div className="mb-2 text-sm font-semibold">Strategy state</div><Position s={s} /></div>}
    <div className="mb-4"><div className="mb-2 text-sm font-semibold">Open positions</div><OpenTable d={{ open: s.open, bot: b }} /></div>
    <div className="grid gap-4 xl:grid-cols-2">
      <div><div className="mb-2 text-sm font-semibold">Recent trades</div><Table rows={s.trades} empty="No trades yet" cols={[{ h: 'Opened', f: c => dt(c.opened_at) }, { h: 'Mode', f: c => <Tag v={c.mode} /> }, { h: 'Status', f: c => <Tag v={c.status} /> }, { h: 'SELL', f: c => `${c.sell?.strike} ${c.sell?.type}` }, { h: 'BUY', f: c => `${c.buy?.strike} ${c.buy?.type}` }, { h: 'Expiry', f: c => c.expiry }, { h: 'Exit', f: c => c.exit_reason }, { h: 'P&L', num: true, f: c => { const v: Any = total(c); return <span className={tone(v)}>{rs(v)}</span> } }]} /></div>
      {s.key !== 'nexus' && <div><div className="mb-2 text-sm font-semibold">Strategy events</div><Table rows={s.events} empty="No events yet" cols={[{ h: 'Logged', f: e => dt(e.logged_at) }, { h: 'Event', f: e => <Tag v={e.kind} /> }, { h: 'Candle', f: e => dt(e.time) }, { h: 'Price', num: true, f: e => num(e.price) }, { h: 'Note', f: e => e.reason || e.why || (e.plan ? `SELL ${e.plan.sell_strike} / BUY ${e.plan.buy_strike} ${e.plan.opt_type}` : '') }]} /></div>}
    </div>
    {dlg === 'paper' && <Confirm title={`Start ${s.label} in paper mode`} text="No real orders are placed. The other strategies keep running as they are." onClose={close} onYes={() => go('/bot/start', { mode: 'paper', strategy: s.key })} />}
    {dlg === 'live' && <Confirm red title={`Start ${s.label} LIVE`} word="LIVE" text={<>Real orders will be placed for this strategy on the enabled brokers. {s.key === 'v5' && 'Lots come from the Direction V5 settings (capital compounding).'}{s.key === 'sixm' && 'Lots come from the Six-Monthly settings; a far OTM hedge is bought before selling.'}</>} onClose={close} onYes={() => go('/bot/start', { mode: 'live', confirm: 'LIVE', strategy: s.key })} />}
    {dlg === 'stop' && <Confirm title={`Stop ${s.label}`} text="Its open positions stay open and are NOT monitored while it is stopped." onClose={close} onYes={() => go(`/bot/stop?strategy=${s.key}`)} />}
    {dlg === 'force' && <Confirm red title="Force stop" text="Kills a hung process of this strategy. Open positions stay open." onClose={close} onYes={() => go(`/bot/stop?force=true&strategy=${s.key}`)} />}
  </Panel>
}

export default function Strategies() {
  const { data, err, reload } = usePoll('/strategies', 5000), me = useMe(), [msg, setMsg] = useState('')
  const act = async (u: string, body?: Any) => { setMsg(''); await api(u, 'POST', body); setTimeout(reload, 1200) }
  if (!data) return <><Err m={err} /><p className="text-mut">Loading…</p></>
  const running = data.strategies.filter((s: Any) => s.bot.running).length
  return <>
    <Head title="Strategies" sub={`Three independent bots · ${running} running · each can run in paper or live on its own. Settings: Settings → Strategy 2 / Strategy 3 tabs (apply after Stop → Start).`} />
    <Err m={err || msg} />{data.kill && <Err m="⛔ Kill switch is ON: every strategy exits its trades and stops. Clear it on the Dashboard." />}
    {data.strategies.map((s: Any) => <Card key={s.key} s={s} on={me.control} kill={data.kill} act={act} />)}
  </>
}
