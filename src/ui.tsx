import { ReactNode, useState } from 'react'
import { Any } from './lib'
export const Panel = ({ title, right, children, className = '' }: { title?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) =>
  <section className={`rounded-xl border border-line bg-panel min-w-0 ${className}`}>
    {title && <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3"><h2 className="font-semibold">{title}</h2><div className="text-sm text-mut">{right}</div></header>}
    <div className="p-4">{children}</div>
  </section>
export const Stat = ({ label, value, sub, cls = '' }: { label: string; value: ReactNode; sub?: ReactNode; cls?: string }) =>
  <div className="rounded-xl border border-line bg-panel px-5 py-4 min-w-0"><div className="text-sm text-mut">{label}</div>
    <div className={`mt-1 truncate font-mono text-xl font-bold ${cls}`}>{value}</div><div className="mt-1 text-sm text-mut">{sub}&nbsp;</div></div>
const TONE: Any = { OPEN: 'bg-blue-950 text-blue-300', TRADED: 'bg-green-950 text-green-300', CLOSED: 'bg-slate-800 text-slate-300', FAILED: 'bg-red-950 text-red-300', CLOSE_FAILED: 'bg-red-950 text-red-300', CHECK_BROKER: 'bg-red-950 text-red-300', SKIPPED: 'bg-amber-950 text-amber-300', BUY: 'bg-green-950 text-green-300', SELL: 'bg-red-950 text-red-300', Manual: 'bg-amber-950 text-amber-300', Bot: 'bg-blue-950 text-blue-300', live: 'bg-red-950 text-red-300', paper: 'bg-amber-950 text-amber-300' }
export const Tag = ({ v }: { v: Any }) => v ? <span className={`rounded px-2 py-0.5 text-xs font-semibold ${TONE[v] || 'bg-slate-800 text-slate-300'}`}>{v}</span> : null
export type Col = { h: string; f: (r: Any) => ReactNode; num?: boolean }
export function Table({ cols, rows, empty = 'Nothing here yet', onRow, detail }: { cols: Col[]; rows: Any[]; empty?: string; onRow?: (r: Any) => void; detail?: (r: Any) => ReactNode }) {
  const [open, setOpen] = useState<number | null>(null)
  if (!rows?.length) return <p className="py-8 text-center text-mut">{empty}</p>
  return <div className="overflow-x-auto"><table className="w-full whitespace-nowrap text-sm"><thead><tr className="text-left text-mut">{cols.map(c => <th key={c.h} className={`px-3 py-2 font-medium ${c.num ? 'text-right' : ''}`}>{c.h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => [<tr key={i} onClick={() => { if (detail) setOpen(open === i ? null : i); onRow?.(r) }} className={`border-t border-line ${detail ? 'cursor-pointer hover:bg-[#161e31]' : ''}`}>{cols.map(c => <td key={c.h} className={`px-3 py-2 ${c.num ? 'text-right font-mono' : ''}`}>{c.f(r)}</td>)}</tr>,
      detail && open === i ? <tr key={i + 'd'}><td colSpan={cols.length} className="bg-[#0c111d] px-4 py-3 whitespace-normal">{detail(r)}</td></tr> : null])}</tbody></table></div>
}
export function Confirm({ title, text, word, red, onYes, onClose }: { title: string; text: ReactNode; word?: string; red?: boolean; onYes: () => Promise<Any>; onClose: () => void }) {
  const [v, setV] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const go = async () => { setBusy(true); setErr(''); try { await onYes(); onClose() } catch (e: Any) { setErr(e.message) } finally { setBusy(false) } }
  return <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onKeyDown={e => e.key === 'Escape' && onClose()}>
    <div className="w-full max-w-md rounded-xl border border-line bg-panel p-6"><h3 className="text-lg font-bold">{title}</h3><div className="mt-2 text-sm text-mut">{text}</div>
      {word && <label className="mt-4 block text-sm">Type <b>{word}</b> to confirm<input autoFocus className="inp mt-1" value={v} onChange={e => setV(e.target.value)} /></label>}
      {err && <p className="mt-3 text-sm text-down">{err}</p>}
      <div className="mt-5 flex justify-end gap-3"><button className="btn" onClick={onClose}>Cancel</button><button className={`btn ${red ? 'btn-red' : 'btn-blue'}`} disabled={busy || (!!word && v !== word)} onClick={go}>{busy ? 'Working…' : 'Confirm'}</button></div></div></div>
}
export const Head = ({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) =>
  <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">{title}</h1><p className="text-sm text-mut">{sub}</p></div><div className="flex flex-wrap gap-3">{children}</div></div>
export const Err = ({ m }: { m?: string }) => m ? <p role="alert" className="mb-4 rounded-lg border border-red-900 bg-red-950/50 px-4 py-2 text-sm text-red-300">{m}</p> : null
export const Ok = ({ m }: { m?: string }) => m ? <p role="status" className="mb-4 rounded-lg border border-green-900 bg-green-950/50 px-4 py-2 text-sm text-green-300">{m}</p> : null
