import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Avatar, Badge, Button, Facts, IconButton, Input, Load, Modal, Select, Stat } from '@/components/common/ui.jsx';
import { BASIC_RULES, BasicFields } from './PersonFields.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { useForm } from '@/hooks/useForm.js';
import { designations, trainers } from '@/services/index.js';
import { money } from '@/utils/format.js';
import { fmtDate, fmtDuration, fmtTime } from '@/utils/date.js';
import { notNegative, required } from '@/utils/validate.js';

export const shift = (hours) => hours.split(' - ').map(fmtTime).join(' to ');
export const JOB_RULES = { designation: required, salary: notNegative, from: required, to: required };

/** Add or remove the job titles offered in the form. */
function DesignationsModal({ onClose }) {
  const toast = useToast();
  const { data } = useApi(designations.list);
  const f = useForm({ name: '' }, { name: required });
  const add = async (e) => {
    e.preventDefault();
    if (f.check() && (await toast.run(designations.create({ name: f.values.name.trim() }), 'Designation added.')).ok) f.set({ name: '' });
  };
  return (
    <Modal title="Designations" size="sm" onClose={onClose}>
      <form className="inline-add" onSubmit={add} noValidate><Input label="New designation" {...f.bind('name')} /><Button type="submit" icon={Plus}>Add</Button></form>
      <ul className="plain-list">{data?.map((d) => <li key={d.id}>{d.name}<IconButton icon={Trash2} tone="bad" label={`Delete ${d.name}`} onClick={() => toast.run(designations.remove(d.id), 'Designation deleted.')} /></li>)}</ul>
    </Modal>
  );
}

export function JobFields({ f }) {
  const { data } = useApi(designations.list);
  const [manage, setManage] = useState(false);
  return (
    <>
      <div className="form-grid">
        <div className="field-with"><Select label="Designation" placeholder="Choose" options={data?.map((d) => d.name) ?? []} {...f.bind('designation')} /><Button variant="ghost" size="sm" onClick={() => setManage(true)}>Manage list</Button></div>
        <Select label="Employment" options={['Permanent', 'Part Time']} {...f.bind('working')} />
        <Input label="Monthly salary" type="number" min="0" prefix="₹" {...f.bind('salary')} />
        <Input label="Shift starts" type="time" {...f.bind('from')} />
        <Input label="Shift ends" type="time" {...f.bind('to')} />
      </div>
      {manage && <DesignationsModal onClose={() => setManage(false)} />}
    </>
  );
}
export const toTrainer = ({ name, dob, gender, blood, mobile, email, joinDate, username, address, photo, designation, working, salary, from, to }) => ({
  name, dob, gender, blood, mobile, email, joinDate, username: username || null, address, photo, designation, working, salary: Number(salary), hours: `${from} - ${to}`,
});

export function TrainerEdit({ trainer, onClose }) {
  const toast = useToast();
  const [from, to] = trainer.hours.split(' - ');
  const f = useForm({ ...trainer, username: trainer.username ?? '', from, to }, { ...BASIC_RULES, ...JOB_RULES });
  const [busy, setBusy] = useState(false);
  // Runs on the button, because the designation list has a form of its own inside.
  const save = async () => {
    if (!f.check()) return;
    setBusy(true);
    const r = await toast.run(trainers.update(trainer.id, toTrainer(f.values)), 'Changes saved.');
    setBusy(false);
    if (r.ok) onClose();
  };
  return (
    <Modal size="lg" title={`Edit ${trainer.name}`} onClose={onClose} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={save} loading={busy}>Save changes</Button></>}>
      <BasicFields f={f} trainer /><div className="form-gap"><JobFields f={f} /></div>
    </Modal>
  );
}

export default function TrainerDetails({ id, onClose }) {
  const state = useApi(() => trainers.get(id), [id]);
  const [edit, setEdit] = useState(false);
  return (
    <>
      <Modal side title="Trainer" onClose={onClose}>
        <Load state={state}>
          {(t) => (
            <div className="detail">
              <header className="detail-head"><Avatar name={t.name} src={t.photo} size={68} /><div><h3>{t.name}</h3><p className="muted small">{t.trainerId}, biometric ID {t.biometricId}</p><Badge tone={t.inside ? 'good' : 'neutral'}>{t.inside ? 'Inside now' : 'Not in the gym'}</Badge></div></header>
              <div className="detail-act"><Button size="sm" variant="outline" icon={Pencil} onClick={() => setEdit(true)}>Edit</Button></div>
              <div className="stats"><Stat label="All days" value={t.stats.total} /><Stat label="This month" value={t.stats.month} /><Stat label="Average shift" value={fmtDuration(t.stats.avgMinutes)} /></div>
              <h4>Employment</h4>
              <Facts items={[['Designation', t.designation], ['Employment', t.working], ['Shift', shift(t.hours)], ['Salary', `${money(t.salary)} a month`], ['Joined', fmtDate(t.joinDate)]]} />
              <h4>Personal</h4>
              <Facts items={[['Gender', t.gender], ['Age', t.age], ['Blood group', t.blood], ['Mobile', t.mobile], ['Email', t.email], ['Username', t.username], ['Address', t.address]]} />
            </div>
          )}
        </Load>
      </Modal>
      {edit && <TrainerEdit trainer={state.data} onClose={() => setEdit(false)} />}
    </>
  );
}
