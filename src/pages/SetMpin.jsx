import { useState } from 'react';
import { Link } from 'react-router';
import { CircleCheck } from 'lucide-react';
import { Button, Input } from '@/components/common/ui.jsx';
import { useForm } from '@/hooks/useForm.js';
import { auth } from '@/services/index.js';
import { email, mpin, required } from '@/utils/validate.js';

const COPY = {
  register: ['Set your MPIN', 'Your gym adds you first. Then confirm it’s you, and choose a 4-digit MPIN.'],
  forgot: ['Reset your MPIN', 'Confirm it’s you with a code, then choose a new 4-digit MPIN.'],
};
const RULES = [
  { username: required, email: [required, email] },
  { code: (v) => (/^\d{6}$/.test(v) ? '' : 'The code is 6 digits.') },
  { mpin: [required, mpin], again: (v, all) => (v === all.mpin ? '' : 'The two MPINs don’t match.') },
];

/** Three short steps shared by first-time setup and MPIN reset. */
export default function SetMpin({ mode }) {
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const f = useForm({ username: '', email: '', code: '', mpin: '', again: '' }, RULES[step]);
  const [title, text] = COPY[mode];

  const run = async (call, next) => {
    setBusy(true);
    setError('');
    try {
      const r = await call();
      if (r?.demoCode) setDemoCode(r.demoCode);
      setStep(next);
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };
  const send = () => run(() => auth.requestOtp(f.values), 1);
  const submit = (e) => {
    e.preventDefault();
    if (!f.check()) return;
    if (step === 0) send();
    if (step === 1) run(() => auth.verifyOtp({ code: f.values.code }), 2);
    if (step === 2) run(() => auth.setMpin({ mpin: f.values.mpin }), 3);
  };

  if (step === 3) {
    return <div className="auth-done"><CircleCheck size={44} aria-hidden /><h1 className="display">You’re set</h1><p className="muted">Sign in with your username and your new MPIN.</p><Button size="lg" to="/login">Go to sign in</Button></div>;
  }
  return (
    <>
      <h1 className="display">{title}</h1>
      <p className="muted">{text}</p>
      <div className="steps-mini" role="img" aria-label={`Step ${step + 1} of 3`}>{[0, 1, 2].map((i) => <i key={i} className={i <= step ? 'is-on' : ''} />)}</div>
      <form className="form-stack" onSubmit={submit} noValidate key={step}>
        {error && <p className="form-alert" role="alert">{error}</p>}
        {step === 0 && <><Input label="Username" autoComplete="username" autoCapitalize="none" {...f.bind('username')} /><Input label="Email" type="email" autoComplete="email" {...f.bind('email')} /></>}
        {step === 1 && (
          <>
            <p className="form-note">We’d normally email this. In the demo, your code is <b className="num">{demoCode}</b>.</p>
            <Input label="6-digit code" inputMode="numeric" maxLength={6} autoComplete="one-time-code" autoFocus {...f.bind('code')} />
          </>
        )}
        {step === 2 && <><Input label="New MPIN" type="password" inputMode="numeric" maxLength={4} autoComplete="new-password" autoFocus {...f.bind('mpin')} /><Input label="Repeat MPIN" type="password" inputMode="numeric" maxLength={4} autoComplete="new-password" {...f.bind('again')} /></>}
        <Button type="submit" size="lg" loading={busy}>{['Send code', 'Check code', 'Save MPIN'][step]}</Button>
        {step === 1 && <Button variant="ghost" onClick={send} disabled={busy}>Send a new code</Button>}
      </form>
      <p className="auth-links small"><Link to="/login">Back to sign in</Link></p>
    </>
  );
}
