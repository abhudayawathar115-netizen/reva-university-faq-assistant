export function EmptyState({ icon: Icon, title, description, action = null }) {
  return (
    <div className="bg-[#171B29] border border-white/[0.08] rounded-xl p-8 text-center flex flex-col items-center justify-center">
      {Icon && (
        <div className="h-11 w-11 rounded-xl bg-[#A78BFA]/10 border border-[#A78BFA]/20 flex items-center justify-center text-[#A78BFA] mb-3">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
      {description && (
        <p className="text-xs text-slate-400 mt-1 max-w-md">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
