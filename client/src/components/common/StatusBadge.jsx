import { STATUS_STYLES } from '../../utils/constants';

export default function StatusBadge({ status }) {
  const style =
    STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap ${style}`}
    >
      {status ? status.replaceAll('_', ' ') : 'UNKNOWN'}
    </span>
  );
}

export function PatientTagBadge({ tag, isWalkIn = false }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {tag === 'FOLLOW_UP' ? (
        <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold tracking-wide text-indigo-700 uppercase">
          Follow-Up
        </span>
      ) : (
        <span className="inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-bold tracking-wide text-teal-700 uppercase">
          New Patient
        </span>
      )}

      {isWalkIn && (
        <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold tracking-wide text-rose-700 uppercase">
          Walk-In
        </span>
      )}
    </div>
  );
}