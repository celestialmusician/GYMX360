import { useEffect, useState } from 'react';
import { ChevronDown, Download, FileChartColumn } from 'lucide-react';
import { BarChart } from '@/components/charts/charts.jsx';
import { Visits } from '@/components/app/Visits.jsx';
import { Button, Card, Empty, Input, Load, PageHeader, Person, SearchInput, Segmented, Select, Stat, Table } from '@/components/common/ui.jsx';
import { useApi } from '@/hooks/useApi.js';
import { attendance, plans } from '@/services/index.js';
import { downloadCSV } from '@/utils/csv.js';
import { addDays, daysBetween, fmtDate, fmtDuration, fmtShort, fmtWeekday, today } from '@/utils/date.js';
import { plural } from '@/utils/format.js';

const RANGES = [['0', 'Today'], ['6', 'Last 7 days'], ['29', 'Last 30 days'], ['89', 'Last 90 days'], ['custom', 'Custom dates']];

function Day({ group, role }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="day-row" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary><ChevronDown size={18} aria-hidden /><b>{fmtDate(group.date)}</b><span className="muted">{fmtWeekday(group.date)}</span><span className="day-n num">{plural(group.records.length, 'visit')}</span><span className="day-n muted num">{fmtDuration(group.avgMinutes)} average</span></summary>
      {/* Rows are drawn only when a day is opened, so long ranges stay quick. */}
      {open && (
        <Table
          caption={`Visits on ${fmtDate(group.date)}`} rows={group.records}
          columns={[
            { key: 'n', label: 'Name', main: true, render: (r) => <Person name={r.person.name} src={r.person.photo} sub={r.person.memberId ?? r.person.trainerId} size={34} /> },
            { key: 'p', label: role === 'member' ? 'Plan' : 'Role', render: (r) => r.person.plan?.name ?? r.person.designation ?? '—' },
            { key: 'm', label: 'Mobile', render: (r) => r.person.mobile },
            { key: 'v', label: 'In and out', render: (r) => <Visits visits={r.visits} live={r.inside} /> },
            { key: 't', label: 'Time inside', render: (r) => fmtDuration(r.minutes) },
          ]}
        />
      )}
    </details>
  );
}

export default function Reports() {
  const [range, setRange] = useState('6');
  const [from, setFrom] = useState(addDays(today(), -6));
  const [to, setTo] = useState(today());
  const [role, setRole] = useState('member');
  const [planId, setPlan] = useState('');
  const [q, setQ] = useState('');
  const [slowQ, setSlowQ] = useState('');
  const [shown, setShown] = useState(14);
  useEffect(() => {
    const t = setTimeout(() => setSlowQ(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);
  const { data: planList } = useApi(plans.list);
  const bad = from > to;
  const state = useApi(async () => (bad ? [] : attendance.report({ from, to, role, planId: role === 'member' ? planId : '', q: slowQ })), [from, to, role, planId, slowQ]);
  const pick = (v) => {
    setRange(v);
    setShown(14);
    if (v !== 'custom') {
      setFrom(addDays(today(), -Number(v)));
      setTo(today());
    }
  };
  const save = () => downloadCSV(`attendance-${role}s-${from}-to-${to}.csv`, ['Date', 'ID', 'Name', 'Mobile', role === 'member' ? 'Plan' : 'Role', 'In', 'Out', 'Minutes that day'],
    state.data.flatMap((g) => g.records.flatMap((r) => r.visits.map((v) => [g.date, r.person.memberId ?? r.person.trainerId, r.person.name, r.person.mobile, r.person.plan?.name ?? r.person.designation, v.in, v.out ?? '', r.minutes]))));
  return (
    <div className="stack">
      <PageHeader title="Reports" text="Attendance for any dates, ready to export."><Button icon={Download} onClick={save} disabled={!state.data?.length}>Export to Excel (CSV)</Button></PageHeader>
      <div className="toolbar">
        <Select label="Dates" options={RANGES} value={range} onChange={(e) => pick(e.target.value)} />
        {range === 'custom' && <><Input label="From" type="date" value={from} max={today()} error={bad ? 'Must be before the end date.' : ''} onChange={(e) => e.target.value && setFrom(e.target.value)} /><Input label="To" type="date" value={to} max={today()} onChange={(e) => e.target.value && setTo(e.target.value)} /></>}
        {role === 'member' && <Select label="Plan" options={[['', 'All plans'], ...(planList ?? []).map((p) => [p.id, p.name])]} value={planId} onChange={(e) => setPlan(e.target.value)} />}
        <Segmented label="Who" value={role} onChange={setRole} options={[['member', 'Members'], ['trainer', 'Trainers']]} />
        <SearchInput value={q} onChange={setQ} placeholder="Name, ID or phone" />
      </div>
      <Load state={state}>
        {(groups) => {
          if (!groups.length) return <Card><Empty icon={FileChartColumn} title="Nothing in this range" text="Widen the dates or clear the filters." /></Card>;
          const all = groups.flatMap((g) => g.records);
          const busiest = groups.reduce((a, b) => (b.records.length > a.records.length ? b : a));
          const byDate = new Map(groups.map((g) => [g.date, g.records.length]));
          const n = Math.min(daysBetween(from, to) + 1, 90);
          const bars = Array.from({ length: n }, (_, i) => addDays(to, i - n + 1)).map((d) => ({ label: fmtShort(d), title: `${fmtWeekday(d)}, ${fmtShort(d)}`, value: byDate.get(d) ?? 0 }));
          return (
            <div className="stack">
              <div className="stats"><Stat label="Visits" value={all.length} /><Stat label="People" value={new Set(all.map((r) => r.personId)).size} /><Stat label="Average time inside" value={fmtDuration(all.reduce((s, r) => s + r.minutes, 0) / all.length)} /><Stat label="Busiest day" value={fmtShort(busiest.date)} note={plural(busiest.records.length, 'visit')} /></div>
              {n > 1 && <Card title={n === 90 && daysBetween(from, to) >= 90 ? 'Visits per day, latest 90 days' : 'Visits per day'}><BarChart key={`${from}${to}${role}`} data={bars} caption="Visits per day" /></Card>}
              <Card flush title="Day by day">{groups.slice(0, shown).map((g) => <Day key={g.date} group={g} role={role} />)}{groups.length > shown && <div className="more"><Button variant="ghost" onClick={() => setShown(shown + 30)}>Show more days</Button></div>}</Card>
            </div>
          );
        }}
      </Load>
    </div>
  );
}
