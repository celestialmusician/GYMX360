import { useState } from 'react';
import { BadgeCheck, CreditCard, LogIn, LogOut, TriangleAlert, UserPlus, UsersRound } from 'lucide-react';
import { BarChart, FootfallClock } from '@/components/charts/charts.jsx';
import Scene3D, { Still } from '@/components/common/Scene3D.jsx';
import CheckInModal from '@/components/app/CheckInModal.jsx';
import MemberDetails, { daysText, RenewModal } from '@/components/app/MemberDetails.jsx';
import { Button, Card, CountUp, Empty, Load, PageHeader, Pager, Person, SearchInput, Skeleton, Stat, Status, Table, usePager } from '@/components/common/ui.jsx';
import { useApi } from '@/hooks/useApi.js';
import { dashboard } from '@/services/index.js';
import { fmtDate, fmtHour, fmtLong, fmtShort, fmtTime, fmtWeekday, today } from '@/utils/date.js';

/** Nudges the 3D floor away from the heading and the numbers. */
const SHIFT = [0.02, -0.02];
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

function Expiring({ rows, onOpen, onRenew }) {
  const [q, setQ] = useState('');
  const hits = rows.filter((m) => `${m.name} ${m.memberId} ${m.mobile}`.toLowerCase().includes(q.toLowerCase()));
  const pg = usePager(hits, 6);
  return (
    <Card flush title="Memberships to renew" action={<SearchInput value={q} onChange={setQ} placeholder="Find a member" />}>
      <Table
        caption="Memberships ending within 7 days or already ended" rows={pg.rows} onRow={(m) => onOpen(m.id)}
        empty={<Empty icon={BadgeCheck} title={q ? 'No one matches' : 'No renewals due'} text={q ? 'Try another name or phone number.' : 'Nobody’s plan ends in the next 7 days.'} />}
        columns={[
          { key: 'name', label: 'Member', main: true, render: (m) => <Person name={m.name} src={m.photo} sub={m.mobile} /> },
          { key: 'plan', label: 'Plan', render: (m) => m.plan?.name ?? '—' },
          { key: 'endDate', label: 'Ends', render: (m) => <>{fmtDate(m.endDate)}<small>{daysText(m.daysLeft)}</small></> },
          { key: 'status', label: 'Status', render: (m) => <Status value={m.status} /> },
          { key: 'act', actions: true, render: (m) => <Button size="sm" variant="outline" onClick={() => onRenew(m)}>Renew</Button> },
        ]}
      />
      <Pager {...pg} />
    </Card>
  );
}

export default function Dashboard() {
  const state = useApi(dashboard.admin);
  const [modal, setModal] = useState(null);
  return (
    <div className="stack">
      <PageHeader title={greeting()} text={fmtLong(today())}>
        <Button variant="outline" icon={LogIn} onClick={() => setModal({ type: 'checkin' })}>Check in</Button>
        <Button icon={UserPlus} to="/admin/members/new">Register member</Button>
      </PageHeader>
      <Load state={state} skeleton={<div className="stack"><Skeleton h={340} /><Skeleton h={110} /><Skeleton h={300} /></div>}>
        {(d) => {
          const { inside, capacity, percent } = d.occupancy;
          const peak = d.hours.indexOf(Math.max(...d.hours));
          return (
            <div className="stack stagger">
              <section className="floor" data-theme="dark" aria-label="On the floor now">
                <div className="floor-view">
                  <Scene3D scene="floor" inside={inside} shift={SHIFT} className="floor-scene" fallback={<Still name="floor" />} />
                  <h2 className="display">{percent >= 95 ? 'The floor is full.' : percent >= 80 ? 'Nearly full.' : percent >= 40 ? 'Busy, with room.' : inside ? 'Plenty of room.' : 'The floor is empty.'}</h2>
                  <p>{percent}% of capacity. The busiest hour is usually {fmtHour(peak)}.</p>
                  <dl><div className="floor-in" role="meter" aria-label="Floor occupancy" aria-valuenow={inside} aria-valuemin={0} aria-valuemax={capacity}><dt><UsersRound size={16} aria-hidden />Inside now</dt><dd><CountUp value={inside} /><small>/{capacity}</small></dd></div><div><dt><LogIn size={16} aria-hidden />Check-ins today</dt><dd><CountUp value={d.checkins} /></dd></div><div><dt><LogOut size={16} aria-hidden />Check-outs today</dt><dd><CountUp value={d.checkouts} /></dd></div></dl>
                </div>
                <div className="feed">
                  <h3><i className="live" aria-hidden="true" />At the gate</h3>
                  {d.events.length ? (
                    <ol>{d.events.map((e) => <li key={e.id}><button type="button" onClick={() => setModal({ type: 'member', id: e.personId })}><span className={`feed-ic feed-${e.type}`}>{e.type === 'in' ? <LogIn size={15} aria-hidden /> : <LogOut size={15} aria-hidden />}</span><span><b>{e.name}</b><small>{e.type === 'in' ? 'Checked in' : 'Checked out'}</small></span><time className="num">{fmtTime(e.time)}</time></button></li>)}</ol>
                  ) : <p className="feed-none">No one has scanned in yet today.</p>}
                </div>
              </section>
              <div className="stats">
                <Stat icon={UsersRound} label="Members" value={d.totalMembers} to="/admin/members" />
                <Stat icon={BadgeCheck} label="Active plans" value={d.active} to="/admin/members?status=active" />
                <Stat icon={TriangleAlert} label="Expired" value={d.expired} tone={d.expired ? 'bad' : undefined} to="/admin/members?status=expired" />
                <Stat icon={CreditCard} label="Payments to review" value={d.pending} to="/admin/payments" />
              </div>
              <div className="split">
                <Card title="Visits, last 14 days"><BarChart caption="Member visits per day" height={330} data={d.perDay.map((x) => ({ label: fmtShort(x.date), title: `${fmtWeekday(x.date)}, ${fmtShort(x.date)}`, value: x.visits }))} /></Card>
                <Card title="A usual day on the floor"><FootfallClock hours={d.hours} center={<><b>{Math.round(d.hours[peak])}</b><small>peak, {fmtHour(peak)}</small></>} /><p className="small muted center">Average over 28 days. Touch an hour to read it.</p></Card>
              </div>
              <Expiring rows={d.expiring} onOpen={(id) => setModal({ type: 'member', id })} onRenew={(m) => setModal({ type: 'renew', m })} />
            </div>
          );
        }}
      </Load>
      {modal?.type === 'checkin' && <CheckInModal onClose={() => setModal(null)} />}
      {modal?.type === 'member' && <MemberDetails id={modal.id} onClose={() => setModal(null)} />}
      {modal?.type === 'renew' && <RenewModal member={modal.m} onClose={() => setModal(null)} />}
    </div>
  );
}
