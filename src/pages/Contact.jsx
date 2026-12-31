import { useState } from 'react';
import { CircleCheck, Clock, Mail, MapPin, Phone } from 'lucide-react';
import Scene3D, { Still } from '@/components/common/Scene3D.jsx';
import { Button, Empty, Input, Select, Textarea } from '@/components/common/ui.jsx';
import { useForm } from '@/hooks/useForm.js';
import { SITE } from '@/utils/site.js';
import { email, optional, phone, required } from '@/utils/validate.js';

export default function Contact() {
  const [sent, setSent] = useState(false);
  const f = useForm({ name: '', email: '', phone: '', topic: 'A demo for my gym', message: '' }, { name: required, email: [required, email], phone: optional(phone), message: required });
  const submit = (e) => {
    e.preventDefault();
    if (f.check()) setSent(true);
  };
  return (
    <>
      <section className="band" data-theme="dark"><div className="wrap band-in"><h1 className="display">Tell us about your gym.</h1><Scene3D scene="still" set="air" className="band-scene" fallback={<Still name="air" />} /></div></section>
      <section className="wrap contact">
        <div className="card contact-form">
          {sent ? (
            <Empty icon={CircleCheck} title={`Thanks, ${f.values.name.split(' ')[0]}`} text="This is a demo site, so your message was not sent anywhere. Connect the form to your backend to receive it.">
              <Button variant="outline" onClick={() => { setSent(false); f.set({ message: '' }); }}>Write another</Button>
            </Empty>
          ) : (
            <form onSubmit={submit} noValidate>
              <div className="form-grid">
                <Input label="Your name" autoComplete="name" {...f.bind('name')} />
                <Input label="Email" type="email" autoComplete="email" {...f.bind('email')} />
                <Input label="Phone" required={false} type="tel" autoComplete="tel" {...f.bind('phone')} />
                <Select label="I’d like" options={['A demo for my gym', 'Help with my account', 'Something else']} {...f.bind('topic')} />
                <Textarea label="Message" className="span" rows={5} hint="How many members do you have, and what do you use today?" {...f.bind('message')} />
              </div>
              <div className="form-actions"><Button type="submit">Send message</Button></div>
            </form>
          )}
        </div>
        <ul className="contact-list">
          <li><Mail size={20} aria-hidden /><span><b>Email</b><a href={`mailto:${SITE.email}`}>{SITE.email}</a></span></li>
          <li><Phone size={20} aria-hidden /><span><b>Phone</b><a href={`tel:${SITE.phone.replace(/\s/g, '')}`}>{SITE.phone}</a></span></li>
          <li><MapPin size={20} aria-hidden /><span><b>Office</b>{SITE.address}</span></li>
          <li><Clock size={20} aria-hidden /><span><b>Hours</b>{SITE.hours}</span></li>
        </ul>
      </section>
    </>
  );
}
