import { Megaphone } from 'lucide-react';
import { Card, Empty, Load } from '@/components/common/ui.jsx';
import { useApi } from '@/hooks/useApi.js';
import { announcements } from '@/services/index.js';
import { fmtAgo } from '@/utils/date.js';

export default function Notices() {
  const state = useApi(announcements.list);
  return (
    <Card title="Gym announcements">
      <Load state={state}>
        {(list) => (list.length
          ? <ul className="notices">{list.slice(0, 4).map((n) => <li key={n.id}><b>{n.title}</b><p>{n.content}</p><small>{fmtAgo(n.createdAt)}</small></li>)}</ul>
          : <Empty icon={Megaphone} title="No announcements" text="News from your gym appears here." />)}
      </Load>
    </Card>
  );
}
