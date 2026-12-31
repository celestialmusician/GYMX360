import { useMemo, useState } from 'react';
import { Plus, Trash2, TrendingUp } from 'lucide-react';
import { LineChart } from '@/components/charts/charts.jsx';
import { Button, Card, Confirm, Empty, IconButton, Input, Load, Modal, PageHeader, Pager, Segmented, Stat, Table, usePager } from '@/components/common/ui.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { useForm } from '@/hooks/useForm.js';
import { progress } from '@/services/index.js';
import { bmiLabel, bmiOf } from '@/utils/format.js';
import { fmtDate, today } from '@/utils/date.js';

const between = (lo, hi, unit) => (v) => (Number(v) >= lo && Number(v) <= hi ? '' : `Enter ${lo} to ${hi} ${unit}.`);

function Entry({ last, onClose }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const f = useForm({ date: today(), weight: '', height: last?.height ?? '' }, { date: (v) => (v && v <= today() ? '' : 'Choose today or an earlier date.'), weight: between(25, 300, 'kg'), height: between(100, 230, 'cm') });
  const bmi = bmiOf(f.values.height, f.values.weight);
  const submit = async (e) => {
    e.preventDefault();
    if (!f.check()) return;
    setBusy(true);
    const r = await toast.run(progress.create({ date: f.values.date, weight: Number(f.values.weight), height: Number(f.values.height) }), 'Entry saved.');
    setBusy(false);
    if (r.ok) onClose();
  };
  return (
    <Modal title="Add an entry" size="sm" onClose={onClose} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" form="prog" loading={busy}>Save entry</Button></>}>
      <form id="prog" className="form-stack" onSubmit={submit} noValidate>
        <Input label="Date" type="date" max={today()} {...f.bind('date')} />
        <Input label="Weight" type="number" step="0.1" inputMode="decimal" suffix="kg" autoFocus {...f.bind('weight')} />
        <Input label="Height" type="number" inputMode="decimal" suffix="cm" {...f.bind('height')} />
        <div className="bmi"><span className="small muted">BMI</span><b>{bmi ?? '—'}</b><span className="small muted">{bmi ? bmiLabel(bmi) : 'Fills in by itself'}</span></div>
      </form>
    </Modal>
  );
}

function View({ list, onDelete }) {
  const [metric, setMetric] = useState('weight');
  const pg = usePager(list, 8);
  const data = useMemo(() => [...list].reverse().map((g) => ({ date: g.date, value: g[metric] })), [list, metric]);
  const now = list[0];
  const diff = Math.round((now.weight - list.at(-1).weight) * 10) / 10;
  return (
    <div className="stack stagger">
      <div className="stats"><Stat label="Weight now" value={`${now.weight} kg`} note={fmtDate(now.date)} /><Stat label="Change so far" value={`${diff > 0 ? '+' : diff < 0 ? '−' : ''}${Math.abs(diff)} kg`} note={`Since ${fmtDate(list.at(-1).date)}`} /><Stat label="BMI" value={String(now.bmi)} note={bmiLabel(now.bmi)} /></div>
      <Card title={metric === 'weight' ? 'Weight over time' : 'BMI over time'} action={<Segmented label="Measure" value={metric} onChange={setMetric} options={[['weight', 'Weight'], ['bmi', 'BMI']]} />}>
        {data.length > 1 ? <LineChart key={metric} data={data} unit={metric === 'weight' ? 'kg' : 'BMI'} caption={`${metric} over time`} /> : <Empty title="One entry so far" text="Add another one and your line starts here." />}
      </Card>
      <Card flush title="History">
        <Table rows={pg.rows} caption="Progress entries" columns={[{ key: 'date', label: 'Date', main: true, render: (g) => <b>{fmtDate(g.date)}</b> }, { key: 'weight', label: 'Weight', render: (g) => `${g.weight} kg` }, { key: 'height', label: 'Height', render: (g) => `${g.height} cm` }, { key: 'bmi', label: 'BMI' }, { key: 'act', actions: true, render: (g) => <IconButton icon={Trash2} tone="bad" label={`Delete entry for ${fmtDate(g.date)}`} onClick={() => onDelete(g)} /> }]} />
        <Pager {...pg} />
      </Card>
    </div>
  );
}

export default function Progress() {
  const toast = useToast();
  const state = useApi(progress.list);
  const [add, setAdd] = useState(false);
  const [del, setDel] = useState(null);
  return (
    <div className="stack">
      <PageHeader title="Progress" text="Weigh in every week or two, at the same time of day."><Button icon={Plus} onClick={() => setAdd(true)}>Add entry</Button></PageHeader>
      <Load state={state}>{(list) => (list.length ? <View list={list} onDelete={setDel} /> : <Card><Empty icon={TrendingUp} title="No entries yet" text="Add your weight today to set a starting point."><Button onClick={() => setAdd(true)}>Add entry</Button></Empty></Card>)}</Load>
      {add && <Entry last={state.data?.[0]} onClose={() => setAdd(false)} />}
      {del && <Confirm title="Delete this entry?" text={`Your ${del.weight} kg entry from ${fmtDate(del.date)} is removed for good.`} onClose={() => setDel(null)} onConfirm={() => toast.run(progress.remove(del.id), 'Entry deleted.')} />}
    </div>
  );
}
