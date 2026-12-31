import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Search } from 'lucide-react';
import { Avatar, Modal } from '@/components/common/ui.jsx';
import { members, trainers } from '@/services/index.js';
import { NAV } from '@/utils/nav.js';

/** Ctrl K: jump to any page, or open any member or trainer. */
export default function CommandSearch({ role, onClose }) {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  const [people, setPeople] = useState([]);
  useEffect(() => {
    if (role !== 'admin') return;
    Promise.all([members.list(), trainers.list()]).then(([m, t]) => setPeople([
      ...m.map((p) => ({ key: p.id, name: p.name, sub: `${p.memberId}, ${p.plan?.name ?? 'no plan'}`, find: `${p.name} ${p.memberId} ${p.mobile}`, to: `/admin/members?open=${p.id}`, person: p })),
      ...t.map((p) => ({ key: p.id, name: p.name, sub: p.designation, find: `${p.name} ${p.trainerId} ${p.mobile}`, to: `/admin/trainers?open=${p.id}`, person: p })),
    ])).catch(() => {});
  }, [role]);
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    const pages = NAV[role].map((n) => ({ key: n.to, name: n.text, icon: n.icon, to: n.to }));
    if (!s) return pages;
    return [...pages.filter((p) => p.name.toLowerCase().includes(s)), ...people.filter((p) => p.find.toLowerCase().includes(s))].slice(0, 9);
  }, [q, people, role]);
  const go = (h) => {
    if (!h) return;
    onClose();
    nav(h.to);
  };
  const key = (e) => {
    const move = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (move && hits.length) {
      e.preventDefault();
      setAt((i) => (i + move + hits.length) % hits.length);
    }
    if (e.key === 'Enter') go(hits[at]);
  };
  return (
    <Modal title="Go to" onClose={onClose}>
      <div className="search"><Search size={17} aria-hidden /><input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} onKeyDown={key} placeholder={role === 'admin' ? 'Name, ID, phone or page' : 'Page name'} role="combobox" aria-expanded="true" aria-controls="cmd" aria-activedescendant={hits[at] && `cmd-${at}`} aria-label="Search" /></div>
      <ul className="cmd" id="cmd" role="listbox" aria-label="Results">
        {hits.map((h, i) => (
          <li key={h.key} id={`cmd-${i}`} role="option" aria-selected={i === at} onClick={() => go(h)} onPointerMove={() => setAt(i)}>
            {h.person ? <Avatar name={h.name} src={h.person.photo} size={34} /> : <span className="cmd-ic"><h.icon size={18} aria-hidden /></span>}
            <span><b>{h.name}</b>{h.sub && <small>{h.sub}</small>}</span>
          </li>
        ))}
      </ul>
      {!hits.length && <p className="muted small cmd-none">No match for “{q}”. Try a member ID or phone number.</p>}
    </Modal>
  );
}
