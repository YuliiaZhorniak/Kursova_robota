import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { LogOut, X, Menu, Coins } from 'lucide-react';
import { NAV_ITEMS, MOBILE_NAV_ITEMS } from '@/lib/navigation';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import UserAvatar from '@/components/UserAvatar';
import { refreshRecurringInstances } from '@/lib/recurringApi';
import { cn } from '@/lib/utils';

function Logo({ compact = false }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-[14px] bg-gradient-to-br from-brand-deep via-brand-deep to-[#2A5A4A] text-white shadow-[0_10px_22px_-10px_rgba(23,63,53,0.7)] ring-1 ring-white/15">
        <Coins className="h-5 w-5" strokeWidth={1.7} />
        <span className="pointer-events-none absolute inset-0 rounded-[14px] ring-1 ring-inset ring-white/10" />
      </div>
      <div className={cn('leading-none', compact && 'hidden')}>
        <p className="font-heading text-[19px] font-semibold tracking-tight text-brand-ink">Скарбничка</p>
        <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-brand-mid">твій фінансовий простір</p>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const displayName = user?.display_name || user?.full_name || user?.email || 'Гість';

  const handleLogout = async () => {
    await base44.auth.logout('/login');
  };

  useEffect(() => {
    refreshRecurringInstances().catch(() => {});
  }, []);

  const navLinkClass = ({ isActive }) =>
    cn(
      'group relative flex items-center gap-3 rounded-[13px] px-3.5 py-2.5 text-[13.5px] font-medium transition-all duration-200',
      isActive
        ? 'bg-brand-emerald/12 text-brand-deep shadow-[inset_0_0_0_1px_rgba(57,118,93,0.18),inset_0_1px_0_0_rgba(255,255,255,0.5)]'
        : 'text-brand-ink/65 hover:bg-brand-soft/50 hover:text-brand-deep active:scale-[0.98]',
    );

  return (
    <div className="relative min-h-screen bg-brand-cream">
      {/* Ambient Liquid Glass gradients */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-32 -top-32 h-[460px] w-[460px] rounded-full bg-brand-olive/20 blur-[130px]" />
        <div className="absolute right-[-10%] top-1/4 h-[420px] w-[420px] rounded-full bg-brand-soft/70 blur-[150px]" />
        <div className="absolute bottom-[-10%] left-1/3 h-[440px] w-[440px] rounded-full bg-brand-emerald/10 blur-[140px]" />
      </div>

      {/* Desktop sidebar */}
      <aside className="glass-spec fixed left-0 top-0 z-40 hidden h-screen w-[268px] flex-col border-r border-white/60 bg-white/55 px-5 py-7 backdrop-blur-2xl lg:flex">
        <Logo />
        <nav className="mt-9 flex-1 space-y-1 overflow-y-auto no-scrollbar">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.path} to={item.path} end={item.path === '/'} className={navLinkClass}>
              {({ isActive }) => (
                <>
                  <item.icon
                    className={cn('h-[18px] w-[18px] shrink-0 transition-colors', isActive ? 'text-brand-emerald' : 'text-brand-mid')}
                    strokeWidth={1.8}
                  />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="glass-spec mt-5 rounded-[18px] border border-white/60 bg-white/45 p-3.5 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <UserAvatar user={user} size={36} className="shrink-0" />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-brand-ink">{displayName}</p>
              <p className="truncate text-[11.5px] text-brand-mid">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="focus-ring mt-3 flex w-full items-center justify-center gap-2 rounded-[12px] border border-brand-sand bg-white/70 py-2 text-[12.5px] font-medium text-brand-ink/70 transition-colors hover:border-brand-emerald/40 hover:text-brand-deep"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.8} /> Вийти
          </button>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="glass-spec sticky top-0 z-30 flex items-center justify-between border-b border-white/50 bg-white/55 px-4 py-3 backdrop-blur-2xl lg:hidden">
        <Logo />
        <button
          onClick={() => setMenuOpen(true)}
          aria-label="Меню"
          className="focus-ring flex h-10 w-10 items-center justify-center rounded-full border border-brand-sand bg-white/70 text-brand-deep"
        >
          <Menu className="h-[18px] w-[18px]" strokeWidth={1.8} />
        </button>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-brand-deep/40 backdrop-blur-[3px]" onClick={() => setMenuOpen(false)} />
          <div className="glass-spec absolute right-0 top-0 flex h-full w-[86%] max-w-[330px] flex-col animate-in slide-in-from-right border-l border-white/60 bg-white/80 px-5 py-5 shadow-2xl backdrop-blur-2xl">
            <div className="flex items-center justify-between">
              <Logo />
              <button
                onClick={() => setMenuOpen(false)}
                aria-label="Закрити"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-brand-deep"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
            <nav className="mt-6 space-y-1" onClick={() => setMenuOpen(false)}>
              {NAV_ITEMS.map((item) => (
                <NavLink key={item.path} to={item.path} end={item.path === '/'} className={navLinkClass}>
                  <item.icon className="h-[18px] w-[18px] shrink-0 text-brand-mid" strokeWidth={1.8} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
            <div className="mt-auto rounded-[18px] border border-brand-sand/70 bg-brand-soft/50 p-3.5">
              <div className="flex items-center gap-3">
                <UserAvatar user={user} size={36} className="shrink-0" />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-brand-ink">{displayName}</p>
                  <p className="truncate text-[11.5px] text-brand-mid">{user?.email}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-[12px] border border-brand-sand bg-white/70 py-2 text-[12.5px] font-medium text-brand-ink/70 transition-colors hover:text-brand-deep"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.8} /> Вийти
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="pb-28 lg:pl-[268px] lg:pb-12">
        <div className="mx-auto w-full max-w-[1240px] px-4 py-5 sm:px-6 sm:py-8 lg:px-10">
          <Outlet />
        </div>
      </main>

      {/* Floating capsule bottom nav (Liquid Glass) */}
      <nav
        className="fixed bottom-3 left-1/2 z-40 -translate-x-1/2 lg:hidden"
        style={{ paddingBottom: 'max(0px, env(safe-area-inset-bottom))' }}
      >
        <div className="glass-spec relative flex max-w-[calc(100vw-1.5rem)] items-center gap-1 rounded-[22px] border border-white/60 bg-white/72 px-2 py-1.5 shadow-[0_14px_38px_-12px_rgba(23,63,53,0.38),inset_0_1px_0_0_rgba(255,255,255,0.7)] backdrop-blur-2xl">
          {MOBILE_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                cn(
                  'flex h-12 w-[52px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-[16px] text-[10px] font-medium transition-all duration-200 sm:w-[58px]',
                  isActive ? 'bg-brand-emerald/15 text-brand-deep' : 'text-brand-mid',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.1 : 1.7} />
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
          <button
            onClick={() => setMenuOpen(true)}
            className="flex h-12 w-[52px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-[16px] text-[10px] font-medium text-brand-mid transition-colors hover:text-brand-deep sm:w-[58px]"
          >
            <Menu className="h-[19px] w-[19px]" strokeWidth={1.7} />
            Ще
          </button>
        </div>
      </nav>
    </div>
  );
}