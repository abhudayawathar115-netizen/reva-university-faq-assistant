export function Input({
  label,
  error,
  hint,
  id,
  className = '',
  ...props
}) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-medium text-slate-300 tracking-wide"
        >
          {label}
        </label>
      )}
      <input
        id={id}
        className={`w-full rounded-lg bg-[#090B12] border px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:outline-none focus:ring-2 focus:ring-[#A78BFA]/60 focus:border-[#A78BFA] ${
          error ? 'border-rose-500/70' : 'border-white/10 hover:border-white/20'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-rose-400">{error}</p>}
      {!error && hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function Textarea({
  label,
  error,
  hint,
  id,
  rows = 4,
  className = '',
  ...props
}) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-medium text-slate-300 tracking-wide"
        >
          {label}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        className={`w-full rounded-lg bg-[#090B12] border px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:outline-none focus:ring-2 focus:ring-[#A78BFA]/60 focus:border-[#A78BFA] resize-y ${
          error ? 'border-rose-500/70' : 'border-white/10 hover:border-white/20'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-rose-400">{error}</p>}
      {!error && hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function Select({
  label,
  error,
  id,
  children,
  className = '',
  ...props
}) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-medium text-slate-300 tracking-wide"
        >
          {label}
        </label>
      )}
      <select
        id={id}
        className={`w-full rounded-lg bg-[#090B12] border px-3.5 py-2.5 text-sm text-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-[#A78BFA]/60 focus:border-[#A78BFA] ${
          error ? 'border-rose-500/70' : 'border-white/10 hover:border-white/20'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}
