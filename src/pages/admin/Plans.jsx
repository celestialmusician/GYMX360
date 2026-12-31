import { useState } from 'react';
import { Check, KeyRound, Pencil, Plus, Trash2, WalletCards } from 'lucide-react';
import { Button, Confirm, Empty, IconButton, Input, Load, Modal, PageHeader, SearchInput, Segmented, Select, Stat, Status, Textarea } from '@/components/common/ui.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { useForm } from '@/hooks/useForm.js';
import { accessTypes, plans } from '@/services/index.js';
import { accessHours, money, planLength, plural } from '@/utils/format.js';
import { notNegative, positive, required } from '@/utils/validate.js';

const NEW = { name: '', description: '', duration: '1', durationType: 'months', price: '', accessType: 'general', dailyHours: '24', status: 'active' };
/** Each access type has its own plate colour. Types the owner adds get the white one. */
const ART = { general: 'plate-green', premium: 'plate-blue', vip: 'plate-lime' };
const whole = (v) => (Number.isInteger(Number(v)) ? '' : 'Use a whole number.');

function PlanForm({ plan, types, onClose }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const f = useForm(plan ? { ...plan } : NEW, { name: required, duration: [positive, whole], price: notNegative, dailyHours: [whole, (v) => (v >= 1 && v <= 24 ? '' : 'Enter 1 to 24. Use 24 for any time.')] });
  const submit = async (e) => {
    e.preventDefault();
    if (!f.check()) return;
    const { name, description, duration, durationType, price, accessType, dailyHours, status } = f.values;
    const body = { name: name.trim(), description, durationType, accessType, status, duration: Number(duration), price: Number(price), dailyHours: Number(dailyHours) };
    setBusy(true);
    const r = await toast.run(plan ? plans.update(plan.id, body) : plans.create(body), plan ? 'Plan saved.' : 'Plan added.');
    setBusy(false);
    if (r.ok) onClose();
  };
  return (
    <Modal title={plan ? `Edit ${plan.name}` : 'Add a plan'} onClose={onClose} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" form="plan" loading={busy}>{plan ? 'Save plan' : 'Add plan'}</Button></>}>
      <form id="plan" className="form-grid" onSubmit={submit} noValidate>
        <Input label="Plan name" className="span" {...f.bind('name')} />
        <Input label="Length" type="number" min="1" {...f.bind('duration')} />
        <Select label="Unit" options={[['days', 'Days'], ['weeks', 'Weeks'], ['months', 'Months'], ['years', 'Years']]} {...f.bind('durationType')} />
        <Input label="Price" type="number" min="0" prefix="₹" {...f.bind('price')} />
        <Input label="Hours a day" type="number" min="1" max="24" hint="24 means any time." {...f.bind('dailyHours')} />
        <Select label="Access type" options={types.map((t) => [t.id, t.name])} {...f.bind('accessType')} />
        <Select label="Status" options={[['active', 'Active'], ['inactive', 'Inactive'], ['draft', 'Draft']]} {...f.bind('status')} />
        <Textarea label="Description" required={false} className="span" rows={2} {...f.bind('description')} />
      </form>
    </Modal>
  );
}

function AccessTypes({ onClose }) {
  const toast = useToast();
  const state = useApi(accessTypes.list);
  const [edit, setEdit] = useState(null);
  const f = useForm({ name: '', description: '', features: '' }, { name: required, features: required });
  const open = (t) => {
    setEdit(t);
    f.setErrors({});
    f.set(t ? { name: t.name, description: t.description, features: t.features.join('\n') } : { name: '', description: '', features: '' });
  };
  const submit = async (e) => {
    e.preventDefault();
    if (!f.check()) return;
    const body = { name: f.values.name.trim(), description: f.values.description, features: f.values.features.split('\n').map((x) => x.trim()).filter(Boolean) };
    const r = await toast.run(edit ? accessTypes.update(edit.id, body) : accessTypes.create(body), edit ? 'Access type saved.' : 'Access type added.');
    if (r.ok) open(null);
  };
  return (
    <Modal title="Access types" size="lg" onClose={onClose}>
      <div className="two-up">
        <Load state={state}>
          {(list) => <ul className="plain-list plain-tall">{list.map((t) => <li key={t.id}><span><b>{t.name}</b><small>{t.features.join(', ')}</small><small>{t.plans ? `Used by ${plural(t.plans, 'plan')}` : 'Not used yet'}</small></span><IconButton icon={Pencil} label={`Edit ${t.name}`} onClick={() => open(t)} /><IconButton icon={Trash2} tone="bad" label={`Delete ${t.name}`} onClick={() => toast.run(accessTypes.remove(t.id), 'Access type deleted.')} /></li>)}</ul>}
        </Load>
        <form className="form-stack" onSubmit={submit} noValidate>
          <h3>{edit ? `Edit ${edit.name}` : 'Add an access type'}</h3>
          <Input label="Name" {...f.bind('name')} />
          <Input label="Description" required={false} {...f.bind('description')} />
          <Textarea label="Features" hint="One on each line." {...f.bind('features')} />
          <div className="form-actions flat">{edit && <Button variant="outline" onClick={() => open(null)}>Cancel</Button>}<Button type="submit">{edit ? 'Save' : 'Add'}</Button></div>
        </form>
      </div>
    </Modal>
  );
}

