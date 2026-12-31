import { Link, Outlet } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { LogoMark, LogoWord } from '@/components/brand/Logo.jsx';
import Scene3D, { Still } from '@/components/common/Scene3D.jsx';
import '@/styles/auth.css';

export default function AuthLayout() {
  return (
    <div className="auth">
      <aside className="auth-side" data-theme="dark">
        <Scene3D scene="still" set="corner" className="auth-scene" fallback={<Still name="corner" />} />
        <Link to="/" aria-label="GYMX360 home"><LogoMark tone="light" className="auth-mark" /></Link>
        <p className="display">Chalk up.<br />We’ll get the door.</p>
      </aside>
      <main className="auth-main">
        <div className="auth-top">
          <Link to="/" className="auth-back"><ArrowLeft size={17} aria-hidden /> Back to site</Link>
          <LogoWord className="auth-word" />
        </div>
        <div className="auth-form"><Outlet /></div>
      </main>
    </div>
  );
}
