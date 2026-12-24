import { lazy, Suspense, useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { Activity, BarChart3, FlaskConical, History as HistoryIcon, Layers, LayoutDashboard, LogOut, Menu, Plug, ScrollText, Search, Settings as Cog, TrendingUp, Wallet } from 'lucide-react'
import { Any, ago, api, Me, num, Over, useAges, usePoll } from './lib'
import { Err } from './ui'
import Dashboard from './pages/Dashboard'
import { BrokerPage, Logs, Positions, Scanner, Signals } from './pages/Simple'
const Charts = lazy(() => import('./pages/Charts'))
const History = lazy(() => import('./pages/History'))
const Backtest = lazy(() => import('./pages/Backtest'))
const Settings = lazy(() => import('./pages/Settings'))
const Strategies = lazy(() => import('./pages/Strategies'))
const Performance = lazy(() => import('./pages/Performance'))
const NAV: Any[] = [['/', 'Dashboard', LayoutDashboard], ['/strategies', 'Strategies', Layers], ['/performance', 'Performance', TrendingUp], ['/signals', 'Signals', Activity], ['/scanner', 'Option Scanner', Search], ['/charts', 'Charts', BarChart3], ['/positions', 'Positions & Orders', Wallet], ['/history', 'Trade History', HistoryIcon], ['/backtest', 'Backtest', FlaskConical], ['/broker', 'Broker', Plug], ['/settings', 'Settings', Cog], ['/logs', 'Logs', ScrollText]]
const Logo = () => <img src="/icon.svg" alt="" className="h-10 w-10" />

function Login({ onIn }: { onIn: () => void }) {
  const [pw, setPw] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const go = async (e: Any) => { e.preventDefault(); setBusy(true); setErr(''); try { await api('/login', 'POST', { password: pw }); onIn() } catch (x: Any) { setErr(x.message) } finally { setBusy(false) } }
  return <div className="grid min-h-screen place-items-center p-4"><form onSubmit={go} className="w-full max-w-sm rounded-xl border border-line bg-panel p-8">
    <div className="mb-6 flex items-center gap-3"><Logo /><div><div className="text-lg font-bold">WelthWest Algo</div><div className="text-sm text-mut">Nexus SMC · NIFTY</div></div></div>
    <Err m={err} /><label className="text-sm">Password<input type="password" autoFocus autoComplete="current-password" className="inp mt-1" value={pw} onChange={e => setPw(e.target.value)} /></label>
    <button className="btn btn-blue mt-5 w-full" disabled={busy || !pw}>{busy ? 'Logging in…' : 'Log in'}</button></form></div>
}
function TopBar({ d, err, me }: Any) {
  const b = d?.bot || {}, a = useAges()
  const I = ({ k, v, c = '' }: Any) => <span className="whitespace-nowrap text-mut">{k}: <b className={c || 'text-white'}>{v}</b></span>
  const stale = b.running && d?.market_open && (b.age ?? 99) > 20
  return <div className="flex min-h-10 flex-wrap items-center gap-x-6 gap-y-1 border-b border-line px-5 py-2 text-sm">
    <span className="flex items-center gap-2"><i className={`h-2.5 w-2.5 rounded-full ${err ? 'bg-down' : 'bg-up'}`} />{err ? 'OFFLINE' : 'CONNECTED'}</span>
    {d && <><I k="Market" v={d.market_open ? 'OPEN' : 'CLOSED'} c={d.market_open ? 'text-up' : 'text-mut'} />
      <I k="Mode" v={(b.running ? b.mode : '—')?.toUpperCase()} c={b.running && b.mode === 'live' ? 'text-down' : 'text-amb'} />
      <I k="Data" v={d.data_source} /><I k="NIFTY" v={b.ltp ? num(b.ltp) : '—'} />
      {b.running && <span className="flex items-center gap-2 whitespace-nowrap text-mut"><i className={`h-2.5 w-2.5 rounded-full ${a.ok ? 'animate-pulse bg-up' : a.live ? 'bg-down' : 'bg-mut'}`} />Last tick: <b className={a.ok ? 'text-up' : a.live ? 'text-down' : 'text-white'}>{ago(a.tick)}</b></span>}<I k="Bot" v={b.state} c={b.running ? 'text-up' : 'text-down'} />
      {Object.entries(d.brokers).filter(([, x]: Any) => x.enabled).map(([n, x]: Any) => <I key={n} k={n} v={x.text} c={x.ok ? 'text-up' : 'text-down'} />)}
      {d.storage === 'mongo-offline' && <span className="text-amb">⚠ MongoDB offline</span>}{stale && <span className="text-down">⚠ bot status is {Math.round(b.age)}s old</span>}
      {b.kill && <b className="text-down">⛔ KILL SWITCH ON</b>}</>}
    {me.demo && <b className="text-amb">DEMO DATA</b>}{!me.control && <span className="text-mut">{me.role === 'viewer' ? 'View only' : 'Controls off here'}</span>}
  </div>
}
function Shell({ me, onOut }: Any) {
  const over = usePoll('/overview', 5000), [menu, setMenu] = useState(false)
  return <Me.Provider value={me}><Over.Provider value={over}><div className="flex min-h-screen">
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-panel transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${menu ? '' : '-translate-x-full'}`}>
      <div className="flex items-center gap-3 border-b border-line p-4"><Logo /><div><div className="font-bold">WelthWest Algo</div><div className="text-sm text-mut">Nexus SMC · {over.data?.version || ''}</div></div></div>
      <nav className="flex-1 overflow-y-auto p-2">{NAV.map(([to, t, I]) => <NavLink key={to} to={to} end onClick={() => setMenu(false)} className={({ isActive }) => `mb-1 flex items-center gap-3 rounded-lg px-4 py-2.5 ${isActive ? 'bg-sel text-white' : 'text-mut hover:text-white'}`}><I size={18} />{t}</NavLink>)}</nav>
      <button className="flex cursor-pointer items-center gap-3 border-t border-line px-6 py-4 text-mut hover:text-white" onClick={async () => { await api('/logout', 'POST').catch(() => {}); onOut() }}><LogOut size={18} />Logout</button>
    </aside>
    {menu && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setMenu(false)} />}
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="flex items-start bg-bg lg:sticky lg:top-0 lg:z-20"><button aria-label="Menu" className="p-3 lg:hidden" onClick={() => setMenu(true)}><Menu size={20} /></button><div className="min-w-0 flex-1"><TopBar d={over.data} err={over.err} me={me} /></div></div>
      <main className="flex-1 p-4 sm:p-7"><Suspense fallback={<p className="text-mut">Loading…</p>}><Routes>
        <Route path="/" element={<Dashboard />} /><Route path="/strategies" element={<Strategies />} /><Route path="/performance" element={<Performance />} /><Route path="/signals" element={<Signals />} /><Route path="/scanner" element={<Scanner />} /><Route path="/charts" element={<Charts />} /><Route path="/positions" element={<Positions />} /><Route path="/history" element={<History />} /><Route path="/backtest" element={<Backtest />} /><Route path="/broker" element={<BrokerPage />} /><Route path="/settings" element={<Settings />} /><Route path="/logs" element={<Logs />} /><Route path="*" element={<Navigate to="/" />} />
      </Routes></Suspense></main>
      <footer className="border-t border-line p-4 text-center text-sm text-mut">© 2026 <b className="text-white">WelthWest</b> · WelthWest Algo. Trading involves risk.</footer>
    </div></div></Over.Provider></Me.Provider>
}
export default function App() {
  const [me, setMe] = useState<Any>(undefined), [err, setErr] = useState('')
  const load = () => api('/me').then(x => { setMe(x); setErr('') }).catch(e => e.code === 401 ? setMe(null) : setErr(e.message))
  useEffect(() => { load(); const f = () => setMe(null); window.addEventListener('logged-out', f); return () => window.removeEventListener('logged-out', f) }, [])
  if (err && !me) return <div className="p-8"><Err m={err} /><button className="btn" onClick={load}>Try again</button></div>
  if (me === undefined) return null
  return me ? <Shell me={me} onOut={() => setMe(null)} /> : <Login onIn={load} />
}
