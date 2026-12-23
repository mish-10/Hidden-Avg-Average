import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Calendar,
  Check,
  Columns3,
  Mail,
  MapPin,
  Phone,
  Search,
  X,
} from 'lucide-react';
import type { Academy, Trial } from '../types';
import { INDIAN_STATES, SPORTS_LIST } from '../types';
import { isScholarshipOrFree } from '../lib/readiness';
import { EditorialImage } from './EditorialImage';

interface AcademiesViewProps {
  academies: Academy[];
  trials: Trial[];
  initialSportFilter?: string;
  selectedAcademy: Academy | null;
  onSelectAcademy: (academy: Academy | null) => void;
  savedAcademyIds: Set<string>;
  onToggleSaveAcademy: (academy: Academy) => void;
  onApplyToTrial: (trial: Trial) => void;
  appliedTrialIds: Set<string>;
  initialCompareIds?: string[];
  onClearInitialCompare?: () => void;
}

type AcademySort = 'opportunities' | 'name' | 'state';
type SourceFilter = 'all' | 'live' | 'demo';

export function AcademiesView({
  academies,
  trials,
  initialSportFilter = '',
  selectedAcademy,
  onSelectAcademy,
  savedAcademyIds,
  onToggleSaveAcademy,
  onApplyToTrial,
  appliedTrialIds,
  initialCompareIds,
  onClearInitialCompare,
}: AcademiesViewProps) {
  const [cityQuery, setCityQuery] = useState('');
  const [sportFilter, setSportFilter] = useState(initialSportFilter);
  const [stateFilter, setStateFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [scholarshipOnly, setScholarshipOnly] = useState(false);
  const [sortBy, setSortBy] = useState<AcademySort>('opportunities');

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareNotice, setCompareNotice] = useState<string | null>(null);

  useEffect(() => {
    setSportFilter(initialSportFilter);
  }, [initialSportFilter]);

  useEffect(() => {
    if (initialCompareIds && initialCompareIds.length > 0) {
      setCompareIds(initialCompareIds.slice(0, 3));
      setCompareOpen(true);
      onClearInitialCompare?.();
    }
  }, [initialCompareIds, onClearInitialCompare]);

  const availableStates = useMemo(() => {
    const set = new Set<string>([...INDIAN_STATES]);
    academies.forEach((a) => set.add(a.state));
    return Array.from(set).sort();
  }, [academies]);

  const liveCount = useMemo(() => academies.filter((a) => !a.isSample).length, [academies]);
  const demoCount = useMemo(() => academies.filter((a) => a.isSample).length, [academies]);

  const openCountByAcademy = useMemo(() => {
    const map = new Map<string, number>();
    trials.forEach((t) => {
      if (t.status !== 'Open') return;
      map.set(t.academyId, (map.get(t.academyId) || 0) + 1);
    });
    return map;
  }, [trials]);

  const filtered = useMemo(() => {
    const result = academies.filter((academy) => {
      const q = cityQuery.trim().toLowerCase();
      const matchesCity =
        !q ||
        academy.city.toLowerCase().includes(q) ||
        academy.district.toLowerCase().includes(q) ||
        academy.name.toLowerCase().includes(q) ||
        (academy.facilities || '').toLowerCase().includes(q);
      const matchesSport =
        !sportFilter ||
        academy.sports.some((s) => s.toLowerCase() === sportFilter.toLowerCase());
      const matchesState =
        !stateFilter || academy.state.toLowerCase() === stateFilter.toLowerCase();
      const matchesSource =
        sourceFilter === 'all' ||
        (sourceFilter === 'live' ? !academy.isSample : academy.isSample);
      const matchesFee = !scholarshipOnly || isScholarshipOrFree(academy.feeModel);
      return matchesCity && matchesSport && matchesState && matchesSource && matchesFee;
    });

    return [...result].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'state') {
        const st = a.state.localeCompare(b.state);
        return st !== 0 ? st : a.city.localeCompare(b.city);
      }
      const diff = (openCountByAcademy.get(b.id) || 0) - (openCountByAcademy.get(a.id) || 0);
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    });
  }, [academies, cityQuery, sportFilter, stateFilter, sourceFilter, scholarshipOnly, sortBy, openCountByAcademy]);

  const toggleCompare = (academyId: string) => {
    setCompareNotice(null);
    setCompareIds((prev) => {
      if (prev.includes(academyId)) {
        return prev.filter((id) => id !== academyId);
      }
      if (prev.length >= 3) {
        setCompareNotice('You can compare up to 3 academies side by side.');
        return prev;
      }
      return [...prev, academyId];
    });
  };

  const comparedAcademies = useMemo(
    () => compareIds.map((id) => academies.find((a) => a.id === id)).filter((a): a is Academy => Boolean(a)),
    [compareIds, academies],
  );

  const resetFilters = () => {
    setCityQuery('');
    setSportFilter('');
    setStateFilter('');
    setSourceFilter('all');
    setScholarshipOnly(false);
    setSortBy('opportunities');
  };

  const renderCompareModal = () =>
    compareOpen && comparedAcademies.length > 0 ? (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14261E]/60 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-labelledby="compare-academies-title"
      >
        <div className="w-full max-w-5xl bg-[#F5F6F2] border border-[#D4DDD4] rounded-xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
          <div className="px-6 py-4 border-b border-[#D4DDD4] flex items-center justify-between gap-4 bg-white">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#14532D]">
                Side-by-Side Comparison
              </p>
              <h2 id="compare-academies-title" className="font-editorial text-2xl text-[#14261E]">
                Compare Academies ({comparedAcademies.length})
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setCompareIds([]);
                  setCompareOpen(false);
                }}
                className="text-xs font-medium text-[#5D6B63] hover:text-[#991B1B] cursor-pointer"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="p-2 hover:bg-[#EAEFE9] rounded-lg cursor-pointer"
                aria-label="Close comparison"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="overflow-auto p-6">
            <table className="w-full border-collapse text-left text-xs min-w-[640px]">
              <thead>
                <tr className="border-b border-[#D4DDD4]">
                  <th className="py-3 pr-4 text-[11px] uppercase tracking-wider text-[#5D6B63] w-36 align-top">
                    Details
                  </th>
                  {comparedAcademies.map((acad) => (
                    <th key={acad.id} className="py-3 px-4 align-top">
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-editorial text-lg font-semibold text-[#14261E] leading-snug">
                            {acad.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleCompare(acad.id)}
                            className="text-[#5D6B63] hover:text-[#991B1B] cursor-pointer shrink-0"
                            aria-label={`Remove ${acad.name} from comparison`}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="font-normal text-[#5D6B63]">
                          {acad.city}, {acad.state} · {acad.isSample ? 'Demo Data' : 'Member Academy'}
                        </p>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAE3] text-[#37443D]">
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#14261E] align-top">Sports</td>
                  {comparedAcademies.map((acad) => (
                    <td key={acad.id} className="py-3.5 px-4 align-top">
                      {acad.sports.join(' · ')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#14261E] align-top">
                    Fee &amp; Scholarships
                  </td>
                  {comparedAcademies.map((acad) => (
                    <td key={acad.id} className="py-3.5 px-4 align-top">
                      <span
                        className={
                          isScholarshipOrFree(acad.feeModel)
                            ? 'text-[#1E4D3B] font-medium'
                            : 'text-[#37443D]'
                        }
                      >
                        {acad.feeModel || 'Contact academy directly'}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#14261E] align-top">Facilities</td>
                  {comparedAcademies.map((acad) => (
                    <td key={acad.id} className="py-3.5 px-4 align-top leading-relaxed">
                      {acad.facilities || 'Not specified'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#14261E] align-top">Coaching</td>
                  {comparedAcademies.map((acad) => (
                    <td key={acad.id} className="py-3.5 px-4 align-top leading-relaxed">
                      {acad.coachingInfo}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#14261E] align-top">
                    Open Opportunities
                  </td>
                  {comparedAcademies.map((acad) => {
                    const acadTrials = trials.filter(
                      (t) =>
                        (t.academyId === acad.id ||
                          t.academyName.toLowerCase() === acad.name.toLowerCase()) &&
                        t.status === 'Open',
                    );
                    return (
                      <td key={acad.id} className="py-3.5 px-4 align-top space-y-2">
                        {acadTrials.length === 0 ? (
                          <span className="text-[#5D6B63]">None listed right now</span>
                        ) : (
                          acadTrials.map((trial) => (
                            <div key={trial.id} className="space-y-0.5">
                              <p className="font-medium text-[#14261E]">{trial.title}</p>
                              <p className="text-[11px] font-mono text-[#14532D] tabular-nums">
                                {trial.opportunityType || 'Trial'} · {trial.trialDate}
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  setCompareOpen(false);
                                  onApplyToTrial(trial);
                                }}
                                className="text-[11px] font-semibold text-[#14532D] hover:underline cursor-pointer"
                              >
                                {appliedTrialIds.has(trial.id) ? 'Already applied' : 'View & Apply'}
                              </button>
                            </div>
                          ))
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#14261E] align-top">Contact</td>
                  {comparedAcademies.map((acad) => (
                    <td key={acad.id} className="py-3.5 px-4 align-top space-y-1">
                      {acad.contactPhone ? (
                        <p className="font-mono tabular-nums">{acad.contactPhone}</p>
                      ) : null}
                      {acad.contactEmail ? <p className="break-all">{acad.contactEmail}</p> : null}
                      {!acad.contactPhone && !acad.contactEmail ? (
                        <span className="text-[#5D6B63]">Not listed</span>
                      ) : null}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4" />
                  {comparedAcademies.map((acad) => {
                    const isSaved = savedAcademyIds.has(acad.id);
                    return (
                      <td key={acad.id} className="py-3.5 px-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setCompareOpen(false);
                              onSelectAcademy(acad);
                            }}
                            className="px-3 py-1.5 bg-[#166534] hover:bg-[#14532D] text-white font-semibold rounded-lg cursor-pointer"
                          >
                            Open Page
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleSaveAcademy(acad)}
                            className="px-3 py-1.5 bg-white border border-[#D4DDD4] hover:border-[#166534] text-[#14261E] font-medium rounded-lg cursor-pointer"
                          >
                            {isSaved ? 'Saved' : 'Save'}
                          </button>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    ) : null;

  if (selectedAcademy) {
    const relatedTrials = trials.filter(
      (t) =>
        t.academyId === selectedAcademy.id ||
        t.academyName.toLowerCase() === selectedAcademy.name.toLowerCase(),
    );
    const isSaved = savedAcademyIds.has(selectedAcademy.id);
    const isCompared = compareIds.includes(selectedAcademy.id);

    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {renderCompareModal()}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectAcademy(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#37443D] hover:text-[#14532D] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Academy Directory
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => toggleCompare(selectedAcademy.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                isCompared
                  ? 'bg-[#14261E] border-[#14261E] text-white'
                  : 'bg-white border-[#D4DDD4] text-[#14261E] hover:border-[#166534]'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
              {isCompared ? 'In Compare List' : 'Add to Compare'}
            </button>
            {compareIds.length >= 2 ? (
              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
              >
                Open Compare ({compareIds.length})
              </button>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-6">
            <EditorialImage
              src={selectedAcademy.imageUrl}
              alt={selectedAcademy.name}
              fallbackTitle={selectedAcademy.name}
              fallbackSubtitle={`${selectedAcademy.city}, ${selectedAcademy.state}`}
              className="aspect-[16/10] rounded-xl"
            />

            <div className="space-y-3">
              <p className="text-xs text-[#5D6B63]">
                {selectedAcademy.sports.join(' · ')} · {selectedAcademy.district},{' '}
                {selectedAcademy.state}
                {selectedAcademy.isSample ? ' · Demo Data' : ' · Member Academy'}
              </p>
              <h1 className="font-editorial text-3xl sm:text-4xl text-[#14261E] leading-tight">
                {selectedAcademy.name}
              </h1>
              <p className="text-base text-[#37443D] leading-relaxed">
                {selectedAcademy.description || selectedAcademy.coachingInfo}
              </p>
            </div>

            <div className="pt-6 border-t border-[#D4DDD4] space-y-3">
              <h2 className="font-editorial text-2xl text-[#14261E]">Coaching &amp; Training</h2>
              <p className="text-sm text-[#37443D] leading-relaxed">
                {selectedAcademy.coachingInfo}
              </p>
              {selectedAcademy.facilities ? (
                <p className="text-sm text-[#37443D]">
                  <span className="font-semibold text-[#14261E]">Facilities:</span>{' '}
                  {selectedAcademy.facilities}
                </p>
              ) : null}
              {selectedAcademy.feeModel ? (
                <p className="text-sm text-[#37443D]">
                  <span className="font-semibold text-[#14261E]">Fee &amp; Scholarships:</span>{' '}
                  <span
                    className={
                      isScholarshipOrFree(selectedAcademy.feeModel) ? 'text-[#1E4D3B] font-medium' : ''
                    }
                  >
                    {selectedAcademy.feeModel}
                  </span>
                </p>
              ) : null}
            </div>
          </div>

          <aside className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-[#D4DDD4] rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-editorial text-xl text-[#14261E]">Contact &amp; Location</h2>
                <button
                  type="button"
                  onClick={() => onToggleSaveAcademy(selectedAcademy)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    isSaved
                      ? 'bg-[#ECFDF3] border-[#166534] text-[#14532D]'
                      : 'bg-[#F5F6F2] border-[#D4DDD4] text-[#14261E] hover:border-[#166534]'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#166534]' : ''}`} />
                  {isSaved ? 'Saved' : 'Save Academy'}
                </button>
              </div>

              <dl className="space-y-3 text-sm divide-y divide-[#E3EAE3]">
                <div className="pt-2 first:pt-0 flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" aria-hidden="true" />
                  <dd className="text-[#37443D]">
                    {selectedAcademy.address ||
                      `${selectedAcademy.city}, ${selectedAcademy.district}, ${selectedAcademy.state}`}
                  </dd>
                </div>
                {selectedAcademy.contactEmail ? (
                  <div className="pt-3 flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-[#14532D] shrink-0" aria-hidden="true" />
                    <dd className="text-[#37443D] break-all">{selectedAcademy.contactEmail}</dd>
                  </div>
                ) : null}
                {selectedAcademy.contactPhone ? (
                  <div className="pt-3 flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-[#14532D] shrink-0" aria-hidden="true" />
                    <dd className="font-mono text-[#37443D] tabular-nums">
                      {selectedAcademy.contactPhone}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>

            <div className="bg-[#EAEFE9] border border-[#D4DDD4] rounded-xl p-6 space-y-4">
              <h2 className="font-editorial text-xl text-[#14261E]">Available Opportunities</h2>
              {relatedTrials.length === 0 ? (
                <p className="text-sm text-[#5D6B63]">
                  No active trials or scholarships published by this academy yet. Save this academy
                  to revisit it from your dashboard.
                </p>
              ) : (
                <div className="space-y-4 divide-y divide-[#C8D3C8]">
                  {relatedTrials.map((trial) => {
                    const alreadyApplied = appliedTrialIds.has(trial.id);
                    return (
                      <div key={trial.id} className="pt-4 first:pt-0 space-y-2">
                        <p className="text-xs text-[#5D6B63]">
                          <span className="font-medium text-[#14532D]">
                            {trial.opportunityType || 'Trial'}
                          </span>
                          {' · '}
                          <span className="font-mono tabular-nums">{trial.trialDate}</span>
                        </p>
                        <h3 className="font-editorial text-lg text-[#14261E]">{trial.title}</h3>
                        <p className="text-xs text-[#37443D] flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#5D6B63]" aria-hidden="true" />
                          Apply by {trial.registrationDeadline}
                        </p>
                        <p className="text-xs text-[#37443D]">{trial.eligibility}</p>
                        <button
                          type="button"
                          disabled={alreadyApplied || trial.status !== 'Open'}
                          onClick={() => onApplyToTrial(trial)}
                          className="mt-1 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed bg-[#166534] hover:bg-[#14532D] text-white"
                        >
                          {alreadyApplied
                            ? 'Already Applied'
                            : trial.status === 'Open'
                              ? 'Apply Now'
                              : 'Closed'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-7 pb-24">
      {renderCompareModal()}

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium tracking-wider uppercase text-[#14532D]">
            Academy Directory
          </p>
          <h1 className="font-editorial text-4xl text-[#14261E]">Discover Local Academies</h1>
          <p className="text-sm text-[#37443D] leading-relaxed">
            Filter by sport, town, fees, or live member listings. Select up to 3 academies to
            compare facilities, scholarships, and open trials side by side.
          </p>
        </div>

        {/* Source filter tabs for clear live vs demo distinction */}
        <div className="inline-flex items-center p-1 bg-[#EAEFE9] rounded-lg border border-[#D4DDD4] self-start md:self-auto">
          {(
            [
              { id: 'all', label: `All (${academies.length})` },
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
                  ? 'bg-white text-[#14261E] shadow-xs'
                  : 'text-[#4D5C54] hover:text-[#14261E]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#D4DDD4] rounded-xl p-4 sm:p-5 space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
          <div className="md:col-span-5 relative">
            <Search
              className="w-4 h-4 text-[#5D6B63] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder="City, district, academy name, or facility (e.g. hostel)..."
              className="w-full pl-10 pr-3 py-2.5 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg focus:border-[#166534] focus:outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <select
              value={sportFilter}
              onChange={(e) => setSportFilter(e.target.value)}
              aria-label="Filter by sport"
              className="w-full px-3 py-2.5 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg focus:border-[#166534] focus:outline-none"
            >
              <option value="">All Sports</option>
              {SPORTS_LIST.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              aria-label="Filter by state"
              className="w-full px-3 py-2.5 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg focus:border-[#166534] focus:outline-none"
            >
              <option value="">All States</option>
              {availableStates.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as AcademySort)}
              aria-label="Sort academies"
              className="w-full px-3 py-2.5 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg focus:border-[#166534] focus:outline-none"
            >
              <option value="opportunities">Sort: Most Open Trials</option>
              <option value="name">Sort: Name (A–Z)</option>
              <option value="state">Sort: State &amp; City</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
          <label className="inline-flex items-center gap-2 text-[#37443D] cursor-pointer">
            <input
              type="checkbox"
              checked={scholarshipOnly}
              onChange={(e) => setScholarshipOnly(e.target.checked)}
              className="accent-[#166534]"
            />
            Free, subsidized, or scholarship-supported only
          </label>
          <div className="flex items-center gap-4">
            <span className="text-[#5D6B63] tabular-nums">
              Showing {filtered.length} {filtered.length === 1 ? 'academy' : 'academies'}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="font-medium text-[#14532D] hover:underline cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {compareNotice ? (
        <p className="text-xs text-[#14532D] font-medium">{compareNotice}</p>
      ) : null}

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#D4DDD4] rounded-xl p-12 text-center space-y-3">
          <p className="font-editorial text-2xl text-[#14261E]">No academies match those filters</p>
          <p className="text-sm text-[#5D6B63]">
            Try clearing the search query or switching back to All Listings.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 text-xs font-semibold bg-[#14261E] text-white rounded-lg cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((academy) => {
            const openTrials = openCountByAcademy.get(academy.id) || 0;
            const isSaved = savedAcademyIds.has(academy.id);
            const isCompared = compareIds.includes(academy.id);
            const affordable = isScholarshipOrFree(academy.feeModel);

            return (
              <article
                key={academy.id}
                className={`flex flex-col bg-white border rounded-xl overflow-hidden transition-colors ${
                  isCompared ? 'border-[#166534]' : 'border-[#D4DDD4]'
                }`}
              >
                <EditorialImage
                  src={academy.imageUrl}
                  alt={academy.name}
                  fallbackTitle={academy.city}
                  fallbackSubtitle={academy.sports.join(' · ')}
                  className="aspect-[4/3]"
                />
                <div className="p-5 flex flex-col flex-1 justify-between space-y-4">
                  <div className="space-y-2">
                    <p className="text-xs text-[#5D6B63]">
                      {academy.sports.join(' · ')}
                      {academy.isSample ? ' · Demo Data' : ' · Member Academy'}
                    </p>
                    <h2 className="font-editorial text-xl text-[#14261E] leading-snug">
                      {academy.name}
                    </h2>
                    <p className="text-xs text-[#37443D] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#14532D] shrink-0" aria-hidden="true" />
                      {academy.city}, {academy.state}
                    </p>
                    {academy.feeModel ? (
                      <p
                        className={`text-xs font-medium ${
                          affordable ? 'text-[#1E4D3B]' : 'text-[#4D5C54]'
                        }`}
                      >
                        {academy.feeModel}
                      </p>
                    ) : null}
                    <p className="text-xs text-[#4D5C54] leading-relaxed line-clamp-2">
                      {academy.coachingInfo}
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-[#E3EAE3]">
                    <div className="flex items-center justify-between text-xs text-[#5D6B63]">
                      <span className="tabular-nums">
                        {openTrials} open {openTrials === 1 ? 'opportunity' : 'opportunities'}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleCompare(academy.id)}
                        className={`inline-flex items-center gap-1 font-medium cursor-pointer ${
                          isCompared ? 'text-[#14532D]' : 'text-[#4D5C54] hover:text-[#14261E]'
                        }`}
                      >
                        {isCompared ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            Comparing
                          </>
                        ) : (
                          <>
                            <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
                            Compare
                          </>
                        )}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectAcademy(academy)}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] hover:text-[#0F3F22] cursor-pointer"
                      >
                        View academy
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSaveAcademy(academy)}
                        className="p-2 rounded-lg hover:bg-[#EAEFE9] text-[#37443D] cursor-pointer"
                        aria-label={isSaved ? `Remove ${academy.name} from saved` : `Save ${academy.name}`}
                      >
                        <Bookmark
                          className={`w-4 h-4 ${isSaved ? 'fill-[#166534] text-[#166534]' : ''}`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Floating Comparison Bar */}
      {compareIds.length > 0 && !compareOpen ? (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-2xl w-[calc(100%-2rem)] bg-[#14261E] text-white rounded-xl px-5 py-3 shadow-xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs min-w-0">
            <Columns3 className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
            <span className="truncate">
              <strong className="tabular-nums">{compareIds.length}</strong>/3 selected:{' '}
              {comparedAcademies.map((a) => a.city).join(', ')}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs text-[#D6C9B8] hover:text-white cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={compareIds.length < 2}
              onClick={() => setCompareOpen(true)}
              className="px-4 py-1.5 bg-[#166534] hover:bg-[#EA580C] disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
            >
              Compare Side by Side
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
