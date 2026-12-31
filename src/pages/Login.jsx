import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { Crown, Dumbbell, Eye, EyeOff, UserRound } from 'lucide-react';
import { Button } from '@/components/common/ui.jsx';
import { Input } from '@/components/common/ui.jsx';
import { HOME, useAuth } from '@/context/AuthContext.jsx';
import { useForm } from '@/hooks/useForm.js';
import { auth } from '@/services/index.js';
import { mpin, required } from '@/utils/validate.js';

const DEMOS = [['admin', 'Owner', Crown], ['trainer', 'Trainer', Dumbbell], ['member', 'Member', UserRound]];

export default function Login() {
  const { user, signIn } = useAuth();
  const nav = useNavigate();
  const from = useLocation().state?.from;
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [show, setShow] = useState(false);
  const f = useForm({ username: '', mpin: '' }, { username: required, mpin: [required, mpin] });

  if (user && !busy) return <Navigate to={HOME[user.role]} replace />;

  const enter = async (key, call) => {
    setBusy(key);
    setError('');
    try {
      const s = await call();
      signIn(s);
      nav(from?.startsWith(HOME[s.role]) ? from : HOME[s.role], { replace: true });
    } catch (e) {
      setError(e.message);
      setBusy('');
    }
  };
  const submit = (e) => {
    e.preventDefault();
    if (f.check()) enter('form', () => auth.login(f.values));
  };
  return (
    <>
      <h1 className="display">Sign in</h1>
      <p className="muted">Use the username and 4-digit MPIN from your gym.</p>
      <form className="form-stack" onSubmit={submit} noValidate>
        {error && <p className="form-alert" role="alert">{error}</p>}
        <Input label="Username" autoComplete="username" autoCapitalize="none" spellCheck="false" {...f.bind('username')} />
        <Input
          label="MPIN" type={show ? 'text' : 'password'} inputMode="numeric" maxLength={4} autoComplete="current-password" {...f.bind('mpin')}
          suffix={<button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide MPIN' : 'Show MPIN'}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>}
        />
        <Button type="submit" size="lg" loading={busy === 'form'} disabled={!!busy}>Sign in</Button>
      </form>
      <p className="auth-links small"><Link to="/register">First time here? Set your MPIN</Link><Link to="/forgot-mpin">Forgot MPIN</Link></p>
      <div className="demo">
        <h2>Just looking? Open the sample gym as</h2>
        <div>{DEMOS.map(([role, text, Icon]) => <button key={role} type="button" disabled={!!busy} onClick={() => enter(role, () => auth.demo(role))}><Icon size={20} aria-hidden />{busy === role ? 'Opening…' : text}</button>)}</div>
      </div>
    </>
  );
}
