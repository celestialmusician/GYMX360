import { useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import { InOut, Visits } from '@/components/app/Visits.jsx';
import { Card, Empty, Load, PageHeader, Pager, Segmented, Stat, Table, usePager } from '@/components/common/ui.jsx';
import { useAuth } from '@/context/AuthContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { attendance } from '@/services/index.js';
import { addDays, fmtDate, fmtDuration, fmtWeekday, today } from '@/utils/date.js';

function View({ list }) {
  const [range, setRange] = useState('30');
  const from = { month: `${today().slice(0, 7)}-01`, 30: addDays(today(), -29), all: '' }[range];
  const rows = list.filter((a) => a.date >= from);
  const pg = usePager(rows, 10);
  const total = rows.reduce((s, a) => s + a.minutes, 0);
  return (
    <>
      <Segmented className="self-start" label="Dates" value={range} onChange={(r) => { setRange(r); pg.setPage(1); }} options={[['month', 'This month'], ['30', 'Last 30 days'], ['all', 'All']]} />
      <div className="stats"><Stat label="Days" value={rows.length} /><Stat label="Total time" value={fmtDuration(total)} /><Stat label="Average a day" value={fmtDuration(rows.length ? total / rows.length : 0)} /></div>
      <Card flush>
        <Table
          rows={pg.rows} caption="Attendance history" empty={<Empty icon={CalendarCheck} title="No visits in these dates" text="Choose a longer range to see more." />}
          columns={[{ key: 'd', label: 'Date', main: true, render: (a) => <><b>{fmtDate(a.date)}</b><small>{fmtWeekday(a.date)}</small></> }, { key: 'v', label: 'In and out', render: (a) => <Visits visits={a.visits} live={a.inside} /> }, { key: 't', label: 'Time inside', render: (a) => fmtDuration(a.minutes) }, { key: 's', label: 'Status', render: (a) => <InOut inside={a.inside} /> }]}
        />
        <Pager {...pg} />
      </Card>
    </>
  );
}

export default function MyAttendance() {
  const { user } = useAuth();
  const state = useApi(attendance.mine);
  return <div className="stack"><PageHeader title={user.role === 'member' ? 'Visits' : 'Attendance'} text="Recorded each time you scan at the gate." /><Load state={state}>{(list) => <View list={list} />}</Load></div>;
}
