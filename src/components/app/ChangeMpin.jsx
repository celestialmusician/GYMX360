import { useState } from 'react';
import { Button, Card, Input } from '@/components/common/ui.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useForm } from '@/hooks/useForm.js';
import { profile } from '@/services/index.js';
import { mpin } from '@/utils/validate.js';

const EMPTY = { current: '', mpin: '', again: '' };
export default function ChangeMpin() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const f = useForm(EMPTY, { current: mpin, mpin, again: (v, all) => (v === all.mpin ? '' : 'The two MPINs don’t match.') });
  const submit = async (e) => {
    e.preventDefault();
    if (!f.check()) return;
    setBusy(true);
    const r = await toast.run(profile.setMpin({ current: f.values.current, mpin: f.values.mpin }), 'MPIN changed.');
    setBusy(false);
    if (r.ok) f.set(EMPTY);
  };
  const pin = { type: 'password', inputMode: 'numeric', maxLength: 4 };
  return (
    <Card title="Change MPIN">
      <form onSubmit={submit} noValidate>
        <div className="form-grid"><Input label="Current MPIN" autoComplete="current-password" className="span" {...pin} {...f.bind('current')} /><Input label="New MPIN" autoComplete="new-password" {...pin} {...f.bind('mpin')} /><Input label="Repeat new MPIN" autoComplete="new-password" {...pin} {...f.bind('again')} /></div>
        <div className="form-actions"><Button type="submit" variant="outline" loading={busy}>Change MPIN</Button></div>
      </form>
    </Card>
  );
}