export default function Plans() {
  const toast = useToast();
  const state = useApi(async () => {
    const [list, types] = await Promise.all([plans.list(), accessTypes.list()]);
    return { list, types };
  });
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [modal, setModal] = useState(null);
  const close = () => setModal(null);
  return (
    <div className="stack">
      <PageHeader title="Plans" text="What members can buy, and what each plan opens up.">
        <Button variant="outline" icon={KeyRound} onClick={() => setModal({ type: 'access' })}>Access types</Button>
        <Button icon={Plus} onClick={() => setModal({ type: 'form' })}>Add plan</Button>
      </PageHeader>
      <Load state={state}>
        {({ list }) => {
          const on = list.filter((p) => p.status === 'active');
          const top = list.reduce((a, b) => (b.members > (a?.members ?? 0) ? b : a), null);
          const hits = list.filter((p) => (status === 'all' || p.status === status) && `${p.name} ${p.code}`.toLowerCase().includes(q.trim().toLowerCase()));
          return (
            <div className="stack stagger">
              <div className="stats"><Stat label="Active plans" value={on.length} /><Stat label="Average price" value={on.length ? Math.round(on.reduce((s, p) => s + p.price, 0) / on.length) : 0} format={money} /><Stat label="Most popular" value={top?.name ?? '—'} note={top && plural(top.members, 'member')} /></div>
              <div className="toolbar"><Segmented label="Status" value={status} onChange={setStatus} options={[['all', 'All'], ['active', 'Active'], ['inactive', 'Inactive'], ['draft', 'Draft']]} /><SearchInput value={q} onChange={setQ} placeholder="Plan name or code" /></div>
              {hits.length ? (
                <div className="plans">
                  {hits.map((p) => (
                    <article key={p.id} className="plan" data-tilt>
                      <img className="plan-art" src={`/images/3d/${ART[p.accessType] ?? 'plate-white'}.webp`} alt="" width="126" height="126" loading="lazy" />
                      <header><h2 className="display">{p.name}</h2><Status value={p.status} /></header>
                      <p className="plan-price"><b>{money(p.price)}</b> for {planLength(p)}</p>
                      <p className="muted small">{p.description || 'No description yet.'}</p>
                      <ul><li><Check size={15} aria-hidden />{accessHours(p.dailyHours)}</li>{p.access?.features.map((x) => <li key={x}><Check size={15} aria-hidden />{x}</li>)}</ul>
                      <footer><span className="small muted">{plural(p.members, 'member')}, {p.code}</span><span><IconButton icon={Pencil} label={`Edit ${p.name}`} onClick={() => setModal({ type: 'form', p })} /><IconButton icon={Trash2} tone="bad" label={`Delete ${p.name}`} onClick={() => setModal({ type: 'delete', p })} /></span></footer>
                    </article>
                  ))}
                </div>
              ) : <Empty icon={WalletCards} title="No plans match" text="Try another status, or add a new plan." />}
            </div>
          );
        }}
      </Load>
      {modal?.type === 'form' && <PlanForm plan={modal.p} types={state.data?.types ?? []} onClose={close} />}
      {modal?.type === 'access' && <AccessTypes onClose={close} />}
      {modal?.type === 'delete' && <Confirm title={`Delete ${modal.p.name}?`} text="Members can no longer buy this plan. You can’t undo it." action="Delete plan" onClose={close} onConfirm={() => toast.run(plans.remove(modal.p.id), 'Plan deleted.')} />}
    </div>
  );
}
