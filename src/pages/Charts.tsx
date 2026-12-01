import { useEffect, useRef } from 'react'
import { createChart, IChartApi, ISeriesApi, LineStyle, Time } from 'lightweight-charts'
import { Any, tm, usePoll } from '../lib'
import { Err, Head, Panel } from '../ui'
// show IST clock times whatever the viewer's time zone is
const sec = (t: string) => (Date.parse(String(t).slice(0, 19) + 'Z') / 1000) as Time
export default function Charts() {
  const { data, err } = usePoll('/chart', 10000), box = useRef<HTMLDivElement>(null)
  const ch = useRef<{ c: IChartApi; s: ISeriesApi<'Candlestick'>; lines: Any[]; fit: boolean } | null>(null)
  useEffect(() => {
    const c = createChart(box.current!, { autoSize: true, layout: { background: { color: '#111726' }, textColor: '#8a97b0' }, grid: { vertLines: { color: '#182136' }, horzLines: { color: '#182136' } }, timeScale: { timeVisible: true, secondsVisible: false } })
    ch.current = { c, s: c.addCandlestickSeries({ upColor: '#22b455', downColor: '#f0525f', borderVisible: false, wickUpColor: '#22b455', wickDownColor: '#f0525f' }), lines: [], fit: false }
    return () => { c.remove(); ch.current = null }
  }, [])
  useEffect(() => {
    const k = ch.current; if (!k || !data?.bars?.length) return
    const seen = new Map<Any, Any>(data.bars.map((b: Any) => [sec(b.t), { time: sec(b.t), open: b.o, high: b.h, low: b.l, close: b.c }]))
    k.s.setData([...seen.values()].sort((a, b) => a.time - b.time))
    k.s.setMarkers(data.events.filter((e: Any) => ['ENTRY', 'EXIT', 'TP1'].includes(e.kind) && seen.has(sec(e.time))).sort((a: Any, b: Any) => (sec(a.time) as number) - (sec(b.time) as number)).map((e: Any) => e.kind === 'ENTRY'
      ? { time: sec(e.time), position: e.direction === 1 ? 'belowBar' : 'aboveBar', shape: e.direction === 1 ? 'arrowUp' : 'arrowDown', color: e.direction === 1 ? '#22b455' : '#f0525f', text: `${e.direction === 1 ? 'BUY' : 'SELL'} ${e.trigger || ''}` }
      : { time: sec(e.time), position: 'aboveBar', shape: 'circle', color: e.kind === 'TP1' ? '#f5a524' : '#8a97b0', text: e.kind === 'TP1' ? 'TP1' : `Exit ${e.reason || ''}` }))
    k.lines.forEach(l => k.s.removePriceLine(l)); k.lines = []
    const p = data.position
    if (p?.dir) for (const [t, v, color] of [['Entry', p.entry, '#3b82f6'], ['SL', p.sl, '#f0525f'], ['TP1', p.tp1, '#f5a524'], ['Target', p.target, '#22b455']] as Any) if (v) k.lines.push(k.s.createPriceLine({ price: v, color, title: t, lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: true }))
    if (!k.fit) { k.c.timeScale().setVisibleLogicalRange({ from: seen.size - 120, to: seen.size + 5 }); k.fit = true }
  }, [data])
  return <><Head title="Charts" sub={data?.bars?.length ? `NIFTY ${data.tf}m · updated ${tm(data.updated_at)}` : 'The chart appears after the bot finishes warm-up'} /><Err m={err} /><Panel><div ref={box} className="h-[65vh]" /></Panel></>
}
