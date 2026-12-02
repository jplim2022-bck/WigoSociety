export default function StatusBadge({ status }) {
  const styles = {
    ACTIVE: 'bg-emerald-500/15 text-emerald-400 ring-emerald-500/30',
    PENDING: 'bg-amber-500/15 text-amber-400 ring-amber-500/30',
    INACTIVE: 'bg-zinc-500/15 text-zinc-300 ring-zinc-500/30',
    DEACTIVATED: 'bg-red-500/15 text-red-400 ring-red-500/30',
    URGENT: 'bg-red-500/15 text-red-400 ring-red-500/30',
    IMPORTANT: 'bg-amber-500/15 text-amber-400 ring-amber-500/30',
    NORMAL: 'bg-zinc-500/15 text-zinc-300 ring-zinc-500/30',
    UPCOMING: 'bg-blue-500/15 text-blue-400 ring-blue-500/30',
    ONGOING: 'bg-emerald-500/15 text-emerald-400 ring-emerald-500/30',
    DONE: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
    COMPLETED: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
    CANCELLED: 'bg-red-900/20 text-red-300 ring-red-700/30',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide ring-1 ${
        styles[status] || styles.NORMAL
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'ACTIVE' || status === 'ONGOING' || status === 'DONE' || status === 'COMPLETED'
            ? 'bg-emerald-400'
            : status === 'UPCOMING'
            ? 'bg-blue-400'
            : status === 'DEACTIVATED' || status === 'URGENT'
            ? 'bg-red-400'
            : 'bg-current'
        }`}
      />
      {status}
    </span>
  );
}

