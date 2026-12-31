import { useState } from 'react';
import { MessageSquareText, Send } from 'lucide-react';
import { Badge, Button, Card, Empty, Input, Load, PageHeader, Segmented, Status, Textarea } from '@/components/common/ui.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { useForm } from '@/hooks/useForm.js';
import { feedback } from '@/services/index.js';
import { fmtAgo } from '@/utils/date.js';
import { required } from '@/utils/validate.js';

const KIND = { general: 'General', suggestion: 'Suggestion', complaint: 'Complaint' };

export default function MyFeedback() {
  const toast = useToast();
  const state = useApi(feedback.list);
  const [busy, setBusy] = useState(false);
  const f = useForm({ type: 'general', subject: '', message: '' }, { subject: required, message: required });
  const submit = async (e) => {
    e.preventDefault();
    if (!f.check()) return;
    setBusy(true);
    const r = await toast.run(feedback.create(f.values), 'Sent to the gym owner.');
    setBusy(false);
    if (r.ok) f.set({ subject: '', message: '' });
  };
  return (
    <div className="stack">
      <PageHeader title="Feedback" text="It goes straight to the owner, with your name on it." />
      <div className="split split-form">
        <Card title="Write to your gym">
          <form className="form-stack" onSubmit={submit} noValidate>
            <Segmented className="self-start" label="Type" value={f.values.type} onChange={(type) => f.set({ type })} options={Object.entries(KIND)} />
            <Input label="Subject" maxLength={200} {...f.bind('subject')} />
            <Textarea label="Message" rows={6} {...f.bind('message')} />
            <div className="form-actions flat"><Button type="submit" icon={Send} loading={busy}>Send</Button></div>
          </form>
        </Card>
        <Load state={state}>
          {(list) => (list.length
            ? <ul className="posts stagger">{list.map((x) => <li key={x.id}><header><h2>{x.subject}</h2><Status value={x.resolved ? 'resolved' : 'open'} /></header><p>{x.message}</p><footer><Badge>{KIND[x.type]}</Badge><small className="muted">{fmtAgo(x.createdAt)}</small></footer></li>)}</ul>
            : <Card><Empty icon={MessageSquareText} title="You haven’t sent anything yet" text="Ideas, complaints and thanks are all welcome." /></Card>)}
        </Load>
      </div>
    </div>
  );
}
