import { useCallback, useRef, useState } from 'react';
import { validate } from '@/utils/validate.js';

/** Form state with checks on blur and on submit. `bind(name)` wires an input. */
export function useForm(initial, rules = {}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const latest = useRef(values);
  latest.current = values;

  const set = useCallback((patch) => {
    setValues((v) => ({ ...v, ...patch }));
    setErrors((e) => {
      const next = { ...e };
      Object.keys(patch).forEach((k) => delete next[k]);
      return next;
    });
  }, []);
  const check = (only = rules) => {
    const found = validate(latest.current, only);
    setErrors((e) => {
      const next = { ...e };
      Object.keys(only).forEach((k) => delete next[k]);
      return { ...next, ...found };
    });
    if (Object.keys(found).length) setTimeout(() => document.querySelector('[aria-invalid="true"]')?.focus(), 0);
    return Object.keys(found).length === 0;
  };
  const bind = (name) => ({
    name,
    value: values[name] ?? '',
    error: errors[name],
    onChange: (e) => set({ [name]: e.target.value }),
    onBlur: () => {
      if (rules[name] && latest.current[name] !== '' && latest.current[name] != null) {
        const msg = validate(latest.current, { [name]: rules[name] })[name];
        setErrors((e) => ({ ...e, [name]: msg }));
      }
    },
  });
  return { values, errors, set, bind, check, setErrors };
}
