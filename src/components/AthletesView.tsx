import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Bookmark,
  Check,
  Copy,
  FileText,
  MapPin,
  MessageSquare,
  Printer,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type { AthleteProfile, Trial } from '../types';
import { AGE_GROUPS, deriveAgeGroup, INDIAN_STATES, SPORTS_LIST } from '../types';
import { buildAthleteProfileSummary, buildInviteMessage } from '../lib/readiness';
import { EditorialImage } from './EditorialImage';

interface AthletesViewProps {
  athletes: AthleteProfile[];
  openTrials?: Trial[];
  recruiterName?: string;
  selectedAthlete: AthleteProfile | null;
  onSelectAthlete: (athlete: AthleteProfile | null) => void;
  savedAthleteIds: Set<string>;
  onToggleSaveAthlete: (athlete: AthleteProfile) => void;
}

type SourceFilter = 'all' | 'live' | 'demo';

function parseCertificateEntry(raw: string): { label: string; url: string | null } {
  const match = raw.match(/^(.*?)\s*\((https?:\/\/[^)]+)\)\s*$/);
  if (match) {
    return { label: match[1].trim() || 'Certificate', url: match[2] };
  }
  if (/^https?:\/\//.test(raw.trim())) {
    return { label: 'Open uploaded document', url: raw.trim() };
  }
  return { label: raw, url: null };
}

