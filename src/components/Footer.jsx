import { Link } from 'react-router';
import { LogoWord } from './brand/Logo.jsx';
import { SITE } from '@/utils/site.js';

export default function Footer() {
  return (
    <footer className="footer" data-theme="dark">
      <div className="wrap">
        <div className="footer-top">
          <p className="footer-line">{SITE.tagline}</p>
          <nav aria-label="Footer">
            <Link to="/">Home</Link><Link to="/about">About</Link><Link to="/contact">Contact</Link><Link to="/login">Sign in</Link>
          </nav>
          <address><a href={`mailto:${SITE.email}`}>{SITE.email}</a><br /><a href={`tel:${SITE.phone.replace(/\s/g, '')}`}>{SITE.phone}</a></address>
        </div>
        <LogoWord tone="light" className="footer-word" />
        <p className="small footer-end">© {new Date().getFullYear()} {SITE.name}</p>
      </div>
    </footer>
  );
}
