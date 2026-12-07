import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[#A78BFA] text-[#090B12] hover:bg-[#B79FFF] active:bg-[#9575F7] shadow-sm shadow-[#A78BFA]/20 font-semibold',
  secondary:
    'bg-[#1E2336] text-slate-100 border border-white/10 hover:bg-[#262C42] hover:border-white/20 font-medium',
  outline:
    'bg-transparent text-[#7C9EFF] border border-[#7C9EFF]/40 hover:bg-[#7C9EFF]/10 font-medium',
  ghost:
    'bg-transparent text-slate-300 hover:text-white hover:bg-white/[0.06] font-medium',
  success:
    'bg-[#75D6B0]/15 text-[#75D6B0] border border-[#75D6B0]/30 hover:bg-[#75D6B0]/25 font-medium',
  danger:
    'bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 font-medium',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2 text-sm rounded-lg gap-2',
  lg: 'px-5 py-2.5 text-sm rounded-xl gap-2',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090B12] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
}
