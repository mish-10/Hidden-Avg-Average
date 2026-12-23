import { ArrowRight, Calendar, MapPin, Bookmark, Sparkles } from 'lucide-react';
import type { Academy, AppView, AthleteProfile, GrassrootsStory, Trial } from '../types';
import { SPORTS_LIST } from '../types';
import { EDITORIAL_IMAGES } from '../data/sampleData';
import { getDeadlineInfo } from '../lib/readiness';
import { EditorialImage } from './EditorialImage';

interface HomeViewProps {
  academies: Academy[];
  trials: Trial[];
  athletes: AthleteProfile[];
  stories: GrassrootsStory[];
  onNavigate: (view: AppView) => void;
  onFilterBySport: (sport: string) => void;
  onSelectAcademy: (academy: Academy) => void;
  onSelectAthlete: (athlete: AthleteProfile) => void;
  onOpenTrial: (trial: Trial) => void;
  onOpenAuth: (role?: 'athlete' | 'academy') => void;
  onSelectStory: (story: GrassrootsStory) => void;
  onToggleSaveAcademy: (academy: Academy) => void;
  savedAcademyIds: Set<string>;
}

export function HomeView({
  academies,
  trials,
  athletes,
  stories,
  onNavigate,
  onFilterBySport,
  onSelectAcademy,
  onSelectAthlete,
  onOpenTrial,
  onOpenAuth,
  onSelectStory,
  onToggleSaveAcademy,
  savedAcademyIds,
}: HomeViewProps) {
  const featuredAcademies = academies.slice(0, 4);
  const upcomingTrials = trials.filter((t) => t.status === 'Open').slice(0, 4);
  const featuredAthletes = athletes.slice(0, 3);
  const leadStory = stories[0];
  const secondaryStories = stories.slice(1, 4);

  const uniqueCities = new Set(academies.map((a) => a.city)).size;

  return (
    <div className="space-y-20 pb-8">
      {/* 1. Photo-First Editorial Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 lg:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col">
            <EditorialImage
              src={EDITORIAL_IMAGES.heroRunner}
              alt="Young Indian female sprinter launching off starting blocks on a dusty red-earth track at dawn"
              fallbackTitle="Dawn Training, Satara"
              fallbackSubtitle="Grassroots Athletics"
              className="rounded-2xl aspect-[16/10] lg:aspect-auto lg:h-full min-h-[300px] lg:min-h-[430px] shadow-sm"
            />
            <p className="text-xs italic font-editorial text-[#5D6B63] mt-2.5">
              Dawn sprint blocks session on a packed clay athletics ground — representative editorial photography.
            </p>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#D4DDD4] rounded-2xl p-7 sm:p-9 shadow-xs flex flex-col justify-center space-y-6">
            <div className="flex items-center gap-2.5">
              <span className="h-px w-8 bg-[#D97706]" aria-hidden="true" />
              <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#14532D]">
                India&apos;s Grassroots Sports Almanac
              </p>
            </div>
            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.3rem] font-semibold leading-[1.06] tracking-tight text-[#14261E]">
              Every Champion Deserves a Chance.
            </h1>
            <p className="text-[15px] text-[#37443D] leading-relaxed">
              Talent rises on red-earth village tracks, sunlit timber halls, and quiet archery
              fields across India. KHELSETU helps young athletes showcase their journey, discover
              trusted local academies, and step into fair selection trials.
            </p>
            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('academies')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#166534] hover:bg-[#14532D] text-white text-sm font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap"
              >
                Discover Academies
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('ai-match')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#EAEFE9] hover:bg-[#DCE4DC] text-[#14261E] text-sm font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                Get AI Academy Match
              </button>
            </div>
          </div>
        </div>

        {/* Elevated 4-column stat cards below hero */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { value: SPORTS_LIST.length, label: 'Core Olympic & Indian sports' },
            { value: academies.length, label: `Listed academies across ${uniqueCities} towns` },
            { value: upcomingTrials.length, label: 'Open selection trials right now' },
            { value: athletes.length, label: 'Public athlete profiles to scout' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-white border border-[#D4DDD4] border-t-2 border-t-[#D97706] rounded-xl p-5 shadow-xs"
            >
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#14261E] tabular-nums">
                {stat.value}
              </p>
              <p className="text-xs text-[#5D6B63] mt-1 leading-snug">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Browse Sports Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#14532D]">
              Disciplines
            </p>
            <h2 className="font-editorial text-3xl text-[#14261E] mt-1">Browse by Sport</h2>
          </div>
          <p className="text-sm text-[#5D6B63]">Select a discipline to view local academies and open trials.</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {SPORTS_LIST.map((sport) => {
            const count = academies.filter((a) =>
              a.sports.some((s) => s.toLowerCase() === sport.toLowerCase()),
            ).length;
            return (
              <button
                key={sport}
                type="button"
                onClick={() => onFilterBySport(sport)}
                className="group text-left p-4 bg-white border border-[#D4DDD4] hover:border-[#166534] hover:shadow-xs rounded-xl transition-all cursor-pointer"
              >
                <p className="text-sm font-semibold text-[#14261E] group-hover:text-[#14532D] transition-colors">
                  {sport}
                </p>
                <p className="text-xs text-[#5D6B63] mt-1 tabular-nums">
                  {count} {count === 1 ? 'academy' : 'academies'}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Asymmetric Featured Local Academies */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#D4DDD4] pb-4">
          <div>
            <p className="text-xs font-medium tracking-wider uppercase text-[#14532D]">
              Local Coaching
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl text-[#14261E] mt-1">
              Discover Grassroots Academies
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('academies')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] hover:text-[#0F3F22] cursor-pointer whitespace-nowrap"
          >
            View full directory
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {featuredAcademies[0] ? (
            <article className="lg:col-span-7 flex flex-col bg-white border border-[#D4DDD4] rounded-xl overflow-hidden">
              <EditorialImage
                src={featuredAcademies[0].imageUrl}
                alt={featuredAcademies[0].name}
                fallbackTitle={featuredAcademies[0].name}
                fallbackSubtitle={`${featuredAcademies[0].city}, ${featuredAcademies[0].state}`}
                className="aspect-[4/3] w-full"
              />
              <div className="p-6 sm:p-7 flex flex-col flex-1 justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center flex-wrap gap-2 text-xs text-[#5D6B63]">
                    <span>{featuredAcademies[0].sports.join(' · ')}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {featuredAcademies[0].city}, {featuredAcademies[0].state}
                    </span>
                    {featuredAcademies[0].isSample ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#14532D]">Sample Listing</span>
                      </>
                    ) : null}
                  </div>
                  <h3 className="font-editorial text-2xl sm:text-3xl text-[#14261E] leading-snug">
                    {featuredAcademies[0].name}
                  </h3>
                  <p className="text-sm text-[#37443D] leading-relaxed">
                    {featuredAcademies[0].coachingInfo}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-[#E3EAE3]">
                  <button
                    type="button"
                    onClick={() => onSelectAcademy(featuredAcademies[0])}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] hover:text-[#0F3F22] cursor-pointer"
                  >
                    Explore academy
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSaveAcademy(featuredAcademies[0])}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#37443D] hover:text-[#14532D] cursor-pointer"
                    aria-label={`Save ${featuredAcademies[0].name}`}
                  >
                    <Bookmark
                      className={`w-4 h-4 ${
                        savedAcademyIds.has(featuredAcademies[0].id) ? 'fill-[#166534] text-[#166534]' : ''
                      }`}
                    />
                    {savedAcademyIds.has(featuredAcademies[0].id) ? 'Saved' : 'Save'}
                  </button>
                </div>
              </div>
            </article>
          ) : null}

          <div className="lg:col-span-5 flex flex-col justify-between divide-y divide-[#D4DDD4]">
            {featuredAcademies.slice(1).map((academy) => (
              <article key={academy.id} className="py-5 first:pt-0 last:pb-0 flex gap-4">
                <EditorialImage
                  src={academy.imageUrl}
                  alt={academy.name}
                  fallbackTitle={academy.city}
                  fallbackSubtitle={academy.sports[0]}
                  className="w-24 sm:w-28 h-24 sm:h-28 rounded-lg shrink-0"
                />
                <div className="flex flex-col justify-between min-w-0 flex-1 space-y-1.5">
                  <div className="space-y-1">
                    <p className="text-xs text-[#5D6B63] truncate">
                      {academy.sports.join(', ')} · {academy.city}, {academy.state}
                    </p>
                    <h3 className="font-editorial text-lg text-[#14261E] leading-snug line-clamp-2">
                      {academy.name}
                    </h3>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectAcademy(academy)}
                      className="text-xs font-medium text-[#14532D] hover:underline cursor-pointer"
                    >
                      View details
                    </button>
                    {academy.feeModel ? (
                      <span className="text-xs text-[#5D6B63] truncate max-w-[160px]">
                        {academy.feeModel.split('(')[0].trim()}
                      </span>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Upcoming Sports Trials Editorial Schedule */}
      <section className="bg-[#EAEFE9] border-y border-[#D4DDD4] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium tracking-wider uppercase text-[#14532D]">
                Selection Calendar
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl text-[#14261E] mt-1">
                Upcoming Sports Trials
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('trials')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] hover:text-[#0F3F22] cursor-pointer"
            >
              See all open trials
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="divide-y divide-[#C8D3C8] border-t border-b border-[#C8D3C8]">
            {upcomingTrials.map((trial) => {
              const deadline = getDeadlineInfo(trial.registrationDeadline, trial.status);
              return (
                <div
                  key={trial.id}
                  className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
                >
                  <div className="md:col-span-2">
                    <p className="font-mono text-sm font-medium text-[#14532D] tabular-nums flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {trial.trialDate}
                    </p>
                    <p
                      className={`text-xs mt-0.5 tabular-nums ${
                        deadline.urgent
                          ? 'text-[#14532D] font-medium'
                          : 'text-[#5D6B63]'
                      }`}
                    >
                      {deadline.label}
                    </p>
                  </div>
                  <div className="md:col-span-6 space-y-1">
                    <p className="text-xs text-[#5D6B63]">
                      {trial.opportunityType || 'Trial'} · {trial.sport} · {trial.academyName}
                      {trial.isSample ? ' · Demo' : ''}
                    </p>
                    <h3 className="font-editorial text-xl text-[#14261E]">{trial.title}</h3>
                    <p className="text-xs text-[#37443D]">{trial.eligibility}</p>
                  </div>
                  <div className="md:col-span-2 text-xs text-[#37443D] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#5D6B63] shrink-0" aria-hidden="true" />
                    <span>
                      {trial.city}, {trial.state}
                    </span>
                  </div>
                  <div className="md:col-span-2 md:text-right">
                    <button
                      type="button"
                      onClick={() => onOpenTrial(trial)}
                      className="px-4 py-2 text-xs font-semibold text-[#14261E] bg-white border border-[#C0CCC0] hover:border-[#166534] hover:text-[#14532D] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      View &amp; Apply
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Featured Grassroots Athletes */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-wider uppercase text-[#14532D]">
              Emerging Talent
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl text-[#14261E] mt-1">
              Featured Grassroots Athletes
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('athletes')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] hover:text-[#0F3F22] cursor-pointer"
          >
            Browse scout directory
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {featuredAthletes.map((athlete) => (
            <article key={athlete.id} className="space-y-4">
              <button
                type="button"
                onClick={() => onSelectAthlete(athlete)}
                className="block w-full text-left group cursor-pointer space-y-4"
              >
                <EditorialImage
                  src={athlete.photoUrl}
                  alt={`Portrait of ${athlete.name}, ${athlete.sport} athlete from ${athlete.city}`}
                  fallbackTitle={athlete.name}
                  fallbackSubtitle={athlete.sport}
                  className="aspect-[3/4] rounded-xl"
                  imgClassName="object-top"
                />
                <div className="space-y-1.5">
                  <p className="text-xs text-[#5D6B63]">
                    {athlete.sport} · {athlete.city}, {athlete.state} · Age{' '}
                    <span className="tabular-nums">{athlete.age}</span>
                    {athlete.isSample ? ' · Demo Data' : ''}
                  </p>
                  <h3 className="font-editorial text-2xl text-[#14261E] group-hover:text-[#14532D] transition-colors">
                    {athlete.name}
                  </h3>
                  {athlete.personalBests ? (
                    <p className="font-mono text-xs text-[#14532D] tabular-nums">
                      PB: {athlete.personalBests}
                    </p>
                  ) : null}
                  <p className="text-sm text-[#37443D] leading-relaxed line-clamp-2">
                    {athlete.achievements || athlete.experience}
                  </p>
                </div>
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* 6. Stories from Smaller Indian Cities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="border-b border-[#D4DDD4] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium tracking-wider uppercase text-[#14532D]">
              Field Dispatches
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl text-[#14261E] mt-1">
              Stories from Smaller Indian Cities
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('stories')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] hover:text-[#0F3F22] cursor-pointer"
          >
            All stories
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {leadStory ? (
            <article className="lg:col-span-7 space-y-5">
              <button
                type="button"
                onClick={() => onSelectStory(leadStory)}
                className="block w-full text-left group cursor-pointer space-y-4"
              >
                <EditorialImage
                  src={leadStory.imageUrl}
                  alt={leadStory.title}
                  fallbackTitle={leadStory.city}
                  className="aspect-[16/10] rounded-xl"
                />
                <div className="space-y-2">
                  <p className="text-xs text-[#5D6B63]">
                    {leadStory.city}, {leadStory.state} · {leadStory.sport} · {leadStory.readTime}
                  </p>
                  <h3 className="font-editorial text-2xl sm:text-3xl text-[#14261E] group-hover:text-[#14532D] transition-colors leading-tight">
                    {leadStory.title}
                  </h3>
                  <p className="text-sm text-[#37443D] leading-relaxed max-w-2xl">
                    {leadStory.excerpt}
                  </p>
                </div>
              </button>
              <blockquote className="py-5 border-t border-b border-[#D4DDD4] font-editorial italic text-xl text-[#14261E] leading-relaxed">
                &ldquo;{leadStory.pullQuote}&rdquo;
              </blockquote>
            </article>
          ) : null}

          <div className="lg:col-span-5 divide-y divide-[#D4DDD4]">
            {secondaryStories.map((story) => (
              <article key={story.id} className="py-6 first:pt-0">
                <button
                  type="button"
                  onClick={() => onSelectStory(story)}
                  className="w-full text-left group cursor-pointer space-y-2"
                >
                  <p className="text-xs text-[#5D6B63]">
                    {story.city}, {story.state} · {story.sport} · {story.readTime}
                  </p>
                  <h3 className="font-editorial text-xl text-[#14261E] group-hover:text-[#14532D] transition-colors leading-snug">
                    {story.title}
                  </h3>
                  <p className="text-sm text-[#37443D] leading-relaxed line-clamp-2">
                    {story.subtitle}
                  </p>
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Join as Athlete or Academy Callout */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#14261E] text-[#F5F6F2] rounded-2xl p-8 sm:p-12 lg:p-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-medium tracking-wider uppercase text-[#F59E0B]">
              Join the Network
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl text-white leading-tight">
              Build your athlete journey or share your next selection trial.
            </h2>
            <p className="text-sm text-[#D6C9B8] leading-relaxed max-w-xl">
              Athletes create verified profiles with optional guardian approval for minors.
              Academies list coaching facilities and manage trial applications transparently.
            </p>
          </div>
          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3 lg:items-end">
            <button
              type="button"
              onClick={() => onOpenAuth('athlete')}
              className="px-6 py-3 bg-[#166534] hover:bg-[#EA580C] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer sm:w-auto lg:w-64"
            >
              Join as an Athlete
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('academy')}
              className="px-6 py-3 bg-transparent border border-[#6E5F52] hover:border-[#F59E0B] text-[#F5F6F2] text-sm font-semibold rounded-lg transition-colors cursor-pointer sm:w-auto lg:w-64"
            >
              Join as an Academy
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
