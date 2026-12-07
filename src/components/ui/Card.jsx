export function Card({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={`bg-[#171B29] border border-white/[0.08] rounded-xl ${
        hover
          ? 'transition-colors duration-150 hover:border-[#A78BFA]/35 hover:bg-[#1B2030]'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return (
    <div className={`px-5 py-4 border-b border-white/[0.06] ${className}`}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className = '' }) {
  return (
    <h3 className={`text-base font-semibold text-slate-100 ${className}`}>
      {children}
    </h3>
  );
}

export function CardDescription({ children, className = '' }) {
  return (
    <p className={`text-xs text-slate-400 mt-0.5 ${className}`}>{children}</p>
  );
}

export function CardContent({ children, className = '' }) {
  return <div className={`p-5 ${className}`}>{children}</div>;
}
