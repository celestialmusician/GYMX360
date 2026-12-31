import { Link, NavLink } from 'react-router';
import { LogOut } from 'lucide-react';
import { LogoWord } from './brand/Logo.jsx';
import { NAV } from '@/utils/nav.js';
import { cx } from '@/utils/format.js';

export default function Sidebar({ role, open, onClose, onSignOut, pending }) {
  return (
    <>
      <div className={cx('scrim', open && 'is-open')} onClick={onClose} aria-hidden="true" />
      <aside className={cx('side', open && 'is-open')} data-theme="dark" id="side">
        <Link to="/" className="side-logo" aria-label="GYMX360 home"><LogoWord tone="light" /></Link>
        <nav aria-label="Main">
          {NAV[role].map(({ to, text, icon: Icon, end, badge }) => (
            <NavLink key={to} to={to} end={end} onClick={onClose}>
              <Icon size={19} strokeWidth={1.9} aria-hidden /><span>{text}</span>
              {badge && pending > 0 && <b className="side-n num" aria-label={`${pending} waiting`}>{pending}</b>}
            </NavLink>
          ))}
        </nav>
        <button type="button" className="side-out" onClick={onSignOut}><LogOut size={19} strokeWidth={1.9} aria-hidden />Sign out</button>
      </aside>
    </>
  );
}
