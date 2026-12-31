import { useState } from 'react';
import { Check, Copy, CreditCard } from 'lucide-react';
import { Button, Card, Empty, Facts, Input, Load, PageHeader, Select, Status, Table } from '@/components/common/ui.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { useForm } from '@/hooks/useForm.js';
import { dashboard, gym, payments, plans } from '@/services/index.js';
import { accessHours, money, planLength } from '@/utils/format.js';
import { addDays, daysBetween, fmtDate, planEnd, today } from '@/utils/date.js';

function Renew({ me, list, g }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const f = useForm({ planId: list.some((p) => p.id === me.planId) ? me.planId : '', utr: '' }, { planId: (v) => (v ? '' : 'Choose a plan.'), utr: (v) => (/^[A-Za-z0-9]{8,30}$/.test(v.trim()) ? '' : 'Enter the 8 to 30 character ID from your UPI app.') });
  const plan = list.find((p) => p.id === f.values.planId);
  const start = me.endDate >= today() ? addDays(me.endDate, 1) : today();
  const submit = async (e) => {
    e.preventDefault();
    if (!f.check()) return;
    setBusy(true);
    const r = await toast.run(payments.create({ planId: f.values.planId, utr: f.values.utr.trim() }), 'Sent. Your gym will review it soon.');
    setBusy(false);
    if (r.ok) f.set({ utr: '' });
  };
  const copy = () => toast.run(navigator.clipboard.writeText(g.upi), 'UPI ID copied.');
  return (
    <Card title="Renew">
      <form className="form-stack" onSubmit={submit} noValidate>
        <Select label="Plan" placeholder="Choose a plan" options={list.map((p) => [p.id, `${p.name}, ${money(p.price)}`])} {...f.bind('planId')} />
        {plan && <p className="form-note">Adds {planLength(plan)}: <b>{fmtDate(start)}</b> to <b>{fmtDate(planEnd(start, plan))}</b>.</p>}
        <div className="upi">{g.qr && <img src={g.qr} alt="UPI QR code" width="120" height="120" />}<div><small>Pay {plan ? money(plan.price) : ''} to {g.accountName}</small><b>{g.upi}</b><p className="small muted">{g.payNote}</p></div><Button variant="ghost" size="sm" icon={Copy} onClick={copy}>Copy</Button></div>
        <Input label="Transaction ID (UTR)" autoComplete="off" {...f.bind('utr')} />
        <div className="form-actions flat"><Button type="submit" loading={busy}>Send for approval</Button></div>
      </form>
    </Card>
  );
}

export default function Membership() {
  const state = useApi(async () => {
    const [me, list, g, pays] = await Promise.all([dashboard.me(), plans.list(), gym.get(), payments.list()]);
    return { me, g, pays, list: list.filter((p) => p.status === 'active') };
  });
  return (
    <div className="stack">
      <PageHeader title="Membership" text="Your plan, renewals and payments." />
      <Load state={state}>
        {({ me, list, g, pays }) => {
          const access = list.find((p) => p.id === me.planId)?.access;
          const total = Math.max(1, daysBetween(me.startDate, me.endDate));
          const used = Math.min(1, Math.max(0, daysBetween(me.startDate, today()) / total));
          return (
            <div className="stack stagger">
              <div className="split split-even">
                <section className="pass" data-theme="dark" data-tilt>
                  <img className="pass-art" src="/images/3d/stack.webp" alt="" width="156" height="156" />
                  <header><h2 className="display">{me.plan?.name ?? 'No plan'}</h2><Status value={me.status} /></header>
                  <p className="pass-days"><b className="num">{Math.max(0, me.daysLeft)}</b> days left</p>
                  <div className="shift-bar" role="img" aria-label={`${Math.round(used * 100)}% of the plan has passed`}><i style={{ transform: `scaleX(${used})` }} /></div>
                  <Facts items={[['Started', fmtDate(me.startDate)], ['Ends', fmtDate(me.endDate)], ['Access', me.plan && accessHours(me.plan.dailyHours)], ['Member ID', me.memberId]]} />
                  <ul>{access?.features.map((x) => <li key={x}><Check size={15} aria-hidden />{x}</li>)}</ul>
                </section>
                <Renew me={me} list={list} g={g} />
              </div>
              <Card flush title="Payments">
                <Table
                  rows={pays} caption="Your payments" empty={<Empty icon={CreditCard} title="No payments yet" text="Payments you send are listed here with their status." />}
                  columns={[{ key: 'd', label: 'Sent', main: true, render: (p) => <b>{fmtDate(p.createdAt)}</b> }, { key: 'p', label: 'Plan', render: (p) => (p.plan ? <>{p.plan.name}<small>{money(p.plan.price)}</small></> : '—') }, { key: 'utr', label: 'Transaction ID', render: (p) => <span className="num">{p.utr}</span> }, { key: 's', label: 'Status', render: (p) => <><Status value={p.status} />{p.notes && <small>{p.notes}</small>}</> }]}
                />
              </Card>
            </div>
          );
        }}
      </Load>
    </div>
  );
}
