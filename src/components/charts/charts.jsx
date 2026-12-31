import { memo, useEffect, useId, useMemo, useRef, useState } from 'react';
import { cx } from '@/utils/format.js';
import { addDays, fmtDate, fmtDuration, fmtHour, fmtShort, fmtWeekday, fromISO, today } from '@/utils/date.js';

/** Rounds the axis top to a clean number and returns 3 or 4 ticks. */
const ticksFor = (max) => {
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find((s) => max / s <= 4) ?? Math.ceil(max / 4 / 100) * 100;
  const top = Math.max(step, Math.ceil(max / step) * step);
  return Array.from({ length: top / step + 1 }, (_, i) => i * step);
};

/** Every chart carries the same numbers as a table, for screen readers. */
const DataTable = ({ caption, head, rows }) => (
  <table className="sr-only">
    <caption>{caption}</caption>
    <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
    <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
  </table>
);

/* ---------- Columns ---------- */
/** data: [{ label, value, title }] */
export const BarChart = memo(function BarChart({ data, unit = 'visits', caption, height = 210 }) {
  const [hot, setHot] = useState(null);
  const ticks = ticksFor(Math.max(1, ...data.map((d) => d.value)));
  const top = ticks.at(-1);
  const every = Math.ceil(data.length / 7);
  return (
    <figure className="chart">
      <div className="bars" style={{ height }} onPointerLeave={() => setHot(null)} aria-hidden="true">
        <div className="bars-axis">{ticks.map((t) => <span key={t} style={{ bottom: `${(t / top) * 100}%` }}>{t}</span>)}</div>
        <div className="bars-plot">
          {ticks.map((t) => <i key={t} className="gridline" style={{ bottom: `${(t / top) * 100}%` }} />)}
          {data.map((d, i) => (
            <div key={d.label + i} className={cx('bar-slot', hot === i && 'is-hot', i === data.length - 1 && 'is-now')} onPointerEnter={() => setHot(i)} onPointerDown={() => setHot(i)}>
              <span className="bar" style={{ height: `${(d.value / top) * 100}%`, '--i': i }} />
              {(data.length - 1 - i) % every === 0 && <span className="bar-label">{d.label}</span>}
              {hot === i && <Tip edge={i < data.length * 0.2 ? 'start' : i > data.length * 0.8 ? 'end' : ''} value={`${d.value} ${unit}`} label={d.title ?? d.label} />}
            </div>
          ))}
        </div>
      </div>
      <DataTable caption={caption} head={['Day', unit]} rows={data.map((d) => [d.title ?? d.label, d.value])} />
    </figure>
  );
});
const Tip = ({ value, label, edge, style }) => (
  <span className={cx('tip', edge && `tip-${edge}`)} style={style}><b>{value}</b><small>{label}</small></span>
);

/* ---------- Line ---------- */
/** data: [{ date, value }] in time order */
export const LineChart = memo(function LineChart({ data, unit, caption, height = 300 }) {
  const id = useId();
  const box = useRef(null);
  const [hot, setHot] = useState(null);
  // Drawn at its real width, so labels stay the same size on every screen.
  const [W, setW] = useState(640);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, Math.round(e.contentRect.width))));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  const H = height;
  const pad = { l: 38, r: 16, t: 18, b: 28 };
  const { pts, path, area, ticks, y } = useMemo(() => {
    const vals = data.map((d) => d.value);
    const lo = Math.floor(Math.min(...vals) - 1);
    const hi = Math.ceil(Math.max(...vals) + 1);
    const step = Math.max(1, Math.ceil((hi - lo) / 4));
    const tk = [];
    for (let v = lo; v < hi + step; v += step) tk.push(v);
    const t0 = fromISO(data[0].date).getTime();
    const span = fromISO(data.at(-1).date).getTime() - t0 || 1;
    const yy = (v) => pad.t + (1 - (v - lo) / (tk.at(-1) - lo)) * (H - pad.t - pad.b);
    const p = data.map((d) => ({ ...d, x: pad.l + ((fromISO(d.date).getTime() - t0) / span) * (W - pad.l - pad.r), y: yy(d.value) }));
    const line = p.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('');
    return { pts: p, path: line, area: `${line}L${p.at(-1).x} ${H - pad.b}L${p[0].x} ${H - pad.b}Z`, ticks: tk, y: yy };
  }, [data, H, W]);
  const move = (e) => {
    const r = box.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    setHot(pts.reduce((b, p, i) => (Math.abs(p.x - x) < Math.abs(pts[b].x - x) ? i : b), 0));
  };
  const at = pts[hot ?? pts.length - 1];
  return (
    <figure className="chart line-chart">
      <div ref={box} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHot(null)} aria-hidden="true">
        <svg viewBox={`0 0 ${W} ${H}`} height={H}>
          <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--c1)" stopOpacity="0.18" /><stop offset="1" stopColor="var(--c1)" stopOpacity="0" /></linearGradient></defs>
          {ticks.map((t) => <g key={t}><line className="grid" x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} /><text className="tick" x={pad.l - 8} y={y(t) + 4} textAnchor="end">{t}</text></g>)}
          <g className="line-in"><path d={area} fill={`url(#${id})`} /><path d={path} className="line" /></g>
          {hot != null && <line className="cross" x1={at.x} x2={at.x} y1={pad.t} y2={H - pad.b} />}
          <circle cx={at.x} cy={at.y} r="5.5" className="dot" />
          <text className="tick" x={pad.l} y={H - 8}>{fmtShort(data[0].date)}</text>
          <text className="tick" x={W - pad.r} y={H - 8} textAnchor="end">{fmtShort(data.at(-1).date)}</text>
        </svg>
        {hot != null && <Tip value={`${at.value} ${unit}`} label={fmtDate(at.date)} style={{ left: `${Math.min(88, Math.max(12, (at.x / W) * 100))}%`, bottom: `${100 - (at.y / H) * 100 + 6}%` }} />}
      </div>
      <DataTable caption={caption} head={['Date', unit]} rows={data.map((d) => [fmtDate(d.date), d.value])} />
    </figure>
  );
});

