import { useState } from 'react';
import { LogIn, LogOut } from 'lucide-react';
import { Button, Empty, Load, Modal, Person, SearchInput, Segmented } from '@/components/common/ui.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { attendance, members, trainers } from '@/services/index.js';
import { fmtTime } from '@/utils/date.js';

/** Front-desk check-in and check-out for when a finger will not scan. */
export default function CheckInModal({ onClose }) {
  const toast = useToast();
  const [role, setRole] = useState('member');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(null);
  const state = useApi(async () => {
    const [people, day] = await Promise.all([role === 'member' ? members.list() : trainers.list(), attendance.day({ role })]);
    const inside = new Set(day.records.filter((r) => r.inside).map((r) => r.personId));
    return { role, people: people.map((p) => ({ ...p, inside: inside.has(p.id) })) };
  }, [role]);
  const scan = async (p) => {
    setBusy(p.id);
    const r = await toast.run(attendance.scan({ role, personId: p.id }));
    if (r.ok) toast.ok(`${r.data.name} checked ${r.data.event} at ${fmtTime(r.data.time)}.`);
    setBusy(null);
  };
  return (
    <Modal title="Manual check-in" onClose={onClose}>
      <div className="form-stack">
        <Segmented label="Who" value={role} onChange={setRole} options={[['member', 'Members'], ['trainer', 'Trainers']]} />
        <SearchInput value={q} onChange={setQ} placeholder="Name, ID or phone" />
        <Load state={state.data?.role === role ? state : { ...state, data: null }}>
          {({ people }) => {
            const s = q.toLowerCase();
            const hits = people.filter((p) => `${p.name} ${p.memberId ?? p.trainerId} ${p.mobile}`.toLowerCase().includes(s)).slice(0, 7);
            if (!hits.length) return <Empty title="No one matches" text="Check the spelling, or search by phone number." />;
            return (
              <ul className="pick">
                {hits.map((p) => {
                  const ended = role === 'member' && p.status === 'expired' && !p.inside;
                  return (
                    <li key={p.id}>
                      <Person name={p.name} src={p.photo} sub={ended ? 'Plan ended, renew to check in' : p.memberId ? `${p.memberId}, ${p.plan?.name}` : p.designation} />
                      <Button size="sm" variant={p.inside ? 'outline' : 'primary'} icon={p.inside ? LogOut : LogIn} disabled={ended} loading={busy === p.id} onClick={() => scan(p)}>{p.inside ? 'Check out' : 'Check in'}</Button>
                    </li>
                  );
                })}
              </ul>
            );
          }}
        </Load>
      </div>
    </Modal>
  );
}
