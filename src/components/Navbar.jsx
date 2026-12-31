import { lockScroll } from '@/utils/scrollLock.js';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { ArrowRight, Menu, Moon, Sun, X } from 'lucide-react';
import { LogoWord } from './brand/Logo.jsx';
import { Button, IconButton } from './common/ui.jsx';
import { HOME, useAuth } from '@/context/AuthContext.jsx';
import { useTheme } from '@/context/ThemeContext.jsx';
import { cx } from '@/utils/format.js';

const LINKS = [['/', 'Home'], ['/about', 'About'], ['/contact', 'Contact']];

export default function Navbar() {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const { pathname } = useLocation();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const mark = useRef(null);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSolid(!e.isIntersecting));
    io.observe(mark.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    const unlock = lockScroll();
    addEventListener('keydown', esc);
    return () => {
      unlock();
      removeEventListener('keydown', esc);
    };
  }, [open]);

  const cta = user ? { to: HOME[user.role], text: 'My dashboard' } : { to: '/login', text: 'Sign in' };
  const light = !solid || open;
  return (
    <>
      <span ref={mark} className="nav-mark" aria-hidden="true" />
      <header className={cx('nav', solid && !open && 'is-solid', open && 'is-open')}>
        <div className="wrap nav-in">
          <Link to="/" className="nav-logo" aria-label="GYMX360 home"><LogoWord tone={light ? 'light' : 'auto'} /></Link>
          <nav className="nav-links" aria-label="Main">
            {LINKS.map(([to, text]) => <NavLink key={to} to={to} end viewTransition>{text}</NavLink>)}
          </nav>
          <div className="nav-side">
            <IconButton icon={theme === 'dark' ? Sun : Moon} label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'} onClick={toggle} />
            <Button variant="lime" size="sm" to={cta.to} className="nav-cta">{cta.text}</Button>
            <button type="button" className="icon-btn nav-burger" aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>
      <div id="mobile-nav" className={cx('sheet', open && 'is-open')} inert={!open}>
        <nav aria-label="Mobile">
          {LINKS.map(([to, text], i) => <NavLink key={to} to={to} end className="display" style={{ '--i': i }}>{text}</NavLink>)}
        </nav>
        <Button variant="lime" size="lg" to={cta.to} iconEnd={ArrowRight}>{cta.text}</Button>
      </div>
    </>
  );
}
