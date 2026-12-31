import { useState } from 'react';
import { MessageSquareText } from 'lucide-react';
import { Badge, Button, Card, Empty, Load, PageHeader, Person, Segmented, Status } from '@/components/common/ui.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { feedback } from '@/services/index.js';
import { fmtAgo } from '@/utils/date.js';

export const KIND = { complaint: ['bad', 'Complaint'], suggestion: ['info', 'Suggestion'], general: ['neutral', 'General'] };

export default function FeedbackInbox() {
  const toast = useToast();
  const state = useApi(feedback.list);
  const [tab, setTab] = useState('open');
  return (
    <div className="stack">
      <PageHeader title="Feedback" text="What members and trainers are telling you." />
      <Load state={state}>
        {(list) => {
          const open = list.filter((f) => !f.resolved);
          const rows = tab === 'open' ? open : list.filter((f) => f.resolved);
          return (
            <>
              <Segmented className="self-start" label="Show" value={tab} onChange={setTab} options={[['open', 'Open', open.length], ['done', 'Resolved', list.length - open.length]]} />
              {rows.length ? (
                <ul className="posts stagger" key={tab}>
                  {rows.map((f) => (
                    <li key={f.id}>
                      <header><Person name={f.person} sub={`${f.role === 'member' ? 'Member' : 'Trainer'}, ${fmtAgo(f.createdAt)}`} /><Badge tone={KIND[f.type][0]}>{KIND[f.type][1]}</Badge></header>
                      <h2>{f.subject}</h2><p>{f.message}</p>
                      <footer><Status value={f.resolved ? 'resolved' : 'open'} /><Button variant={f.resolved ? 'ghost' : 'outline'} size="sm" onClick={() => toast.run(feedback.update(f.id, { resolved: !f.resolved }), f.resolved ? 'Reopened.' : 'Marked as resolved.')}>{f.resolved ? 'Reopen' : 'Mark resolved'}</Button></footer>
                    </li>
                  ))}
                </ul>
              ) : <Card><Empty icon={MessageSquareText} title={tab === 'open' ? 'No open feedback' : 'Nothing resolved yet'} text={tab === 'open' ? 'You’ve answered everything.' : 'Items you resolve move here.'} /></Card>}
            </>
          );
        }}
      </Load>
    </div>
  );
}
