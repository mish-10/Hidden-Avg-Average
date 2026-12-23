import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppView, UserAccount } from '../types';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  userAccount: UserAccount | null;
  isSignedIn: boolean;
  onOpenAuth: () => void;
}

const NAV_ITEMS: Array<{ view: AppView; label: string }> = [
  { view: 'home', label: 'Discover' },
  { view: 'academies', label: 'Academies' },
  { view: 'trials', label: 'Trials' },
  { view: 'athletes', label: 'Athletes' },
  { view: 'ai-match', label: 'AI Match' },
];

export function Navbar({
  currentView,
  onNavigate,
  userAccount,
  isSignedIn,
  onOpenAuth,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardLabel =
    userAccount?.role === 'academy'
      ? 'Academy Desk'
      : userAccount?.role === 'scout'
        ? 'Scout Desk'
        : 'Dashboard';

  const handleNav = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F5F6F2]/95 backdrop-blur-sm border-b border-[#D4DDD4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Editorial wordmark with subtle saffron dot */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="inline-flex items-center gap-2 font-editorial text-2xl font-bold tracking-tight text-[#14261E] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#14532D] transition-colors"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] shrink-0" aria-hidden="true" />
          KHELSETU
        </button>

        {/* Zone 2: Pill-grouped single-line text nav links */}
        <nav
          className="hidden md:flex items-center gap-1 p-1 bg-[#EAEFE9]/85 border border-[#D4DDD4] rounded-full text-sm font-medium text-[#37443D]"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              currentView === item.view ||
              (item.view === 'academies' && currentView === 'academy-detail');
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleNav(item.view)}
                className={`whitespace-nowrap shrink-0 px-4 py-1.5 rounded-full cursor-pointer transition-all ${
                  active
                    ? 'bg-white text-[#14532D] font-semibold shadow-xs'
                    : 'hover:text-[#14261E] hover:bg-white/50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="hidden md:flex items-center shrink-0">
          {isSignedIn ? (
            <button
              type="button"
              onClick={() => handleNav('dashboard')}
              className={`px-5 py-2 text-sm font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentView === 'dashboard'
                  ? 'bg-[#166534] text-white hover:bg-[#14532D]'
                  : 'text-white bg-[#14261E] hover:bg-[#1E3A2F]'
              }`}
            >
              {dashboardLabel}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#166534] rounded-full hover:bg-[#14532D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Join Khelsetu
            </button>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 text-[#14261E] hover:bg-[#EAEFE9] rounded-lg cursor-pointer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu panel */}
      {mobileOpen ? (
        <div className="md:hidden border-t border-[#D4DDD4] bg-[#F5F6F2] px-4 py-4 space-y-2">
          {NAV_ITEMS.map((item) => {
            const active = currentView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleNav(item.view)}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                  active
                    ? 'bg-[#ECFDF3] text-[#14532D]'
                    : 'text-[#37443D] hover:bg-[#EAEFE9]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-[#D4DDD4]">
            {isSignedIn ? (
              <button
                type="button"
                onClick={() => handleNav('dashboard')}
                className={`w-full py-2.5 text-sm font-medium text-white rounded-lg cursor-pointer ${
                  currentView === 'dashboard' ? 'bg-[#166534]' : 'bg-[#14261E]'
                }`}
              >
                Open {dashboardLabel}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth();
                }}
                className="w-full py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg cursor-pointer"
              >
                Join Khelsetu
              </button>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
