import { useNavigate } from 'react-router';
import { BASIC_RULES, BasicFields } from '@/components/app/PersonFields.jsx';
import { JOB_RULES, JobFields, toTrainer } from '@/components/app/TrainerDetails.jsx';
import Wizard from '@/components/app/Wizard.jsx';
import { PageHeader } from '@/components/common/ui.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useForm } from '@/hooks/useForm.js';
import { trainers } from '@/services/index.js';
import { today } from '@/utils/date.js';

export default function TrainerNew() {
  const nav = useNavigate();
  const toast = useToast();
  const f = useForm({ name: '', dob: '', gender: '', blood: '', mobile: '', email: '', joinDate: today(), username: '', address: '', photo: null, designation: '', working: 'Permanent', salary: '', from: '06:00', to: '14:00' });
  const save = async () => {
    const r = await toast.run(trainers.create(toTrainer(f.values)), `${f.values.name} is registered.`);
    if (r.ok) nav(`/admin/trainers?open=${r.data.id}`);
  };
  return (
    <div className="stack narrow">
      <PageHeader title="Register a trainer" />
      <Wizard
        form={f} onSubmit={save} submitText="Register trainer" onCancel={() => nav('/admin/trainers')}
        steps={[
          { title: 'Details', text: 'Personal details, and a username if they’ll sign in.', rules: BASIC_RULES, render: () => <BasicFields f={f} trainer /> },
          { title: 'Employment', text: 'Their role, shift and pay.', rules: JOB_RULES, render: () => <JobFields f={f} /> },
        ]}
      />
    </div>
  );
}
