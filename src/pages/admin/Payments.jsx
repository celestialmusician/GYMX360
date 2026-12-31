import { useState } from 'react';
import { Check, CreditCard, X } from 'lucide-react';
import { Avatar, Button, Card, Empty, Load, Modal, PageHeader, Pager, Person, Segmented, Status, Table, Textarea, usePager } from '@/components/common/ui.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { payments } from '@/services/index.js';
import { fmtAgo, fmtDate } from '@/utils/date.js';
import { money, planLength } from '@/utils/format.js';

function Reject({ pay, onClose }) {
  const toast = useToast();
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    const r = await toast.run(payments.decide(pay.id, { status: 'rejected', notes }), 'Payment rejected. The member was told.');
    setBusy(false);
    if (r.ok) onClose();
  };
  return (
    <Modal title={`Reject ${pay.member.name}’s payment?`} size="sm" onClose={onClose} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button variant="danger" loading={busy} onClick={go}>Reject payment</Button></>}>
      <Textarea label="Reason" required={false} hint="The member sees this message." value={notes} onChange={(e) => setNotes(e.target.value)} />
    </Modal>
  );
}

function Done({ rows }) {
  const pg = usePager(rows, 10);
  return (
    <Card flush>
      <Table
        caption="Reviewed payments" rows={pg.rows} empty={<Empty icon={CreditCard} title="Nothing here yet" text="Payments you review are listed here." />}
        columns={[
          { key: 'm', label: 'Member', main: true, render: (p) => <Person name={p.member.name} src={p.member.photo} sub={p.member.memberId} /> },
          { key: 'plan', label: 'Plan', render: (p) => (p.plan ? <>{p.plan.name}<small>{money(p.plan.price)}</small></> : 'Deleted plan') },
          { key: 'utr', label: 'Transaction ID', render: (p) => <span className="num">{p.utr}</span> },
          { key: 'date', label: 'Sent', render: (p) => fmtDate(p.createdAt) },
          { key: 's', label: 'Decision', render: (p) => <><Status value={p.status} />{p.notes && <small>{p.notes}</small>}</> },
        ]}
      />
      <Pager {...pg} />
    </Card>
  );
}

export default function Payments() {
  const toast = useToast();
  const state = useApi(payments.list);
  const [tab, setTab] = useState('pending');
  const [reject, setReject] = useState(null);
  const [busy, setBusy] = useState(null);
  const approve = async (p) => {
    setBusy(p.id);
    await toast.run(payments.decide(p.id, { status: 'approved', notes: '' }), `Approved. ${p.member.name}’s plan is extended.`);
    setBusy(null);
  };
  return (
    <div className="stack">
      <PageHeader title="Payments" text="Match each transaction ID with your UPI app, then approve. The plan extends on its own." />
      <Load state={state}>
        {(list) => {
          const wait = list.filter((p) => p.status === 'pending');
          return (
            <>
              <Segmented className="self-start" label="Show" value={tab} onChange={setTab} options={[['pending', 'To review', wait.length], ['done', 'Reviewed', list.length - wait.length]]} />
              {tab === 'done' ? <Done rows={list.filter((p) => p.status !== 'pending')} /> : wait.length ? (
                <div className="pays stagger">
                  {wait.map((p) => (
                    <article key={p.id} className="pay" data-tilt>
                      <header><Avatar name={p.member.name} src={p.member.photo} size={44} /><span><b>{p.member.name}</b><small>Sent {fmtAgo(p.createdAt)}</small></span></header>
                      <p className="pay-sum">{money(p.plan?.price)}<small>{p.plan ? `${p.plan.name}, ${planLength(p.plan)}` : 'Deleted plan'}</small></p>
                      <p className="pay-utr"><small>Transaction ID</small><b className="num">{p.utr}</b></p>
                      <footer><Button icon={Check} loading={busy === p.id} onClick={() => approve(p)}>Approve</Button><Button variant="outline" icon={X} onClick={() => setReject(p)}>Reject</Button></footer>
                    </article>
                  ))}
                </div>
              ) : <Card><Empty icon={CreditCard} title="All payments are reviewed" text="New renewal payments show up here as members send them." /></Card>}
            </>
          );
        }}
      </Load>
      {reject && <Reject pay={reject} onClose={() => setReject(null)} />}
    </div>
  );
}
