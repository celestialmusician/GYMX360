import { useRef } from 'react';
import { Camera } from 'lucide-react';
import { Avatar, Button } from '@/components/common/ui.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { squarePhoto } from '@/utils/image.js';

export default function PhotoPicker({ name, value, onChange, label = 'photo' }) {
  const input = useRef(null);
  const toast = useToast();
  const pick = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      onChange(await squarePhoto(file));
    } catch (err) {
      toast.bad(err.message);
    }
  };
  return (
    <div className="photo">
      <Avatar name={name || '?'} src={value} size={72} />
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={pick} />
      <Button variant="outline" size="sm" icon={Camera} onClick={() => input.current.click()}>{value ? `Change ${label}` : `Add ${label}`}</Button>
      {value && <Button variant="ghost" size="sm" onClick={() => onChange(null)}>Remove</Button>}
    </div>
  );
}
