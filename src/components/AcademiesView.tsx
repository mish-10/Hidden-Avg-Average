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
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F1915]/60 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-labelledby="compare-academies-title"
      >
        <div className="w-full max-w-5xl bg-[#FBF7F0] border border-[#E6DCCB] rounded-xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
          <div className="px-6 py-4 border-b border-[#E6DCCB] flex items-center justify-between gap-4 bg-white">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#9A3412]">
                Side-by-Side Comparison
              </p>
              <h2 id="compare-academies-title" className="font-editorial text-2xl text-[#1F1915]">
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
                className="text-xs font-medium text-[#76665A] hover:text-[#991B1B] cursor-pointer"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="p-2 hover:bg-[#F3ECE0] rounded-lg cursor-pointer"
                aria-label="Close comparison"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="overflow-auto p-6">
            <table className="w-full border-collapse text-left text-xs min-w-[640px]">
              <thead>
                <tr className="border-b border-[#E6DCCB]">
                  <th className="py-3 pr-4 text-[11px] uppercase tracking-wider text-[#76665A] w-36 align-top">
                    Details
                  </th>
                  {comparedAcademies.map((acad) => (
                    <th key={acad.id} className="py-3 px-4 align-top">
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-editorial text-lg font-semibold text-[#1F1915] leading-snug">
                            {acad.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleCompare(acad.id)}
                            className="text-[#76665A] hover:text-[#991B1B] cursor-pointer shrink-0"
                            aria-label={`Remove ${acad.name} from comparison`}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="font-normal text-[#76665A]">
                          {acad.city}, {acad.state} · {acad.isSample ? 'Demo Data' : 'Member Academy'}
                        </p>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE6D8] text-[#4F433A]">
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#1F1915] align-top">Sports</td>
                  {comparedAcademies.map((acad) => (
                    <td key={acad.id} className="py-3.5 px-4 align-top">
                      {acad.sports.join(' · ')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#1F1915] align-top">
                    Fee &amp; Scholarships
                  </td>
                  {comparedAcademies.map((acad) => (
                    <td key={acad.id} className="py-3.5 px-4 align-top">
                      <span
                        className={
                          isScholarshipOrFree(acad.feeModel)
                            ? 'text-[#1E4D3B] font-medium'
                            : 'text-[#4F433A]'
                        }
                      >
                        {acad.feeModel || 'Contact academy directly'}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#1F1915] align-top">Facilities</td>
                  {comparedAcademies.map((acad) => (
                    <td key={acad.id} className="py-3.5 px-4 align-top leading-relaxed">
                      {acad.facilities || 'Not specified'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#1F1915] align-top">Coaching</td>
                  {comparedAcademies.map((acad) => (
                    <td key={acad.id} className="py-3.5 px-4 align-top leading-relaxed">
                      {acad.coachingInfo}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#1F1915] align-top">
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
                          <span className="text-[#76665A]">None listed right now</span>
                        ) : (
                          acadTrials.map((trial) => (
                            <div key={trial.id} className="space-y-0.5">
                              <p className="font-medium text-[#1F1915]">{trial.title}</p>
                              <p className="text-[11px] font-mono text-[#9A3412] tabular-nums">
                                {trial.opportunityType || 'Trial'} · {trial.trialDate}
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  setCompareOpen(false);
                                  onApplyToTrial(trial);
                                }}
                                className="text-[11px] font-semibold text-[#9A3412] hover:underline cursor-pointer"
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
                  <td className="py-3.5 pr-4 font-semibold text-[#1F1915] align-top">Contact</td>
                  {comparedAcademies.map((acad) => (
                    <td key={acad.id} className="py-3.5 px-4 align-top space-y-1">
                      {acad.contactPhone ? (
                        <p className="font-mono tabular-nums">{acad.contactPhone}</p>
                      ) : null}
                      {acad.contactEmail ? <p className="break-all">{acad.contactEmail}</p> : null}
                      {!acad.contactPhone && !acad.contactEmail ? (
                        <span className="text-[#76665A]">Not listed</span>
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
                            className="px-3 py-1.5 bg-[#C2410C] hover:bg-[#9A3412] text-white font-semibold rounded-lg cursor-pointer"
                          >
                            Open Page
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleSaveAcademy(acad)}
                            className="px-3 py-1.5 bg-white border border-[#E6DCCB] hover:border-[#C2410C] text-[#1F1915] font-medium rounded-lg cursor-pointer"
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
            className="inline-flex items-center gap-2 text-sm font-medium text-[#4F433A] hover:text-[#9A3412] cursor-pointer"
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
                  ? 'bg-[#1F1915] border-[#1F1915] text-white'
                  : 'bg-white border-[#E6DCCB] text-[#1F1915] hover:border-[#C2410C]'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
              {isCompared ? 'In Compare List' : 'Add to Compare'}
            </button>
            {compareIds.length >= 2 ? (
              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="text-xs font-semibold text-[#9A3412] hover:underline cursor-pointer"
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
              <p className="text-xs text-[#76665A]">
                {selectedAcademy.sports.join(' · ')} · {selectedAcademy.district},{' '}
                {selectedAcademy.state}
                {selectedAcademy.isSample ? ' · Demo Data' : ' · Member Academy'}
              </p>
              <h1 className="font-editorial text-3xl sm:text-4xl text-[#1F1915] leading-tight">
                {selectedAcademy.name}
              </h1>
              <p className="text-base text-[#4F433A] leading-relaxed">
                {selectedAcademy.description || selectedAcademy.coachingInfo}
              </p>
            </div>

            <div className="pt-6 border-t border-[#E6DCCB] space-y-3">
              <h2 className="font-editorial text-2xl text-[#1F1915]">Coaching &amp; Training</h2>
              <p className="text-sm text-[#4F433A] leading-relaxed">
                {selectedAcademy.coachingInfo}
              </p>
              {selectedAcademy.facilities ? (
                <p className="text-sm text-[#4F433A]">
                  <span className="font-semibold text-[#1F1915]">Facilities:</span>{' '}
                  {selectedAcademy.facilities}
                </p>
              ) : null}
              {selectedAcademy.feeModel ? (
                <p className="text-sm text-[#4F433A]">
                  <span className="font-semibold text-[#1F1915]">Fee &amp; Scholarships:</span>{' '}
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
            <div className="bg-white border border-[#E6DCCB] rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-editorial text-xl text-[#1F1915]">Contact &amp; Location</h2>
                <button
                  type="button"
                  onClick={() => onToggleSaveAcademy(selectedAcademy)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    isSaved
                      ? 'bg-[#FFF1E8] border-[#C2410C] text-[#9A3412]'
                      : 'bg-[#FBF7F0] border-[#E6DCCB] text-[#1F1915] hover:border-[#C2410C]'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#C2410C]' : ''}`} />
                  {isSaved ? 'Saved' : 'Save Academy'}
                </button>
              </div>

              <dl className="space-y-3 text-sm divide-y divide-[#EFE6D8]">
                <div className="pt-2 first:pt-0 flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#9A3412] shrink-0 mt-0.5" aria-hidden="true" />
                  <dd className="text-[#4F433A]">
                    {selectedAcademy.address ||
                      `${selectedAcademy.city}, ${selectedAcademy.district}, ${selectedAcademy.state}`}
                  </dd>
                </div>
                {selectedAcademy.contactEmail ? (
                  <div className="pt-3 flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-[#9A3412] shrink-0" aria-hidden="true" />
                    <dd className="text-[#4F433A] break-all">{selectedAcademy.contactEmail}</dd>
                  </div>
                ) : null}
                {selectedAcademy.contactPhone ? (
                  <div className="pt-3 flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-[#9A3412] shrink-0" aria-hidden="true" />
                    <dd className="font-mono text-[#4F433A] tabular-nums">
                      {selectedAcademy.contactPhone}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>

            <div className="bg-[#F3ECE0] border border-[#E6DCCB] rounded-xl p-6 space-y-4">
              <h2 className="font-editorial text-xl text-[#1F1915]">Available Opportunities</h2>
              {relatedTrials.length === 0 ? (
                <p className="text-sm text-[#76665A]">
                  No active trials or scholarships published by this academy yet. Save this academy
                  to revisit it from your dashboard.
                </p>
              ) : (
                <div className="space-y-4 divide-y divide-[#DDD1BF]">
                  {relatedTrials.map((trial) => {
                    const alreadyApplied = appliedTrialIds.has(trial.id);
                    return (
                      <div key={trial.id} className="pt-4 first:pt-0 space-y-2">
                        <p className="text-xs text-[#76665A]">
                          <span className="font-medium text-[#9A3412]">
                            {trial.opportunityType || 'Trial'}
                          </span>
                          {' · '}
                          <span className="font-mono tabular-nums">{trial.trialDate}</span>
                        </p>
                        <h3 className="font-editorial text-lg text-[#1F1915]">{trial.title}</h3>
                        <p className="text-xs text-[#4F433A] flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#76665A]" aria-hidden="true" />
                          Apply by {trial.registrationDeadline}
                        </p>
                        <p className="text-xs text-[#4F433A]">{trial.eligibility}</p>
                        <button
                          type="button"
                          disabled={alreadyApplied || trial.status !== 'Open'}
                          onClick={() => onApplyToTrial(trial)}
                          className="mt-1 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed bg-[#C2410C] hover:bg-[#9A3412] text-white"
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
          <p className="text-xs font-medium tracking-wider uppercase text-[#9A3412]">
            Academy Directory
          </p>
          <h1 className="font-editorial text-4xl text-[#1F1915]">Discover Local Academies</h1>
          <p className="text-sm text-[#4F433A] leading-relaxed">
            Filter by sport, town, fees, or live member listings. Select up to 3 academies to
            compare facilities, scholarships, and open trials side by side.
          </p>
        </div>

        {/* Source filter tabs for clear live vs demo distinction */}
        <div className="inline-flex items-center p-1 bg-[#F3ECE0] rounded-lg border border-[#E6DCCB] self-start md:self-auto">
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
                  ? 'bg-white text-[#1F1915] shadow-xs'
                  : 'text-[#5F5044] hover:text-[#1F1915]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E6DCCB] rounded-xl p-4 sm:p-5 space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
          <div className="md:col-span-5 relative">
            <Search
              className="w-4 h-4 text-[#76665A] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder="City, district, academy name, or facility (e.g. hostel)..."
              className="w-full pl-10 pr-3 py-2.5 text-sm bg-[#FBF7F0] border border-[#E6DCCB] rounded-lg focus:border-[#C2410C] focus:outline-none"
            />
          </div>
          <div className="md:col-span-2">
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
          <div className="md:col-span-2">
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
          <div className="md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as AcademySort)}
              aria-label="Sort academies"
              className="w-full px-3 py-2.5 text-sm bg-[#FBF7F0] border border-[#E6DCCB] rounded-lg focus:border-[#C2410C] focus:outline-none"
            >
              <option value="opportunities">Sort: Most Open Trials</option>
              <option value="name">Sort: Name (A–Z)</option>
              <option value="state">Sort: State &amp; City</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
          <label className="inline-flex items-center gap-2 text-[#4F433A] cursor-pointer">
            <input
              type="checkbox"
              checked={scholarshipOnly}
              onChange={(e) => setScholarshipOnly(e.target.checked)}
              className="accent-[#C2410C]"
            />
            Free, subsidized, or scholarship-supported only
          </label>
          <div className="flex items-center gap-4">
            <span className="text-[#76665A] tabular-nums">
              Showing {filtered.length} {filtered.length === 1 ? 'academy' : 'academies'}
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

      {compareNotice ? (
        <p className="text-xs text-[#9A3412] font-medium">{compareNotice}</p>
      ) : null}

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E6DCCB] rounded-xl p-12 text-center space-y-3">
          <p className="font-editorial text-2xl text-[#1F1915]">No academies match those filters</p>
          <p className="text-sm text-[#76665A]">
            Try clearing the search query or switching back to All Listings.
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
          {filtered.map((academy) => {
            const openTrials = openCountByAcademy.get(academy.id) || 0;
            const isSaved = savedAcademyIds.has(academy.id);
            const isCompared = compareIds.includes(academy.id);
            const affordable = isScholarshipOrFree(academy.feeModel);

            return (
              <article
                key={academy.id}
                className={`flex flex-col bg-white border rounded-xl overflow-hidden transition-colors ${
                  isCompared ? 'border-[#C2410C]' : 'border-[#E6DCCB]'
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
                    <p className="text-xs text-[#76665A]">
                      {academy.sports.join(' · ')}
                      {academy.isSample ? ' · Demo Data' : ' · Member Academy'}
                    </p>
                    <h2 className="font-editorial text-xl text-[#1F1915] leading-snug">
                      {academy.name}
                    </h2>
                    <p className="text-xs text-[#4F433A] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#9A3412] shrink-0" aria-hidden="true" />
                      {academy.city}, {academy.state}
                    </p>
                    {academy.feeModel ? (
                      <p
                        className={`text-xs font-medium ${
                          affordable ? 'text-[#1E4D3B]' : 'text-[#5F5044]'
                        }`}
                      >
                        {academy.feeModel}
                      </p>
                    ) : null}
                    <p className="text-xs text-[#5F5044] leading-relaxed line-clamp-2">
                      {academy.coachingInfo}
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-[#EFE6D8]">
                    <div className="flex items-center justify-between text-xs text-[#76665A]">
                      <span className="tabular-nums">
                        {openTrials} open {openTrials === 1 ? 'opportunity' : 'opportunities'}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleCompare(academy.id)}
                        className={`inline-flex items-center gap-1 font-medium cursor-pointer ${
                          isCompared ? 'text-[#9A3412]' : 'text-[#5F5044] hover:text-[#1F1915]'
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
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9A3412] hover:text-[#7C2D12] cursor-pointer"
                      >
                        View academy
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSaveAcademy(academy)}
                        className="p-2 rounded-lg hover:bg-[#F3ECE0] text-[#4F433A] cursor-pointer"
                        aria-label={isSaved ? `Remove ${academy.name} from saved` : `Save ${academy.name}`}
                      >
                        <Bookmark
                          className={`w-4 h-4 ${isSaved ? 'fill-[#C2410C] text-[#C2410C]' : ''}`}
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
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-2xl w-[calc(100%-2rem)] bg-[#1F1915] text-white rounded-xl px-5 py-3 shadow-xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs min-w-0">
            <Columns3 className="w-4 h-4 text-[#FDBA74] shrink-0" aria-hidden="true" />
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
              className="px-4 py-1.5 bg-[#C2410C] hover:bg-[#EA580C] disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
            >
              Compare Side by Side
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
