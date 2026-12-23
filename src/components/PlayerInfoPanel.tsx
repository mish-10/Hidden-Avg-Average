import { useMemo, useState } from 'react';
import {
  Activity,
  Download,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { AthleteProfile, PlayerLog, SavedItem, TrialApplication, UserRole } from '../types';
import {
  CONTACT_PREFERENCES,
  deriveAgeGroup,
  INDIAN_STATES,
  METRIC_SUGGESTIONS,
  METRIC_UNITS,
  SPORTS_LIST,
} from '../types';
import { PlayerProgressChart } from './CommunityCharts';

interface PlayerInfoPanelProps {
  activeRole: UserRole;
  myAthleteProfile: AthleteProfile | null;
  myOwnedAthletes: AthleteProfile[];
  savedAthletes: SavedItem[];
  incomingApplications: TrialApplication[];
  playerLogs: PlayerLog[];
  emailVerified: boolean;
  onSaveManagedPlayer: (
    data: Omit<AthleteProfile, 'id' | 'ownerId' | 'isSample' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
  onDeleteManagedPlayer: (athleteId: string) => Promise<void>;
  onAddPlayerLog: (data: {
    athleteId: string;
    athleteName: string;
    sport: string;
    metricName: string;
    value: number;
    unit: string;
    recordedDate: string;
    notes: string;
  }) => Promise<void>;
  onDeletePlayerLog: (logId: string) => Promise<void>;
}

function escapeCsvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export function PlayerInfoPanel({
  activeRole,
  myAthleteProfile,
  myOwnedAthletes,
  savedAthletes,
  incomingApplications,
  playerLogs,
  emailVerified,
  onSaveManagedPlayer,
  onDeleteManagedPlayer,
  onAddPlayerLog,
  onDeletePlayerLog,
}: PlayerInfoPanelProps) {
  const canManageRoster = activeRole === 'academy' || activeRole === 'scout';

  // --- Roster Player Form state ---
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [pName, setPName] = useState('');
  const [pAge, setPAge] = useState('17');
  const [pSport, setPSport] = useState<string>('Athletics');
  const [pPosition, setPPosition] = useState('');
  const [pState, setPState] = useState<string>('Haryana');
  const [pCity, setPCity] = useState('');
  const [pDistrict, setPDistrict] = useState('');
  const [pExperience, setPExperience] = useState('');
  const [pPersonalBests, setPPersonalBests] = useState('');
  const [pAchievements, setPAchievements] = useState('');
  const [pContactPref, setPContactPref] = useState<string>(CONTACT_PREFERENCES[0]);
  const [pVisibility, setPVisibility] = useState<'public' | 'private'>('public');
  const [pGuardianName, setPGuardianName] = useState('');
  const [pGuardianApproved, setPGuardianApproved] = useState(false);
  const [pCertDraft, setPCertDraft] = useState('');
  const [pCerts, setPCerts] = useState<string[]>([]);
  const [savingPlayer, setSavingPlayer] = useState(false);
  const [confirmDeletePlayerId, setConfirmDeletePlayerId] = useState<string | null>(null);
  const [playerMsg, setPlayerMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // --- Progress Log Form state ---
  const loggablePlayers = useMemo(() => {
    const map = new Map<string, { id: string; name: string; sport: string; tag: string }>();

    if (activeRole === 'athlete' && myAthleteProfile) {
      map.set(myAthleteProfile.id, {
        id: myAthleteProfile.id,
        name: myAthleteProfile.name,
        sport: myAthleteProfile.sport,
        tag: 'Your Profile',
      });
    }

    myOwnedAthletes.forEach((a) => {
      if (!map.has(a.id)) {
        map.set(a.id, {
          id: a.id,
          name: a.name,
          sport: a.sport,
          tag: 'Added by You',
        });
      }
    });

    if (canManageRoster) {
      savedAthletes.forEach((s) => {
        if (!map.has(s.itemId)) {
          map.set(s.itemId, {
            id: s.itemId,
            name: s.itemTitle,
            sport: s.itemSport || 'Athletics',
            tag: 'Shortlisted',
          });
        }
      });

      incomingApplications.forEach((app) => {
        if (!map.has(app.athleteId)) {
          map.set(app.athleteId, {
            id: app.athleteId,
            name: app.athleteName,
            sport: app.sport,
            tag: 'Applicant',
          });
        }
      });
    }

    return Array.from(map.values());
  }, [activeRole, canManageRoster, incomingApplications, myAthleteProfile, myOwnedAthletes, savedAthletes]);

  const [selectedLogPlayerId, setSelectedLogPlayerId] = useState('');
  const [metricName, setMetricName] = useState('100m Sprint');
  const [metricValue, setMetricValue] = useState('');
  const [metricUnit, setMetricUnit] = useState('s');
  const [recordedDate, setRecordedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [logNotes, setLogNotes] = useState('');
  const [savingLog, setSavingLog] = useState(false);
  const [confirmDeleteLogId, setConfirmDeleteLogId] = useState<string | null>(null);
  const [logMsg, setLogMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const activeLogPlayer =
    loggablePlayers.find((p) => p.id === selectedLogPlayerId) || loggablePlayers[0] || null;

  const filteredLogs = useMemo(() => {
    if (!activeLogPlayer) return [];
    return playerLogs
      .filter((l) => l.athleteId === activeLogPlayer.id)
      .slice()
      .sort((a, b) => b.recordedDate.localeCompare(a.recordedDate));
  }, [activeLogPlayer, playerLogs]);

  const parsedAge = Number(pAge);
  const isMinor = Number.isFinite(parsedAge) && parsedAge < 18;

  const resetPlayerForm = () => {
    setEditingPlayerId(null);
    setPName('');
    setPAge('17');
    setPSport('Athletics');
    setPPosition('');
    setPCity('');
    setPDistrict('');
    setPExperience('');
    setPPersonalBests('');
    setPAchievements('');
    setPContactPref(CONTACT_PREFERENCES[0]);
    setPVisibility('public');
    setPGuardianName('');
    setPGuardianApproved(false);
    setPCertDraft('');
    setPCerts([]);
  };

  const startEditPlayer = (a: AthleteProfile) => {
    setEditingPlayerId(a.id);
    setPName(a.name);
    setPAge(String(a.age));
    setPSport(a.sport);
    setPPosition(a.position || '');
    setPState(a.state);
    setPCity(a.city);
    setPDistrict(a.district);
    setPExperience(a.experience);
    setPPersonalBests(a.personalBests || '');
    setPAchievements(a.achievements || '');
    setPContactPref(a.contactPreference || CONTACT_PREFERENCES[0]);
    setPVisibility(a.visibility);
    setPGuardianName(a.guardianName || '');
    setPGuardianApproved(a.guardianApproved);
    setPCerts(a.certificateUrls || []);
    setPlayerMsg(null);
    document.getElementById('roster-player-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmitPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlayerMsg(null);
    if (!emailVerified) {
      setPlayerMsg({
        type: 'err',
        text: 'Verify your email address first before saving players to Firestore.',
      });
      return;
    }
    if (!Number.isFinite(parsedAge) || parsedAge < 8 || parsedAge > 60) {
      setPlayerMsg({ type: 'err', text: 'Age must be between 8 and 60.' });
      return;
    }
    if (isMinor && !pGuardianApproved) {
      setPlayerMsg({
        type: 'err',
        text: 'Guardian approval confirmation is required for players under 18.',
      });
      return;
    }

    setSavingPlayer(true);
    try {
      await onSaveManagedPlayer(
        {
          name: pName.trim(),
          age: parsedAge,
          ageGroup: deriveAgeGroup(parsedAge),
          position: pPosition.trim(),
          interests: '',
          contactPreference: pContactPref,
          isMinor,
          guardianApproved: isMinor ? pGuardianApproved : true,
          guardianName: pGuardianName.trim(),
          state: pState,
          city: pCity.trim(),
          district: pDistrict.trim() || pCity.trim(),
          sport: pSport,
          experience: pExperience.trim(),
          achievements: pAchievements.trim(),
          personalBests: pPersonalBests.trim(),
          bio: '',
          photoUrl: '',
          certificateUrls: pCerts.slice(0, 10),
          visibility: pVisibility,
        },
        editingPlayerId || undefined,
      );
      setPlayerMsg({
        type: 'ok',
        text: editingPlayerId
          ? 'Player profile updated in Firestore.'
          : 'Player added to your roster and saved to Firestore.',
      });
      resetPlayerForm();
    } catch (err) {
      setPlayerMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save player profile.',
      });
    } finally {
      setSavingPlayer(false);
    }
  };

  const handleSubmitLog = async (e: React.FormEvent) => {
    e.preventDefault();
    setLogMsg(null);
    if (!emailVerified) {
      setLogMsg({
        type: 'err',
        text: 'Verify your email address first before saving progress logs to Firestore.',
      });
      return;
    }
    if (!activeLogPlayer) {
      setLogMsg({ type: 'err', text: 'Create or add a player profile first to log metrics.' });
      return;
    }
    const numVal = Number(metricValue);
    if (!Number.isFinite(numVal) || numVal < 0 || numVal > 100000) {
      setLogMsg({ type: 'err', text: 'Enter a valid numeric value between 0 and 100,000.' });
      return;
    }

    setSavingLog(true);
    try {
      await onAddPlayerLog({
        athleteId: activeLogPlayer.id,
        athleteName: activeLogPlayer.name,
        sport: activeLogPlayer.sport,
        metricName: metricName.trim(),
        value: numVal,
        unit: metricUnit.trim(),
        recordedDate,
        notes: logNotes.trim(),
      });
      setMetricValue('');
      setLogNotes('');
      setLogMsg({ type: 'ok', text: 'Performance log saved and graph updated.' });
    } catch (err) {
      setLogMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save progress log.',
      });
    } finally {
      setSavingLog(false);
    }
  };

  const handleExportLogsCsv = () => {
    const header = ['Player', 'Sport', 'Metric', 'Value', 'Unit', 'Date', 'Notes'];
    const rows = filteredLogs.map((l) => [
      l.athleteName,
      l.sport,
      l.metricName,
      String(l.value),
      l.unit,
      l.recordedDate,
      l.notes || '',
    ]);
    const csv = [header, ...rows]
      .map((cols) => cols.map((c) => escapeCsvCell(c)).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `khelsetu-player-logs-${(activeLogPlayer?.name || 'player')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Add & Manage Roster Players (Academy / Scout only; Athletes already have their own profile form) */}
      {canManageRoster ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            id="roster-player-form"
            onSubmit={handleSubmitPlayer}
            className="lg:col-span-7 bg-white border border-[#D4DDD4] rounded-xl p-6 space-y-4 scroll-mt-24"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3EAE3] pb-3">
              <div>
                <h2 className="font-editorial text-2xl text-[#14261E] flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-[#14532D]" aria-hidden="true" />
                  {editingPlayerId ? 'Edit Roster Player' : 'Add Player Information'}
                </h2>
                <p className="text-xs text-[#5D6B63]">
                  Register players from your academy or scouting visits directly into Firestore.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {editingPlayerId ? (
                  <button
                    type="button"
                    onClick={resetPlayerForm}
                    className="text-xs font-medium text-[#5D6B63] hover:text-[#14261E] cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setPVisibility((v) => (v === 'public' ? 'private' : 'public'))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D4DDD4] bg-[#F5F6F2] text-[#14261E] cursor-pointer whitespace-nowrap"
                >
                  {pVisibility === 'public' ? (
                    <>
                      <Eye className="w-3.5 h-3.5 text-[#1E4D3B]" />
                      Public
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-[#5D6B63]" />
                      Private
                    </>
                  )}
                </button>
              </div>
            </div>

            {playerMsg ? (
              <div
                className={`p-3 rounded-lg text-xs border ${
                  playerMsg.type === 'ok'
                    ? 'bg-[#EBF5F0] border-[#B7DEC9] text-[#1E4D3B]'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                }`}
              >
                {playerMsg.text}
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#14261E] mb-1">Player Name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#14261E] mb-1">
                  Age ({deriveAgeGroup(Number(pAge) || 17)})
                </label>
                <input
                  type="number"
                  required
                  min={8}
                  max={60}
                  value={pAge}
                  onChange={(e) => setPAge(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#14261E] mb-1">Sport</label>
                <select
                  value={pSport}
                  onChange={(e) => setPSport(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                >
                  {SPORTS_LIST.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#14261E] mb-1">
                  Position / Event
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={pPosition}
                  onChange={(e) => setPPosition(e.target.value)}
                  placeholder="e.g., 200m Sprinter, Left Raider"
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={pState}
                onChange={(e) => setPState(e.target.value)}
                aria-label="Player state"
                className="px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={pCity}
                onChange={(e) => setPCity(e.target.value)}
                placeholder="City / Town"
                className="px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
              />
              <input
                type="text"
                maxLength={80}
                value={pDistrict}
                onChange={(e) => setPDistrict(e.target.value)}
                placeholder="District"
                className="px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                maxLength={500}
                value={pPersonalBests}
                onChange={(e) => setPPersonalBests(e.target.value)}
                placeholder="Personal bests (e.g., 100m: 11.8s)"
                className="px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg font-mono"
              />
              <select
                value={pContactPref}
                onChange={(e) => setPContactPref(e.target.value)}
                aria-label="Contact preference"
                className="px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
              >
                {CONTACT_PREFERENCES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              required
              minLength={2}
              maxLength={600}
              rows={2}
              value={pExperience}
              onChange={(e) => setPExperience(e.target.value)}
              placeholder="Playing experience & training background"
              className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
            />

            <textarea
              rows={2}
              maxLength={1200}
              value={pAchievements}
              onChange={(e) => setPAchievements(e.target.value)}
              placeholder="Medals, tournament finishes, records (optional)"
              className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
            />

            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={pCertDraft}
                  onChange={(e) => setPCertDraft(e.target.value)}
                  placeholder="Add certificate / record title (max 10)"
                  className="flex-1 px-3 py-2 text-xs bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = pCertDraft.trim();
                    if (!trimmed || pCerts.length >= 10) return;
                    setPCerts((prev) => [...prev, trimmed]);
                    setPCertDraft('');
                  }}
                  className="px-3 py-2 text-xs font-medium bg-[#EAEFE9] hover:bg-[#D4DDD4] rounded-lg cursor-pointer"
                >
                  Add
                </button>
              </div>
              {pCerts.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {pCerts.map((c, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 text-xs bg-[#F5F6F2] border border-[#D4DDD4] px-2.5 py-1 rounded-md"
                    >
                      <span className="truncate max-w-[180px]">{c}</span>
                      <button
                        type="button"
                        onClick={() => setPCerts((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-[#5D6B63] hover:text-[#991B1B] cursor-pointer"
                        aria-label="Remove certificate"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            {isMinor ? (
              <div className="p-3.5 rounded-lg bg-[#ECFDF3] border border-[#B7E4C7] space-y-2.5">
                <p className="text-xs font-semibold text-[#0F3F22]">
                  Guardian Approval Required (Under 18)
                </p>
                <input
                  type="text"
                  required
                  value={pGuardianName}
                  onChange={(e) => setPGuardianName(e.target.value)}
                  placeholder="Parent / Guardian Full Name"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#D4DDD4] rounded-lg"
                />
                <label className="flex items-start gap-2 text-xs text-[#144027] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pGuardianApproved}
                    onChange={(e) => setPGuardianApproved(e.target.checked)}
                    className="mt-0.5 accent-[#166534]"
                  />
                  <span>
                    I confirm the player&apos;s parent/guardian has approved storing this player record.
                  </span>
                </label>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={savingPlayer}
              className="px-5 py-2.5 bg-[#166534] hover:bg-[#14532D] text-white text-sm font-medium rounded-lg cursor-pointer disabled:opacity-60"
            >
              {savingPlayer
                ? 'Saving Player...'
                : editingPlayerId
                  ? 'Save Player Updates'
                  : 'Add Player to Roster'}
            </button>
          </form>

          {/* Roster List */}
          <div className="lg:col-span-5 bg-[#EAEFE9] border border-[#D4DDD4] rounded-xl p-6 space-y-4">
            <h2 className="font-editorial text-xl text-[#14261E]">
              Players Added by You ({myOwnedAthletes.length})
            </h2>
            {myOwnedAthletes.length === 0 ? (
              <p className="text-xs text-[#5D6B63] leading-relaxed">
                No roster players added yet. Use the form on the left to record athletes you coach or
                observe during trials.
              </p>
            ) : (
              <ul className="divide-y divide-[#C8D3C8]">
                {myOwnedAthletes.map((a) => (
                  <li key={a.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#14261E] truncate">{a.name}</p>
                        <p className="text-xs text-[#4D5C54]">
                          {a.sport}
                          {a.position ? ` · ${a.position}` : ''} · {a.age} yrs ({a.visibility})
                        </p>
                        <p className="text-xs text-[#5D6B63]">
                          {a.city}, {a.state}
                        </p>
                        {a.personalBests ? (
                          <p className="font-mono text-xs text-[#14532D] mt-0.5">{a.personalBests}</p>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLogPlayerId(a.id);
                          document
                            .getElementById('performance-log-section')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="inline-flex items-center gap-1 font-medium text-[#14532D] hover:underline cursor-pointer"
                      >
                        <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                        Log Progress
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditPlayer(a)}
                        className="inline-flex items-center gap-1 font-medium text-[#14261E] hover:text-[#14532D] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      {confirmDeletePlayerId === a.id ? (
                        <span className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              setConfirmDeletePlayerId(null);
                              await onDeleteManagedPlayer(a.id);
                            }}
                            className="font-semibold text-[#991B1B] hover:underline cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePlayerId(null)}
                            className="text-[#5D6B63] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePlayerId(a.id)}
                          className="inline-flex items-center gap-1 text-[#5D6B63] hover:text-[#991B1B] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Delete
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}

      {/* Performance & Trial Log Tracker + Line Chart (all roles!) */}
      <div id="performance-log-section" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start scroll-mt-24">
        <form
          onSubmit={handleSubmitLog}
          className="lg:col-span-5 bg-white border border-[#D4DDD4] rounded-xl p-6 space-y-4"
        >
          <div className="border-b border-[#E3EAE3] pb-3 space-y-0.5">
            <h2 className="font-editorial text-2xl text-[#14261E] flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#14532D]" aria-hidden="true" />
              Log Player Progress
            </h2>
            <p className="text-xs text-[#5D6B63]">
              Add dated times, distances, or scores to generate real progress graphs.
            </p>
          </div>

          {logMsg ? (
            <div
              className={`p-3 rounded-lg text-xs border ${
                logMsg.type === 'ok'
                  ? 'bg-[#EBF5F0] border-[#B7DEC9] text-[#1E4D3B]'
                  : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
              }`}
            >
              {logMsg.text}
            </div>
          ) : null}

          {loggablePlayers.length === 0 ? (
            <p className="text-xs text-[#5D6B63] leading-relaxed">
              {canManageRoster
                ? 'Add a player above, shortlist a candidate, or receive an application to begin logging metrics.'
                : 'Save your Athlete Profile in the Overview tab first, then log your dated progress records here.'}
            </p>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-[#14261E] mb-1">Player</label>
                <select
                  value={activeLogPlayer?.id || ''}
                  onChange={(e) => setSelectedLogPlayerId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                >
                  {loggablePlayers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sport} · {p.tag})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#14261E]">Metric / Event</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={metricName}
                  onChange={(e) => setMetricName(e.target.value)}
                  placeholder="e.g., 100m Sprint, Long Jump"
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                />
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {METRIC_SUGGESTIONS.slice(0, 6).map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => {
                        setMetricName(preset.name);
                        setMetricUnit(preset.unit);
                      }}
                      className="text-[11px] px-2 py-0.5 bg-[#F5F6F2] border border-[#D4DDD4] hover:border-[#166534] rounded-md text-[#37443D] cursor-pointer"
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#14261E] mb-1">Value</label>
                  <input
                    type="number"
                    required
                    step="any"
                    min="0"
                    max="100000"
                    value={metricValue}
                    onChange={(e) => setMetricValue(e.target.value)}
                    placeholder="e.g., 11.9"
                    className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14261E] mb-1">Unit</label>
                  <select
                    value={metricUnit}
                    onChange={(e) => setMetricUnit(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg font-mono"
                  >
                    {METRIC_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#14261E] mb-1">Recorded Date</label>
                <input
                  type="date"
                  required
                  value={recordedDate}
                  onChange={(e) => setRecordedDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#14261E] mb-1">Notes (optional)</label>
                <input
                  type="text"
                  maxLength={300}
                  value={logNotes}
                  onChange={(e) => setLogNotes(e.target.value)}
                  placeholder="e.g., District trial heat, wet track"
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={savingLog}
                className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 bg-[#14261E] hover:bg-[#1E3A2F] text-white text-sm font-medium rounded-lg cursor-pointer disabled:opacity-60"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                {savingLog ? 'Saving Entry...' : 'Save Progress Entry'}
              </button>
            </>
          )}
        </form>

        {/* Progress Graph + History Table */}
        <div className="lg:col-span-7 space-y-5">
          <PlayerProgressChart
            logs={filteredLogs}
            athleteName={activeLogPlayer?.name || 'Player'}
          />

          {filteredLogs.length > 0 ? (
            <div className="bg-white border border-[#D4DDD4] rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-editorial text-lg text-[#14261E]">
                  Logged Records ({filteredLogs.length})
                </h3>
                <button
                  type="button"
                  onClick={handleExportLogsCsv}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14261E] hover:text-[#14532D] cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Export CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#E3EAE3] text-[#5D6B63] uppercase tracking-wider text-[10px]">
                      <th className="py-2 pr-3 font-medium">Date</th>
                      <th className="py-2 pr-3 font-medium">Metric</th>
                      <th className="py-2 pr-3 font-medium">Result</th>
                      <th className="py-2 pr-3 font-medium">Notes</th>
                      <th className="py-2 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3EAE3]">
                    {filteredLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-2.5 pr-3 font-mono text-[#4D5C54] whitespace-nowrap tabular-nums">
                          {log.recordedDate}
                        </td>
                        <td className="py-2.5 pr-3 font-medium text-[#14261E] whitespace-nowrap">
                          {log.metricName}
                        </td>
                        <td className="py-2.5 pr-3 font-mono font-semibold text-[#14532D] whitespace-nowrap tabular-nums">
                          {log.value} {log.unit}
                        </td>
                        <td className="py-2.5 pr-3 text-[#4D5C54] max-w-[180px] truncate">
                          {log.notes || '—'}
                        </td>
                        <td className="py-2.5 text-right whitespace-nowrap">
                          {confirmDeleteLogId === log.id ? (
                            <span className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={async () => {
                                  setConfirmDeleteLogId(null);
                                  await onDeletePlayerLog(log.id);
                                }}
                                className="font-semibold text-[#991B1B] hover:underline cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteLogId(null)}
                                className="text-[#5D6B63] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteLogId(log.id)}
                              className="text-[#5D6B63] hover:text-[#991B1B] cursor-pointer"
                              aria-label={`Delete log from ${log.recordedDate}`}
                            >
                              <Trash2 className="w-3.5 h-3.5 inline" aria-hidden="true" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
