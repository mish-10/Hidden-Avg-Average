import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  FileText,
  Loader2,
  MapPin,
  Sparkles,
} from 'lucide-react';
import type { Academy, AthleteProfile, RecommendationResponse, Trial } from '../types';
import { deriveAgeGroup, INDIAN_STATES, SPORTS_LIST } from '../types';
import { buildTrialIcs, downloadTextFile } from '../lib/readiness';

interface AiMatchViewProps {
  academies: Academy[];
  opportunities: Trial[];
  myAthleteProfile: AthleteProfile | null;
  savedAcademyIds: Set<string>;
  onToggleSaveAcademy: (academy: Academy) => void;
  onSelectAcademy: (academy: Academy) => void;
  onOpenOpportunity: (opportunity: Trial) => void;
  onBrowseManually: () => void;
}

type TravelPref = 'same-state' | 'relocate-for-scholarship' | 'any-india';
type BudgetPref = 'free-or-scholarship' | 'affordable' | 'flexible';

export function AiMatchView({
  academies,
  opportunities,
  myAthleteProfile,
  savedAcademyIds,
  onToggleSaveAcademy,
  onSelectAcademy,
  onOpenOpportunity,
  onBrowseManually,
}: AiMatchViewProps) {
  const [sport, setSport] = useState(myAthleteProfile?.sport || 'Athletics');
  const [age, setAge] = useState(String(myAthleteProfile?.age || 17));
  const [position, setPosition] = useState(myAthleteProfile?.position || '');
  const [city, setCity] = useState(myAthleteProfile?.city || '');
  const [state, setState] = useState(myAthleteProfile?.state || 'Haryana');
  const [experience, setExperience] = useState(myAthleteProfile?.experience || '');
  const [achievements, setAchievements] = useState(myAthleteProfile?.achievements || '');
  const [interests, setInterests] = useState(myAthleteProfile?.interests || '');
  const [travelPreference, setTravelPreference] = useState<TravelPref>('relocate-for-scholarship');
  const [budgetPriority, setBudgetPriority] = useState<BudgetPref>('free-or-scholarship');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RecommendationResponse | null>(null);

  useEffect(() => {
    if (myAthleteProfile) {
      setSport(myAthleteProfile.sport);
      setAge(String(myAthleteProfile.age));
      setPosition(myAthleteProfile.position || '');
      setCity(myAthleteProfile.city);
      setState(myAthleteProfile.state);
      setExperience(myAthleteProfile.experience);
      setAchievements(myAthleteProfile.achievements || '');
      setInterests(myAthleteProfile.interests || '');
    }
  }, [myAthleteProfile]);

  // Quick deterministic summary so athletes immediately see real directory counts for their sport
  const sportStats = useMemo(() => {
    const matchedAcads = academies.filter((a) =>
      a.sports.some((s) => s.toLowerCase() === sport.toLowerCase()),
    );
    const sameStateAcads = matchedAcads.filter(
      (a) => a.state.toLowerCase() === state.toLowerCase(),
    );
    const matchedOpps = opportunities.filter(
      (o) => o.status === 'Open' && o.sport.toLowerCase() === sport.toLowerCase(),
    );
    return {
      academies: matchedAcads.length,
      sameState: sameStateAcads.length,
      openOpps: matchedOpps.length,
    };
  }, [academies, opportunities, sport, state]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    const parsedAge = Number(age);
    if (!Number.isFinite(parsedAge) || parsedAge < 8 || parsedAge > 60) {
      setError('Please enter an age between 8 and 60.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          athlete: {
            sport,
            age: parsedAge,
            ageGroup: deriveAgeGroup(parsedAge),
            position: position.trim(),
            city: city.trim(),
            state,
            experience: experience.trim(),
            achievements: achievements.trim(),
            interests: interests.trim(),
            travelPreference,
            budgetPriority,
          },
          academies: academies.slice(0, 25).map((a) => ({
            id: a.id,
            name: a.name,
            city: a.city,
            state: a.state,
            sports: a.sports,
            coachingInfo: a.coachingInfo,
            facilities: a.facilities || '',
            feeModel: a.feeModel || '',
          })),
          opportunities: opportunities
            .filter((o) => o.status === 'Open')
            .slice(0, 25)
            .map((o) => ({
              id: o.id,
              title: o.title,
              opportunityType: o.opportunityType || 'Trial',
              sport: o.sport,
              academyName: o.academyName,
              city: o.city,
              state: o.state,
              eligibility: o.eligibility,
              requiredDocuments: o.requiredDocuments,
              trialDate: o.trialDate,
              registrationDeadline: o.registrationDeadline,
            })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.error ||
            'Gemini recommendations are unavailable right now. Please browse academies and opportunities manually.',
        );
      }

      setResult(data as RecommendationResponse);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to fetch recommendations right now. Please browse manually.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="space-y-2 max-w-2xl">
        <p className="text-xs font-medium tracking-wider uppercase text-[#9A3412]">
          Practical Decision Support
        </p>
        <h1 className="font-editorial text-4xl text-[#1F1915]">
          AI Academy &amp; Opportunity Matching
        </h1>
        <p className="text-sm text-[#4F433A] leading-relaxed">
          Gemini compares your profile, budget priority, and travel flexibility against real
          academies and open trials—returning exact matches, honest gaps to verify before
          travelling, and documents to prepare.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-[#E6DCCB] rounded-xl p-6 space-y-4"
        >
          {myAthleteProfile ? (
            <p className="text-xs text-[#1E4D3B] bg-[#EBF5F0] border border-[#B7DEC9] rounded-lg px-3 py-2">
              Pre-filled from your saved profile ({myAthleteProfile.name}).
            </p>
          ) : null}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#1F1915] mb-1">
                Preferred Sport
              </label>
              <select
                value={sport}
                onChange={(e) => setSport(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FBF7F0] border border-[#E6DCCB] rounded-lg focus:border-[#C2410C] focus:outline-none"
              >
                {SPORTS_LIST.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1F1915] mb-1">Age</label>
              <input
                type="number"
                required
                min={8}
                max={60}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FBF7F0] border border-[#E6DCCB] rounded-lg focus:border-[#C2410C] focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1F1915] mb-1">
              Position / Event (optional)
            </label>
            <input
              type="text"
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              placeholder="e.g., 200m Sprinter, Left Raider, Recurve Archer"
              className="w-full px-3 py-2 text-sm bg-[#FBF7F0] border border-[#E6DCCB] rounded-lg focus:border-[#C2410C] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#1F1915] mb-1">City / Town</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g., Satara"
                className="w-full px-3 py-2 text-sm bg-[#FBF7F0] border border-[#E6DCCB] rounded-lg focus:border-[#C2410C] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1F1915] mb-1">State</label>
              <select
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FBF7F0] border border-[#E6DCCB] rounded-lg focus:border-[#C2410C] focus:outline-none"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#1F1915] mb-1">
                Travel Preference
              </label>
              <select
                value={travelPreference}
                onChange={(e) => setTravelPreference(e.target.value as TravelPref)}
                className="w-full px-3 py-2 text-xs bg-[#FBF7F0] border border-[#E6DCCB] rounded-lg focus:border-[#C2410C] focus:outline-none"
              >
                <option value="same-state">Prefer same state</option>
                <option value="relocate-for-scholarship">Relocate for hostel/scholarship</option>
                <option value="any-india">Open anywhere in India</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1F1915] mb-1">
                Budget Priority
              </label>
              <select
                value={budgetPriority}
                onChange={(e) => setBudgetPriority(e.target.value as BudgetPref)}
                className="w-full px-3 py-2 text-xs bg-[#FBF7F0] border border-[#E6DCCB] rounded-lg focus:border-[#C2410C] focus:outline-none"
              >
                <option value="free-or-scholarship">Free / scholarship first</option>
                <option value="affordable">Subsidized / low-cost</option>
                <option value="flexible">Flexible budget</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1F1915] mb-1">
              Playing Experience
            </label>
            <textarea
              required
              rows={2}
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              placeholder="e.g., 2 years competing in school 400m and district relays."
              className="w-full px-3 py-2 text-sm bg-[#FBF7F0] border border-[#E6DCCB] rounded-lg focus:border-[#C2410C] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1F1915] mb-1">
              Achievements (optional)
            </label>
            <input
              type="text"
              value={achievements}
              onChange={(e) => setAchievements(e.target.value)}
              placeholder="e.g., District silver medal, inter-school finalist"
              className="w-full px-3 py-2 text-sm bg-[#FBF7F0] border border-[#E6DCCB] rounded-lg focus:border-[#C2410C] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1F1915] mb-1">
              Interests &amp; Goals (optional)
            </label>
            <input
              type="text"
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              placeholder="e.g., Equipment loan, residential meals, morning batch"
              className="w-full px-3 py-2 text-sm bg-[#FBF7F0] border border-[#E6DCCB] rounded-lg focus:border-[#C2410C] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Evaluating options...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                Get Grounded Recommendations
              </>
            )}
          </button>

          <p className="text-xs text-[#76665A] text-center tabular-nums">
            Live directory check: {sportStats.academies} {sport} academies ({sportStats.sameState}{' '}
            in {state}) · {sportStats.openOpps} open opportunities.
          </p>
        </form>

        <div className="lg:col-span-7 space-y-6">
          {error ? (
            <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-6 space-y-3">
              <div className="flex items-start gap-2.5 text-[#991B1B]">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold">Recommendation Service Unavailable</p>
                  <p className="text-sm leading-relaxed">{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onBrowseManually}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9A3412] hover:underline cursor-pointer"
              >
                Browse Academies Manually
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {!result && !error && !loading ? (
            <div className="bg-[#F3ECE0] border border-[#E6DCCB] rounded-xl p-8 sm:p-10 space-y-4">
              <h2 className="font-editorial text-2xl text-[#1F1915]">
                Honest trade-offs, not generic hype
              </h2>
              <p className="text-sm text-[#4F433A] leading-relaxed">
                Alongside best-matching academies and open trials, each recommendation lists exact
                strengths, practical details to verify before travelling (such as hostel beds,
                equipment loans, or travel distance), and documents you should pack.
              </p>
              <button
                type="button"
                onClick={onBrowseManually}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9A3412] hover:underline cursor-pointer pt-1"
              >
                Or browse the full directory manually
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {result ? (
            <div className="space-y-8">
              {result.overallGuidance ? (
                <div className="bg-[#FFF1E8] border border-[#F5C5A3] rounded-xl p-5 space-y-1">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#9A3412]">
                    Advisor Summary
                  </p>
                  <p className="text-sm text-[#3F200E] leading-relaxed">{result.overallGuidance}</p>
                </div>
              ) : null}

              {result.recommendations.length > 0 ? (
                <div className="space-y-4">
                  <h2 className="font-editorial text-2xl text-[#1F1915]">Recommended Academies</h2>
                  {result.recommendations.map((rec, index) => {
                    const matchedAcademy = academies.find((a) => a.id === rec.academyId);
                    const isSaved = matchedAcademy ? savedAcademyIds.has(matchedAcademy.id) : false;
                    return (
                      <article
                        key={rec.academyId}
                        className="bg-white border border-[#E6DCCB] rounded-xl p-6 space-y-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <p className="text-xs text-[#76665A] flex items-center gap-1.5">
                              <span className="font-mono text-[#9A3412]">0{index + 1}.</span>
                              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                              {rec.location}
                            </p>
                            <h3 className="font-editorial text-2xl text-[#1F1915]">
                              {rec.academyName}
                            </h3>
                          </div>
                          {matchedAcademy ? (
                            <button
                              type="button"
                              onClick={() => onToggleSaveAcademy(matchedAcademy)}
                              className="p-2 rounded-lg hover:bg-[#F3ECE0] text-[#4F433A] cursor-pointer shrink-0"
                              aria-label={isSaved ? `Remove ${rec.academyName} from saved` : `Save ${rec.academyName}`}
                              title={isSaved ? 'Saved' : 'Save academy'}
                            >
                              <Bookmark
                                className={`w-4 h-4 ${isSaved ? 'fill-[#C2410C] text-[#C2410C]' : ''}`}
                              />
                            </button>
                          ) : null}
                        </div>

                        <p className="text-sm text-[#4F433A] leading-relaxed">{rec.fitReason}</p>

                        {rec.strengths && rec.strengths.length > 0 ? (
                          <div className="space-y-1">
                            <p className="text-xs font-semibold text-[#1E4D3B] flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Why it fits
                            </p>
                            <ul className="space-y-0.5 text-xs text-[#4F433A] list-disc pl-5">
                              {rec.strengths.map((item, i) => (
                                <li key={i}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        ) : null}

                        {rec.gapsToCheck && rec.gapsToCheck.length > 0 ? (
                          <div className="space-y-1">
                            <p className="text-xs font-semibold text-[#9A3412] flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                              Verify before travelling
                            </p>
                            <ul className="space-y-0.5 text-xs text-[#5F5044] list-disc pl-5">
                              {rec.gapsToCheck.map((gap, i) => (
                                <li key={i}>{gap}</li>
                              ))}
                            </ul>
                          </div>
                        ) : null}

                        {rec.nextSteps.length > 0 ? (
                          <div className="pt-2 border-t border-[#EFE6D8] space-y-1">
                            <p className="text-[11px] uppercase tracking-wider text-[#76665A]">
                              Next Steps
                            </p>
                            <ul className="space-y-1 text-xs text-[#4F433A] list-disc pl-5">
                              {rec.nextSteps.map((step, i) => (
                                <li key={i}>{step}</li>
                              ))}
                            </ul>
                          </div>
                        ) : null}

                        {matchedAcademy ? (
                          <button
                            type="button"
                            onClick={() => onSelectAcademy(matchedAcademy)}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9A3412] hover:text-[#7C2D12] cursor-pointer"
                          >
                            Open Academy Page
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                          </button>
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              ) : null}

              {result.opportunityRecommendations && result.opportunityRecommendations.length > 0 ? (
                <div className="space-y-4">
                  <h2 className="font-editorial text-2xl text-[#1F1915]">
                    Recommended Opportunities
                  </h2>
                  {result.opportunityRecommendations.map((opp, index) => {
                    const matchedOpp = opportunities.find((o) => o.id === opp.opportunityId);
                    return (
                      <article
                        key={opp.opportunityId}
                        className="bg-white border border-[#E6DCCB] rounded-xl p-6 space-y-4"
                      >
                        <div className="space-y-1">
                          <p className="text-xs text-[#76665A] flex items-center gap-1.5">
                            <span className="font-mono text-[#9A3412]">0{index + 1}.</span>
                            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {opp.opportunityType} · {opp.academyName} · {opp.location}
                            </span>
                          </p>
                          <h3 className="font-editorial text-2xl text-[#1F1915]">{opp.title}</h3>
                        </div>
                        <p className="text-sm text-[#4F433A] leading-relaxed">{opp.fitReason}</p>

                        {opp.documentsToPrepare && opp.documentsToPrepare.length > 0 ? (
                          <div className="space-y-1">
                            <p className="text-xs font-semibold text-[#1F1915] flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5 text-[#9A3412]" aria-hidden="true" />
                              Documents to prepare
                            </p>
                            <ul className="space-y-0.5 text-xs text-[#4F433A] list-disc pl-5">
                              {opp.documentsToPrepare.map((docItem, i) => (
                                <li key={i}>{docItem}</li>
                              ))}
                            </ul>
                          </div>
                        ) : null}

                        {opp.gapsToCheck && opp.gapsToCheck.length > 0 ? (
                          <div className="space-y-1">
                            <p className="text-xs font-semibold text-[#9A3412] flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                              Details to confirm
                            </p>
                            <ul className="space-y-0.5 text-xs text-[#5F5044] list-disc pl-5">
                              {opp.gapsToCheck.map((gap, i) => (
                                <li key={i}>{gap}</li>
                              ))}
                            </ul>
                          </div>
                        ) : null}

                        {opp.nextSteps.length > 0 ? (
                          <div className="pt-2 border-t border-[#EFE6D8] space-y-1">
                            <p className="text-[11px] uppercase tracking-wider text-[#76665A]">
                              Next Steps
                            </p>
                            <ul className="space-y-1 text-xs text-[#4F433A] list-disc pl-5">
                              {opp.nextSteps.map((step, i) => (
                                <li key={i}>{step}</li>
                              ))}
                            </ul>
                          </div>
                        ) : null}

                        {matchedOpp ? (
                          <div className="flex flex-wrap items-center gap-5">
                            <button
                              type="button"
                              onClick={() => onOpenOpportunity(matchedOpp)}
                              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9A3412] hover:text-[#7C2D12] cursor-pointer"
                            >
                              View &amp; Apply
                              <ArrowRight className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const safeName = matchedOpp.title
                                  .toLowerCase()
                                  .replace(/[^a-z0-9]+/g, '-')
                                  .slice(0, 40);
                                downloadTextFile(
                                  `${safeName}.ics`,
                                  buildTrialIcs(matchedOpp),
                                  'text/calendar;charset=utf-8',
                                );
                              }}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4F433A] hover:text-[#1F1915] cursor-pointer"
                            >
                              <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                              Save .ics
                            </button>
                          </div>
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
