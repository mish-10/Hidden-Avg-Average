import type { AppView } from '../types';

interface FooterProps {
  onNavigate: (view: AppView) => void;
  onOpenAuth: (defaultRole?: 'athlete' | 'academy') => void;
}

export function Footer({ onNavigate, onOpenAuth }: FooterProps) {
  const go = (view: AppView) => {
    onNavigate(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#14261E] text-[#EAEFE9] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#274034]">
          <div className="md:col-span-5 space-y-4">
            <p className="inline-flex items-center gap-2.5 font-editorial text-3xl font-semibold tracking-tight text-white">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] shrink-0" aria-hidden="true" />
              KHELSETU
            </p>
            <p className="text-sm text-[#BAC7BF] leading-relaxed max-w-md">
              Connecting India&apos;s grassroots sports community. Bridging talented youth from
              smaller towns with accessible academies, trustworthy coaching, and open trial dates.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-xs font-medium tracking-wider uppercase text-[#8FA397]">
              Explore
            </p>
            <ul className="space-y-2 text-sm text-[#DAE3DD]">
              <li>
                <button type="button" onClick={() => go('academies')} className="hover:text-[#F59E0B] transition-colors cursor-pointer">
                  Academy Directory
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('trials')} className="hover:text-[#F59E0B] transition-colors cursor-pointer">
                  Upcoming Trials
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('athletes')} className="hover:text-[#F59E0B] transition-colors cursor-pointer">
                  Featured Athletes
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('stories')} className="hover:text-[#F59E0B] transition-colors cursor-pointer">
                  Small-Town Stories
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <p className="text-xs font-medium tracking-wider uppercase text-[#8FA397]">
              Participate
            </p>
            <ul className="space-y-2 text-sm text-[#DAE3DD]">
              <li>
                <button type="button" onClick={() => go('ai-match')} className="hover:text-[#F59E0B] transition-colors cursor-pointer">
                  Gemini Academy Matching
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onOpenAuth('athlete')} className="hover:text-[#F59E0B] transition-colors cursor-pointer">
                  Register as an Athlete
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onOpenAuth('academy')} className="hover:text-[#F59E0B] transition-colors cursor-pointer">
                  List Your Academy
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#8FA397]">
          <p>© {new Date().getFullYear()} KHELSETU. Built for India&apos;s grassroots sports community.</p>
          <p>Sample demonstration records are clearly labeled across listings.</p>
        </div>
      </div>
    </footer>
  );
}