/* ---------- Footfall clock ---------- */
const arc = (a0, a1, r0, r1) => {
  const p = (a, r) => `${(150 + r * Math.sin(a)).toFixed(2)} ${(150 - r * Math.cos(a)).toFixed(2)}`;
  return `M${p(a0, r0)}L${p(a0, r1)}A${r1} ${r1} 0 0 1 ${p(a1, r1)}L${p(a1, r0)}A${r0} ${r0} 0 0 0 ${p(a0, r0)}Z`;
};
/** 24 hours around a plate. Each spoke is how many people are on the floor at that hour. */
export const FootfallClock = memo(function FootfallClock({ hours, active, onHour, caption = 'Average people on the floor by hour', center }) {
  const [hover, setHover] = useState(null);
  const h = hover ?? active ?? null;
  const max = Math.max(1, ...hours);
  const paths = useMemo(() => hours.map((v, i) => {
    const s = (Math.PI * 2) / 24;
    return { d: arc(i * s + 0.022, (i + 1) * s - 0.022, 66, 70 + (v / max) * 60), hit: arc(i * s, (i + 1) * s, 56, 148) };
  }), [hours, max]);
  const pick = (i) => {
    setHover(onHour ? null : i);
    onHour?.(i);
  };
  return (
    <figure className="chart clock">
      <svg viewBox="0 0 300 300" aria-hidden="true" onPointerLeave={() => setHover(null)}>
        <circle cx="150" cy="150" r="130" className="clock-ring" />
        <circle cx="150" cy="150" r="66" className="clock-hub" />
        {paths.map((p, i) => <path key={i} d={p.d} className={cx('spoke', h === i && 'is-hot')} style={{ '--i': i }} />)}
        {[0, 6, 12, 18].map((t) => <text key={t} className="clock-t" x={150 + 141 * Math.sin((t / 12) * Math.PI)} y={154 - 141 * Math.cos((t / 12) * Math.PI)} textAnchor="middle">{t}</text>)}
        {paths.map((p, i) => <path key={i} d={p.hit} fill="transparent" onPointerEnter={(e) => e.pointerType === 'mouse' && pick(i)} onPointerDown={() => pick(i)} />)}
      </svg>
      <figcaption className="clock-mid">
        {h != null ? <><b>{Math.round(hours[h])}</b><small>{fmtHour(h)}</small></> : center}
      </figcaption>
      <DataTable caption={caption} head={['Hour', 'People']} rows={hours.map((v, i) => [fmtHour(i), v])} />
    </figure>
  );
});

/* ---------- Visit calendar ---------- */
const DAY_STEPS = [50, 80];
/** visits: Map(iso → minutes). Columns are weeks, rows are Monday to Sunday. */
export const VisitCalendar = memo(function VisitCalendar({ visits, weeks = 17, steps = DAY_STEPS, noun = 'training day' }) {
  const [hot, setHot] = useState(null);
  const cells = useMemo(() => {
    const T = today();
    const dow = (fromISO(T).getDay() + 6) % 7;
    const first = addDays(T, -dow - (weeks - 1) * 7);
    return Array.from({ length: weeks * 7 }, (_, i) => {
      const date = addDays(first, i);
      const min = visits.get(date) ?? 0;
      return { date, min, future: date > T, level: !min ? 0 : min < steps[0] ? 1 : min < steps[1] ? 2 : 3 };
    });
  }, [visits, weeks, steps]);
  const seen = cells.find((c) => c.date === hot);
  const total = cells.filter((c) => c.min).length;
  return (
    <figure className="chart">
      <div className="cal" style={{ '--weeks': weeks }} role="img" aria-label={`${total} ${noun}s in the last ${weeks} weeks`} onPointerLeave={() => setHot(null)}>
        {cells.map((c) => <span key={c.date} className={cx(`cal-${c.level}`, c.future && 'is-future', hot === c.date && 'is-hot')} onPointerEnter={() => setHot(c.date)} onPointerDown={() => setHot(c.date)} />)}
      </div>
      <figcaption className="cal-foot small muted">
        <span>{seen ? `${fmtWeekday(seen.date)}, ${fmtShort(seen.date)}: ${seen.min ? fmtDuration(seen.min) : 'no visit'}` : `${total} ${noun}s in ${weeks} weeks`}</span>
        <span className="cal-key" aria-hidden="true">Shorter <i className="cal-1" /><i className="cal-2" /><i className="cal-3" /> Longer</span>
      </figcaption>
    </figure>
  );
});
