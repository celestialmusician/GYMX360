import { Input, Select, Textarea } from '@/components/common/ui.jsx';
import PhotoPicker from './PhotoPicker.jsx';
import { ageOf, today } from '@/utils/date.js';
import { email, optional, phone, positive, required } from '@/utils/validate.js';

export const BLOOD = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
export const GOALS = ['Build muscle', 'Lose weight', 'General fitness', 'Improve stamina', 'Strength training', 'Recover from injury'];
const past = (v) => (v && v < today() ? '' : 'Choose a date in the past.');
const user = (v) => (/^[a-z0-9._]{3,40}$/.test(v) ? '' : 'Use 3 or more small letters, numbers, dots or underscores.');

export const BASIC_RULES = { name: required, dob: [required, past], gender: required, blood: required, mobile: [required, phone], email: [required, email], joinDate: required, username: optional(user) };
export const HEALTH_RULES = { height: positive, weight: positive };

export function BasicFields({ f, trainer }) {
  const age = ageOf(f.values.dob);
  return (
    <div className="form-grid">
      <div className="span"><PhotoPicker name={f.values.name} value={f.values.photo} onChange={(photo) => f.set({ photo })} /></div>
      <Input label="Full name" autoComplete="off" {...f.bind('name')} />
      <Input label="Date of birth" type="date" max={today()} hint={age > 0 ? `${age} years old` : undefined} {...f.bind('dob')} />
      <Select label="Gender" placeholder="Choose" options={trainer ? ['Male', 'Female', 'Other'] : [['M', 'Male'], ['F', 'Female'], ['O', 'Other']]} {...f.bind('gender')} />
      <Select label="Blood group" placeholder="Choose" options={BLOOD} {...f.bind('blood')} />
      <Input label="Mobile number" type="tel" placeholder="+919876543210" {...f.bind('mobile')} />
      <Input label="Email" type="email" {...f.bind('email')} />
      <Input label="Join date" type="date" {...f.bind('joinDate')} />
      <Input label="Username" required={false} autoCapitalize="none" hint="They use this to sign in." {...f.bind('username')} />
      <Textarea label="Address" required={false} className="span" rows={2} {...f.bind('address')} />
    </div>
  );
}
