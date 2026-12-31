import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck } from 'lucide-react';

const Ctx = createContext(null);
export const useToast = () => useContext(Ctx);
let n = 0;

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const box = useRef(null);
  const add = useCallback((text, bad = false) => {
    const id = ++n;
    setItems((l) => [...l.slice(-2), { id, text, bad }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), bad ? 6000 : 3600);
  }, []);
  // A popover sits in the top layer, so messages stay visible above open dialogs.
  useEffect(() => {
    const el = box.current;
    if (!el?.showPopover) return;
    if (el.matches(':popover-open')) el.hidePopover();
    if (items.length) el.showPopover();
  }, [items]);
  const api = useMemo(() => ({
    ok: (t) => add(t),
    bad: (t) => add(t, true),
    /** Runs a change, reports the result, and tells the caller whether it worked. */
    run: async (promise, done) => {
      try {
        const data = await promise;
        if (done) add(done);
        return { ok: true, data };
      } catch (e) {
        add(e.message, true);
        return { ok: false, error: e };
      }
    },
  }), [add]);
  return (
    <Ctx value={api}>
      {children}
      <div ref={box} className="toasts" popover="manual" role="status" aria-live="polite">
        {items.map((t) => <div key={t.id} className={`toast ${t.bad ? 'toast-bad' : ''}`}>{t.bad ? <CircleAlert size={18} /> : <CircleCheck size={18} />}<span>{t.text}</span></div>)}
      </div>
    </Ctx>
  );
}
