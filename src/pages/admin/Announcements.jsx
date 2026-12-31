import { useState } from 'react';
import { Megaphone, Send, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Confirm, Empty, IconButton, Input, Load, PageHeader, Textarea } from '@/components/common/ui.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { useForm } from '@/hooks/useForm.js';
import { announcements } from '@/services/index.js';
import { fmtAgo } from '@/utils/date.js';
import { required } from '@/utils/validate.js';

export default function Announcements() {
  const toast = useToast();
  const state = useApi(announcements.list);
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState(null);
  const f = useForm({ title: '', content: '' }, { title: required, content: required });
  const submit = async (e) => {
    e.preventDefault();
    if (!f.check()) return;
    setBusy(true);
    const r = await toast.run(announcements.create(f.values), 'Posted to every member and trainer.');
    setBusy(false);
    if (r.ok) f.set({ title: '', content: '' });
  };
  return (
    <div className="stack">
      <PageHeader title="Announcements" text="Posts appear on every member’s and trainer’s dashboard." />
      <div className="split split-form">
        <Card title="New announcement">
          <form className="form-stack" onSubmit={submit} noValidate>
            <Input label="Title" maxLength={200} {...f.bind('title')} />
            <Textarea label="Message" rows={6} {...f.bind('content')} />
            <div className="form-actions flat"><Button type="submit" icon={Send} loading={busy}>Post</Button></div>
          </form>
        </Card>
        <Load state={state}>
          {(list) => (list.length ? (
            <ul className="posts stagger">
              {list.map((n) => (
                <li key={n.id} className={n.active ? '' : 'is-off'}>
                  <header><h2>{n.title}</h2><Badge tone={n.active ? 'good' : 'neutral'}>{n.active ? 'Showing' : 'Hidden'}</Badge></header>
                  <p>{n.content}</p>
                  <footer><small className="muted">{fmtAgo(n.createdAt)}</small><Button variant="ghost" size="sm" onClick={() => toast.run(announcements.update(n.id, { active: !n.active }), n.active ? 'Announcement hidden.' : 'Announcement showing.')}>{n.active ? 'Hide' : 'Show'}</Button><IconButton icon={Trash2} tone="bad" label={`Delete ${n.title}`} onClick={() => setDel(n)} /></footer>
                </li>
              ))}
            </ul>
          ) : <Card><Empty icon={Megaphone} title="Nothing posted yet" text="Write your first announcement to reach everyone at once." /></Card>)}
        </Load>
      </div>
      {del && <Confirm title="Delete this announcement?" text={`“${del.title}” disappears for everyone. You can’t undo it.`} onClose={() => setDel(null)} onConfirm={() => toast.run(announcements.remove(del.id), 'Announcement deleted.')} />}
    </div>
  );
}
