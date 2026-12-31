import { Badge } from '@/components/common/ui.jsx';
import { fmtTime } from '@/utils/date.js';

/** Entry and exit times, one line per visit that day. */
export const Visits = ({ visits, live }) => (
  <span className="visits num">
    {visits.map((v, i) => <span key={v.in}>{fmtTime(v.in)} to {v.out ? fmtTime(v.out) : live && i === visits.length - 1 ? <b>now</b> : '—'}</span>)}
  </span>
);
export const InOut = ({ inside }) => <Badge tone={inside ? 'good' : 'neutral'}>{inside ? 'Inside' : 'Checked out'}</Badge>;
