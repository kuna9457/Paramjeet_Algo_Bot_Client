import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { num, rs, tone, usePoll } from './lib'
import { Panel, Table } from './ui'
import { MONEY, historyRows, keysOf, realRows, setupName, show, stats } from './perf'

/** Small block for the Dashboard: which setup is making money. */
export default function SetupSummary() {
  const perf = usePoll('/performance'), hist = usePoll('/history', 60000)
  const h = perf.data?.history
  const real = useMemo(() => realRows(hist.data, 'live'), [hist.data])
  const past = useMemo(() => h ? [...historyRows(h.trades.nexus, 'nexus', perf.data.tp1_half, MONEY), ...historyRows(h.trades.v5, 'v5', true, MONEY)] : [], [h, perf.data?.tp1_half])
  const rows = keysOf([...real, ...past], true).map(k => ({ k, a: stats(real.filter(r => r.setup === k)), b: stats(past.filter(r => r.setup === k)) }))
  return <Panel className="mb-6" title="Which setup is making money" right={<Link className="text-acc" to="/performance">Full report →</Link>}>
    <Table rows={rows} cols={[{ h: 'Setup', f: r => setupName(r.k) }, { h: 'Live trades', num: true, f: r => r.a.n }, { h: 'Live P&L', num: true, f: r => <span className={tone(r.a.total)}>{r.a.n ? rs(r.a.total) : '—'}</span> },
      { h: `History trades${h ? ` (since ${h.from.slice(0, 4)})` : ''}`, num: true, f: r => r.b.n }, { h: 'History win rate', num: true, f: r => r.b.n ? num(r.b.acc, 1) + '%' : '—' }, { h: 'History points', num: true, f: r => <span className={tone(r.b.total)}>{r.b.n ? show(r.b.total, false) : '—'}</span> }]} />
    {perf.data && !h && <p className="text-sm text-mut">Strategy history is not built yet. Open the full report and press “Update history”.</p>}</Panel>
}
