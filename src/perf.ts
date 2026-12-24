import { Any, num, rs, tone } from './lib'

export const SETUP: Any = { OB: 'Order Block (OB)', FVG: 'Fair Value Gap (FVG)', CHoCH: 'CHoCH Reversal', IDM: 'IDM Pullback', 'CHoCH+IDM': 'CHoCH + IDM', V5: 'Direction V5', '6M': 'Six-Monthly' }
export const setupName = (k: string) => SETUP[k] || k
export const CORE = ['OB', 'FVG', 'CHoCH', 'IDM']
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export type Row = { strategy: string; setup: string; side: number; in: string; out: string; entry: number | null; exit: number | null; reason: string
  pts: number | null; rs: number | null; value: number; res: 'W' | 'L' | 'BE'; lots: number | null; capBefore: number | null }
export type Money = { on: boolean; capital: number; lots: number; qty: number; cost: number; factor: number; compound: boolean; maxLots: number }

export const MONEY: Money = { on: false, capital: 100000, lots: 2, qty: 65, cost: 0, factor: 1, compound: false, maxLots: 16 }
export const keysOf = (rows: Row[], core: boolean) => [...new Set([...(core ? CORE : []), ...rows.map(r => r.setup)])]

/** Strategy history. Points are what the engine reports; rupees exist only as an estimate built from the inputs. */
export function historyRows(list: Any[], strategy: string, half: boolean, m: Money): Row[] {
  let cap = m.capital
  return [...list].sort((a, b) => String(a.out).localeCompare(String(b.out))).map(t => {
    const booked = half && t.tp1 !== null && t.tp1 !== undefined
    const pts = booked ? (t.pts + t.tp1) / 2 : t.pts
    let money: number | null = null, lots: number | null = null, capBefore: number | null = null
    if (m.on) {
      const doubles = m.compound && cap > 0 && m.capital > 0 ? Math.max(0, Math.floor(Math.log2(cap / m.capital))) : 0
      lots = m.compound ? Math.min(m.lots * 2 ** doubles, Math.max(m.lots, m.maxLots)) : m.lots
      capBefore = cap
      money = pts * m.factor * m.qty * lots - m.cost    // same net points as on screen, so rupees and points cannot disagree in sign
      cap += money
    }
    const value = money ?? pts
    const res = t.reason === 'BE' && !booked ? 'BE' : value > 0 ? 'W' : value < 0 ? 'L' : 'BE'
    return { strategy, setup: t.trig, side: t.d, in: t.in, out: t.out, entry: t.entry, exit: t.exit, reason: t.reason, pts, rs: money, value, res, lots, capBefore }
  })
}

/** Closed trades the bots really placed (paper or live), with their real rupee result before charges. */
export function realRows(combos: Any[], mode: string): Row[] {
  return (combos || []).filter(c => c.status === 'CLOSED' && c.mode === mode && c.total !== null)
    .sort((a, b) => String(a.closed_at).localeCompare(String(b.closed_at)))
    .map(c => ({ strategy: c.strategy || 'nexus', setup: c.trigger || '—', side: c.direction, in: c.opened_at, out: c.closed_at, entry: c.nifty_entry ?? null, exit: null,
      reason: c.exit_reason, pts: null, rs: c.total, value: c.total, res: c.total > 0 ? 'W' : c.total < 0 ? 'L' : 'BE', lots: c.lots ?? null, capBefore: null }))
}

export function stats(rows: Row[]) {
  let w = 0, l = 0, be = 0, gain = 0, loss = 0, total = 0, pts = 0
  const base = rows[0]?.capBefore ?? 0
  let peak = 0, peakAt = 0, dd = 0, ddPct: number | null = null, from = -1, fromPeak = 0, back = -1
  rows.forEach((r, i) => {
    if (r.res === 'W') w++; else if (r.res === 'L') l++; else be++
    if (r.value > 0) gain += r.value; else loss -= r.value
    total += r.value; pts += r.pts || 0
    if (total >= peak) { peak = total; peakAt = i }
    else if (peak - total > dd) { dd = peak - total; from = peakAt; fromPeak = peak; back = -1; ddPct = base + peak > 0 && r.capBefore !== null ? dd / (base + peak) * 100 : null }
    if (from >= 0 && back < 0 && i > from && total >= fromPeak && dd > 0) back = i
  })
  let recovery = '—', recoveryTrades = 0
  if (from >= 0) {
    const end = back >= 0 ? back : rows.length - 1
    const days = Math.round((Date.parse(rows[end].out) - Date.parse(rows[from].out)) / 86400000)
    recovery = back >= 0 ? `${days} days` : `Ongoing (${days}d)`; recoveryTrades = end - from
  }
  const n = rows.length, avgW = w ? gain / w : 0, avgL = l ? loss / l : 0
  return { n, w, l, be, total, pts, acc: w + l ? w / (w + l) * 100 : 0, win: n ? w / n * 100 : 0, pf: loss ? gain / loss : null, avg: n ? total / n : 0, rr: avgL ? avgW / avgL : null, dd, ddPct, recovery, recoveryTrades }
}

/** A value in the unit on screen: rupees or Nifty points. */
export const show = (v: number, money: boolean) => money ? (v > 0 ? '+' : '') + rs(v) : (v > 0 ? '+' : '') + num(v, 1) + ' pts'
export { num, rs, tone }
