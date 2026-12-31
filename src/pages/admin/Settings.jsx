import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import ChangeMpin from '@/components/app/ChangeMpin.jsx';
import PhotoPicker from '@/components/app/PhotoPicker.jsx';
import { Button, Card, IconButton, Input, Load, PageHeader, Textarea } from '@/components/common/ui.jsx';
import { useAuth } from '@/context/AuthContext.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { useForm } from '@/hooks/useForm.js';
import { dashboard, gym, profile } from '@/services/index.js';
import { email, optional, phone, positive, required } from '@/utils/validate.js';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** A card with a form that saves only its own fields. */
function SaveCard({ title, f, save, done, children }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!f.check()) return;
    setBusy(true);
    await toast.run(save(f.values), done);
    setBusy(false);
  };
  return <Card title={title}><form onSubmit={submit} noValidate>{children}<div className="form-actions"><Button type="submit" loading={busy}>Save</Button></div></form></Card>;
}

function Account({ me }) {
  const { user, signIn } = useAuth();
  const f = useForm({ name: me.name, username: me.username, email: me.email, mobile: me.mobile, designation: me.designation }, { name: required, username: required, email: [required, email], mobile: [required, phone] });
  const save = async (v) => {
    await profile.update({ ...v, username: v.username.trim().toLowerCase() });
    signIn({ ...user, name: v.name });
  };
  return (
    <SaveCard title="Your account" f={f} done="Account saved." save={save}>
      <div className="form-grid"><Input label="Name" {...f.bind('name')} /><Input label="Username" autoCapitalize="none" {...f.bind('username')} /><Input label="Email" type="email" {...f.bind('email')} /><Input label="Mobile number" type="tel" {...f.bind('mobile')} /><Input label="Designation" required={false} {...f.bind('designation')} /></div>
    </SaveCard>
  );
}

function GymDetails({ g }) {
  const f = useForm({ name: g.name, address: g.address, contact: g.contact, altContact: g.altContact, email: g.email, capacity: g.capacity, logo: g.logo ?? null }, { name: required, address: required, contact: [required, phone], altContact: optional(phone), email: [required, email], capacity: positive });
  return (
    <SaveCard title="Gym details" f={f} done="Gym details saved." save={(v) => gym.update({ ...v, capacity: Number(v.capacity) })}>
      <div className="form-grid">
        <div className="span"><PhotoPicker name={f.values.name} value={f.values.logo} label="logo" onChange={(logo) => f.set({ logo })} /></div>
        <Input label="Gym name" {...f.bind('name')} /><Input label="Capacity" type="number" min="1" suffix="people" hint="You’re warned when the floor passes this." {...f.bind('capacity')} />
        <Input label="Contact number" type="tel" {...f.bind('contact')} /><Input label="Second contact" required={false} type="tel" {...f.bind('altContact')} />
        <Input label="Email" type="email" className="span" {...f.bind('email')} /><Textarea label="Address" className="span" rows={2} {...f.bind('address')} />
      </div>
    </SaveCard>
  );
}

function PaymentDetails({ g }) {
  const f = useForm({ upi: g.upi, accountName: g.accountName, payNote: g.payNote, qr: g.qr ?? null }, { upi: (v) => (/^[\w.-]+@[\w.-]+$/.test(v) ? '' : 'Enter a UPI ID like name@bank.'), accountName: required });
  return (
    <SaveCard title="UPI payments" f={f} done="Payment details saved." save={(v) => gym.update(v)}>
      <div className="form-grid"><div className="span"><PhotoPicker name="QR" value={f.values.qr} label="QR code" onChange={(qr) => f.set({ qr })} /></div><Input label="UPI ID" autoCapitalize="none" {...f.bind('upi')} /><Input label="Account name" {...f.bind('accountName')} /><Textarea label="Note to members" className="span" rows={2} {...f.bind('payNote')} /></div>
    </SaveCard>
  );
}

function Hours({ g }) {
  const toast = useToast();
  const [rows, setRows] = useState(g.schedule);
  const [busy, setBusy] = useState(false);
  const set = (id, patch) => setRows((l) => l.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  // A day belongs to one group: choosing it here takes it out of the others.
  const toggle = (id, day) => setRows((l) => l.map((r) => {
    if (r.id !== id) return { ...r, days: r.days.filter((d) => d !== day) };
    return { ...r, days: r.days.includes(day) ? r.days.filter((d) => d !== day) : DAYS.filter((d) => d === day || r.days.includes(d)) };
  }));
  const save = async () => {
    const wrong = rows.find((r) => r.days.length && r.open && (!r.start || !r.end || r.start >= r.end));
    if (wrong) return toast.bad(`Closing time must be after opening time for ${wrong.days.join(', ')}.`);
    setBusy(true);
    const kept = rows.filter((r) => r.days.length);
    if ((await toast.run(gym.update({ schedule: kept }), 'Opening hours saved.')).ok) setRows(kept);
    return setBusy(false);
  };
  return (
    <Card title="Opening hours" action={<Button variant="ghost" size="sm" icon={Plus} onClick={() => setRows([...rows, { id: Date.now(), days: [], open: true, start: '06:00', end: '22:00' }])}>Add group</Button>}>
      <ul className="hours">
        {rows.map((r) => (
          <li key={r.id}>
            <div className="hours-days" role="group" aria-label="Days">{DAYS.map((d) => <button key={d} type="button" aria-pressed={r.days.includes(d)} onClick={() => toggle(r.id, d)}>{d}</button>)}</div>
            <label className="check"><input type="checkbox" checked={r.open} onChange={(e) => set(r.id, { open: e.target.checked })} />Open</label>
            <Input label="Opens" type="time" disabled={!r.open} value={r.start} onChange={(e) => set(r.id, { start: e.target.value })} />
            <Input label="Closes" type="time" disabled={!r.open} value={r.end} onChange={(e) => set(r.id, { end: e.target.value })} />
            <IconButton icon={Trash2} tone="bad" label="Remove group" onClick={() => setRows(rows.filter((x) => x.id !== r.id))} />
          </li>
        ))}
      </ul>
      <p className="small muted">Days you don’t choose count as closed.</p>
      <div className="form-actions"><Button loading={busy} onClick={save}>Save</Button></div>
    </Card>
  );
}

export default function Settings() {
  const state = useApi(async () => {
    const [me, g] = await Promise.all([dashboard.me(), gym.get()]);
    return { me, g };
  });
  return (
    <div className="stack">
      <PageHeader title="Settings" text="Your account, your gym and how members pay you." />
      <Load state={state}>{({ me, g }) => <div className="cols stagger"><div className="stack"><GymDetails g={g} /><Hours g={g} /></div><div className="stack"><Account me={me} /><PaymentDetails g={g} /><ChangeMpin /></div></div>}</Load>
    </div>
  );
}
