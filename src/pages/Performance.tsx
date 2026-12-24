import { Fragment, useEffect, useMemo, useState } from 'react'
import { Any, api, csv, dt, num, rs, tone, useMe, useOver, usePoll } from '../lib'
import { Err, Head, Panel, Stat, Table, Tag } from '../ui'
import { STRAT, leg } from '../parts'
import { MONEY, MONTHS, Money, Row, historyRows, keysOf, realRows, setupName, show, stats } from '../perf'

const saved = (): Money => { try { return { ...MONEY, ...JSON.parse(localStorage.getItem('perf_money') || '{}') } } catch { return MONEY } }
const monday = (d: string) => { const x = new Date(d.slice(0, 10) + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() - (x.getUTCDay() + 6) % 7); return x.toISOString().slice(0, 10) }

function SetupCards({ rows, money, core, sel, onSel }: { rows: Row[]; money: boolean; core: boolean; sel: string; onSel: (k: string) => void }) {
  return <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{keysOf(rows, core).map(k => {
    const s = stats(rows.filter(r => r.setup === k))
    return <button key={k} onClick={() => onSel(sel === k ? '' : k)} aria-pressed={sel === k} className={`rounded-xl border bg-panel p-4 text-left ${sel === k ? 'border-acc' : 'border-line'}`}>
      <div className="flex justify-between gap-2 text-sm"><b>{setupName(k)}</b><span className="text-mut">{s.n} trades</span></div>
      <div className={`my-2 font-mono text-2xl font-bold ${tone(s.total)}`}>{show(s.total, money)}</div>
      <div className="text-sm text-mut">Win rate <b className="text-white">{num(s.acc, 1)}%</b> ({s.w}W / {s.l}L / {s.be}BE)<br />{money && s.pts !== 0 && <>Net points {num(s.pts, 1)}<br /></>}Profit factor {s.pf === null ? '—' : num(s.pf)}</div>
      <div className="mt-2 text-sm font-semibold text-acc">{sel === k ? 'Showing only this · click to clear' : 'Click to filter'}</div></button>
  })}</div>
}

