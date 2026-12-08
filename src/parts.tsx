import { Any, num, rs, tone, dt } from './lib'
import { Col, Table, Tag } from './ui'
export const leg = (l: Any) => l?.strike ? `${l.strike} ${l.type}` : ''
export const legTxt = (d: Any) => d?.symbol ? `${d.symbol} ×${d.qty ?? 0} @ ${num(d.entry)}` + (d.exit_qty ? ` → ${d.exit_qty} @ ${num(d.exit)}` : '') : '—'
export const total = (c: Any) => c.pnl ? Object.values(c.pnl).reduce((a: number, b: Any) => a + (b || 0), 0) : null
export const STRAT: Any = { nexus: 'Nexus', v5: 'Direction V5', sixm: 'Six-Monthly' }
export const tradeCols: Col[] = [
  { h: 'Opened', f: c => dt(c.opened_at) }, { h: 'Strategy', f: c => STRAT[c.strategy || 'nexus'] }, { h: 'Closed', f: c => dt(c.closed_at) }, { h: 'Mode', f: c => <Tag v={c.mode} /> }, { h: 'Side', f: c => <Tag v={c.side} /> }, { h: 'Trigger', f: c => c.trigger },
  { h: 'Status', f: c => <Tag v={c.status} /> }, { h: 'SELL leg', f: c => leg(c.sell) }, { h: 'BUY leg', f: c => leg(c.buy) }, { h: 'Expiry', f: c => c.expiry }, { h: 'Nifty', num: true, f: c => num(c.nifty_entry) },
  { h: 'SL', num: true, f: c => num(c.sl) }, { h: 'Target', num: true, f: c => num(c.target) }, { h: 'Exit', f: c => c.exit_reason }, { h: 'P&L', num: true, f: c => { const t: Any = total(c); return <span className={tone(t)}>{rs(t)}</span> } }]
export const LegTable = ({ rows }: { rows: Any[] }) => <Table rows={rows} cols={[{ h: 'Broker', f: r => r.broker }, { h: 'Status', f: r => <Tag v={r.status} /> }, { h: 'SELL', f: r => r['SELL symbol'] }, { h: 'Qty', num: true, f: r => r['SELL qty'] }, { h: 'Entry', num: true, f: r => num(r['SELL entry']) }, { h: 'Exit', num: true, f: r => num(r['SELL exit']) }, { h: 'BUY', f: r => r['BUY symbol'] }, { h: 'Qty ', num: true, f: r => r['BUY qty'] }, { h: 'Entry ', num: true, f: r => num(r['BUY entry']) }, { h: 'Exit ', num: true, f: r => num(r['BUY exit']) }, { h: 'P&L', num: true, f: r => rs(r['P&L ₹']) }, { h: 'Note', f: r => r.note }]} />
export const OpenTable = ({ d }: { d: Any }) => {
  const rows = (d?.open || []).flatMap((c: Any) => Object.entries(c.legs || {}).map(([b, l]: Any) => ({ c, b, l, m: d.bot.running ? d.bot.mtm?.[c.id]?.[b] : null })))
  return <Table rows={rows} empty="No open positions" cols={[{ h: 'Side', f: r => <Tag v={r.c.side} /> }, { h: 'Live P&L', num: true, f: r => <span className={tone(r.m)}>{rs(r.m)}</span> }, { h: 'Broker', f: r => r.b }, { h: 'Status', f: r => <Tag v={r.l.status} /> }, { h: 'SELL', f: r => legTxt(r.l.sell) }, { h: 'BUY', f: r => legTxt(r.l.buy) }, { h: 'Expiry', f: r => r.c.expiry }, { h: 'SL', num: true, f: r => num(r.c.sl) }, { h: 'Target', num: true, f: r => num(r.c.target) }]} />
}
