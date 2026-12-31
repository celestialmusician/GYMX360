import { useMemo } from 'react';
import Scene3D, { Still } from '@/components/common/Scene3D.jsx';
import { VisitCalendar } from '@/components/charts/charts.jsx';
import Notices from '@/components/app/Notices.jsx';
import { shift } from '@/components/app/TrainerDetails.jsx';
import { InOut, Visits } from '@/components/app/Visits.jsx';
import { Badge, Button, Card, Empty, Load, PageHeader, Skeleton, Stat, Table } from '@/components/common/ui.jsx';
import { useApi } from '@/hooks/useApi.js';
import { attendance, dashboard } from '@/services/index.js';
import { fmtDate, fmtDuration, fmtTime, fmtWeekday, nowHM, today, toMin } from '@/utils/date.js';

const SHIFT_STEPS = [420, 480];

function Shift({ me, rec }) {
  const [from, to] = me.hours.split(' - ').map(toMin);
  const now = toMin(nowHM());
  const done = Math.min(1, Math.max(0, (now - from) / (to - from || 1)));
  const line = me.inside ? `You checked in at ${fmtTime(rec?.visits.at(-1).in)}.` : rec ? `You checked out at ${fmtTime(rec.visits.at(-1).out)}.` : now < from ? 'Your shift hasn’t started yet.' : 'You haven’t checked in today.';
  return (
    <section className="monthbar shift" data-theme="dark">
      <Scene3D scene="still" set="air" className="shift-scene" fallback={<Still name="air" />} />
      <div className="monthbar-top"><div><h2 className="display">Today’s shift</h2><p>{line}</p></div><Badge tone={me.inside ? 'good' : 'neutral'}>{me.inside ? 'Inside' : 'Not in the gym'}</Badge></div>
      <div><div className="shift-bar" role="img" aria-label={`${Math.round(done * 100)}% of the shift has passed`}><i style={{ transform: `scaleX(${done})` }} /></div><p className="shift-ends num"><span>{fmtTime(me.hours.split(' - ')[0])}</span><span>{fmtTime(me.hours.split(' - ')[1])}</span></p></div>
    </section>
  );
}

export default function TrainerDashboard() {
  const state = useApi(async () => {
    const [me, mine] = await Promise.all([dashboard.me(), attendance.mine()]);
    return { me, mine };
  });
  const map = useMemo(() => new Map(state.data?.mine.map((a) => [a.date, a.minutes])), [state.data]);
  return (
    <Load state={state} skeleton={<div className="stack"><Skeleton h={70} /><Skeleton h={260} /><Skeleton h={110} /></div>}>
      {({ me, mine }) => (
        <div className="stack stagger">
          <PageHeader title={`Hello, ${me.name.split(' ')[0]}`} text={`${me.designation}, ${shift(me.hours)}`} />
          <Shift me={me} rec={mine.find((a) => a.date === today())} />
          <div className="stats"><Stat label="Days worked" value={me.stats.total} note="Last 120 days" /><Stat label="This month" value={me.stats.month} /><Stat label="Current streak" value={me.stats.streak} /><Stat label="Average shift" value={fmtDuration(me.stats.avgMinutes)} /></div>
          <div className="split"><Card title="Your working days"><VisitCalendar visits={map} steps={SHIFT_STEPS} noun="working day" /></Card><Notices /></div>
          <Card flush title="Recent days" action={<Button variant="ghost" size="sm" to="/trainer/attendance">See all</Button>}>
            <Table
              rows={mine.slice(0, 5)} caption="Recent days" empty={<Empty title="No attendance yet" text="Scan in at the gate to start your record." />}
              columns={[{ key: 'd', label: 'Date', main: true, render: (a) => <><b>{fmtDate(a.date)}</b><small>{fmtWeekday(a.date)}</small></> }, { key: 'v', label: 'In and out', render: (a) => <Visits visits={a.visits} live={a.inside} /> }, { key: 't', label: 'Time', render: (a) => fmtDuration(a.minutes) }, { key: 's', label: 'Status', render: (a) => <InOut inside={a.inside} /> }]}
            />
          </Card>
        </div>
      )}
    </Load>
  );
}