function PeriodTable({ rows, money }: { rows: Row[]; money: boolean }) {
  const [open, setOpen] = useState('')
  const years = [...new Set(rows.map(r => r.out.slice(0, 4)))].sort()
  const lots = (g: Row[]) => { const a = g[0]?.lots, b = g[g.length - 1]?.lots; return a === null || a === undefined ? '—' : a === b ? `${a}` : `${a} → ${b}` }
  let run = 0
  const line = (name: string, g: Row[], running: number, sub = false, toggle?: () => void) => {
    const s = stats(g)
    return <tr key={name} className={`border-t border-line ${sub ? 'bg-[#0c111d] text-slate-300' : ''}`}>
      <td className="px-3 py-2 font-semibold">{name}</td><td className="px-3 py-2">{s.n}</td><td className="px-3 py-2">{lots(g)}</td><td className="px-3 py-2">{s.w}W / {s.l}L / {s.be}BE</td><td className="px-3 py-2">{num(s.acc, 1)}%</td>
      <td className={`px-3 py-2 text-right font-mono ${tone(s.total)}`}>{show(s.total, money)}</td><td className="px-3 py-2 text-right">{s.pf === null ? '—' : num(s.pf)}</td>
      <td className="px-3 py-2 text-right text-down">{s.ddPct !== null ? num(s.ddPct, 1) + '%' : money ? rs(s.dd) : num(s.dd, 1) + ' pts'}</td><td className="px-3 py-2">{s.recovery}<span className="text-mut"> {s.recoveryTrades ? `· ${s.recoveryTrades} trades` : ''}</span></td>
      <td className={`px-3 py-2 text-right font-mono ${tone(running)}`}>{show(running, money)}</td><td className="px-3 py-2">{toggle && <button className="btn !py-1" onClick={toggle}>{open === name ? 'Hide' : 'Months'}</button>}</td></tr>
  }
  return <div className="overflow-x-auto"><table className="w-full whitespace-nowrap text-sm"><thead><tr className="text-left text-mut">{['Period', 'Trades', 'Lots', 'Wins / Losses / BE', 'Win rate', 'Net P&L', 'Profit factor', 'Max drawdown', 'Recovery', 'Running total', ''].map(h => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
    <tbody>{years.map(y => {
      const g = rows.filter(r => r.out.startsWith(y)), before = run; run += stats(g).total
      let m = before
      return <Fragment key={y}>{line(y, g, run, false, () => setOpen(open === y ? '' : y))}{open === y && MONTHS.map((name, i) => {
        const part = g.filter(r => +r.out.slice(5, 7) === i + 1)
        if (!part.length) return null
        m += stats(part).total
        return line(`${name} ${y}`, part, m, true)
      })}</Fragment>
    })}{line('All', rows, run)}</tbody></table></div>
}

export default function Performance() {
  const me = useMe(), over = useOver().data
  const perf = usePoll('/performance'), hist = usePoll('/history', 60000)
  const [src, setSrc] = useState('history'), [strat, setStrat] = useState('nexus'), [mode, setMode] = useState('live'), [setup, setSetup] = useState('')
  const [year, setYear] = useState(''), [month, setMonth] = useState(''), [week, setWeek] = useState(''), [from, setFrom] = useState(''), [to, setTo] = useState('')
  const [half, setHalf] = useState<boolean | null>(null), [m, setM] = useState<Money>(saved), [page, setPage] = useState(0), [err, setErr] = useState('')
  useEffect(() => { try { localStorage.setItem('perf_money', JSON.stringify(m)) } catch { /* private mode */ } }, [m])
  useEffect(() => { if (perf.data?.state !== 'running') return; const t = setInterval(perf.reload, 5000); return () => clearInterval(t) }, [perf.data?.state, perf.reload])
  useEffect(() => setPage(0), [src, strat, mode, setup, year, month, week, from, to])

  const h = perf.data?.history, history = src === 'history', money = !history || m.on
  const halfOn = half ?? (strat === 'v5' || !!perf.data?.tp1_half)
  const all: Row[] = useMemo(() => {
    if (!history) return realRows(hist.data, mode).filter(r => strat === 'all' || r.strategy === strat)
    const k = strat === 'v5' ? 'v5' : 'nexus'
    return h ? historyRows(h.trades[k], k, halfOn, m) : []
  }, [history, hist.data, mode, strat, h, halfOn, m])
  const inPeriod = all.filter(r => { const d = r.out.slice(0, 10); return (!year || d.startsWith(year)) && (!month || d.slice(5, 7) === month) && (!week || monday(d) === week) && (!from || d >= from) && (!to || d <= to) })
  const rows = setup ? inPeriod.filter(r => r.setup === setup) : inPeriod
  const s = stats(rows)
  const years = [...new Set(all.map(r => r.out.slice(0, 4)))].sort().reverse()
  const weeks = [...new Set(all.filter(r => (!year || r.out.startsWith(year)) && (!month || r.out.slice(5, 7) === month)).map(r => monday(r.out)))].sort().reverse()
  const start = rows[0]?.capBefore ?? m.capital
  const rebuild = async () => { setErr(''); try { await api('/performance/rebuild', 'POST', {}); perf.reload() } catch (e: Any) { setErr(e.message) } }
  const source = (v: string) => { setSrc(v); setStrat('nexus'); setSetup(''); setHalf(null) }
  const field = (label: string, k: 'capital' | 'lots' | 'qty' | 'cost' | 'factor' | 'maxLots') => <label className="text-sm text-mut">{label}<input type="number" min={0} step="any" className="inp mt-1 !w-32" value={m[k]} onChange={e => setM({ ...m, [k]: Math.max(0, +e.target.value || 0) })} /></label>
  const pages = Math.max(1, Math.ceil(rows.length / 100))

  return <><Head title="Performance" sub={history ? (h ? `Strategy signals replayed on NIFTY candles, ${h.from} to ${h.to} · ${h.labels[strat === 'v5' ? 'v5' : 'nexus']} · updated ${dt(h.built_at)}` : 'Strategy history since 2022') : 'Closed trades the bot really placed'}>
      <select className="inp !w-auto" aria-label="Source" value={src} onChange={e => source(e.target.value)}><option value="history">Strategy history (since 2022)</option><option value="real">Real bot trades</option></select>
      <select className="inp !w-auto" aria-label="Strategy" value={strat} onChange={e => { setStrat(e.target.value); setSetup(''); setHalf(null) }}>{!history && <option value="all">All strategies</option>}{Object.entries(STRAT).filter(([k]) => !history || k !== 'sixm').map(([k, v]: Any) => <option key={k} value={k}>{v}</option>)}</select>
      {!history && <select className="inp !w-auto" aria-label="Mode" value={mode} onChange={e => setMode(e.target.value)}><option value="live">live</option><option value="paper">paper</option></select>}
      {history && <button className="btn" disabled={!me.control || perf.data?.state === 'running'} onClick={rebuild}>{perf.data?.state === 'running' ? 'Updating…' : 'Update history'}</button>}
    </Head>
    <Err m={err || perf.err || hist.err || (perf.data?.state === 'error' ? 'The last history update failed. Try again.' : '')} />
    <Panel className="mb-6"><div className="flex flex-wrap items-end gap-3">
      <div className="flex flex-wrap gap-1">{['', ...years].map(y => <button key={y || 'all'} className={`btn !px-3 !py-1.5 ${year === y ? 'btn-blue' : ''}`} onClick={() => { setYear(y); setWeek('') }}>{y || 'All'}</button>)}</div>
      <select className="inp !w-auto" aria-label="Month" value={month} onChange={e => { setMonth(e.target.value); setWeek('') }}><option value="">Month</option>{MONTHS.map((n, i) => <option key={n} value={String(i + 1).padStart(2, '0')}>{n}</option>)}</select>
      <select className="inp !w-auto" aria-label="Week" value={week} onChange={e => setWeek(e.target.value)}><option value="">Week</option>{weeks.map(w => <option key={w} value={w}>Week of {w}</option>)}</select>
      <label className="text-sm text-mut">From <input type="date" className="inp !w-auto" value={from} onChange={e => setFrom(e.target.value)} /></label>
      <label className="text-sm text-mut">to <input type="date" className="inp !w-auto" value={to} onChange={e => setTo(e.target.value)} /></label>
      <button className="btn" onClick={() => { setYear(''); setMonth(''); setWeek(''); setFrom(''); setTo(''); setSetup('') }}>Reset</button>
    </div>
    {history && <div className="mt-4 border-t border-line pt-4"><div className="flex flex-wrap items-center gap-5 text-sm">
      <label className="flex items-center gap-2"><input type="checkbox" checked={halfOn} onChange={e => setHalf(e.target.checked)} />Book half at TP1</label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={m.on} onChange={e => setM({ ...m, on: e.target.checked })} />Show ₹ estimate</label>
      {h && strat !== 'v5' && <span className="text-mut">Points are after your {num(h.cost.nexus, 1)}-point cost per trade.</span>}
      {halfOn && <span className="text-mut">A trade that returns to entry after TP1 counts as a win, because half was already booked.</span>}</div>
      {m.on && <><div className="mt-3 flex flex-wrap items-end gap-3">{field('Start capital ₹', 'capital')}{field('Lots', 'lots')}{field('Qty per lot', 'qty')}{field('Extra charges per trade ₹', 'cost')}{field('₹ per point per qty', 'factor')}
        <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={m.compound} onChange={e => setM({ ...m, compound: e.target.checked })} />Double lots each time capital doubles</label>{m.compound && field('Max lots', 'maxLots')}</div>
        <p className="mt-2 text-sm text-amb">⚠ This is an estimate, not money earned. At 1, every Nifty point counts fully, like a futures trade. Your option spread earns much less per point.{strat === 'v5' && ' V5 points have no cost taken off, so enter your charges.'}</p>
        {all.some(r => r.capBefore !== null && r.capBefore <= 0) && <p className="mt-1 text-sm text-down">With these inputs the capital would have run out, so later figures are not realistic.</p>}</>}</div>}
    </Panel>

    <h2 className="mb-3 font-semibold">Performance by setup</h2>
    <SetupCards rows={inPeriod} money={money} core={history && strat !== 'v5'} sel={setup} onSel={setSetup} />

    <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
      <Stat label="Total trades" value={s.n} sub={`${s.w}W / ${s.l}L / ${s.be}BE`} />
      <Stat label={history && m.on ? 'Net P&L (estimate)' : history ? 'Net points' : 'Net P&L (before charges)'} value={show(s.total, money)} cls={tone(s.total)} />
      <Stat label="Profit factor" value={s.pf === null ? '—' : num(s.pf)} sub={s.rr === null ? '' : `Average win ${num(s.rr)}× average loss`} />
      <Stat label="Average per trade" value={show(s.avg, money)} cls={tone(s.avg)} />
      {history && m.on && <><Stat label="Capital at start" value={rs(start)} /><Stat label="Capital at end (estimate)" value={rs(start + s.total)} sub={start ? `${num(s.total / start * 100, 1)}% growth` : ''} /></>}
      <Stat label="Max drawdown" value={s.ddPct !== null ? num(s.ddPct, 1) + '%' : money ? rs(s.dd) : num(s.dd, 1) + ' pts'} sub={`Recovery: ${s.recovery}`} />
      <Stat label="Open right now" value={over?.open?.length ?? '—'} sub={(over?.open || []).map((c: Any) => `${c.side} ${leg(c.sell)}`).join(', ') || 'No open trade'} />
    </div>

    <Panel className="mb-6" title="Win / loss"><div className="flex flex-wrap items-center justify-center gap-10">
      <div role="img" aria-label={`Win rate ${num(s.win, 0)}%`} className="grid h-40 w-40 place-items-center rounded-full" style={{ background: `conic-gradient(#22b455 ${s.win}%, #f0525f ${s.win}% ${s.n ? (s.w + s.l) / s.n * 100 : 0}%, #1f2940 0)` }}>
        <div className="grid h-28 w-28 place-items-center rounded-full bg-panel text-center"><div><div className="text-3xl font-bold">{num(s.win, 0)}%</div><div className="text-xs text-mut">win rate</div></div></div></div>
      <div className="space-y-2 text-sm"><div><span className="text-up">●</span> Winning trades <b>{s.w}</b></div><div><span className="text-down">●</span> Losing trades <b>{s.l}</b></div><div><span className="text-mut">●</span> Break-even <b>{s.be}</b></div><div className="text-mut">Without break-even trades: <b className="text-white">{num(s.acc, 1)}%</b> won</div></div></div></Panel>

    <Panel className="mb-6" title="Year by year" right="Press Months for the 12-month breakdown">{rows.length ? <PeriodTable rows={rows} money={money} /> : <p className="py-8 text-center text-mut">No trades for this selection</p>}</Panel>

    <Panel title={`Trade journal (${rows.length})`} right={<button className="btn" onClick={() => csv('journal.csv', rows.map(({ value, capBefore, ...r }) => r))}>CSV</button>}>
      <Table rows={rows.slice().reverse().slice(page * 100, page * 100 + 100)} empty="No trades for this selection" cols={[{ h: 'Entry time', f: r => dt(r.in) }, { h: 'Exit time', f: r => dt(r.out) }, { h: 'Setup', f: r => setupName(r.setup) }, { h: 'Side', f: r => <Tag v={r.side === 1 ? 'BUY' : 'SELL'} /> },
        { h: 'Entry', num: true, f: r => num(r.entry) }, { h: 'Exit', num: true, f: r => num(r.exit) }, { h: 'Reason', f: r => r.reason }, { h: 'Points', num: true, f: r => <span className={tone(r.pts)}>{num(r.pts, 1)}</span> },
        ...(money ? [{ h: 'Lots', num: true, f: (r: Row) => r.lots ?? '—' }, { h: history ? '₹ (estimate)' : '₹', num: true, f: (r: Row) => <span className={tone(r.rs)}>{rs(r.rs)}</span> }] : [])]} />
      {pages > 1 && <div className="mt-3 flex items-center justify-end gap-3 text-sm"><button className="btn" disabled={!page} onClick={() => setPage(page - 1)}>Newer</button><span className="text-mut">Page {page + 1} of {pages}</span><button className="btn" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Older</button></div>}</Panel></>
}
