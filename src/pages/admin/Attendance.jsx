import { useState } from 'react';
import { CalendarCheck, LogIn, TriangleAlert } from 'lucide-react';
import CheckInModal from '@/components/app/CheckInModal.jsx';
import MemberDetails from '@/components/app/MemberDetails.jsx';
import TrainerDetails from '@/components/app/TrainerDetails.jsx';
import { InOut, Visits } from '@/components/app/Visits.jsx';
import { Button, Card, Empty, Input, Load, PageHeader, Pager, Person, SearchInput, Segmented, Stat, Table, usePager } from '@/components/common/ui.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { attendance } from '@/services/index.js';
import { fmtDate, fmtDuration, today } from '@/utils/date.js';

function Alerts({ data }) {
  const { inside, capacity } = data.occupancy;
  const over = data.records.filter((r) => r.inside && r.person.plan && r.person.plan.dailyHours < 24 && r.minutes > r.person.plan.dailyHours * 60);
  if (inside <= capacity && !over.length) return null;
  return (
    <section className="alerts" aria-label="Needs attention">
      <TriangleAlert size={20} aria-hidden />
      <ul>
        {inside > capacity && <li><b>The gym is over capacity.</b> {inside} people are inside and the limit is {capacity}.</li>}
        {over.map((r) => <li key={r.id}><b>{r.person.name}</b> has been in for {fmtDuration(r.minutes)}. Their plan allows {r.person.plan.dailyHours} hours a day.</li>)}
      </ul>
    </section>
  );
}

function Records({ data, role, date, q, status, onOpen }) {
  const toast = useToast();
  const hits = data.records.filter((r) => (status === 'all' || (status === 'inside') === r.inside) && `${r.person.name} ${r.person.memberId ?? r.person.trainerId} ${r.person.biometricId}`.toLowerCase().includes(q.trim().toLowerCase()));
  const pg = usePager(hits, 10);
  return (
    <Card flush>
      <Table
        caption={`Attendance for ${fmtDate(date)}`} rows={pg.rows} onRow={(r) => onOpen(r.person.id)}
        empty={<Empty icon={CalendarCheck} title="No records" text={`Nothing matches for ${fmtDate(date)}. Try another date or clear the filters.`} />}
        columns={[
          { key: 'name', label: role === 'member' ? 'Member' : 'Trainer', main: true, render: (r) => <Person name={r.person.name} src={r.person.photo} sub={r.person.memberId ?? r.person.trainerId} /> },
          role === 'member'
            ? { key: 'plan', label: 'Plan', render: (r) => <>{r.person.plan?.name ?? '—'}<small>Ends {fmtDate(r.person.endDate)}</small></> }
            : { key: 'role', label: 'Role', render: (r) => r.person.designation },
          { key: 'visits', label: 'In and out', render: (r) => <Visits visits={r.visits} live={r.inside} /> },
          { key: 'time', label: 'Time inside', render: (r) => <span className="num">{fmtDuration(r.minutes)}</span> },
          { key: 'status', label: 'Status', render: (r) => <InOut inside={r.inside} /> },
          { key: 'act', actions: true, render: (r) => r.inside && <Button size="sm" variant="outline" onClick={() => toast.run(attendance.scan({ role, personId: r.personId }), `${r.person.name} is checked out.`)}>Check out</Button> },
        ]}
      />
      <Pager {...pg} />
    </Card>
  );
}

export default function Attendance() {
  const [role, setRole] = useState('member');
  const [date, setDate] = useState(today());
  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const [desk, setDesk] = useState(false);
  const state = useApi(async () => ({ ...(await attendance.day({ role, date })), role }), [role, date]);
  const Details = open?.role === 'trainer' ? TrainerDetails : MemberDetails;
  return (
    <div className="stack">
      <PageHeader title="Attendance" text="Every scan at the gate, by day."><Button icon={LogIn} onClick={() => setDesk(true)}>Manual check-in</Button></PageHeader>
      <Load state={state}>
        {(d) => (
          <>
            {date === today() && d.role === 'member' && <Alerts data={d} />}
            <div className="stats">
              <Stat label={date === today() ? 'Came today' : 'Came that day'} value={d.records.length} />
              <Stat label="Members inside now" value={d.occupancy.inside} note={`${d.occupancy.percent}% of ${d.occupancy.capacity}`} />
              <Stat label="Trainers inside now" value={d.trainersInside} />
              <Stat label="Average time inside" value={fmtDuration(d.records.length ? d.records.reduce((s, r) => s + r.minutes, 0) / d.records.length : 0)} />
            </div>
            <div className="toolbar">
              <Segmented label="Who" value={role} onChange={setRole} options={[['member', 'Members'], ['trainer', 'Trainers']]} />
              <Input label="Date" type="date" value={date} max={today()} onChange={(e) => e.target.value && setDate(e.target.value)} />
              <SearchInput value={q} onChange={setQ} placeholder="Name or ID" />
              <Segmented label="Status" value={status} onChange={setStatus} options={[['all', 'All'], ['inside', 'Inside'], ['out', 'Checked out']]} />
            </div>
            <Records key={`${d.role}${date}`} data={d} role={d.role} {...{ date, q, status }} onOpen={(id) => setOpen({ id, role: d.role })} />
          </>
        )}
      </Load>
      {desk && <CheckInModal onClose={() => setDesk(false)} />}
      {open && <Details id={open.id} onClose={() => setOpen(null)} />}
    </div>
  );
}
