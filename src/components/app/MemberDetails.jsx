import { useState } from 'react';
import { Pencil, RefreshCw } from 'lucide-react';
import { Avatar, Button, Facts, Input, Load, Modal, Select, Stat, Status } from '@/components/common/ui.jsx';
import { BASIC_RULES, BasicFields, GOALS, HEALTH_RULES } from './PersonFields.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { useForm } from '@/hooks/useForm.js';
import { members, plans } from '@/services/index.js';
import { bmiLabel, money, planLength, plural } from '@/utils/format.js';
import { fmtDate, fmtDuration, planEnd, addDays, today } from '@/utils/date.js';
import { notNegative } from '@/utils/validate.js';

const GENDER = { M: 'Male', F: 'Female', O: 'Other' };
export const daysText = (n) => (n < 0 ? `Ended ${plural(-n, 'day')} ago` : n === 0 ? 'Ends today' : `${plural(n, 'day')} left`);

export function RenewModal({ member, onClose }) {
  const toast = useToast();
  const { data } = useApi(plans.list);
  const list = data?.filter((p) => p.status === 'active') ?? [];
  const f = useForm({ planId: member.planId, amount: String(member.plan?.price ?? '') }, { amount: notNegative });
  const [busy, setBusy] = useState(false);
  const plan = list.find((p) => p.id === f.values.planId);
  const start = member.endDate >= today() ? addDays(member.endDate, 1) : today();
  const submit = async (e) => {
    e.preventDefault();
    if (!f.check() || !plan) return;
    setBusy(true);
    const r = await toast.run(members.renew(member.id, { planId: plan.id, amount: Number(f.values.amount) }), `${member.name} is renewed on ${plan.name}.`);
    setBusy(false);
    if (r.ok) onClose();
  };
  return (
    <Modal title={`Renew ${member.name}`} onClose={onClose} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" form="renew" loading={busy} disabled={!plan}>Renew plan</Button></>}>
      <form id="renew" className="form-stack" onSubmit={submit} noValidate>
        <Select label="Plan" placeholder={plan ? undefined : 'Choose a plan'} options={list.map((p) => [p.id, `${p.name}, ${money(p.price)}`])} {...f.bind('planId')} onChange={(e) => f.set({ planId: e.target.value, amount: String(list.find((p) => p.id === e.target.value)?.price ?? '') })} />
        <Input label="Amount received" type="number" min="0" prefix="₹" {...f.bind('amount')} />
        {plan && <p className="form-note">Runs from <b>{fmtDate(start)}</b> to <b>{fmtDate(planEnd(start, plan))}</b> ({planLength(plan)}).</p>}
      </form>
    </Modal>
  );
}

export function MemberEdit({ member, onClose }) {
  const toast = useToast();
  const f = useForm({ ...member, username: member.username ?? '' }, { ...BASIC_RULES, ...HEALTH_RULES });
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!f.check()) return;
    setBusy(true);
    const { name, dob, gender, blood, mobile, email, joinDate, username, address, photo, goal, medical, height, weight } = f.values;
    const r = await toast.run(members.update(member.id, { name, dob, gender, blood, mobile, email, joinDate, username: username || null, address, photo, goal, medical, height: Number(height), weight: Number(weight) }), 'Changes saved.');
    setBusy(false);
    if (r.ok) onClose();
  };
  return (
    <Modal size="lg" title={`Edit ${member.name}`} onClose={onClose} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" form="medit" loading={busy}>Save changes</Button></>}>
      <form id="medit" onSubmit={submit} noValidate>
        <BasicFields f={f} />
        <div className="form-grid form-gap">
          <Input label="Height" type="number" suffix="cm" {...f.bind('height')} />
          <Input label="Weight" type="number" step="0.1" suffix="kg" {...f.bind('weight')} />
          <Select label="Fitness goal" options={GOALS} {...f.bind('goal')} />
          <Input label="Medical notes" required={false} {...f.bind('medical')} />
        </div>
      </form>
    </Modal>
  );
}

export default function MemberDetails({ id, onClose }) {
  const state = useApi(() => members.get(id), [id]);
  const [mode, setMode] = useState(null);
  return (
    <>
      <Modal side title="Member" onClose={onClose}>
        <Load state={state}>
          {(m) => (
            <div className="detail">
              <header className="detail-head"><Avatar name={m.name} src={m.photo} size={68} /><div><h3>{m.name}</h3><p className="muted small">{m.memberId}, biometric ID {m.biometricId}</p><Status value={m.status} /></div></header>
              <div className="detail-act"><Button size="sm" icon={RefreshCw} onClick={() => setMode('renew')}>Renew</Button><Button size="sm" variant="outline" icon={Pencil} onClick={() => setMode('edit')}>Edit</Button></div>
              <div className="stats"><Stat label="All visits" value={m.stats.total} /><Stat label="This month" value={m.stats.month} /><Stat label="Average time" value={fmtDuration(m.stats.avgMinutes)} /></div>
              <h4>Membership</h4>
              <Facts items={[['Plan', m.plan?.name], ['Status', daysText(m.daysLeft)], ['Started', fmtDate(m.startDate)], ['Ends', fmtDate(m.endDate)], ['Paid', money(m.amountPaid)], ['Balance due', money(m.balance)]]} />
              <h4>Personal</h4>
              <Facts items={[['Gender', GENDER[m.gender]], ['Age', m.age], ['Blood group', m.blood], ['Mobile', m.mobile], ['Email', m.email], ['Username', m.username], ['Joined', fmtDate(m.joinDate)], ['Address', m.address]]} />
              <h4>Health</h4>
              <Facts items={[['Height', `${m.height} cm`], ['Weight', `${m.weight} kg`], ['BMI', m.bmi && `${m.bmi} (${bmiLabel(m.bmi)})`], ['Goal', m.goal], ['Medical notes', m.medical || 'None'], ['Last visit', fmtDate(m.stats.lastVisit)]]} />
            </div>
          )}
        </Load>
      </Modal>
      {mode === 'renew' && <RenewModal member={state.data} onClose={() => setMode(null)} />}
      {mode === 'edit' && <MemberEdit member={state.data} onClose={() => setMode(null)} />}
    </>
  );
}
