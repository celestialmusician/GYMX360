export const required = (v) => (String(v ?? '').trim() ? '' : 'This field is required.');
export const phone = (v) => (/^\+?[0-9]{8,15}$/.test(String(v).replace(/\s/g, '')) ? '' : 'Use 8 to 15 digits, with an optional + at the start.');
export const email = (v) => (/^\S+@\S+\.\S+$/.test(v) ? '' : 'Enter an email like name@example.com.');
export const mpin = (v) => (/^\d{4}$/.test(v) ? '' : 'The MPIN is exactly 4 digits.');
export const positive = (v) => (Number(v) > 0 ? '' : 'Enter a number above 0.');
export const notNegative = (v) => (v !== '' && Number(v) >= 0 ? '' : 'Enter 0 or more.');
export const optional = (fn) => (v) => (String(v ?? '').trim() ? fn(v) : '');

/** rules: { field: fn | [fn] } → { field: message } for the ones that fail */
export function validate(values, rules) {
  const errors = {};
  for (const [key, fns] of Object.entries(rules)) {
    for (const fn of [].concat(fns)) {
      const msg = fn(values[key], values);
      if (msg) {
        errors[key] = msg;
        break;
      }
    }
  }
  return errors;
}
