import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  Database,
  FileText,
  MapPin,
  X,
} from 'lucide-react';
import type { AthleteProfile, OpportunityType, Trial, TrialApplication } from '../types';
import { INDIAN_STATES, OPPORTUNITY_TYPES, SPORTS_LIST } from '../types';
import {
  buildTrialBriefText,
  buildTrialIcs,
  checkTrialEligibility,
  downloadTextFile,
  getDeadlineInfo,
  parseRequiredDocuments,
} from '../lib/readiness';

interface TrialsViewProps {
  trials: Trial[];
  firestoreTrialIds: Set<string>;
  applications: TrialApplication[];
  myAthleteProfile: AthleteProfile | null;
  isSignedIn: boolean;
  initialTrialToApply?: Trial | null;
  onClearInitialTrial?: () => void;
  onOpenAuth: () => void;
  onSeedSampleData: () => Promise<void>;
  seeding: boolean;
  onSubmitApplication: (
    trial: Trial,
    payload: {
      experience: string;
      personalBest: string;
      note: string;
      guardianApproved: boolean;
    },
  ) => Promise<void>;
}

const DOC_CHECK_STORAGE_KEY = 'khelsetu_trial_doc_checks_v1';

const STATUS_STYLE: Record<string, string> = {
  Applied: 'text-[#14261E]',
  'Under Review': 'text-[#14532D]',
  Shortlisted: 'text-[#1E4D3B]',
  'Not Selected': 'text-[#5D6B63]',
};

type TrialSort = 'deadline' | 'date' | 'title';
type SourceFilter = 'all' | 'live' | 'demo';

