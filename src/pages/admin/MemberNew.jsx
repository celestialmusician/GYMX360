import { useNavigate } from 'react-router';
import { Check } from 'lucide-react';
import { BASIC_RULES, BasicFields, GOALS, HEALTH_RULES } from '@/components/app/PersonFields.jsx';
import Wizard from '@/components/app/Wizard.jsx';
import { Empty, Input, Load, PageHeader, Select, Button } from '@/components/common/ui.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { useForm } from '@/hooks/useForm.js';
import { members, plans } from '@/services/index.js';
import { accessHours, bmiLabel, bmiOf, money, planLength } from '@/utils/format.js';
import { fmtDate, planEnd, today } from '@/utils/date.js';
import { notNegative } from '@/utils/validate.js';

export default function MemberNew() {
  const nav = useNavigate();
  const toast = useToast();
  const state = useApi(async () => (await plans.list()).filter((p) => p.status === 'active'));
  const f = useForm({ name: '', dob: '', gender: '', blood: '', mobile: '', email: '', joinDate: today(), username: '', address: '', photo: null, height: '', weight: '', goal: GOALS[2], medical: '', planId: '', amountPaid: '' });
  const v = f.values;
  const plan = state.data?.find((p) => p.id === v.planId);
  const bmi = bmiOf(v.height, v.weight);
  const save = async () => {
    const r = await toast.run(members.create({ ...v, height: Number(v.height), weight: Number(v.weight), amountPaid: Number(v.amountPaid) }), `${v.name} is registered.`);
    if (r.ok) nav(`/admin/members?open=${r.data.id}`);
  };
  const steps = [
    { title: 'Details', text: 'Personal details, and a username if they’ll sign in.', rules: BASIC_RULES, render: () => <BasicFields f={f} /> },
    {
      title: 'Health', text: 'A starting point for their training.', rules: HEALTH_RULES,
      render: () => (
        <div className="form-grid">
          <Input label="Height" type="number" inputMode="decimal" suffix="cm" {...f.bind('height')} />
          <Input label="Weight" type="number" inputMode="decimal" step="0.1" suffix="kg" {...f.bind('weight')} />
          <div className="bmi"><span className="small muted">BMI</span><b>{bmi ?? '—'}</b><span className="small muted">{bmi ? bmiLabel(bmi) : 'Fills in by itself'}</span></div>
          <Select label="Fitness goal" options={GOALS} {...f.bind('goal')} />
          <Input label="Medical notes" required={false} className="span" hint="Injuries, asthma or anything a trainer should know." {...f.bind('medical')} />
        </div>
      ),
    },
    {
      title: 'Plan', text: 'Choose a plan and record what they paid.',
      rules: { planId: (x) => (x ? '' : 'Choose a plan to finish.'), amountPaid: [notNegative, (x) => (plan && Number(x) > plan.price ? `The plan costs ${money(plan.price)}.` : '')] },
      render: () => (
        <Load state={state}>
          {(list) => (list.length ? (
            <>
              <div className="plan-pick" role="radiogroup" aria-label="Plan">
                {list.map((p) => (
                  <label key={p.id} className={p.id === v.planId ? 'is-on' : ''}>
                    <input type="radio" name="plan" checked={p.id === v.planId} onChange={() => f.set({ planId: p.id, amountPaid: String(p.price) })} />
                    <span><b>{p.name}</b><small>{planLength(p)}, {accessHours(p.dailyHours)}</small></span>
                    <strong>{money(p.price)}</strong>
                    <ul>{p.access?.features.map((x) => <li key={x}><Check size={14} aria-hidden />{x}</li>)}</ul>
                  </label>
                ))}
              </div>
              {f.errors.planId && <p className="field-error" role="alert">{f.errors.planId}</p>}
              {plan && (
                <div className="form-grid form-gap">
                  <Input label="Amount paid" type="number" min="0" prefix="₹" {...f.bind('amountPaid')} hint={Number(v.amountPaid) < plan.price ? `${money(plan.price - Number(v.amountPaid))} left to pay` : 'Paid in full'} />
                  <p className="form-note">Runs from <b>{fmtDate(v.joinDate)}</b> to <b>{fmtDate(planEnd(v.joinDate, plan))}</b>.</p>
                </div>
              )}
            </>
          ) : <Empty title="No active plans" text="Add a plan first, then come back to register members."><Button to="/admin/plans">Go to plans</Button></Empty>)}
        </Load>
      ),
    },
  ];
  return <div className="stack narrow"><PageHeader title="Register a member" /><Wizard steps={steps} form={f} onSubmit={save} submitText="Register member" onCancel={() => nav('/admin/members')} /></div>;
}
