import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Download, Pencil, RefreshCw, Trash2, UserPlus, UsersRound } from 'lucide-react';
import MemberDetails, { daysText, MemberEdit, RenewModal } from '@/components/app/MemberDetails.jsx';
import { Button, Card, Confirm, Empty, IconButton, Load, PageHeader, Pager, Person, SearchInput, Segmented, Status, Table, usePager } from '@/components/common/ui.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { members } from '@/services/index.js';
import { downloadCSV } from '@/utils/csv.js';
import { fmtDate, today } from '@/utils/date.js';

function Directory({ list, params, setParams, setModal }) {
  const [q, setQ] = useState('');
  const status = params.get('status') ?? 'all';
  const has = (m, s) => s === 'all' || (s === 'active' ? m.daysLeft >= 0 : m.status === s);
  const n = (s) => list.filter((m) => has(m, s)).length;
  const hits = list.filter((m) => has(m, status) && `${m.name} ${m.memberId} ${m.biometricId} ${m.mobile} ${m.email}`.toLowerCase().includes(q.trim().toLowerCase()));
  const pg = usePager(hits, 10);
  const setStatus = (s) => {
    pg.setPage(1);
    setParams(s === 'all' ? {} : { status: s }, { replace: true });
  };
  const exportAll = () => downloadCSV(`members-${today()}.csv`, ['Member ID', 'Name', 'Mobile', 'Email', 'Plan', 'Start', 'End', 'Status', 'Paid', 'Balance'], hits.map((m) => [m.memberId, m.name, m.mobile, m.email, m.plan?.name, m.startDate, m.endDate, m.status, m.amountPaid, m.balance]));
  return (
    <>
      <div className="toolbar">
        <Segmented label="Status" value={status} onChange={setStatus} options={[['all', 'All', n('all')], ['active', 'Active', n('active')], ['expiring', 'Expiring', n('expiring')], ['expired', 'Expired', n('expired')]]} />
        <SearchInput value={q} onChange={(v) => { setQ(v); pg.setPage(1); }} placeholder="Name, ID, phone or email" />
        <Button variant="outline" icon={Download} onClick={exportAll} disabled={!hits.length}>Export</Button>
      </div>
      <Card flush>
        <Table
          caption="Members" rows={pg.rows} onRow={(m) => setModal({ type: 'open', id: m.id })}
          empty={<Empty icon={UsersRound} title="No members match" text="Try another status, or clear the search." />}
          columns={[
            { key: 'name', label: 'Member', main: true, render: (m) => <Person name={m.name} src={m.photo} sub={m.memberId} /> },
            { key: 'mobile', label: 'Contact', render: (m) => <>{m.mobile}<small>{m.email}</small></> },
            { key: 'goal', label: 'Goal and BMI', render: (m) => <>{m.goal}<small>BMI {m.bmi ?? '—'}</small></> },
            { key: 'plan', label: 'Plan', render: (m) => m.plan?.name ?? '—' },
            { key: 'endDate', label: 'Ends', render: (m) => <span className="nowrap">{fmtDate(m.endDate)}<small>{daysText(m.daysLeft)}</small></span> },
            { key: 'status', label: 'Status', render: (m) => <Status value={m.status} /> },
            {
              key: 'act', actions: true, render: (m) => (
                <>
                  <IconButton icon={RefreshCw} label={`Renew ${m.name}`} onClick={() => setModal({ type: 'renew', m })} />
                  <IconButton icon={Pencil} label={`Edit ${m.name}`} onClick={() => setModal({ type: 'edit', m })} />
                  <IconButton icon={Trash2} tone="bad" label={`Delete ${m.name}`} onClick={() => setModal({ type: 'delete', m })} />
                </>
              ),
            },
          ]}
        />
        <Pager {...pg} />
      </Card>
    </>
  );
}

export default function Members() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const state = useApi(members.list);
  const [modal, setModal] = useState(null);
  const openId = modal?.type === 'open' ? modal.id : params.get('open');
  const close = () => {
    setModal(null);
    if (params.has('open')) setParams({}, { replace: true });
  };
  return (
    <div className="stack">
      <PageHeader title="Members" text="Everyone registered at your gym, with their plan and contact details."><Button icon={UserPlus} to="/admin/members/new">Register member</Button></PageHeader>
      <Load state={state} skeleton={undefined}>{(list) => <Directory {...{ list, params, setParams, setModal }} />}</Load>
      {openId && <MemberDetails id={openId} onClose={close} />}
      {modal?.type === 'renew' && <RenewModal member={modal.m} onClose={close} />}
      {modal?.type === 'edit' && <MemberEdit member={modal.m} onClose={close} />}
      {modal?.type === 'delete' && <Confirm title={`Delete ${modal.m.name}?`} text="This removes their profile, visits and payment history for good. You can’t undo it." action="Delete member" onClose={close} onConfirm={() => toast.run(members.remove(modal.m.id), `${modal.m.name} was deleted.`)} />}
    </div>
  );
}