export function TrialsView({
  trials,
  firestoreTrialIds,
  applications,
  myAthleteProfile,
  isSignedIn,
  initialTrialToApply,
  onClearInitialTrial,
  onOpenAuth,
  onSeedSampleData,
  seeding,
  onSubmitApplication,
}: TrialsViewProps) {
  const [sportFilter, setSportFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<'' | OpportunityType>('');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [sortBy, setSortBy] = useState<TrialSort>('deadline');
  const [cityQuery, setCityQuery] = useState('');
  const [eligibleOnly, setEligibleOnly] = useState(false);

  const [activeTrial, setActiveTrial] = useState<Trial | null>(null);
  const [experience, setExperience] = useState('');
  const [personalBest, setPersonalBest] = useState('');
  const [note, setNote] = useState('');
  const [guardianApproved, setGuardianApproved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});
  const [copiedTrialId, setCopiedTrialId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(DOC_CHECK_STORAGE_KEY);
      if (saved) {
        setCheckedDocs(JSON.parse(saved) as Record<string, boolean>);
      }
    } catch {
      // Ignore storage read errors in restricted browsers
    }
  }, []);

  const toggleDocCheck = (trialId: string, docLabel: string) => {
    const key = `${trialId}::${docLabel}`;
    setCheckedDocs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(DOC_CHECK_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  };

  const appByTrialId = useMemo(() => {
    const map = new Map<string, TrialApplication>();
    applications.forEach((a) => map.set(a.trialId, a));
    return map;
  }, [applications]);

  const availableStates = useMemo(() => {
    const set = new Set<string>([...INDIAN_STATES]);
    trials.forEach((t) => set.add(t.state));
    return Array.from(set).sort();
  }, [trials]);

  const liveCount = useMemo(() => trials.filter((t) => !t.isSample).length, [trials]);
  const demoCount = useMemo(() => trials.filter((t) => t.isSample).length, [trials]);

  const openApply = (trial: Trial) => {
    if (!isSignedIn) {
      onOpenAuth();
      return;
    }
    setActiveTrial(trial);
    setExperience(myAthleteProfile?.experience || '');
    setPersonalBest(myAthleteProfile?.personalBests || '');
    setNote('');
    setGuardianApproved(
      myAthleteProfile ? !myAthleteProfile.isMinor || myAthleteProfile.guardianApproved : false,
    );
    setFormError(null);
  };

  useEffect(() => {
    if (initialTrialToApply) {
      openApply(initialTrialToApply);
      onClearInitialTrial?.();
    }
  }, [initialTrialToApply]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const list = trials.filter((t) => {
      const sportOk = !sportFilter || t.sport.toLowerCase() === sportFilter.toLowerCase();
      const stateOk = !stateFilter || t.state.toLowerCase() === stateFilter.toLowerCase();
      const effectiveType = t.opportunityType || 'Trial';
      const typeOk = !typeFilter || effectiveType === typeFilter;
      const sourceOk =
        sourceFilter === 'all' || (sourceFilter === 'live' ? !t.isSample : t.isSample);
      const q = cityQuery.trim().toLowerCase();
      const cityOk =
        !q ||
        t.city.toLowerCase().includes(q) ||
        t.state.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.academyName.toLowerCase().includes(q);
      const eligOk =
        !eligibleOnly || checkTrialEligibility(t, myAthleteProfile).status === 'eligible';
      return sportOk && stateOk && typeOk && sourceOk && cityOk && eligOk;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'date') return a.trialDate.localeCompare(b.trialDate);
      return a.registrationDeadline.localeCompare(b.registrationDeadline);
    });
  }, [trials, sportFilter, stateFilter, typeFilter, sourceFilter, cityQuery, eligibleOnly, sortBy, myAthleteProfile]);

  const handleCopyBrief = async (trial: Trial) => {
    try {
      await navigator.clipboard.writeText(buildTrialBriefText(trial));
      setCopiedTrialId(trial.id);
      setTimeout(() => setCopiedTrialId((curr) => (curr === trial.id ? null : curr)), 2200);
    } catch {
      // Silent fallback if clipboard blocked
    }
  };

  const handleDownloadCalendar = (trial: Trial) => {
    const safeName = trial.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
    downloadTextFile(`${safeName}.ics`, buildTrialIcs(trial), 'text/calendar;charset=utf-8');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrial) return;
    if (!myAthleteProfile) {
      setFormError('Please create your Athlete Profile in the Dashboard before applying.');
      return;
    }
    if (myAthleteProfile.isMinor && !guardianApproved) {
      setFormError('Guardian approval is required before an athlete under 18 can apply.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await onSubmitApplication(activeTrial, {
        experience: experience.trim(),
        personalBest: personalBest.trim(),
        note: note.trim(),
        guardianApproved: !myAthleteProfile.isMinor || guardianApproved,
      });
      setActiveTrial(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetFilters = () => {
    setSportFilter('');
    setStateFilter('');
    setTypeFilter('');
    setSourceFilter('all');
    setCityQuery('');
    setEligibleOnly(false);
    setSortBy('deadline');
  };

  const activeIsPreviewOnly =
    activeTrial && activeTrial.isSample && !firestoreTrialIds.has(activeTrial.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-7">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium tracking-wider uppercase text-[#14532D]">
            Sports Opportunities &amp; Trial Readiness
          </p>
          <h1 className="font-editorial text-4xl text-[#14261E]">
            Trials, Scholarships &amp; Programmes
          </h1>
          <p className="text-sm text-[#37443D] leading-relaxed">
            Check your sport and age fit before travelling, tick off required documents locally on
            your device, save trial dates to your calendar, and track applications end-to-end.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-[#EAEFE9] rounded-lg border border-[#D4DDD4] self-start md:self-auto">
          {(
            [
              { id: 'all', label: `All (${trials.length})` },
              { id: 'live', label: `Live (${liveCount})` },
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

      {/* Type Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EAEFE9] rounded-lg border border-[#D4DDD4] w-fit">
        <button
          type="button"
          onClick={() => setTypeFilter('')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            typeFilter === ''
              ? 'bg-white text-[#14261E] shadow-xs'
              : 'text-[#4D5C54] hover:text-[#14261E]'
          }`}
        >
          All Types
        </button>
        {OPPORTUNITY_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setTypeFilter(type)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              typeFilter === type
                ? 'bg-white text-[#14261E] shadow-xs'
                : 'text-[#4D5C54] hover:text-[#14261E]'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="bg-white border border-[#D4DDD4] rounded-xl p-4 sm:p-5 space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
          <div className="md:col-span-4">
            <input
              type="text"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder="City, academy, or opportunity title..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg focus:border-[#166534] focus:outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <select
              value={sportFilter}
              onChange={(e) => setSportFilter(e.target.value)}
              aria-label="Filter opportunities by sport"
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
          <div className="md:col-span-3">
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              aria-label="Filter opportunities by state"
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
              onChange={(e) => setSortBy(e.target.value as TrialSort)}
              aria-label="Sort opportunities"
              className="w-full px-3 py-2.5 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg focus:border-[#166534] focus:outline-none"
            >
              <option value="deadline">Sort: Soonest Deadline</option>
              <option value="date">Sort: Trial Date</option>
              <option value="title">Sort: Title (A–Z)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
          <label
            className={`inline-flex items-center gap-2 ${
              myAthleteProfile ? 'text-[#37443D] cursor-pointer' : 'text-[#9A8C7D] cursor-not-allowed'
            }`}
          >
            <input
              type="checkbox"
              disabled={!myAthleteProfile}
              checked={eligibleOnly}
              onChange={(e) => setEligibleOnly(e.target.checked)}
              className="accent-[#166534]"
            />
            Show only likely eligible for my profile
            {!myAthleteProfile ? ' (sign in & save profile)' : ''}
          </label>
          <div className="flex items-center gap-4">
            <span className="text-[#5D6B63] tabular-nums">
              Showing {filtered.length} {filtered.length === 1 ? 'listing' : 'listings'}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="font-medium text-[#14532D] hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-5">
        {filtered.length === 0 ? (
          <div className="bg-white border border-[#D4DDD4] rounded-xl p-12 text-center space-y-3">
            <p className="font-editorial text-2xl text-[#14261E]">No opportunities match your filters</p>
            <p className="text-sm text-[#5D6B63]">Clear your search or eligibility toggle to see all active listings.</p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 text-xs font-semibold bg-[#14261E] text-white rounded-lg cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          filtered.map((trial) => {
            const existingApp = appByTrialId.get(trial.id);
            const oppType = trial.opportunityType || 'Trial';
            const eligibility = checkTrialEligibility(trial, myAthleteProfile);
            const deadline = getDeadlineInfo(trial.registrationDeadline, trial.status);
            const docItems = parseRequiredDocuments(trial.requiredDocuments);
            const checkedCount = docItems.filter((doc) => checkedDocs[`${trial.id}::${doc}`]).length;
            const isCopied = copiedTrialId === trial.id;

            return (
              <article
                key={trial.id}
                className="bg-white border border-[#D4DDD4] rounded-xl p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6"
              >
                <div className="lg:col-span-8 space-y-3.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5D6B63]">
                    <span className="font-semibold text-[#14532D]">{oppType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{trial.sport}</span>
                    <span aria-hidden="true">·</span>
                    <span>{trial.academyName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{trial.status}</span>
                    {trial.posterRole === 'scout' ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Scout Listing</span>
                      </>
                    ) : null}
                    {trial.isSample ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Demo Data</span>
                      </>
                    ) : null}
                  </div>
                  <h2 className="font-editorial text-2xl text-[#14261E]">{trial.title}</h2>
                  {trial.description ? (
                    <p className="text-sm text-[#37443D] leading-relaxed">{trial.description}</p>
                  ) : null}

                  {/* Eligibility pre-check strip */}
                  <div className="pt-2 space-y-1">
                    <p className="text-xs flex items-center gap-1.5 font-medium">
                      {eligibility.status === 'eligible' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#1E4D3B] shrink-0" aria-hidden="true" />
                      ) : eligibility.status === 'review' ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-[#14532D] shrink-0" aria-hidden="true" />
                      ) : null}
                      <span
                        className={
                          eligibility.status === 'eligible'
                            ? 'text-[#1E4D3B]'
                            : eligibility.status === 'review'
                              ? 'text-[#14532D]'
                              : 'text-[#4D5C54]'
                        }
                      >
                        {eligibility.status === 'no-profile'
                          ? 'Eligibility'
                          : `Eligibility check: ${eligibility.label}`}
                      </span>
                    </p>
                    <p className="text-xs text-[#37443D] leading-relaxed">{trial.eligibility}</p>
                    {eligibility.status !== 'no-profile' ? (
                      <p className="text-[11px] text-[#5D6B63]">{eligibility.reason}</p>
                    ) : null}
                  </div>

                  {/* Interactive Document Readiness Checklist */}
                  {docItems.length > 0 ? (
                    <div className="pt-3 border-t border-[#E3EAE3] space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <p className="font-semibold text-[#14261E] flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                          Document Readiness Checklist
                        </p>
                        <span className="font-mono text-[11px] text-[#5D6B63] tabular-nums">
                          {checkedCount}/{docItems.length} ready
                        </span>
                      </div>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {docItems.map((docLabel) => {
                          const isChecked = Boolean(checkedDocs[`${trial.id}::${docLabel}`]);
                          return (
                            <li key={docLabel}>
                              <label className="flex items-start gap-2 text-xs cursor-pointer group">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleDocCheck(trial.id, docLabel)}
                                  className="mt-0.5 accent-[#1E4D3B]"
                                />
                                <span
                                  className={
                                    isChecked
                                      ? 'text-[#5D6B63] line-through'
                                      : 'text-[#37443D] group-hover:text-[#14261E]'
                                  }
                                >
                                  {docLabel}
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ) : null}
                </div>

                <div className="lg:col-span-4 flex flex-col justify-between gap-4 lg:border-l lg:border-[#E3EAE3] lg:pl-6">
                  <div className="space-y-2 text-xs text-[#37443D]">
                    <p className="flex items-center gap-1.5 font-mono text-sm text-[#14261E] tabular-nums">
                      <Calendar className="w-4 h-4 text-[#14532D] shrink-0" aria-hidden="true" />
                      {trial.trialDate}
                    </p>
                    <p
                      className={`tabular-nums ${
                        deadline.urgent
                          ? 'text-[#14532D] font-semibold'
                          : deadline.expired
                            ? 'text-[#5D6B63]'
                            : 'text-[#4D5C54]'
                      }`}
                    >
                      {deadline.label} ({trial.registrationDeadline})
                    </p>
                    <p className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#5D6B63] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        {trial.venue ? `${trial.venue}, ` : ''}
                        {trial.city}, {trial.state}
                      </span>
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {existingApp ? (
                      <div className="space-y-0.5 pb-1">
                        <p className="text-xs text-[#5D6B63]">Your Application Status</p>
                        <p
                          className={`text-sm font-semibold ${
                            STATUS_STYLE[existingApp.status] || 'text-[#14261E]'
                          }`}
                        >
                          {existingApp.status}
                        </p>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={trial.status !== 'Open'}
                        onClick={() => openApply(trial)}
                        className="w-full py-2.5 px-4 bg-[#166534] hover:bg-[#14532D] disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
                      >
                        {trial.status === 'Open' ? 'Apply Now' : 'Registrations Closed'}
                      </button>
                    )}

                    {/* Offline-friendly utility actions */}
                    <div className="flex items-center justify-between gap-2 pt-1 text-xs text-[#4D5C54]">
                      <button
                        type="button"
                        onClick={() => handleDownloadCalendar(trial)}
                        className="inline-flex items-center gap-1.5 hover:text-[#14532D] cursor-pointer whitespace-nowrap"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                        Save .ics
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyBrief(trial)}
                        className="inline-flex items-center gap-1.5 hover:text-[#14532D] cursor-pointer whitespace-nowrap"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#1E4D3B]" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            Copy Brief
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Application Modal */}
      {activeTrial ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14261E]/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-[#F5F6F2] border border-[#D4DDD4] rounded-xl p-6 sm:p-7 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#14532D] font-medium">
                  {activeTrial.opportunityType || 'Trial'} · {activeTrial.academyName}
                </p>
                <h2 className="font-editorial text-2xl text-[#14261E]">{activeTrial.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveTrial(null)}
                className="p-2 hover:bg-[#EAEFE9] rounded-lg cursor-pointer"
                aria-label="Close application form"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeIsPreviewOnly ? (
              <div className="p-4 rounded-lg bg-[#ECFDF3] border border-[#B7E4C7] space-y-3">
                <p className="text-xs text-[#0F3F22] leading-relaxed">
                  This demo listing is currently a local preview and has not been saved into your
                  Firestore database yet. Click below once to save the demo listings into Firestore
                  so you can submit real applications and review them as an academy or scout.
                </p>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={async () => {
                    await onSeedSampleData();
                    setActiveTrial(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#166534] hover:bg-[#14532D] text-white text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-60"
                >
                  <Database className="w-3.5 h-3.5" aria-hidden="true" />
                  {seeding ? 'Saving Demo Data...' : 'Load Demo Opportunities into Firestore'}
                </button>
              </div>
            ) : !myAthleteProfile ? (
              <div className="p-4 rounded-lg bg-[#ECFDF3] border border-[#B7E4C7] text-sm text-[#0F3F22]">
                Create your Athlete Profile in your Dashboard first so your sport, position, age
                group, and guardian approval are attached accurately to this application.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="p-3.5 rounded-lg bg-white border border-[#D4DDD4] text-xs text-[#37443D] space-y-0.5">
                  <p className="font-semibold text-[#14261E]">{myAthleteProfile.name}</p>
                  <p>
                    {myAthleteProfile.sport}
                    {myAthleteProfile.position ? ` (${myAthleteProfile.position})` : ''} ·{' '}
                    {myAthleteProfile.city}, {myAthleteProfile.state} · Age{' '}
                    <span className="tabular-nums">{myAthleteProfile.age}</span>
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#14261E] mb-1">
                    Playing Experience
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D4DDD4] rounded-lg focus:border-[#166534] focus:outline-none"
                    placeholder="Years played, school/district meets..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#14261E] mb-1">
                    Personal Best Record (optional)
                  </label>
                  <input
                    type="text"
                    value={personalBest}
                    onChange={(e) => setPersonalBest(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D4DDD4] rounded-lg focus:border-[#166534] focus:outline-none"
                    placeholder="e.g., 100m: 12.1s, Javelin: 58m"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#14261E] mb-1">
                    Note to Coaches / Scouts (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D4DDD4] rounded-lg focus:border-[#166534] focus:outline-none"
                    placeholder="Confirm travel readiness or documents available..."
                  />
                </div>

                {myAthleteProfile.isMinor ? (
                  <label className="flex items-start gap-2.5 text-xs text-[#37443D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={guardianApproved}
                      onChange={(e) => setGuardianApproved(e.target.checked)}
                      className="mt-0.5 accent-[#166534]"
                    />
                    <span>
                      I confirm my parent or legal guardian approves this application and will
                      accompany or authorize travel if shortlisted.
                    </span>
                  </label>
                ) : null}

                {formError ? (
                  <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-3">
                    {formError}
                  </p>
                ) : null}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTrial(null)}
                    className="px-4 py-2 text-sm text-[#37443D] hover:bg-[#EAEFE9] rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 bg-[#166534] hover:bg-[#14532D] disabled:opacity-60 text-white text-sm font-medium rounded-lg cursor-pointer"
                  >
                    {submitting ? 'Submitting...' : 'Submit Application'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
