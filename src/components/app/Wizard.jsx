import { useState } from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/common/ui.jsx';
import { cx } from '@/utils/format.js';

/** steps: [{ title, text, rules, render }]. Moves on only when the step is valid. */
export default function Wizard({ steps, form, onSubmit, submitText, onCancel }) {
  const [at, setAt] = useState(0);
  const [busy, setBusy] = useState(false);
  const step = steps[at];
  const last = at === steps.length - 1;
  const next = async (e) => {
    e.preventDefault();
    if (!form.check(step.rules ?? {})) return;
    if (!last) {
      setAt(at + 1);
      scrollTo(0, 0);
      return;
    }
    setBusy(true);
    await onSubmit();
    setBusy(false);
  };
  return (
    <form className="wizard" onSubmit={next} noValidate>
      <ol className="wiz-steps">
        {steps.map((s, i) => (
          <li key={s.title} className={cx(i === at && 'is-at', i < at && 'is-done')} aria-current={i === at ? 'step' : undefined}>
            <button type="button" disabled={i >= at} onClick={() => setAt(i)}><i>{i < at ? <Check size={15} aria-hidden /> : i + 1}</i><span>{s.title}</span></button>
          </li>
        ))}
      </ol>
      <section className="card wiz-body" key={at}>
        <h2>{step.title}</h2>
        <p className="muted">{step.text}</p>
        {step.render()}
        <div className="form-actions">
          <Button variant="outline" onClick={at ? () => setAt(at - 1) : onCancel}>{at ? 'Back' : 'Cancel'}</Button>
          <Button type="submit" loading={busy}>{last ? submitText : 'Continue'}</Button>
        </div>
      </section>
    </form>
  );
}
