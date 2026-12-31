import { useState } from 'react';
import { Download, FileChartColumn } from 'lucide-react';
import { Visits } from '@/components/app/Visits.jsx';
import { Button, Card, Empty, Input, Load, PageHeader, Pager, Select, Status, Table, usePager } from '@/components/common/ui.jsx';
import { useAuth } from '@/context/AuthContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { attendance, payments, subscriptions } from '@/services/index.js';
import { downloadCSV } from '@/utils/csv.js';
import { addDays, fmtDate, fmtDuration, today } from '@/utils/date.js';
import { money } from '@/utils/format.js';

const KINDS = {
  attendance: {
    label: 'Attendance', load: attendance.mine, date: (r) => r.date, head: ['Date', 'In', 'Out', 'Minutes that day'], rows: (r) => r.visits.map((v) => [r.date, v.in, v.out ?? '', r.minutes]),
    columns: [{ key: 'd', label: 'Date', main: true, render: (r) => <b>{fmtDate(r.date)}</b> }, { key: 'v', label: 'In and out', render: (r) => <Visits visits={r.visits} live={r.inside} /> }, { key: 't', label: 'Time inside', render: (r) => fmtDuration(r.minutes) }],
  },
  renewals: {
    label: 'Membership history', load: subscriptions.mine, date: (r) => r.startDate, head: ['Plan', 'Start', 'End', 'Paid', 'Status'], rows: (r) => [[r.plan?.name, r.startDate, r.endDate, r.amount, r.status]],
    columns: [{ key: 'p', label: 'Plan', main: true, render: (r) => <b>{r.plan?.name ?? 'Deleted plan'}</b> }, { key: 's', label: 'Start', render: (r) => fmtDate(r.startDate) }, { key: 'e', label: 'End', render: (r) => fmtDate(r.endDate) }, { key: 'a', label: 'Paid', render: (r) => money(r.amount) }, { key: 'st', label: 'Status', render: (r) => <Status value={r.status} /> }],
  },
  payments: {
    label: 'Payments', load: payments.list, date: (r) => r.createdAt.slice(0, 10), head: ['Date', 'Transaction ID', 'Plan', 'Status'], rows: (r) => [[r.createdAt.slice(0, 10), r.utr, r.plan?.name, r.status]],
    columns: [{ key: 'd', label: 'Date', main: true, render: (r) => <b>{fmtDate(r.createdAt)}</b> }, { key: 'u', label: 'Transaction ID', render: (r) => r.utr }, { key: 'p', label: 'Plan', render: (r) => r.plan?.name ?? '—' }, { key: 's', label: 'Status', render: (r) => <Status value={r.status} /> }],
  },
};

function Result({ kind, rows }) {
  const pg = usePager(rows, 12);
  return <Card flush><Table rows={pg.rows} caption={KINDS[kind].label} columns={KINDS[kind].columns} empty={<Empty icon={FileChartColumn} title="Nothing in these dates" text="Widen the range and try again." />} /><Pager {...pg} /></Card>;
}

export default function MyReports() {
  const { user } = useAuth();
  const [kind, setKind] = useState('attendance');
  const [from, setFrom] = useState(addDays(today(), -29));
  const [to, setTo] = useState(today());
  const state = useApi(async () => ({ kind, list: await KINDS[kind].load() }), [kind]);
  const k = KINDS[kind];
  const ready = state.data?.kind === kind;
  const rows = ready ? state.data.list.filter((r) => k.date(r) >= from && k.date(r) <= to) : [];
  return (
    <div className="stack">
      <PageHeader title="Reports" text="Pick your dates, then export for your records."><Button icon={Download} disabled={!rows.length} onClick={() => downloadCSV(`my-${kind}-${from}-to-${to}.csv`, k.head, rows.flatMap(k.rows))}>Export to Excel (CSV)</Button></PageHeader>
      <div className="toolbar">
        {user.role === 'member' && <Select label="Report" value={kind} onChange={(e) => { setKind(e.target.value); if (e.target.value !== 'attendance') setFrom(addDays(today(), -364)); }} options={Object.entries(KINDS).map(([v, x]) => [v, x.label])} />}
        <Input label="From" type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} />
        <Input label="To" type="date" value={to} min={from} max={today()} onChange={(e) => e.target.value && setTo(e.target.value)} />
      </div>
      <Load state={ready ? state : { ...state, data: null }}>{() => <Result key={kind + from + to} kind={kind} rows={rows} />}</Load>
    </div>
  );
}
