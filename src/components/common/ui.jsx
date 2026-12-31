import { lockScroll } from '@/utils/scrollLock.js';
import { memo, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ChevronLeft, ChevronRight, LoaderCircle, Search, X } from 'lucide-react';
import { cx, initials } from '@/utils/format.js';

/* ---------- Button ---------- */
export function Button({ variant = 'primary', size, icon: Icon, iconEnd: IconEnd, loading, className, children, to, href, ...rest }) {
  const cls = cx('btn', `btn-${variant}`, size && `btn-${size}`, className);
  const body = (
    <span className="btn-in">
      {loading ? <LoaderCircle className="spin" size={17} aria-hidden /> : Icon && <Icon size={17} aria-hidden />}
      {children}
      {IconEnd && <IconEnd size={17} aria-hidden className="btn-end" />}
    </span>
  );
  if (to) return <Link to={to} className={cls} {...rest}>{body}</Link>;
  if (href) return <a href={href} className={cls} {...rest}>{body}</a>;
  return <button type="button" className={cls} {...rest} disabled={rest.disabled || loading}>{body}</button>;
}

export function IconButton({ icon: Icon, label, tone, className, ...rest }) {
  return (
    <button type="button" className={cx('icon-btn', tone && `icon-${tone}`, className)} aria-label={label} title={label} {...rest}>
      <Icon size={18} aria-hidden />
    </button>
  );
}

/* ---------- Form fields ---------- */
export function Field({ label, error, hint, required, className, children }) {
  const id = useId();
  const described = error || hint ? `${id}-d` : undefined;
  return (
    <div className={cx('field', error && 'has-error', className)}>
      <label htmlFor={id}>{label}{!required && required !== undefined && <span className="field-opt"> (optional)</span>}</label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': described })}
      {(error || hint) && <p id={described} className={error ? 'field-error' : 'field-hint'}>{error || hint}</p>}
    </div>
  );
}

export function Input({ label, error, hint, required, className, prefix, suffix, ...rest }) {
  return (
    <Field {...{ label, error, hint, required, className }}>
      {(a) => (prefix || suffix
        ? <span className="input input-affix">{prefix && <i>{prefix}</i>}<input {...a} {...rest} />{suffix && <i>{suffix}</i>}</span>
        : <input className="input" {...a} {...rest} />)}
    </Field>
  );
}
export function Textarea({ label, error, hint, required, className, ...rest }) {
  return <Field {...{ label, error, hint, required, className }}>{(a) => <textarea className="input" rows={4} {...a} {...rest} />}</Field>;
}
/** options: ['A', 'B'] or [[value, label]] */
export function Select({ label, error, hint, required, className, options, placeholder, ...rest }) {
  return (
    <Field {...{ label, error, hint, required, className }}>
      {(a) => (
        <select className="input" {...a} {...rest}>
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((o) => {
            const [v, l] = Array.isArray(o) ? o : [o, o];
            return <option key={v} value={v}>{l}</option>;
          })}
        </select>
      )}
    </Field>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search', className }) {
  return (
    <div className={cx('search', className)}>
      <Search size={17} aria-hidden />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
      {value && <button type="button" onClick={() => onChange('')} aria-label="Clear search"><X size={15} /></button>}
    </div>
  );
}

/** Row of choices with one selected. */
export function Segmented({ options, value, onChange, label, className }) {
  return (
    <div className={cx('seg', className)} role="group" aria-label={label}>
      {options.map(([v, l, n]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>
          {l}{n != null && <span className="seg-n num">{n}</span>}
        </button>
      ))}
    </div>
  );
}

/* ---------- Display ---------- */
export const Avatar = memo(function Avatar({ name, src, size = 38 }) {
  const hue = [...(name ?? '')].reduce((s, c) => s + c.charCodeAt(0), 0) % 4;
  return (
    <span className={`avatar av-${hue}`} style={{ '--sz': `${size}px` }} aria-hidden="true">
      {src ? <img src={src} alt="" loading="lazy" /> : initials(name)}
    </span>
  );
});
export const Person = ({ name, sub, src, size }) => (
  <span className="person">
    <Avatar name={name} src={src} size={size} />
    <span><b>{name}</b>{sub && <small>{sub}</small>}</span>
  </span>
);

export const Badge = ({ tone = 'neutral', children }) => <span className={`badge badge-${tone}`}>{children}</span>;
const STATUS = {
  active: ['good', 'Active'], expiring: ['warn', 'Expiring'], expired: ['bad', 'Expired'], inactive: ['neutral', 'Inactive'], draft: ['neutral', 'Draft'],
  pending: ['warn', 'Pending'], approved: ['good', 'Approved'], rejected: ['bad', 'Rejected'], upcoming: ['info', 'Upcoming'],
  inside: ['good', 'Inside'], out: ['neutral', 'Checked out'], open: ['warn', 'Open'], resolved: ['good', 'Resolved'],
};
export const Status = ({ value }) => {
  const [tone, text] = STATUS[value] ?? ['neutral', value];
  return <Badge tone={tone}>{text}</Badge>;
};

export function Card({ title, action, children, className, flush, as: Tag = 'section', ...rest }) {
  return (
    <Tag className={cx('card', flush && 'card-flush', className)} {...rest}>
      {(title || action) && <header className="card-head"><h2>{title}</h2>{action}</header>}
      {children}
    </Tag>
  );
}

export function PageHeader({ title, text, children }) {
  return (
    <header className="page-head">
      <div><h1 className="display">{title}</h1>{text && <p className="muted">{text}</p>}</div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  );
}

