import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { barWeight, RACK } from '@/utils/plates.js';
import Scene3D, { Still } from '@/components/common/Scene3D.jsx';
import { VisitCalendar } from '@/components/charts/charts.jsx';
import Notices from '@/components/app/Notices.jsx';
import { Visits } from '@/components/app/Visits.jsx';
import { Button, Card, CountUp, Empty, Load, PageHeader, Skeleton, Stat, Status, Table } from '@/components/common/ui.jsx';
import { useApi } from '@/hooks/useApi.js';
import { attendance, dashboard } from '@/services/index.js';
import { fmtDate, fmtDuration, fmtWeekday } from '@/utils/date.js';
import { plural } from '@/utils/format.js';

const PER_PLATE = 4;

function MonthBar({ visits }) {
  const loaded = Math.min(RACK.length, Math.floor(visits / PER_PLATE));
  const left = PER_PLATE - (visits % PER_PLATE);
  const month = new Intl.DateTimeFormat('en-IN', { month: 'long' }).format(new Date());
  const label = `${plural(visits, 'visit')} this month, ${loaded} of ${RACK.length} plates loaded`;
  return (
    <section className="monthbar" data-theme="dark">
      <div className="monthbar-top"><div><h2 className="display">{month}’s bar</h2><p>{loaded === RACK.length ? `Fully loaded with ${visits} visits. Strong month.` : `${plural(left, 'more visit')} to load the next plate.`}</p></div><p className="monthbar-kg display"><CountUp value={barWeight(loaded)} /><small>kg</small></p></div>
      <Scene3D scene="bar" loaded={loaded} label={label} className="monthbar-scene" fallback={<Still name={`bar-${loaded}`} />} />
    </section>
  );
}

export default function MemberDashboard() {
  const state = useApi(async () => {
    const [me, mine] = await Promise.all([dashboard.me(), attendance.mine()]);
    return { me, mine };
  });
  const map = useMemo(() => new Map(state.data?.mine.map((a) => [a.date, a.minutes])), [state.data]);
  return (
    <Load state={state} skeleton={<div className="stack"><Skeleton h={70} /><Skeleton h={300} /><Skeleton h={110} /></div>}>
      {({ me, mine }) => (
        <div className="stack stagger">
          <PageHeader title={`Hello, ${me.name.split(' ')[0]}`} text={me.goal && `Your goal: ${me.goal.toLowerCase()}.`} />
          <div className="split">
            <MonthBar visits={me.stats.month} />
            <Card title="Your plan" action={<Status value={me.status} />} className="planbox">
              <img className="planbox-art" src="/images/3d/kettlebell.webp" alt="" width="142" height="142" />
              <p className="display planbox-name">{me.plan?.name ?? 'No plan'}</p>
              <p className="planbox-days"><b className="num">{Math.max(0, me.daysLeft)}</b> {me.daysLeft === 1 ? 'day' : 'days'} left<small>{me.daysLeft < 0 ? 'Ended' : 'Ends'} {fmtDate(me.endDate)}</small></p>
              <Button to="/member/membership" variant={me.daysLeft <= 7 ? 'primary' : 'outline'} iconEnd={ArrowRight}>{me.daysLeft <= 7 ? 'Renew now' : 'View plan'}</Button>
            </Card>
          </div>
          <div className="stats"><Stat label="All visits" value={me.stats.total} /><Stat label="Current streak" value={me.stats.streak} note="One rest day is fine" /><Stat label="Best streak" value={me.stats.best} note="Training days in a row" /><Stat label="Average workout" value={fmtDuration(me.stats.avgMinutes)} /></div>
          <div className="split"><Card title="Your training days"><VisitCalendar visits={map} /></Card><Notices /></div>
          <Card flush title="Recent visits" action={<Button variant="ghost" size="sm" to="/member/attendance">See all</Button>}>
            <Table
              rows={mine.slice(0, 5)} caption="Recent visits" empty={<Empty title="No visits yet" text="Scan in at the gate and your first visit shows up here." />}
              columns={[{ key: 'd', label: 'Date', main: true, render: (a) => <><b>{fmtDate(a.date)}</b><small>{fmtWeekday(a.date)}</small></> }, { key: 'v', label: 'In and out', render: (a) => <Visits visits={a.visits} live={a.inside} /> }, { key: 't', label: 'Time inside', render: (a) => fmtDuration(a.minutes) }]}
            />
          </Card>
        </div>
      )}
    </Load>
  );
}
