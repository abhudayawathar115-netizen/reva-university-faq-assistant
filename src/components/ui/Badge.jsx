const BADGE_STYLES = {
  primary: 'bg-[#A78BFA]/15 text-[#A78BFA] border-[#A78BFA]/30',
  secondary: 'bg-[#7C9EFF]/15 text-[#7C9EFF] border-[#7C9EFF]/30',
  success: 'bg-[#75D6B0]/15 text-[#75D6B0] border-[#75D6B0]/30',
  warning: 'bg-amber-400/15 text-amber-300 border-amber-400/30',
  danger: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  neutral: 'bg-white/[0.06] text-slate-300 border-white/10',
};

export function Badge({ children, tone = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
        BADGE_STYLES[tone] || BADGE_STYLES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function ApprovalBadge({ status }) {
  const map = {
    approved: { label: 'Approved', tone: 'success' },
    pending: { label: 'Pending Review', tone: 'warning' },
    rejected: { label: 'Rejected', tone: 'danger' },
  };
  const cfg = map[status] || { label: status || 'Unknown', tone: 'neutral' };
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}

export function ChatStatusBadge({ status }) {
  const map = {
    supported: { label: 'Verified Source', tone: 'success' },
    needs_clarification: { label: 'Needs Clarification', tone: 'secondary' },
    not_found: { label: 'No Verified Match', tone: 'warning' },
  };
  const cfg = map[status];
  if (!cfg) return null;
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}