export function AthletesView({
  athletes,
  openTrials = [],
  recruiterName = 'KHELSETU Scout / Academy Desk',
  selectedAthlete,
  onSelectAthlete,
  savedAthleteIds,
  onToggleSaveAthlete,
}: AthletesViewProps) {
  const [nameOrCityQuery, setNameOrCityQuery] = useState('');
  const [sportFilter, setSportFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [ageGroupFilter, setAgeGroupFilter] = useState('');
  const [positionQuery, setPositionQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [guardianVerifiedOnly, setGuardianVerifiedOnly] = useState(false);

  const [copiedSummary, setCopiedSummary] = useState(false);
  const [inviteTrialId, setInviteTrialId] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);

  const publicAthletes = useMemo(
    () => athletes.filter((a) => a.visibility !== 'private'),
    [athletes],
  );
  const liveCount = useMemo(() => publicAthletes.filter((a) => !a.isSample).length, [publicAthletes]);
  const demoCount = useMemo(() => publicAthletes.filter((a) => a.isSample).length, [publicAthletes]);

  const availableStates = useMemo(() => {
    const set = new Set<string>([...INDIAN_STATES]);
    publicAthletes.forEach((a) => set.add(a.state));
    return Array.from(set).sort();
  }, [publicAthletes]);

  const filtered = useMemo(() => {
    return publicAthletes.filter((a) => {
      const q = nameOrCityQuery.trim().toLowerCase();
      const matchesText =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q) ||
        a.district.toLowerCase().includes(q) ||
        a.state.toLowerCase().includes(q);
      const sportOk = !sportFilter || a.sport.toLowerCase() === sportFilter.toLowerCase();
      const stateOk = !stateFilter || a.state.toLowerCase() === stateFilter.toLowerCase();
      const effectiveAgeGroup = a.ageGroup || deriveAgeGroup(a.age);
      const ageOk = !ageGroupFilter || effectiveAgeGroup === ageGroupFilter;
      const posOk =
        !positionQuery.trim() ||
        (a.position || '').toLowerCase().includes(positionQuery.trim().toLowerCase());
      const sourceOk =
        sourceFilter === 'all' || (sourceFilter === 'live' ? !a.isSample : a.isSample);
      const safetyOk = !guardianVerifiedOnly || !a.isMinor || a.guardianApproved;
      return matchesText && sportOk && stateOk && ageOk && posOk && sourceOk && safetyOk;
    });
  }, [
    publicAthletes,
    nameOrCityQuery,
    sportFilter,
    stateFilter,
    ageGroupFilter,
    positionQuery,
    sourceFilter,
    guardianVerifiedOnly,
  ]);

  const resetFilters = () => {
    setNameOrCityQuery('');
    setSportFilter('');
    setStateFilter('');
    setAgeGroupFilter('');
    setPositionQuery('');
    setSourceFilter('all');
    setGuardianVerifiedOnly(false);
  };

  if (selectedAthlete) {
    const isSaved = savedAthleteIds.has(selectedAthlete.id);
    const ageGroup = selectedAthlete.ageGroup || deriveAgeGroup(selectedAthlete.age);
    const matchingTrials = openTrials.filter(
      (t) => t.sport.toLowerCase() === selectedAthlete.sport.toLowerCase(),
    );
    const selectableTrials = matchingTrials.length > 0 ? matchingTrials : openTrials;
    const chosenInviteTrial = selectableTrials.find((t) => t.id === inviteTrialId) || selectableTrials[0];

    const handleCopySummary = async () => {
      try {
        await navigator.clipboard.writeText(buildAthleteProfileSummary(selectedAthlete));
        setCopiedSummary(true);
        setTimeout(() => setCopiedSummary(false), 2200);
      } catch {
        // Ignore clipboard errors
      }
    };

    const handleCopyInvite = async () => {
      if (!chosenInviteTrial) return;
      try {
        await navigator.clipboard.writeText(
          buildInviteMessage(selectedAthlete.name, chosenInviteTrial, recruiterName),
        );
        setCopiedInvite(true);
        setTimeout(() => setCopiedInvite(false), 2400);
      } catch {
        // Ignore clipboard errors
      }
    };

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectAthlete(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#4F433A] hover:text-[#9A3412] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Athlete Directory
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleCopySummary()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-[#E6DCCB] hover:border-[#C2410C] text-[#1F1915] rounded-lg cursor-pointer whitespace-nowrap"
            >
              {copiedSummary ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#1E4D3B]" aria-hidden="true" />
                  Summary Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy Summary
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-[#E6DCCB] hover:border-[#C2410C] text-[#1F1915] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Print / PDF Card
            </button>
          </div>
        </div>

        <div className="print-card bg-[#FBF7F0] rounded-xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <EditorialImage
              src={selectedAthlete.photoUrl}
              alt={`Portrait of ${selectedAthlete.name}`}
              fallbackTitle={selectedAthlete.name}
              fallbackSubtitle={selectedAthlete.sport}
              className="aspect-[3/4] rounded-xl"
              imgClassName="object-top"
            />
            <button
              type="button"
              onClick={() => onToggleSaveAthlete(selectedAthlete)}
              className={`no-print w-full py-3 px-4 rounded-lg text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer border ${
                isSaved
                  ? 'bg-[#FFF1E8] border-[#C2410C] text-[#9A3412]'
                  : 'bg-[#1F1915] border-[#1F1915] text-white hover:bg-[#3A2F27]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#C2410C]' : ''}`} />
              {isSaved ? 'Shortlisted (Remove)' : 'Shortlist Athlete'}
            </button>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2 border-b border-[#E6DCCB] pb-5">
              <p className="text-xs text-[#76665A]">
                <span className="text-[#9A3412] font-medium">{selectedAthlete.sport}</span>
                {selectedAthlete.position ? ` · ${selectedAthlete.position}` : ''}
                {` · ${ageGroup} (Age ${selectedAthlete.age})`}
                {selectedAthlete.isSample ? ' · Demo Data' : ' · Member Profile'}
              </p>
              <h1 className="font-editorial text-4xl text-[#1F1915]">{selectedAthlete.name}</h1>
              <p className="text-sm text-[#4F433A] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
                {selectedAthlete.city}, {selectedAthlete.district}, {selectedAthlete.state}
              </p>
            </div>

            {selectedAthlete.bio ? (
              <p className="text-base text-[#362C25] leading-relaxed">{selectedAthlete.bio}</p>
            ) : null}

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-5 border-y border-[#E6DCCB] text-sm">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-[#76665A]">
                  Personal Best Records
                </dt>
                <dd className="font-mono text-sm text-[#9A3412] mt-1 tabular-nums">
                  {selectedAthlete.personalBests || 'Not listed yet'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-[#76665A]">
                  Position / Event
                </dt>
                <dd className="text-[#1F1915] mt-1">
                  {selectedAthlete.position || selectedAthlete.sport}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium uppercase tracking-wider text-[#76665A]">
                  Playing Experience
                </dt>
                <dd className="text-[#4F433A] mt-1 leading-relaxed">{selectedAthlete.experience}</dd>
              </div>
              {selectedAthlete.achievements ? (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium uppercase tracking-wider text-[#76665A] flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-[#9A3412]" aria-hidden="true" />
                    Achievements
                  </dt>
                  <dd className="text-[#4F433A] mt-1 leading-relaxed">
                    {selectedAthlete.achievements}
                  </dd>
                </div>
              ) : null}
              {selectedAthlete.interests ? (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium uppercase tracking-wider text-[#76665A]">
                    Goals &amp; Interests
                  </dt>
                  <dd className="text-[#4F433A] mt-1 leading-relaxed">
                    {selectedAthlete.interests}
                  </dd>
                </div>
              ) : null}
            </dl>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white border border-[#E6DCCB] rounded-xl p-4 space-y-1.5">
                <p className="text-xs font-semibold text-[#1F1915] flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-[#9A3412]" aria-hidden="true" />
                  Contact Preference
                </p>
                <p className="text-xs text-[#4F433A]">
                  {selectedAthlete.contactPreference || 'Coach / Academy Referral Only'}
                </p>
              </div>
              <div className="bg-white border border-[#E6DCCB] rounded-xl p-4 space-y-1.5">
                <p className="text-xs font-semibold text-[#1F1915] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#1E4D3B]" aria-hidden="true" />
                  Safety &amp; Consent
                </p>
                <p className="text-xs text-[#4F433A]">
                  {selectedAthlete.isMinor
                    ? selectedAthlete.guardianApproved
                      ? 'Minor athlete · Guardian approved for public visibility'
                      : 'Minor athlete · Guardian approval pending'
                    : 'Adult athlete · Public recruitment profile'}
                </p>
              </div>
            </div>

            {selectedAthlete.certificateUrls && selectedAthlete.certificateUrls.length > 0 ? (
              <div className="bg-[#F3ECE0] border border-[#E6DCCB] rounded-xl p-5 space-y-2.5">
                <p className="text-xs font-semibold text-[#1F1915] flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
                  Uploaded Certificates &amp; Merit Records
                </p>
                <ul className="space-y-1.5 text-xs text-[#4F433A]">
                  {selectedAthlete.certificateUrls.map((cert, i) => {
                    const parsed = parseCertificateEntry(cert);
                    return (
                      <li key={i} className="break-all">
                        {parsed.url ? (
                          <a
                            href={parsed.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#9A3412] hover:underline font-medium"
                          >
                            {parsed.label}
                          </a>
                        ) : (
                          parsed.label
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {/* Practical Scout / Academy Invite Draft */}
            {selectableTrials.length > 0 ? (
              <div className="no-print bg-white border border-[#E6DCCB] rounded-xl p-5 space-y-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-[#1F1915] flex items-center gap-1.5">
                    <Send className="w-3.5 h-3.5 text-[#9A3412]" aria-hidden="true" />
                    Draft Trial Invitation Message
                  </p>
                  <p className="text-[11px] text-[#76665A]">
                    Copies a respectful, guardian-aware invite with trial date, venue, and required
                    documents.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={chosenInviteTrial?.id || ''}
                    onChange={(e) => setInviteTrialId(e.target.value)}
                    aria-label="Choose opportunity to invite athlete to"
                    className="flex-1 px-3 py-2 text-xs bg-[#FBF7F0] border border-[#E6DCCB] rounded-lg"
                  >
                    {selectableTrials.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} ({t.sport} · {t.trialDate})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleCopyInvite()}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#C2410C] hover:bg-[#9A3412] text-white rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    {copiedInvite ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Invite Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy Invite
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-7">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium tracking-wider uppercase text-[#9A3412]">
            Athlete Discovery &amp; Scouting
          </p>
          <h1 className="font-editorial text-4xl text-[#1F1915]">Search Grassroots Athletes</h1>
          <p className="text-sm text-[#4F433A] leading-relaxed">
            Filter public athlete profiles by name, sport, state, age group, or playing position.
            Open any profile to print a scout card, copy a trial invite, or shortlist talent.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-[#F3ECE0] rounded-lg border border-[#E6DCCB] self-start md:self-auto">
          {(
            [
              { id: 'all', label: `All (${publicAthletes.length})` },
              { id: 'live', label: `Members (${liveCount})` },
              { id: 'demo', label: `Demo (${demoCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSourceFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap tabular-nums transition-colors ${
                sourceFilter === tab.id
                  ? 'bg-white text-[#1F1915] shadow-xs'
                  : 'text-[#5F5044] hover:text-[#1F1915]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Rich Search & Filter Bar */}
      <div className="bg-white border border-[#E6DCCB] rounded-xl p-4 sm:p-5 space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5">
          <div className="lg:col-span-4 relative">
            <Search
              className="w-4 h-4 text-[#76665A] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={nameOrCityQuery}
              onChange={(e) => setNameOrCityQuery(e.target.value)}
              placeholder="Name, city, or district..."
              className="w-full pl-10 pr-3 py-2.5 text-sm bg-[#FBF7F0] border border-[#E6DCCB] rounded-lg focus:border-[#C2410C] focus:outline-none"
            />
          </div>
          <div className="lg:col-span-2">
            <select
              value={sportFilter}
              onChange={(e) => setSportFilter(e.target.value)}
              aria-label="Filter by sport"
              className="w-full px-3 py-2.5 text-sm bg-[#FBF7F0] border border-[#E6DCCB] rounded-lg focus:border-[#C2410C] focus:outline-none"
            >
              <option value="">All Sports</option>
              {SPORTS_LIST.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-2">
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              aria-label="Filter by state"
              className="w-full px-3 py-2.5 text-sm bg-[#FBF7F0] border border-[#E6DCCB] rounded-lg focus:border-[#C2410C] focus:outline-none"
            >
              <option value="">All States</option>
              {availableStates.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-2">
            <select
              value={ageGroupFilter}
              onChange={(e) => setAgeGroupFilter(e.target.value)}
              aria-label="Filter by age group"
              className="w-full px-3 py-2.5 text-sm bg-[#FBF7F0] border border-[#E6DCCB] rounded-lg focus:border-[#C2410C] focus:outline-none"
            >
              <option value="">All Age Groups</option>
              {AGE_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-2">
            <input
              type="text"
              value={positionQuery}
              onChange={(e) => setPositionQuery(e.target.value)}
              placeholder="Position / event..."
              className="w-full px-3 py-2.5 text-sm bg-[#FBF7F0] border border-[#E6DCCB] rounded-lg focus:border-[#C2410C] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
          <label className="inline-flex items-center gap-2 text-[#4F433A] cursor-pointer">
            <input
              type="checkbox"
              checked={guardianVerifiedOnly}
              onChange={(e) => setGuardianVerifiedOnly(e.target.checked)}
              className="accent-[#1E4D3B]"
            />
            Show guardian-approved minors &amp; adult athletes only
          </label>
          <div className="flex items-center gap-4">
            <span className="text-[#76665A] tabular-nums">
              Showing {filtered.length} public {filtered.length === 1 ? 'profile' : 'profiles'}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="font-medium text-[#9A3412] hover:underline cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E6DCCB] rounded-xl p-12 text-center space-y-3">
          <p className="font-editorial text-2xl text-[#1F1915]">No public athlete profiles found</p>
          <p className="text-sm text-[#76665A]">
            Try clearing your sport, state, age group, city, or position filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 text-xs font-semibold bg-[#1F1915] text-white rounded-lg cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((athlete) => {
            const isSaved = savedAthleteIds.has(athlete.id);
            const ageGroup = athlete.ageGroup || deriveAgeGroup(athlete.age);
            return (
              <article
                key={athlete.id}
                className="bg-white border border-[#E6DCCB] rounded-xl overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectAthlete(athlete);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="block text-left cursor-pointer"
                >
                  <EditorialImage
                    src={athlete.photoUrl}
                    alt={`Portrait of ${athlete.name}`}
                    fallbackTitle={athlete.name}
                    fallbackSubtitle={athlete.sport}
                    className="aspect-[4/3]"
                    imgClassName="object-top"
                  />
                </button>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-[#76665A] truncate">
                        {athlete.sport} · {ageGroup}
                        {athlete.isSample ? ' · Demo' : ' · Member'}
                      </p>
                      <button
                        type="button"
                        onClick={() => onToggleSaveAthlete(athlete)}
                        className="p-1.5 rounded-lg hover:bg-[#F3ECE0] text-[#4F433A] cursor-pointer shrink-0"
                        aria-label={isSaved ? `Remove ${athlete.name} from shortlist` : `Shortlist ${athlete.name}`}
                      >
                        <Bookmark
                          className={`w-4 h-4 ${isSaved ? 'fill-[#C2410C] text-[#C2410C]' : ''}`}
                        />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectAthlete(athlete);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-left group cursor-pointer block"
                    >
                      <h2 className="font-editorial text-2xl text-[#1F1915] group-hover:text-[#9A3412] transition-colors">
                        {athlete.name}
                      </h2>
                    </button>
                    {athlete.position ? (
                      <p className="text-xs font-medium text-[#4F433A]">{athlete.position}</p>
                    ) : null}
                    <p className="text-xs text-[#4F433A] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#9A3412] shrink-0" aria-hidden="true" />
                      {athlete.city}, {athlete.state}
                    </p>
                    {athlete.personalBests ? (
                      <p className="font-mono text-xs text-[#9A3412] tabular-nums">
                        PB: {athlete.personalBests}
                      </p>
                    ) : null}
                  </div>

                  <div className="pt-3 border-t border-[#EFE6D8] flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectAthlete(athlete);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="font-semibold text-[#9A3412] hover:underline cursor-pointer"
                    >
                      View full profile
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleSaveAthlete(athlete)}
                      className="font-medium text-[#4F433A] hover:text-[#1F1915] cursor-pointer"
                    >
                      {isSaved ? 'Shortlisted' : 'Shortlist'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
