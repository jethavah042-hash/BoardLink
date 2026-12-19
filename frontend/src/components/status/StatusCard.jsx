const styles = {
  healthy: {
    dot: 'bg-emerald-500',
    badge: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  warning: {
    dot: 'bg-amber-500',
    badge: 'border-amber-200 bg-amber-50 text-amber-700',
  },
  error: {
    dot: 'bg-rose-500',
    badge: 'border-rose-200 bg-rose-50 text-rose-700',
  },
  unknown: {
    dot: 'bg-slate-400',
    badge: 'border-slate-200 bg-slate-100 text-slate-600',
  },
  loading: {
    dot: 'animate-pulse bg-sky-500',
    badge: 'border-sky-200 bg-sky-50 text-sky-700',
  },
};

function StatusCard({ title, status, icon }) {
  const state = styles[status.state] ? status.state : 'unknown';
  const stateStyle = styles[state];

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-700">
            {icon}
          </div>
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        </div>
        <div className={`flex shrink-0 items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-bold ${stateStyle.badge}`}>
          <span className={`size-2 rounded-full ${stateStyle.dot}`} aria-hidden="true" />
          {status.label}
        </div>
      </div>
      <p className="mt-5 text-sm leading-6 text-slate-600">{status.detail}</p>
    </article>
  );
}

export default StatusCard;
