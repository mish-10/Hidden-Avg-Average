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
    <header className="sticky top-0 z-40 bg-[#FBF7F0]/95 backdrop-blur-sm border-b border-[#E6DCCB]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line editorial wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-editorial text-2xl font-bold tracking-tight text-[#1F1915] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#9A3412] transition-colors"
        >
          KHELSETU
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4F433A]" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active =
              currentView === item.view ||
              (item.view === 'academies' && currentView === 'academy-detail');
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleNav(item.view)}
                className={`whitespace-nowrap shrink-0 py-1 cursor-pointer transition-colors border-b ${
                  active
                    ? 'text-[#9A3412] border-[#C2410C]'
                    : 'border-transparent hover:text-[#1F1915] hover:border-[#D5C6B0]'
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
              className={`px-5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentView === 'dashboard'
                  ? 'bg-[#C2410C] text-white hover:bg-[#9A3412]'
                  : 'text-white bg-[#1F1915] hover:bg-[#3A2F27]'
              }`}
            >
              {dashboardLabel}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-5 py-2 text-sm font-medium text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Join Khelsetu
            </button>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 text-[#1F1915] hover:bg-[#F3ECE0] rounded-lg cursor-pointer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu panel */}
      {mobileOpen ? (
        <div className="md:hidden border-t border-[#E6DCCB] bg-[#FBF7F0] px-4 py-4 space-y-2">
          {NAV_ITEMS.map((item) => {
            const active = currentView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleNav(item.view)}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                  active
                    ? 'bg-[#FFF1E8] text-[#9A3412]'
                    : 'text-[#4F433A] hover:bg-[#F3ECE0]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-[#E6DCCB]">
            {isSignedIn ? (
              <button
                type="button"
                onClick={() => handleNav('dashboard')}
                className={`w-full py-2.5 text-sm font-medium text-white rounded-lg cursor-pointer ${
                  currentView === 'dashboard' ? 'bg-[#C2410C]' : 'bg-[#1F1915]'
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
                className="w-full py-2.5 text-sm font-medium text-white bg-[#C2410C] rounded-lg cursor-pointer"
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