export function Empty({ icon: Icon, title, text, art = 'dumbbell', children }) {
  return (
    <div className="empty">
      <span className="empty-art"><img src={`/images/3d/${art}.webp`} alt="" width="118" height="118" loading="lazy" />{Icon && <span className="empty-ic"><Icon size={19} aria-hidden /></span>}</span>
      <h3>{title}</h3>
      {text && <p className="muted">{text}</p>}
      {children}
    </div>
  );
}
export const Skeleton = ({ h = 120, className }) => <div className={cx('skel', className)} style={{ height: h }} aria-hidden="true" />;

/** Loading, error and ready states for a useApi result, in one place. */
export function Load({ state, skeleton, children }) {
  if (state.data != null) return children(state.data);
  if (state.error) {
    return <Empty title="This didn’t load" text={state.error.message}><Button variant="outline" onClick={state.reload}>Try again</Button></Empty>;
  }
  return <div role="status"><span className="sr-only">Loading</span>{skeleton ?? <Skeleton h={320} />}</div>;
}

/** Number that counts up once when it first appears. */
export function CountUp({ value, format = (n) => n.toLocaleString('en-IN') }) {
  const ref = useRef(null);
  const from = useRef(0);
  useEffect(() => {
    const start = from.current;
    from.current = value;
    if (start === value) return undefined;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) {
      ref.current.textContent = format(value);
      return undefined;
    }
    const t0 = performance.now();
    let raf;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / 800);
      if (ref.current) ref.current.textContent = format(Math.round(start + (value - start) * (1 - (1 - p) ** 4)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      from.current = value;
      if (ref.current) ref.current.textContent = format(value);
    };
  }, [value]);
  return <span ref={ref}>{format(value)}</span>;
}

export function Stat({ label, value, note, icon: Icon, to, format, tone }) {
  const body = (
    <>
      <span className="stat-label">{Icon && <Icon size={16} aria-hidden />}{label}</span>
      <strong className="stat-value">{typeof value === 'number' ? <CountUp value={value} format={format} /> : value}</strong>
      {note && <span className="stat-note">{note}</span>}
    </>
  );
  const cls = cx('stat', tone && `stat-${tone}`);
  return to ? <Link to={to} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

export function Facts({ items }) {
  return (
    <dl className="facts">
      {items.filter(Boolean).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v === '' || v == null ? '—' : v}</dd></div>)}
    </dl>
  );
}

/* ---------- Tables ---------- */
export function usePager(rows, size = 10) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const at = Math.min(page, pages);
  return { rows: rows.slice((at - 1) * size, at * size), page: at, pages, setPage, total: rows.length, size };
}

export function Pager({ page, pages, setPage, total, size }) {
  if (pages <= 1) return null;
  return (
    <nav className="pager" aria-label="Pages">
      <span className="small muted num">{(page - 1) * size + 1} to {Math.min(page * size, total)} of {total}</span>
      <IconButton icon={ChevronLeft} label="Previous page" disabled={page === 1} onClick={() => setPage(page - 1)} />
      <span className="small num">Page {page} of {pages}</span>
      <IconButton icon={ChevronRight} label="Next page" disabled={page === pages} onClick={() => setPage(page + 1)} />
    </nav>
  );
}

/**
 * columns: [{ key, label, render, main, actions, align }]
 * On phones each row becomes a card: `main` leads, `actions` close it.
 */
export function Table({ columns, rows, empty, caption, onRow }) {
  if (!rows.length) return empty ?? <Empty title="Nothing here yet" />;
  return (
    <div className="table-wrap">
      <table className="table" role="table">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead role="rowgroup">
          <tr role="row">{columns.map((c) => <th key={c.key} role="columnheader" scope="col" className={c.align && `ta-${c.align}`}>{c.actions ? <span className="sr-only">Actions</span> : c.label}</th>)}</tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((r) => (
            <tr key={r.id} role="row" className={onRow && 'is-link'} onClick={onRow && ((e) => !e.target.closest('button,a,input,select') && onRow(r))}>
              {columns.map((c) => (
                <td key={c.key} role="cell" data-label={c.main || c.actions ? undefined : c.label} className={cx(c.main && 'td-main', c.actions && 'td-actions', c.align && `ta-${c.align}`)}>
                  {c.render ? c.render(r) : r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Dialogs ---------- */
export function Modal({ title, onClose, children, footer, size = 'md', side }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    const unlock = lockScroll();
    return () => {
      unlock();
      d.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={cx('modal', `modal-${size}`, side && 'modal-side')}
      aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
    >
      <div className="modal-in">
        <header className="modal-head"><h2 id={id}>{title}</h2><IconButton icon={X} label="Close" onClick={onClose} /></header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </dialog>
  );
}

export function Confirm({ title, text, action = 'Delete', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    await onConfirm();
    onClose();
  };
  return (
    <Modal title={title} size="sm" onClose={onClose} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button variant="danger" loading={busy} onClick={go}>{action}</Button></>}>
      <p className="muted">{text}</p>
    </Modal>
  );
}

/* ---------- Scroll reveal ---------- */
let io;
const observe = (el) => {
  io ??= new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) {
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    }
  }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  io.observe(el);
  return () => io.unobserve(el);
};
export function Reveal({ as: Tag = 'div', delay = 0, className, children, ...rest }) {
  const ref = useRef(null);
  useEffect(() => observe(ref.current), []);
  return <Tag ref={ref} className={cx('reveal', className)} style={{ '--d': `${delay}ms` }} {...rest}>{children}</Tag>;
}
