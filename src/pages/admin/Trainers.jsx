import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Dumbbell, Pencil, Trash2, UserPlus } from 'lucide-react';
import TrainerDetails, { shift, TrainerEdit } from '@/components/app/TrainerDetails.jsx';
import { InOut } from '@/components/app/Visits.jsx';
import { Button, Card, Confirm, Empty, IconButton, Load, PageHeader, Pager, Person, SearchInput, Table, usePager } from '@/components/common/ui.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { trainers } from '@/services/index.js';
import { money } from '@/utils/format.js';

function List({ list, setModal }) {
  const [q, setQ] = useState('');
  const pg = usePager(list.filter((t) => `${t.name} ${t.trainerId} ${t.designation} ${t.mobile}`.toLowerCase().includes(q.trim().toLowerCase())), 10);
  return (
    <>
      <div className="toolbar"><SearchInput value={q} onChange={(v) => { setQ(v); pg.setPage(1); }} placeholder="Name, ID, role or phone" /></div>
      <Card flush>
        <Table
          caption="Trainers" rows={pg.rows} onRow={(t) => setModal({ type: 'open', id: t.id })} empty={<Empty icon={Dumbbell} title="No trainers match" text="Clear the search, or register a new trainer." />}
          columns={[
            { key: 'name', label: 'Trainer', main: true, render: (t) => <Person name={t.name} src={t.photo} sub={t.trainerId} /> },
            { key: 'designation', label: 'Role', render: (t) => <>{t.designation}<small>{t.working}</small></> },
            { key: 'mobile', label: 'Mobile' },
            { key: 'hours', label: 'Shift', render: (t) => shift(t.hours) },
            { key: 'salary', label: 'Salary', render: (t) => money(t.salary) },
            { key: 'inside', label: 'Now', render: (t) => <InOut inside={t.inside} /> },
            { key: 'act', actions: true, render: (t) => <><IconButton icon={Pencil} label={`Edit ${t.name}`} onClick={() => setModal({ type: 'edit', t })} /><IconButton icon={Trash2} tone="bad" label={`Delete ${t.name}`} onClick={() => setModal({ type: 'delete', t })} /></> },
          ]}
        />
        <Pager {...pg} />
      </Card>
    </>
  );
}

export default function Trainers() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const state = useApi(trainers.list);
  const [modal, setModal] = useState(null);
  const openId = modal?.type === 'open' ? modal.id : params.get('open');
  const close = () => {
    setModal(null);
    if (params.has('open')) setParams({}, { replace: true });
  };
  return (
    <div className="stack">
      <PageHeader title="Trainers" text="Your team, their shifts and who is in the gym right now."><Button icon={UserPlus} to="/admin/trainers/new">Register trainer</Button></PageHeader>
      <Load state={state}>{(list) => <List list={list} setModal={setModal} />}</Load>
      {openId && <TrainerDetails id={openId} onClose={close} />}
      {modal?.type === 'edit' && <TrainerEdit trainer={modal.t} onClose={close} />}
      {modal?.type === 'delete' && <Confirm title={`Delete ${modal.t.name}?`} text="This removes their employment record and attendance for good. You can’t undo it." action="Delete trainer" onClose={close} onConfirm={() => toast.run(trainers.remove(modal.t.id), `${modal.t.name} was deleted.`)} />}
    </div>
  );
}
