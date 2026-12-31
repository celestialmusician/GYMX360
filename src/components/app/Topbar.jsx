import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Bell, Menu, Moon, Search, Sun } from 'lucide-react';
import { Avatar, IconButton } from '@/components/common/ui.jsx';
import { useTheme } from '@/context/ThemeContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { notifications } from '@/services/index.js';
import { fmtAgo } from '@/utils/date.js';
import { PROFILE } from '@/utils/nav.js';

function Notifications() {
  const { data } = useApi(notifications.list);
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const unread = data?.filter((n) => !n.read).length ?? 0;
  useEffect(() => {
    if (!open) return undefined;
    const off = (e) => (e.type === 'keydown' ? e.key === 'Escape' : !box.current.contains(e.target)) && setOpen(false);
    addEventListener('pointerdown', off);
    addEventListener('keydown', off);
    return () => {
      removeEventListener('pointerdown', off);
      removeEventListener('keydown', off);
    };
  }, [open]);
  return (
    <div className="pop-wrap" ref={box}>
      <button type="button" className="icon-btn" aria-expanded={open} aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'} onClick={() => setOpen(!open)}>
        <Bell size={19} aria-hidden />{unread > 0 && <i className="dot-n num">{unread}</i>}
      </button>
      {open && (
        <div className="pop">
          <div className="pop-head"><b>Notifications</b>{unread > 0 && <button type="button" onClick={() => notifications.readAll()}>Mark all as read</button>}</div>
          {data?.length ? (
            <ul>{data.map((n) => <li key={n.id} className={n.read ? '' : 'is-new'}><b>{n.title}</b><p>{n.message}</p><small>{fmtAgo(n.createdAt)}</small></li>)}</ul>
          ) : <p className="pop-none">You’re all caught up.</p>}
        </div>
      )}
    </div>
  );
}

export default function Topbar({ user, onMenu, onSearch }) {
  const { theme, toggle } = useTheme();
  return (
    <header className="top">
      <button type="button" className="icon-btn top-menu" aria-label="Open menu" aria-controls="side" onClick={onMenu}><Menu size={21} /></button>
      <button type="button" className="top-search" onClick={onSearch}>
        <Search size={17} aria-hidden /><span>{user.role === 'admin' ? 'Find a member, trainer or page' : 'Go to a page'}</span><kbd>Ctrl K</kbd>
      </button>
      <div className="top-side">
        <IconButton icon={theme === 'dark' ? Sun : Moon} label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'} onClick={toggle} />
        <Notifications />
        <Link to={PROFILE[user.role]} className="top-me" aria-label={`${user.name}, open profile`}><Avatar name={user.name} size={36} /><span><b>{user.name}</b><small>{{ admin: 'Owner', trainer: 'Trainer', member: 'Member' }[user.role]}</small></span></Link>
      </div>
    </header>
  );
}
