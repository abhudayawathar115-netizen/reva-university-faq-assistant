import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Bot,
  FileCheck2,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareHeart,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../ui/Badge';

const STUDENT_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/chat', label: 'AI Assistant', icon: Bot },
  { to: '/faqs', label: 'Browse FAQs', icon: BookOpen },
  { to: '/history', label: 'Chat History', icon: History },
  { to: '/feedback', label: 'My Feedback', icon: MessageSquareHeart },
];

const ADMIN_NAV = [
  { to: '/admin', label: 'Admin Overview', icon: ShieldCheck, end: true },
  { to: '/admin/faqs', label: 'FAQ Management', icon: FileCheck2 },
];

export function AppLayout() {
  const { profile, isAdmin, isMockMode, logout, setDemoRole } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
      isActive
        ? 'bg-[#A78BFA]/15 text-[#A78BFA] border border-[#A78BFA]/25 shadow-xs'
        : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent'
    }`;

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#10131E] border-r border-white/[0.07]">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-white/[0.06] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#A78BFA] to-[#7C9EFF] flex items-center justify-center text-[#090B12] shadow-md shadow-[#A78BFA]/20">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-100 tracking-tight">
              REVA Assistant
            </div>
            <div className="text-[11px] text-[#7C9EFF] font-medium">
              AI for Smart Campus
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Student Workspace
          </p>
          <div className="space-y-1">
            {STUDENT_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </div>

        {isAdmin && (
          <div>
            <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Administration
            </p>
            <div className="space-y-1">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={navLinkClass}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Mock Mode Role Preview Switcher (only active when Supabase env is not set) */}
      {isMockMode && (
        <div className="mx-3 mb-3 p-3 rounded-xl bg-[#171B29] border border-[#7C9EFF]/25 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#7C9EFF] uppercase tracking-wider">
              UI Preview Mode
            </span>
            <Badge tone="secondary">Mock Data</Badge>
          </div>
          <p className="text-[11px] text-slate-400 leading-snug">
            Switch preview role before Supabase backend integration:
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setDemoRole('student');
                navigate('/dashboard');
                setMobileOpen(false);
              }}
              className={`px-2 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                !isAdmin
                  ? 'bg-[#A78BFA] text-[#090B12] font-semibold'
                  : 'bg-[#090B12] text-slate-300 hover:text-white'
              }`}
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => {
                setDemoRole('admin');
                navigate('/admin');
                setMobileOpen(false);
              }}
              className={`px-2 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                isAdmin
                  ? 'bg-[#A78BFA] text-[#090B12] font-semibold'
                  : 'bg-[#090B12] text-slate-300 hover:text-white'
              }`}
            >
              Admin
            </button>
          </div>
        </div>
      )}

      {/* User Footer */}
      <div className="p-3 border-t border-white/[0.06]">
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#171B29]/80 border border-white/[0.06]">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-100 truncate">
              {profile?.full_name || 'REVA User'}
            </p>
            <p className="text-[11px] text-slate-400 truncate capitalize">
              {profile?.role || 'student'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#090B12] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (Mobile + Context strip) */}
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 bg-[#090B12]/90 backdrop-blur-md border-b border-white/[0.07] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.06] cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-xs sm:text-sm font-medium text-slate-300">
              REVA University Smart Campus Portal
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {isMockMode ? (
              <Badge tone="secondary">Mock Mode</Badge>
            ) : (
              <Badge tone="success">Supabase Connected</Badge>
            )}
            <Badge tone={isAdmin ? 'primary' : 'neutral'}>
              {isAdmin ? 'Admin' : 'Student'}
            </Badge>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
