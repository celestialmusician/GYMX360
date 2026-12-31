import { useState } from 'react';
import ChangeMpin from '@/components/app/ChangeMpin.jsx';
import { GOALS } from '@/components/app/PersonFields.jsx';
import PhotoPicker from '@/components/app/PhotoPicker.jsx';
import { shift } from '@/components/app/TrainerDetails.jsx';
import { Button, Card, Facts, Input, Load, PageHeader, Select, Textarea } from '@/components/common/ui.jsx';
import { useAuth } from '@/context/AuthContext.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { useForm } from '@/hooks/useForm.js';
import { dashboard, profile } from '@/services/index.js';
import { bmiLabel, money } from '@/utils/format.js';
import { fmtDate } from '@/utils/date.js';
import { email, phone, required } from '@/utils/validate.js';

function Editable({ me, member }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const f = useForm({ mobile: me.mobile, email: me.email, address: me.address, photo: me.photo ?? null, ...(member && { goal: me.goal, medical: me.medical }) }, { mobile: [required, phone], email: [required, email] });
  const submit = async (e) => {
    e.preventDefault();
    if (!f.check()) return;
    setBusy(true);
    await toast.run(profile.update(f.values), 'Profile saved.');
    setBusy(false);
  };
  return (
    <Card title="Details you can change">
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <div className="span"><PhotoPicker name={me.name} value={f.values.photo} onChange={(photo) => f.set({ photo })} /></div>
          <Input label="Mobile number" type="tel" autoComplete="tel" {...f.bind('mobile')} /><Input label="Email" type="email" autoComplete="email" {...f.bind('email')} />
          {member && <><Select label="Fitness goal" options={GOALS} {...f.bind('goal')} /><Input label="Medical notes" required={false} {...f.bind('medical')} /></>}
          <Textarea label="Address" required={false} className="span" rows={2} {...f.bind('address')} />
        </div>
        <div className="form-actions"><Button type="submit" loading={busy}>Save profile</Button></div>
      </form>
    </Card>
  );
}

export default function MyProfile() {
  const { user } = useAuth();
  const member = user.role === 'member';
  const state = useApi(dashboard.me);
  return (
    <div className="stack">
      <PageHeader title="Profile" text={user.name} />
      <Load state={state}>
        {(me) => (
          <div className="cols stagger">
            <Editable me={me} member={member} />
            <div className="stack">
              <Card title="Set by your gym">
                <Facts items={member
                  ? [['Member ID', me.memberId], ['Biometric ID', me.biometricId], ['Username', me.username], ['Joined', fmtDate(me.joinDate)], ['Date of birth', fmtDate(me.dob)], ['Blood group', me.blood], ['Height', `${me.height} cm`], ['Weight', `${me.weight} kg`], ['BMI', me.bmi && `${me.bmi} (${bmiLabel(me.bmi)})`]]
                  : [['Trainer ID', me.trainerId], ['Biometric ID', me.biometricId], ['Username', me.username], ['Role', me.designation], ['Employment', me.working], ['Shift', shift(me.hours)], ['Salary', `${money(me.salary)} a month`], ['Joined', fmtDate(me.joinDate)], ['Blood group', me.blood]]}
                />
              </Card>
              <ChangeMpin />
            </div>
          </div>
        )}
      </Load>
    </div>
  );
}
