import { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bookmark,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Columns3,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  LogOut,
  Pencil,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import type {
  Academy,
  ApplicationStatus,
  AppView,
  AthleteProfile,
  OpportunityType,
  PlayerLog,
  SavedItem,
  ShortlistStage,
  Trial,
  TrialApplication,
  TrialStatus,
  UserAccount,
  UserRole,
} from '../types';
import {
  CONTACT_PREFERENCES,
  deriveAgeGroup,
  INDIAN_STATES,
  OPPORTUNITY_TYPES,
  SHORTLIST_STAGES,
  SPORTS_LIST,
} from '../types';
import { uploadAthleteFile } from '../lib/firebase';
import { buildInviteMessage, getProfileCompletion } from '../lib/readiness';
import { EditorialImage } from './EditorialImage';
import { DirectoryInsightsCharts } from './CommunityCharts';
import { PlayerInfoPanel } from './PlayerInfoPanel';

interface DashboardViewProps {
  userId: string;
  userEmail?: string | null;
  userAccount: UserAccount | null;
  accountLoading?: boolean;
  emailVerified?: boolean;
  verificationBusy?: boolean;
  onResendVerification?: () => Promise<void>;
  onRefreshVerification?: () => Promise<void>;
  isDemoMode?: boolean;
  allAthletes: AthleteProfile[];
  allAcademies: Academy[];
  myAthleteProfile: AthleteProfile | null;
  myOwnedAthletes: AthleteProfile[];
  playerLogs: PlayerLog[];
  myAcademies: Academy[];
  myTrials: Trial[];
  allOpenTrials: Trial[];
  myApplications: TrialApplication[];
  incomingApplications: TrialApplication[];
  savedItems: SavedItem[];
  onSwitchRole: (role: UserRole) => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveAthleteProfile: (
    data: Omit<AthleteProfile, 'id' | 'ownerId' | 'isSample' | 'createdAt' | 'updatedAt'>,
  ) => Promise<void>;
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
  onSaveAcademy: (
    data: Omit<Academy, 'id' | 'ownerId' | 'isSample' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
  onPublishOpportunity: (data: {
    academyId: string;
    academyName: string;
    posterRole: 'academy' | 'scout';
    opportunityType: OpportunityType;
    title: string;
    sport: string;
    state: string;
    city: string;
    venue: string;
    trialDate: string;
    registrationDeadline: string;
    eligibility: string;
    requiredDocuments: string;
    description: string;
  }) => Promise<void>;
  onToggleOpportunityStatus: (trialId: string, nextStatus: TrialStatus) => Promise<void>;
  onDeleteOpportunity: (trialId: string) => Promise<void>;
  onUpdateApplicationStatus: (applicationId: string, status: ApplicationStatus) => Promise<void>;
  onWithdrawApplication: (applicationId: string) => Promise<void>;
  onUpdateApplicationDetails: (
    applicationId: string,
    payload: { note: string; experience: string; personalBest: string },
  ) => Promise<void>;
  onShortlistFromApplication: (app: TrialApplication) => Promise<void>;
  onUpdateShortlistItem: (
    savedId: string,
    payload: { stage: ShortlistStage; notes: string },
  ) => Promise<void>;
  onRemoveSavedItem: (savedId: string) => Promise<void>;
  onOpenSavedAthlete: (athleteId: string) => void;
  onOpenSavedAcademy: (academyId: string) => void;
  onCompareSavedAcademies: (academyIds: string[]) => void;
  onSeedSampleData: () => Promise<void>;
  seeding: boolean;
  onNavigate: (view: AppView) => void;
  firestoreCounts: { athletes: number; academies: number; opportunities: number };
}

const APP_STATUS_OPTIONS: ApplicationStatus[] = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Not Selected',
];

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

function parseCertEntry(raw: string): { label: string; url: string | null } {
  const match = raw.match(/^(.*?)\s*\((https?:\/\/[^\s)]+)\)\s*$/i);
  if (match) {
    return { label: match[1].trim() || 'Certificate', url: match[2] };
  }
  if (/^https?:\/\/\S+$/i.test(raw.trim())) {
    return { label: 'View Certificate Document', url: raw.trim() };
  }
  return { label: raw, url: null };
}

export function DashboardView({
  userId,
  userEmail,
  userAccount,
  accountLoading = false,
  emailVerified = true,
  verificationBusy = false,
  onResendVerification,
  onRefreshVerification,
  isDemoMode = false,
  allAthletes,
  allAcademies,
  myAthleteProfile,
  myOwnedAthletes,
  playerLogs,
  myAcademies,
  myTrials,
  allOpenTrials,
  myApplications,
  incomingApplications,
  savedItems,
  onSwitchRole,
  onSignOut,
  onSaveAthleteProfile,
  onSaveManagedPlayer,
  onDeleteManagedPlayer,
  onAddPlayerLog,
  onDeletePlayerLog,
  onSaveAcademy,
  onPublishOpportunity,
  onToggleOpportunityStatus,
  onDeleteOpportunity,
  onUpdateApplicationStatus,
  onWithdrawApplication,
  onUpdateApplicationDetails,
  onShortlistFromApplication,
  onUpdateShortlistItem,
  onRemoveSavedItem,
  onOpenSavedAthlete,
  onOpenSavedAcademy,
  onCompareSavedAcademies,
  onSeedSampleData,
  seeding,
  onNavigate,
  firestoreCounts,
}: DashboardViewProps) {
  const activeRole: UserRole = userAccount?.role || 'athlete';
  const [workspaceTab, setWorkspaceTab] = useState<'overview' | 'players' | 'graphs'>('overview');
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Athlete profile form state
  const [athName, setAthName] = useState('');
  const [athAge, setAthAge] = useState('17');
  const [athPosition, setAthPosition] = useState('');
  const [athInterests, setAthInterests] = useState('');
  const [athContactPref, setAthContactPref] = useState<string>(CONTACT_PREFERENCES[0]);
  const [athState, setAthState] = useState('Haryana');
  const [athCity, setAthCity] = useState('');
  const [athDistrict, setAthDistrict] = useState('');
  const [athSport, setAthSport] = useState('Athletics');
  const [athExperience, setAthExperience] = useState('');
  const [athAchievements, setAthAchievements] = useState('');
  const [athPersonalBests, setAthPersonalBests] = useState('');
  const [athBio, setAthBio] = useState('');
  const [athPhotoUrl, setAthPhotoUrl] = useState('');
  const [athCertText, setAthCertText] = useState('');
  const [athCerts, setAthCerts] = useState<string[]>([]);
  const [athVisibility, setAthVisibility] = useState<'public' | 'private'>('public');
  const [athGuardianApproved, setAthGuardianApproved] = useState(false);
  const [athGuardianName, setAthGuardianName] = useState('');
  const [savingAth, setSavingAth] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);

  // Academy form state (supports creating AND editing existing academy)
  const [editingAcademyId, setEditingAcademyId] = useState<string | null>(null);
  const [acadName, setAcadName] = useState('');
  const [acadState, setAcadState] = useState('Haryana');
  const [acadCity, setAcadCity] = useState('');
  const [acadDistrict, setAcadDistrict] = useState('');
  const [acadAddress, setAcadAddress] = useState('');
  const [acadSports, setAcadSports] = useState('Athletics, Wrestling');
  const [acadCoachingInfo, setAcadCoachingInfo] = useState('');
  const [acadDescription, setAcadDescription] = useState('');
  const [acadFacilities, setAcadFacilities] = useState('');
  const [acadFeeModel, setAcadFeeModel] = useState('');
  const [acadEmail, setAcadEmail] = useState('');
  const [acadPhone, setAcadPhone] = useState('');
  const [savingAcad, setSavingAcad] = useState(false);

  // Opportunity publish form state (shared by Academy & Scout!)
  const [oppAcademyId, setOppAcademyId] = useState('');
  const [oppOrgName, setOppOrgName] = useState('');
  const [oppType, setOppType] = useState<OpportunityType>('Trial');
  const [oppTitle, setOppTitle] = useState('');
  const [oppSport, setOppSport] = useState('Athletics');
  const [oppCity, setOppCity] = useState('');
  const [oppState, setOppState] = useState('Haryana');
  const [oppVenue, setOppVenue] = useState('');
  const [oppDate, setOppDate] = useState('2027-02-20');
  const [oppDeadline, setOppDeadline] = useState('2027-02-12');
  const [oppEligibility, setOppEligibility] = useState('Under-17 & Under-19 (Ages 14 to 19)');
  const [oppDocs, setOppDocs] = useState('Birth certificate, school ID, guardian approval (if under 18)');
  const [oppDescription, setOppDescription] = useState('');
  const [publishingOpp, setPublishingOpp] = useState(false);

  // Shortlist pipeline state
  const [stageFilter, setStageFilter] = useState<'All' | ShortlistStage>('All');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingShortlistId, setSavingShortlistId] = useState<string | null>(null);
  const [copiedInviteId, setCopiedInviteId] = useState<string | null>(null);

  // Athlete application edit / withdraw state
  const [editingAppId, setEditingAppId] = useState<string | null>(null);
  const [editAppExp, setEditAppExp] = useState('');
  const [editAppPb, setEditAppPb] = useState('');
  const [editAppNote, setEditAppNote] = useState('');
  const [savingAppEdit, setSavingAppEdit] = useState(false);
  const [confirmWithdrawId, setConfirmWithdrawId] = useState<string | null>(null);

  // Opportunity delete confirmation state
  const [confirmDeleteTrialId, setConfirmDeleteTrialId] = useState<string | null>(null);
  const [busyTrialId, setBusyTrialId] = useState<string | null>(null);

  useEffect(() => {
    if (myAthleteProfile) {
      setAthName(myAthleteProfile.name);
      setAthAge(String(myAthleteProfile.age));
      setAthPosition(myAthleteProfile.position || '');
      setAthInterests(myAthleteProfile.interests || '');
      setAthContactPref(myAthleteProfile.contactPreference || CONTACT_PREFERENCES[0]);
      setAthState(myAthleteProfile.state);
      setAthCity(myAthleteProfile.city);
      setAthDistrict(myAthleteProfile.district);
      setAthSport(myAthleteProfile.sport);
      setAthExperience(myAthleteProfile.experience);
      setAthAchievements(myAthleteProfile.achievements || '');
      setAthPersonalBests(myAthleteProfile.personalBests || '');
      setAthBio(myAthleteProfile.bio || '');
      setAthPhotoUrl(myAthleteProfile.photoUrl || '');
      setAthCerts(myAthleteProfile.certificateUrls || []);
      setAthVisibility(myAthleteProfile.visibility);
      setAthGuardianApproved(myAthleteProfile.guardianApproved);
      setAthGuardianName(myAthleteProfile.guardianName || '');
    }
  }, [myAthleteProfile]);

  useEffect(() => {
    if (myAcademies.length === 0) {
      if (oppAcademyId) setOppAcademyId('');
      return;
    }
    const stillExists = myAcademies.some((a) => a.id === oppAcademyId);
    if (!oppAcademyId || !stillExists) {
      setOppAcademyId(myAcademies[0].id);
      setOppCity(myAcademies[0].city);
      setOppState(myAcademies[0].state);
    }
  }, [myAcademies, oppAcademyId]);

  const parsedAge = Number(athAge);
  const isMinor = Number.isFinite(parsedAge) && parsedAge < 18;

  const startEditAcademy = (acad: Academy) => {
    setEditingAcademyId(acad.id);
    setAcadName(acad.name);
    setAcadState(acad.state);
    setAcadCity(acad.city);
    setAcadDistrict(acad.district);
    setAcadAddress(acad.address || '');
    setAcadSports(acad.sports.join(', '));
    setAcadCoachingInfo(acad.coachingInfo);
    setAcadDescription(acad.description || '');
    setAcadFacilities(acad.facilities || '');
    setAcadFeeModel(acad.feeModel || '');
    setAcadEmail(acad.contactEmail || '');
    setAcadPhone(acad.contactPhone || '');
    document.getElementById('academy-profile')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetAcademyForm = () => {
    setEditingAcademyId(null);
    setAcadName('');
    setAcadCity('');
    setAcadDistrict('');
    setAcadAddress('');
    setAcadSports('Athletics, Wrestling');
    setAcadCoachingInfo('');
    setAcadDescription('');
    setAcadFacilities('');
    setAcadFeeModel('');
    setAcadEmail('');
    setAcadPhone('');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    setMessage(null);
    try {
      const url = await uploadAthleteFile(userId, 'photos', file);
      setAthPhotoUrl(url);
      setMessage({ type: 'ok', text: 'Profile photo uploaded to Firebase Storage.' });
    } catch (err) {
      setMessage({
        type: 'err',
        text:
          err instanceof Error
            ? `Photo upload failed (${err.message}). Ensure Firebase Storage rules allow authenticated uploads.`
            : 'Photo upload failed.',
      });
    } finally {
      setUploadingFile(false);
    }
  };

  const handleCertUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (athCerts.length >= 10) {
      setMessage({ type: 'err', text: 'You can attach up to 10 certificates.' });
      return;
    }
    setUploadingFile(true);
    setMessage(null);
    try {
      const url = await uploadAthleteFile(userId, 'certificates', file);
      setAthCerts((prev) => [...prev, `${file.name} (${url})`].slice(0, 10));
      setMessage({ type: 'ok', text: 'Certificate uploaded to Firebase Storage.' });
    } catch (err) {
      setMessage({
        type: 'err',
        text:
          err instanceof Error
            ? `Certificate upload failed (${err.message}). You can add certificate titles manually below.`
            : 'Certificate upload failed.',
      });
    } finally {
      setUploadingFile(false);
    }
  };

  const addManualCert = () => {
    const trimmed = athCertText.trim();
    if (!trimmed) return;
    if (athCerts.length >= 10) {
      setMessage({ type: 'err', text: 'Maximum 10 certificates allowed per profile.' });
      return;
    }
    setAthCerts((prev) => [...prev, trimmed]);
    setAthCertText('');
  };

  const submitAthleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (!Number.isFinite(parsedAge) || parsedAge < 8 || parsedAge > 60) {
      setMessage({ type: 'err', text: 'Age must be between 8 and 60.' });
      return;
    }
    if (isMinor && !athGuardianApproved) {
      setMessage({
        type: 'err',
        text: 'Guardian approval is required for athletes under 18 before saving a profile.',
      });
      return;
    }

    setSavingAth(true);
    try {
      await onSaveAthleteProfile({
        name: athName.trim(),
        age: parsedAge,
        ageGroup: deriveAgeGroup(parsedAge),
        position: athPosition.trim(),
        interests: athInterests.trim(),
        contactPreference: athContactPref,
        isMinor,
        guardianApproved: isMinor ? athGuardianApproved : true,
        guardianName: athGuardianName.trim(),
        state: athState,
        city: athCity.trim(),
        district: athDistrict.trim() || athCity.trim(),
        sport: athSport,
        experience: athExperience.trim(),
        achievements: athAchievements.trim(),
        personalBests: athPersonalBests.trim(),
        bio: athBio.trim(),
        photoUrl: athPhotoUrl.trim(),
        certificateUrls: athCerts.slice(0, 10),
        visibility: athVisibility,
      });
      setMessage({ type: 'ok', text: 'Athlete profile saved to Firestore and synced with the directory.' });
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Failed to save profile.' });
    } finally {
      setSavingAth(false);
    }
  };

  const submitAcademy = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const sportsList = acadSports
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);
    if (sportsList.length === 0) {
      setMessage({ type: 'err', text: 'Please list at least one sport.' });
      return;
    }
    if (acadCoachingInfo.trim().length < 10) {
      setMessage({ type: 'err', text: 'Coaching info must be at least 10 characters.' });
      return;
    }
    setSavingAcad(true);
    try {
      await onSaveAcademy(
        {
          name: acadName.trim(),
          state: acadState,
          city: acadCity.trim(),
          district: acadDistrict.trim() || acadCity.trim(),
          address: acadAddress.trim(),
          sports: sportsList,
          coachingInfo: acadCoachingInfo.trim(),
          description: acadDescription.trim(),
          facilities: acadFacilities.trim(),
          feeModel: acadFeeModel.trim(),
          contactEmail: acadEmail.trim(),
          contactPhone: acadPhone.trim(),
        },
        editingAcademyId || undefined,
      );
      resetAcademyForm();
      setMessage({
        type: 'ok',
        text: editingAcademyId
          ? 'Academy profile updated in Firestore.'
          : 'Academy created and published to the directory.',
      });
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Failed to save academy.' });
    } finally {
      setSavingAcad(false);
    }
  };

  const submitOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    const isScoutPost = activeRole === 'scout';
    const chosenAcademy = myAcademies.find((a) => a.id === oppAcademyId);

    if (!isScoutPost && !chosenAcademy) {
      setMessage({
        type: 'err',
        text: 'Create or select an academy above before publishing an opportunity.',
      });
      return;
    }

    const hostName = isScoutPost
      ? oppOrgName.trim() || userAccount?.displayName || 'Verified Scout'
      : chosenAcademy!.name;

    setPublishingOpp(true);
    try {
      await onPublishOpportunity({
        academyId: isScoutPost ? 'scout_listing' : chosenAcademy!.id,
        academyName: hostName,
        posterRole: isScoutPost ? 'scout' : 'academy',
        opportunityType: oppType,
        title: oppTitle.trim(),
        sport: oppSport,
        state: oppState,
        city: oppCity.trim() || chosenAcademy?.city || 'New Delhi',
        venue: oppVenue.trim(),
        trialDate: oppDate,
        registrationDeadline: oppDeadline,
        eligibility: oppEligibility.trim(),
        requiredDocuments: oppDocs.trim(),
        description: oppDescription.trim(),
      });
      setOppTitle('');
      setOppVenue('');
      setOppDescription('');
      setOppOrgName('');
      setMessage({ type: 'ok', text: `${oppType} opportunity published to Firestore.` });
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to publish opportunity.',
      });
    } finally {
      setPublishingOpp(false);
    }
  };

  const savedAcademies = savedItems.filter((s) => s.itemType === 'academy');
  const savedAthletes = savedItems.filter((s) => s.itemType === 'athlete');
  const shortlistedAthleteIds = new Set(savedAthletes.map((s) => s.itemId));

  const filteredShortlist =
    stageFilter === 'All'
      ? savedAthletes
      : savedAthletes.filter((s) => (s.stage || 'Shortlisted') === stageFilter);

  const stageCounts = SHORTLIST_STAGES.reduce<Record<ShortlistStage, number>>(
    (acc, stage) => {
      acc[stage] = savedAthletes.filter((s) => (s.stage || 'Shortlisted') === stage).length;
      return acc;
    },
    { Shortlisted: 0, Contacted: 0, 'Invited to Trial': 0, Selected: 0 },
  );

  const handleExportShortlistCsv = () => {
    const header = ['Candidate', 'Sport', 'Location', 'Stage', 'Notes'];
    const rows = filteredShortlist.map((item) => [
      item.itemTitle || '',
      item.itemSport || '',
      item.itemSubtitle || '',
      item.stage || 'Shortlisted',
      noteDrafts[item.id] ?? item.notes ?? '',
    ]);
    const csv = [header, ...rows]
      .map((cols) => cols.map((c) => escapeCsvCell(String(c))).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `khelsetu-shortlist-${stageFilter.toLowerCase().replace(/\s+/g, '-')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSaveShortlistStage = async (item: SavedItem, nextStage: ShortlistStage) => {
    const currentNotes = noteDrafts[item.id] ?? item.notes ?? '';
    setSavingShortlistId(item.id);
    try {
      await onUpdateShortlistItem(item.id, { stage: nextStage, notes: currentNotes });
    } finally {
      setSavingShortlistId(null);
    }
  };

  const handleSaveShortlistNote = async (item: SavedItem) => {
    const currentNotes = noteDrafts[item.id] ?? item.notes ?? '';
    setSavingShortlistId(item.id);
    try {
      await onUpdateShortlistItem(item.id, {
        stage: item.stage || 'Shortlisted',
        notes: currentNotes,
      });
    } finally {
      setSavingShortlistId(null);
    }
  };

  const startEditApplication = (app: TrialApplication) => {
    setEditingAppId(app.id);
    setEditAppExp(app.experience || '');
    setEditAppPb(app.personalBest || '');
    setEditAppNote(app.note || '');
    setConfirmWithdrawId(null);
  };

  const submitEditApplication = async (applicationId: string) => {
    setSavingAppEdit(true);
    try {
      await onUpdateApplicationDetails(applicationId, {
        experience: editAppExp.trim(),
        personalBest: editAppPb.trim(),
        note: editAppNote.trim(),
      });
      setEditingAppId(null);
    } finally {
      setSavingAppEdit(false);
    }
  };

  const renderShortlistPipeline = () => (
    <div id="candidate-shortlist" className="bg-white border border-[#D4DDD4] rounded-xl p-6 space-y-4 scroll-mt-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-editorial text-2xl text-[#14261E]">
            Candidate Shortlist ({savedAthletes.length})
          </h2>
          <p className="text-xs text-[#5D6B63]">
            Track stages and private recruiter notes in Firestore.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {filteredShortlist.length > 0 ? (
            <button
              type="button"
              onClick={handleExportShortlistCsv}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14261E] hover:text-[#14532D] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export CSV
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onNavigate('athletes')}
            className="text-xs font-medium text-[#14532D] hover:underline cursor-pointer whitespace-nowrap"
          >
            Search Directory
          </button>
        </div>
      </div>

      {savedAthletes.length > 0 ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[#E3EAE3] pb-3 text-xs">
          {(['All', ...SHORTLIST_STAGES] as Array<'All' | ShortlistStage>).map((stage) => {
            const count = stage === 'All' ? savedAthletes.length : stageCounts[stage];
            const isActive = stageFilter === stage;
            return (
              <button
                key={stage}
                type="button"
                onClick={() => setStageFilter(stage)}
                className={`pb-1 cursor-pointer whitespace-nowrap border-b-2 transition-colors ${
                  isActive
                    ? 'border-[#166534] text-[#14261E] font-semibold'
                    : 'border-transparent text-[#5D6B63] hover:text-[#14261E]'
                }`}
              >
                {stage} <span className="tabular-nums text-[#5D6B63]">({count})</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {savedAthletes.length === 0 ? (
        <p className="text-sm text-[#5D6B63]">
          No candidates shortlisted yet. Shortlist directly from Incoming Applications or search the
          Athlete Directory.
        </p>
      ) : filteredShortlist.length === 0 ? (
        <p className="text-sm text-[#5D6B63]">No candidates in the {stageFilter} stage.</p>
      ) : (
        <ul className="divide-y divide-[#E3EAE3]">
          {filteredShortlist.map((item) => {
            const activeStage: ShortlistStage = item.stage || 'Shortlisted';
            const draftNote = noteDrafts[item.id] ?? item.notes ?? '';
            const isNoteDirty = draftNote !== (item.notes ?? '');
            const isBusy = savingShortlistId === item.id;

            return (
              <li key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenSavedAthlete(item.itemId)}
                      className="text-left cursor-pointer group"
                    >
                      <p className="text-sm font-semibold text-[#14261E] group-hover:text-[#14532D]">
                        {item.itemTitle}
                      </p>
                    </button>
                    <p className="text-xs text-[#5D6B63]">
                      {item.itemSport}
                      {item.itemSubtitle ? ` · ${item.itemSubtitle}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label={`Pipeline stage for ${item.itemTitle}`}
                      value={activeStage}
                      disabled={isBusy}
                      onChange={(e) =>
                        void handleSaveShortlistStage(item, e.target.value as ShortlistStage)
                      }
                      className="px-2.5 py-1 text-xs font-medium bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg disabled:opacity-60"
                    >
                      {SHORTLIST_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onOpenSavedAthlete(item.itemId)}
                      className="p-1.5 text-[#4D5C54] hover:text-[#14532D] cursor-pointer"
                      aria-label={`Open profile for ${item.itemTitle}`}
                      title="Open full profile"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveSavedItem(item.id)}
                      className="p-1.5 text-[#5D6B63] hover:text-[#991B1B] cursor-pointer"
                      aria-label={`Remove ${item.itemTitle} from shortlist`}
                      title="Remove from shortlist"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    maxLength={500}
                    value={draftNote}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Add evaluation or contact note..."
                    aria-label={`Notes for ${item.itemTitle}`}
                    className="flex-1 px-3 py-1.5 text-xs bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg text-[#14261E]"
                  />
                  <button
                    type="button"
                    disabled={isBusy || !isNoteDirty}
                    onClick={() => void handleSaveShortlistNote(item)}
                    className="px-3 py-1.5 text-xs font-medium bg-[#14261E] hover:bg-[#1E3A2F] disabled:opacity-40 text-white rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    {isBusy ? 'Saving...' : 'Save Note'}
                  </button>
                  {allOpenTrials.length > 0 ? (
                    <button
                      type="button"
                      onClick={async () => {
                        const match =
                          myTrials.find(
                            (t) =>
                              t.status === 'Open' &&
                              t.sport.toLowerCase() === (item.itemSport || '').toLowerCase(),
                          ) ||
                          allOpenTrials.find(
                            (t) => t.sport.toLowerCase() === (item.itemSport || '').toLowerCase(),
                          ) ||
                          allOpenTrials[0];
                        if (!match) return;
                        try {
                          await navigator.clipboard.writeText(
                            buildInviteMessage(
                              item.itemTitle,
                              match,
                              userAccount?.displayName || 'KHELSETU Recruiter',
                            ),
                          );
                          setCopiedInviteId(item.id);
                          setTimeout(
                            () => setCopiedInviteId((curr) => (curr === item.id ? null : curr)),
                            2200,
                          );
                        } catch {
                          // Ignore clipboard errors
                        }
                      }}
                      className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium bg-white border border-[#D4DDD4] hover:border-[#166534] text-[#14261E] rounded-lg cursor-pointer whitespace-nowrap"
                      title="Copy trial invitation draft"
                    >
                      {copiedInviteId === item.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#1E4D3B]" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          Invite Draft
                        </>
                      )}
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  if (accountLoading && !userAccount) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20">
        <div className="bg-white border border-[#D4DDD4] rounded-xl p-8 text-center space-y-2">
          <p className="text-xs font-medium tracking-wider uppercase text-[#14532D]">
            Loading Workspace
          </p>
          <p className="font-editorial text-2xl text-[#14261E]">
            Checking your saved account role&hellip;
          </p>
          <p className="text-xs text-[#5D6B63]">
            Fetching your role permissions, academies, applications, and shortlist from Firestore.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header & Workspace Switch */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#D4DDD4]">
        <div className="space-y-1.5">
          <p className="text-xs font-medium tracking-wider uppercase text-[#14532D]">
            {userAccount?.displayName || userEmail || 'Member Workspace'}
          </p>
          <h1 className="font-editorial text-4xl text-[#14261E]">
            {activeRole === 'academy'
              ? 'Academy Management Desk'
              : activeRole === 'scout'
                ? 'Scout Recruitment Desk'
                : 'Athlete Dashboard'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center p-1 bg-[#EAEFE9] rounded-lg border border-[#D4DDD4]">
            {(['athlete', 'scout', 'academy'] as UserRole[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => onSwitchRole(role)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors capitalize cursor-pointer whitespace-nowrap ${
                  activeRole === role
                    ? 'bg-white text-[#14261E] shadow-xs'
                    : 'text-[#4D5C54] hover:text-[#14261E]'
                }`}
              >
                {role}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={seeding}
            onClick={onSeedSampleData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-[#D4DDD4] hover:border-[#166534] text-[#14261E] rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <Database className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
            {seeding ? 'Loading Demo Data...' : 'Load Demo Data'}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#37443D] hover:text-[#991B1B] hover:bg-[#FEF2F2] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            {isDemoMode ? 'Exit Demo' : 'Sign Out'}
          </button>
        </div>
      </div>

      {/* Live Firestore Records Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 pb-6 border-b border-[#D4DDD4]">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[#5D6B63]">Live Athletes</p>
          <p className="font-editorial text-2xl text-[#14261E] tabular-nums">
            {firestoreCounts.athletes}
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[#5D6B63]">Live Academies</p>
          <p className="font-editorial text-2xl text-[#14261E] tabular-nums">
            {firestoreCounts.academies}
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[#5D6B63]">Live Opportunities</p>
          <p className="font-editorial text-2xl text-[#14261E] tabular-nums">
            {firestoreCounts.opportunities}
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[#5D6B63]">
            {activeRole === 'athlete' ? 'My Applications' : 'Incoming Applications'}
          </p>
          <p className="font-editorial text-2xl text-[#14261E] tabular-nums">
            {activeRole === 'athlete' ? myApplications.length : incomingApplications.length}
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[#5D6B63]">
            {activeRole === 'athlete' ? 'Saved Academies' : 'Shortlisted Candidates'}
          </p>
          <p className="font-editorial text-2xl text-[#14532D] tabular-nums">
            {activeRole === 'athlete' ? savedAcademies.length : savedAthletes.length}
          </p>
        </div>
      </div>

      {isDemoMode ? (
        <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#F59E0B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-[#78350F]">
              Demo Preview Mode — Local Browser Sandbox
            </p>
            <p className="text-xs text-[#92400E] leading-relaxed">
              You are exploring with sample credentials ({userEmail}). Edits, added players,
              progress logs, applications, and shortlists are saved locally in this browser and are
              not written to Firebase.
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="px-3.5 py-2 text-xs font-semibold bg-white border border-[#F59E0B] hover:bg-[#FEF3C7] text-[#78350F] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            Exit Demo Mode
          </button>
        </div>
      ) : null}

      {!emailVerified && !isDemoMode ? (
        <div className="p-4 sm:p-5 rounded-xl bg-[#FFF7ED] border border-[#F59E0B] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#0F3F22]">
              Verify your email to save records to Firestore
            </p>
            <p className="text-xs text-[#14532D] leading-relaxed">
              Your account ({userEmail || 'email'}) is signed in, but Firestore security rules
              require a verified email before saving roles, profiles, opportunities, applications, or
              shortlists. Open the link we sent to your inbox, then click Refresh Status.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={verificationBusy}
              onClick={() => onRefreshVerification?.()}
              className="px-3.5 py-2 text-xs font-semibold bg-[#166534] hover:bg-[#14532D] text-white rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              {verificationBusy ? 'Checking...' : "I've Verified — Refresh"}
            </button>
            <button
              type="button"
              disabled={verificationBusy}
              onClick={() => onResendVerification?.()}
              className="px-3.5 py-2 text-xs font-medium bg-white border border-[#F59E0B] hover:border-[#166534] text-[#0F3F22] rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              Resend Link
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 border-b border-[#D4DDD4] pb-3">
        {(
          [
            { id: 'overview', label: 'Workspace Overview' },
            {
              id: 'players',
              label:
                activeRole === 'athlete'
                  ? `Progress Logs (${playerLogs.length})`
                  : `Players & Logs (${myOwnedAthletes.length})`,
              icon: Activity,
            },
            { id: 'graphs', label: 'Graphs & Insights', icon: BarChart3 },
          ] as const
        ).map((tab) => {
          const Icon = 'icon' in tab ? tab.icon : null;
          const active = workspaceTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setWorkspaceTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#14261E] border-[#14261E] text-white'
                  : 'bg-white border-[#D4DDD4] text-[#37443D] hover:border-[#166534] hover:text-[#14532D]'
              }`}
            >
              {Icon ? <Icon className="w-3.5 h-3.5" aria-hidden="true" /> : null}
              {tab.label}
            </button>
          );
        })}
      </div>

      {workspaceTab === 'overview' && activeRole === 'academy' ? (
        <nav
          aria-label="Academy Desk sections"
          className="flex flex-wrap items-center gap-2 pb-2"
        >
          {[
            { id: 'academy-profile', label: 'Academy Profile' },
            { id: 'post-opportunity', label: 'Post Opportunity' },
            { id: 'incoming-applications', label: `Applications (${incomingApplications.length})` },
            { id: 'candidate-shortlist', label: `Shortlist (${savedAthletes.length})` },
            { id: 'your-academies', label: `Your Academies (${myAcademies.length})` },
            { id: 'your-opportunities', label: `Listings (${myTrials.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="px-3 py-1.5 text-xs font-medium bg-white border border-[#D4DDD4] hover:border-[#166534] hover:text-[#14532D] text-[#37443D] rounded-lg cursor-pointer whitespace-nowrap"
            >
              {item.label}
            </button>
          ))}
        </nav>
      ) : null}

      {message ? (
        <div
          className={`p-4 rounded-xl text-sm border flex items-center gap-2 ${
            message.type === 'ok'
              ? 'bg-[#EBF5F0] border-[#B7DEC9] text-[#1E4D3B]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{message.text}</span>
        </div>
      ) : null}

      {workspaceTab === 'players' ? (
        <PlayerInfoPanel
          activeRole={activeRole}
          myAthleteProfile={myAthleteProfile}
          myOwnedAthletes={myOwnedAthletes}
          savedAthletes={savedAthletes}
          incomingApplications={incomingApplications}
          playerLogs={playerLogs}
          emailVerified={emailVerified}
          onSaveManagedPlayer={onSaveManagedPlayer}
          onDeleteManagedPlayer={onDeleteManagedPlayer}
          onAddPlayerLog={onAddPlayerLog}
          onDeletePlayerLog={onDeletePlayerLog}
        />
      ) : null}

      {workspaceTab === 'graphs' ? (
        <DirectoryInsightsCharts
          academies={allAcademies}
          trials={allOpenTrials}
          athletes={allAthletes}
          myApplications={myApplications}
          incomingApplications={incomingApplications}
          savedAthletes={savedAthletes}
          activeRole={activeRole}
          showPipeline
        />
      ) : null}

      {/* ATHLETE DASHBOARD */}
      {workspaceTab === 'overview' && activeRole === 'athlete' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={submitAthleteProfile}
            className="lg:col-span-7 bg-white border border-[#D4DDD4] rounded-xl p-6 sm:p-7 space-y-5"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#E3EAE3] pb-4">
              <div>
                <h2 className="font-editorial text-2xl text-[#14261E]">Athlete Profile</h2>
                <p className="text-xs text-[#5D6B63]">
                  Saved in Firestore. Public profiles appear in the searchable Athlete Directory.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAthVisibility((v) => (v === 'public' ? 'private' : 'public'))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D4DDD4] bg-[#F5F6F2] text-[#14261E] cursor-pointer"
              >
                {athVisibility === 'public' ? (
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#14261E] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={athName}
                  onChange={(e) => setAthName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#14261E] mb-1">
                  Age ({deriveAgeGroup(Number(athAge) || 17)})
                </label>
                <input
                  type="number"
                  required
                  min={8}
                  max={60}
                  value={athAge}
                  onChange={(e) => setAthAge(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#14261E] mb-1">State</label>
                <select
                  value={athState}
                  onChange={(e) => setAthState(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                >
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#14261E] mb-1">City / Town</label>
                <input
                  type="text"
                  required
                  value={athCity}
                  onChange={(e) => setAthCity(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#14261E] mb-1">District</label>
                <input
                  type="text"
                  required
                  value={athDistrict}
                  onChange={(e) => setAthDistrict(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#14261E] mb-1">Preferred Sport</label>
                <select
                  value={athSport}
                  onChange={(e) => setAthSport(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                >
                  {SPORTS_LIST.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#14261E] mb-1">
                  Position / Event
                </label>
                <input
                  type="text"
                  value={athPosition}
                  onChange={(e) => setAthPosition(e.target.value)}
                  placeholder="e.g., 200m Sprinter, Left Raider, Midfielder"
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#14261E] mb-1">
                  Personal Best Records
                </label>
                <input
                  type="text"
                  value={athPersonalBests}
                  onChange={(e) => setAthPersonalBests(e.target.value)}
                  placeholder="e.g., 100m: 12.1s · Javelin: 59m"
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#14261E] mb-1">
                  Contact Preference
                </label>
                <select
                  value={athContactPref}
                  onChange={(e) => setAthContactPref(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                >
                  {CONTACT_PREFERENCES.map((pref) => (
                    <option key={pref} value={pref}>{pref}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#14261E] mb-1">Playing Experience</label>
              <textarea
                required
                rows={2}
                value={athExperience}
                onChange={(e) => setAthExperience(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                placeholder="School, block, district, or state-level playing background"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#14261E] mb-1">Achievements</label>
              <textarea
                rows={2}
                value={athAchievements}
                onChange={(e) => setAthAchievements(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                placeholder="Medals, tournament finishes, records..."
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#14261E] mb-1">
                Goals &amp; Interests (used for AI Matching)
              </label>
              <input
                type="text"
                value={athInterests}
                onChange={(e) => setAthInterests(e.target.value)}
                placeholder="e.g., Scholarship support, residential academy, state trials"
                className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#14261E] mb-1">Short Bio (optional)</label>
              <textarea
                rows={2}
                value={athBio}
                onChange={(e) => setAthBio(e.target.value)}
                placeholder="A brief introduction for coaches and scouts"
                className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
              />
            </div>

            {/* Photo upload */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center pt-2 border-t border-[#E3EAE3]">
              <div className="sm:col-span-3">
                <EditorialImage
                  src={athPhotoUrl}
                  alt="Athlete profile preview"
                  fallbackTitle="Photo"
                  className="aspect-square rounded-lg w-24 h-24"
                  imgClassName="object-top"
                />
              </div>
              <div className="sm:col-span-9 space-y-2">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#EAEFE9] hover:bg-[#D4DDD4] text-[#14261E] rounded-lg cursor-pointer">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  {uploadingFile ? 'Uploading...' : 'Upload Profile Photo'}
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
                <p className="text-xs text-[#5D6B63]">
                  Uploaded securely to Firebase Storage (max 3 MB).
                </p>
              </div>
            </div>

            {/* Certificates */}
            <div className="space-y-2.5 pt-2 border-t border-[#E3EAE3]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#14261E]">
                  Certificates &amp; Documents ({athCerts.length}/10)
                </p>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14532D] hover:underline cursor-pointer">
                  <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Upload File
                  <input type="file" accept=".pdf,image/*" onChange={handleCertUpload} className="hidden" />
                </label>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={athCertText}
                  onChange={(e) => setAthCertText(e.target.value)}
                  placeholder="Add certificate title (e.g., District Gold 2026)"
                  className="flex-1 px-3 py-2 text-xs bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                />
                <button
                  type="button"
                  onClick={addManualCert}
                  className="px-3.5 py-2 text-xs font-medium bg-[#EAEFE9] hover:bg-[#D4DDD4] rounded-lg cursor-pointer"
                >
                  Add
                </button>
              </div>
              {athCerts.length > 0 ? (
                <ul className="space-y-1.5">
                  {athCerts.map((cert, i) => (
                    <li
                      key={i}
                      className="flex items-center justify-between gap-2 text-xs bg-[#F5F6F2] px-3 py-2 rounded-lg"
                    >
                      <span className="truncate text-[#37443D]">{cert}</span>
                      <button
                        type="button"
                        onClick={() => setAthCerts((prev) => prev.filter((_, idx) => idx !== i))}
                        className="text-[#5D6B63] hover:text-[#991B1B] cursor-pointer"
                        aria-label="Remove certificate"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            {isMinor ? (
              <div className="p-4 rounded-lg bg-[#ECFDF3] border border-[#B7E4C7] space-y-3">
                <p className="text-xs font-semibold text-[#0F3F22]">
                  Guardian Approval Required (Under 18)
                </p>
                <input
                  type="text"
                  required
                  value={athGuardianName}
                  onChange={(e) => setAthGuardianName(e.target.value)}
                  placeholder="Parent / Guardian Full Name"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#D4DDD4] rounded-lg"
                />
                <label className="flex items-start gap-2 text-xs text-[#144027] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={athGuardianApproved}
                    onChange={(e) => setAthGuardianApproved(e.target.checked)}
                    className="mt-0.5 accent-[#166534]"
                  />
                  <span>
                    I confirm my parent/guardian has reviewed and approved publishing this profile
                    and applying to opportunities.
                  </span>
                </label>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={savingAth}
              className="px-6 py-2.5 bg-[#166534] hover:bg-[#14532D] disabled:opacity-60 text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              {savingAth ? 'Saving Profile...' : 'Save Athlete Profile'}
            </button>
          </form>

          {/* Athlete Sidebar */}
          <div className="lg:col-span-5 space-y-6">
            {(() => {
              const readiness = getProfileCompletion(myAthleteProfile);
              return (
                <div className="bg-[#ECFDF3] border border-[#B7E4C7] rounded-xl p-6 space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-editorial text-xl text-[#14261E]">Profile Readiness</h2>
                    <span className="font-mono text-xs font-semibold text-[#14532D] tabular-nums">
                      {readiness.completed}/{readiness.total} complete
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#D1FAE5] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#166534] rounded-full transition-all"
                      style={{ width: `${Math.round((readiness.completed / readiness.total) * 100)}%` }}
                    />
                  </div>
                  {readiness.missing.length === 0 ? (
                    <p className="text-xs text-[#1E4D3B] font-medium">
                      Your profile includes every key detail scouts and academies review.
                    </p>
                  ) : (
                    <div className="space-y-1 text-xs text-[#144027]">
                      <p className="font-medium">Add these to strengthen trial applications:</p>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {readiness.missing.slice(0, 4).map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="bg-white border border-[#D4DDD4] rounded-xl p-6 space-y-4">
              <h2 className="font-editorial text-xl text-[#14261E]">
                My Applications ({myApplications.length})
              </h2>
              {myApplications.length === 0 ? (
                <div className="space-y-2 text-sm text-[#5D6B63]">
                  <p>You have not applied to any opportunities yet.</p>
                  <button
                    type="button"
                    onClick={() => onNavigate('trials')}
                    className="text-xs font-medium text-[#14532D] hover:underline cursor-pointer"
                  >
                    Browse trials &amp; scholarships
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#E3EAE3]">
                  {myApplications.map((app) => {
                    const isEditing = editingAppId === app.id;
                    const isConfirmingWithdraw = confirmWithdrawId === app.id;
                    const canModify = app.status === 'Applied';

                    return (
                      <li key={app.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#14261E]">{app.trialTitle}</p>
                            <p className="text-xs text-[#5D6B63]">
                              {app.academyName} · {app.sport}
                            </p>
                          </div>
                          <span
                            className={`text-xs font-semibold shrink-0 whitespace-nowrap ${
                              app.status === 'Shortlisted'
                                ? 'text-[#1E4D3B]'
                                : app.status === 'Under Review'
                                  ? 'text-[#14532D]'
                                  : app.status === 'Not Selected'
                                    ? 'text-[#5D6B63]'
                                    : 'text-[#37443D]'
                            }`}
                          >
                            {app.status}
                          </span>
                        </div>

                        {isEditing ? (
                          <div className="space-y-2 bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg p-3">
                            <input
                              type="text"
                              value={editAppPb}
                              onChange={(e) => setEditAppPb(e.target.value)}
                              placeholder="Personal best record"
                              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D4DDD4] rounded-md font-mono"
                            />
                            <input
                              type="text"
                              value={editAppExp}
                              onChange={(e) => setEditAppExp(e.target.value)}
                              placeholder="Playing experience"
                              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D4DDD4] rounded-md"
                            />
                            <textarea
                              rows={2}
                              value={editAppNote}
                              onChange={(e) => setEditAppNote(e.target.value)}
                              placeholder="Note to coach or scout"
                              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D4DDD4] rounded-md"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={savingAppEdit}
                                onClick={() => void submitEditApplication(app.id)}
                                className="px-3 py-1.5 text-xs font-medium bg-[#166534] hover:bg-[#14532D] text-white rounded-md cursor-pointer disabled:opacity-60"
                              >
                                {savingAppEdit ? 'Saving...' : 'Save Changes'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingAppId(null)}
                                className="px-3 py-1.5 text-xs font-medium text-[#4D5C54] hover:text-[#14261E] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            {app.personalBest ? (
                              <p className="font-mono text-xs text-[#14532D]">
                                PB: {app.personalBest}
                              </p>
                            ) : null}
                            {app.note ? (
                              <p className="text-xs text-[#4D5C54] italic">&ldquo;{app.note}&rdquo;</p>
                            ) : null}
                            {canModify ? (
                              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                                <button
                                  type="button"
                                  onClick={() => startEditApplication(app)}
                                  className="inline-flex items-center gap-1 font-medium text-[#37443D] hover:text-[#14532D] cursor-pointer"
                                >
                                  <Pencil className="w-3 h-3" aria-hidden="true" />
                                  Edit Details
                                </button>
                                {isConfirmingWithdraw ? (
                                  <span className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setConfirmWithdrawId(null);
                                        void onWithdrawApplication(app.id);
                                      }}
                                      className="font-semibold text-[#991B1B] hover:underline cursor-pointer"
                                    >
                                      Confirm Withdraw
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmWithdrawId(null)}
                                      className="text-[#5D6B63] hover:text-[#14261E] cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmWithdrawId(app.id)}
                                    className="font-medium text-[#5D6B63] hover:text-[#991B1B] cursor-pointer"
                                  >
                                    Withdraw
                                  </button>
                                )}
                              </div>
                            ) : null}
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="bg-white border border-[#D4DDD4] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-editorial text-xl text-[#14261E] flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-[#14532D]" aria-hidden="true" />
                  Saved Academies ({savedAcademies.length})
                </h2>
                {savedAcademies.length >= 2 ? (
                  <button
                    type="button"
                    onClick={() =>
                      onCompareSavedAcademies(savedAcademies.slice(0, 3).map((s) => s.itemId))
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#14532D] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
                    Compare
                  </button>
                ) : null}
              </div>
              {savedAcademies.length === 0 ? (
                <p className="text-sm text-[#5D6B63]">
                  Bookmark academies from the directory to compare them side by side here.
                </p>
              ) : (
                <ul className="divide-y divide-[#E3EAE3]">
                  {savedAcademies.map((item) => (
                    <li key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenSavedAcademy(item.itemId)}
                        className="text-left min-w-0 cursor-pointer group"
                      >
                        <p className="text-sm font-medium text-[#14261E] group-hover:text-[#14532D] truncate">
                          {item.itemTitle}
                        </p>
                        <p className="text-xs text-[#5D6B63]">{item.itemSubtitle}</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveSavedItem(item.id)}
                        className="text-[#5D6B63] hover:text-[#991B1B] cursor-pointer shrink-0"
                        aria-label="Remove saved academy"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-[#EAEFE9] border border-[#D4DDD4] rounded-xl p-6 space-y-3">
              <h2 className="font-editorial text-xl text-[#14261E]">Upcoming Opportunities</h2>
              <ul className="space-y-2.5 text-xs">
                {allOpenTrials.slice(0, 4).map((t) => (
                  <li key={t.id} className="flex items-start justify-between gap-2">
                    <span className="text-[#14261E] font-medium">
                      {t.title} ({t.opportunityType || 'Trial'})
                    </span>
                    <span className="font-mono text-[#14532D] shrink-0 tabular-nums">{t.trialDate}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : null}

      {/* ACADEMY OR SCOUT DASHBOARD */}
      {workspaceTab === 'overview' && (activeRole === 'academy' || activeRole === 'scout') ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-6">
            {activeRole === 'academy' ? (
              <form
                id="academy-profile"
                onSubmit={submitAcademy}
                className="bg-white border border-[#D4DDD4] rounded-xl p-6 space-y-4 scroll-mt-24"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-editorial text-2xl text-[#14261E] flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-[#14532D]" aria-hidden="true" />
                    {editingAcademyId ? 'Edit Academy Profile' : 'Create Academy Profile'}
                  </h2>
                  {editingAcademyId ? (
                    <button
                      type="button"
                      onClick={resetAcademyForm}
                      className="text-xs font-medium text-[#5D6B63] hover:text-[#14261E] cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  ) : null}
                </div>
                <input
                  type="text"
                  required
                  value={acadName}
                  onChange={(e) => setAcadName(e.target.value)}
                  placeholder="Academy Name"
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={acadState}
                    onChange={(e) => setAcadState(e.target.value)}
                    className="px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                  >
                    {INDIAN_STATES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={acadCity}
                    onChange={(e) => setAcadCity(e.target.value)}
                    placeholder="City"
                    className="px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    value={acadDistrict}
                    onChange={(e) => setAcadDistrict(e.target.value)}
                    placeholder="District"
                    className="px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                  />
                </div>
                <input
                  type="text"
                  value={acadAddress}
                  onChange={(e) => setAcadAddress(e.target.value)}
                  placeholder="Street / Ground Address (optional)"
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                />
                <input
                  type="text"
                  required
                  value={acadSports}
                  onChange={(e) => setAcadSports(e.target.value)}
                  placeholder="Sports offered (comma-separated)"
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                />
                <textarea
                  required
                  rows={2}
                  value={acadCoachingInfo}
                  onChange={(e) => setAcadCoachingInfo(e.target.value)}
                  placeholder="Coaching details, schedules, philosophy (min 10 chars)"
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                />
                <textarea
                  rows={2}
                  value={acadDescription}
                  onChange={(e) => setAcadDescription(e.target.value)}
                  placeholder="Academy overview / story"
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="email"
                    value={acadEmail}
                    onChange={(e) => setAcadEmail(e.target.value)}
                    placeholder="Academy contact email"
                    className="px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                  />
                  <input
                    type="text"
                    value={acadPhone}
                    onChange={(e) => setAcadPhone(e.target.value)}
                    placeholder="Contact phone"
                    className="px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                  />
                </div>
                <input
                  type="text"
                  value={acadFacilities}
                  onChange={(e) => setAcadFacilities(e.target.value)}
                  placeholder="Facilities (track, mats, hostel)"
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                />
                <input
                  type="text"
                  value={acadFeeModel}
                  onChange={(e) => setAcadFeeModel(e.target.value)}
                  placeholder="Fee & scholarship model"
                  className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                />
                <button
                  type="submit"
                  disabled={savingAcad}
                  className="px-5 py-2.5 bg-[#166534] hover:bg-[#14532D] text-white text-sm font-medium rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {savingAcad
                    ? 'Saving...'
                    : editingAcademyId
                      ? 'Save Academy Updates'
                      : 'Publish Academy'}
                </button>
              </form>
            ) : (
              renderShortlistPipeline()
            )}

            {/* Publish Opportunity Form (both Academy & Scout!) */}
            <form
              id="post-opportunity"
              onSubmit={submitOpportunity}
              className="bg-white border border-[#D4DDD4] rounded-xl p-6 space-y-4 scroll-mt-24"
            >
              <h2 className="font-editorial text-2xl text-[#14261E] flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#14532D]" aria-hidden="true" />
                Post Sports Opportunity
              </h2>
              {activeRole === 'academy' && myAcademies.length === 0 ? (
                <p className="text-xs text-[#5D6B63]">
                  Create an academy profile above (or click &ldquo;Load Demo Data&rdquo;) to post
                  trials, scholarships, admissions, or programmes.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={oppType}
                      onChange={(e) => setOppType(e.target.value as OpportunityType)}
                      aria-label="Opportunity type"
                      className="px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                    >
                      {OPPORTUNITY_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                    <select
                      value={oppSport}
                      onChange={(e) => setOppSport(e.target.value)}
                      aria-label="Opportunity sport"
                      className="px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                    >
                      {SPORTS_LIST.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  {activeRole === 'academy' ? (
                    <select
                      value={oppAcademyId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setOppAcademyId(nextId);
                        const chosen = myAcademies.find((a) => a.id === nextId);
                        if (chosen) {
                          setOppCity(chosen.city);
                          setOppState(chosen.state);
                        }
                      }}
                      aria-label="Host academy"
                      className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                    >
                      {myAcademies.map((a) => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      value={oppOrgName}
                      onChange={(e) => setOppOrgName(e.target.value)}
                      placeholder="Scout / Organization Name"
                      className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                    />
                  )}
                  <input
                    type="text"
                    required
                    value={oppTitle}
                    onChange={(e) => setOppTitle(e.target.value)}
                    placeholder="Opportunity Title (e.g., U-19 Athletics Scholarship)"
                    className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={oppCity}
                      onChange={(e) => setOppCity(e.target.value)}
                      placeholder="City"
                      className="px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                    />
                    <select
                      value={oppState}
                      onChange={(e) => setOppState(e.target.value)}
                      className="px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                    >
                      {INDIAN_STATES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    value={oppVenue}
                    onChange={(e) => setOppVenue(e.target.value)}
                    placeholder="Venue / Ground Name (optional)"
                    className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#5D6B63] mb-1">Event / Start Date</label>
                      <input
                        type="date"
                        required
                        value={oppDate}
                        onChange={(e) => setOppDate(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#5D6B63] mb-1">Application Deadline</label>
                      <input
                        type="date"
                        required
                        value={oppDeadline}
                        onChange={(e) => setOppDeadline(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg font-mono"
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    required
                    value={oppEligibility}
                    onChange={(e) => setOppEligibility(e.target.value)}
                    placeholder="Eligibility (age group, experience)"
                    className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    value={oppDocs}
                    onChange={(e) => setOppDocs(e.target.value)}
                    placeholder="Required documents"
                    className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                  />
                  <textarea
                    rows={2}
                    value={oppDescription}
                    onChange={(e) => setOppDescription(e.target.value)}
                    placeholder="Key details for applicants"
                    className="w-full px-3 py-2 text-sm bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
                  />
                  <button
                    type="submit"
                    disabled={publishingOpp}
                    className="px-5 py-2.5 bg-[#14261E] hover:bg-[#1E3A2F] text-white text-sm font-medium rounded-lg cursor-pointer disabled:opacity-60"
                  >
                    {publishingOpp ? 'Publishing...' : `Publish ${oppType}`}
                  </button>
                </>
              )}
            </form>
          </div>

          {/* Right Column: Review Applications + My Academies / Opportunities */}
          <div className="lg:col-span-6 space-y-6">
            <div
              id="incoming-applications"
              className="bg-white border border-[#D4DDD4] rounded-xl p-6 space-y-4 scroll-mt-24"
            >
              <h2 className="font-editorial text-2xl text-[#14261E]">
                Incoming Applications ({incomingApplications.length})
              </h2>
              {incomingApplications.length === 0 ? (
                <p className="text-sm text-[#5D6B63]">
                  Applications submitted to your posted opportunities will appear here for review.
                </p>
              ) : (
                <div className="divide-y divide-[#E3EAE3]">
                  {incomingApplications.map((app) => {
                    const isShortlisted = shortlistedAthleteIds.has(app.athleteId);
                    const applicant = allAthletes.find((a) => a.id === app.athleteId);
                    const certificates = applicant?.certificateUrls || [];

                    return (
                      <div key={app.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#14261E]">
                              {app.athleteName}
                              {applicant ? (
                                <span className="font-normal text-xs text-[#5D6B63] ml-1.5">
                                  ({applicant.age} yrs · {applicant.ageGroup || deriveAgeGroup(applicant.age)})
                                </span>
                              ) : null}
                            </p>
                            <p className="text-xs text-[#5D6B63]">
                              {app.athleteCity}, {app.athleteState}
                              {app.position ? ` · ${app.position}` : ''} · {app.trialTitle}
                            </p>
                          </div>
                          <select
                            aria-label={`Update status for ${app.athleteName}`}
                            value={app.status}
                            disabled={app.status === 'Not Selected'}
                            onChange={(e) =>
                              onUpdateApplicationStatus(app.id, e.target.value as ApplicationStatus)
                            }
                            className="px-2.5 py-1.5 text-xs font-medium bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg disabled:opacity-60"
                          >
                            {APP_STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#4D5C54]">
                          <span className="inline-flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#1E4D3B]" aria-hidden="true" />
                            {applicant
                              ? applicant.isMinor
                                ? app.guardianApproved || applicant.guardianApproved
                                  ? 'Guardian Approved'
                                  : 'Guardian Consent Pending'
                                : 'Adult Applicant'
                              : app.guardianApproved
                                ? 'Consent Confirmed'
                                : 'Profile details unavailable'}
                          </span>
                          {applicant?.contactPreference ? (
                            <span>Contact: {applicant.contactPreference}</span>
                          ) : null}
                        </div>

                        {app.personalBest ? (
                          <p className="font-mono text-xs text-[#14532D]">PB: {app.personalBest}</p>
                        ) : null}
                        {app.experience ? (
                          <p className="text-xs text-[#37443D]">{app.experience}</p>
                        ) : null}
                        {app.note ? (
                          <p className="text-xs text-[#4D5C54] italic">&ldquo;{app.note}&rdquo;</p>
                        ) : null}

                        {applicant?.achievements || certificates.length > 0 ? (
                          <div className="bg-[#F5F6F2] border border-[#E3EAE3] rounded-lg p-3 space-y-1.5 text-xs">
                            <p className="font-medium text-[#14261E] flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                              Merit Records &amp; Certificates
                            </p>
                            {applicant?.achievements ? (
                              <p className="text-[#37443D]">{applicant.achievements}</p>
                            ) : null}
                            {certificates.length > 0 ? (
                              <ul className="space-y-1">
                                {certificates.map((cert, idx) => {
                                  const parsed = parseCertEntry(cert);
                                  return (
                                    <li key={idx} className="truncate">
                                      {parsed.url ? (
                                        <a
                                          href={parsed.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1 text-[#14532D] hover:underline"
                                        >
                                          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                                          {parsed.label}
                                        </a>
                                      ) : (
                                        <span className="text-[#4D5C54]">{parsed.label}</span>
                                      )}
                                    </li>
                                  );
                                })}
                              </ul>
                            ) : null}
                          </div>
                        ) : null}

                        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                          <button
                            type="button"
                            onClick={() => void onShortlistFromApplication(app)}
                            disabled={isShortlisted && app.status === 'Shortlisted'}
                            className={`inline-flex items-center gap-1.5 font-medium cursor-pointer whitespace-nowrap disabled:cursor-default ${
                              isShortlisted
                                ? 'text-[#1E4D3B]'
                                : 'text-[#14532D] hover:underline'
                            }`}
                          >
                            {isShortlisted ? (
                              <>
                                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                Shortlisted
                              </>
                            ) : (
                              <>
                                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                                Shortlist Candidate
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenSavedAthlete(app.athleteId)}
                            className="inline-flex items-center gap-1 font-medium text-[#37443D] hover:text-[#14261E] cursor-pointer whitespace-nowrap"
                          >
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            View Profile
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {activeRole === 'academy' ? renderShortlistPipeline() : null}

            {activeRole === 'academy' ? (
              <div
                id="your-academies"
                className="bg-[#EAEFE9] border border-[#D4DDD4] rounded-xl p-6 space-y-3 scroll-mt-24"
              >
                <h2 className="font-editorial text-xl text-[#14261E]">
                  Your Academies ({myAcademies.length})
                </h2>
                {myAcademies.length === 0 ? (
                  <p className="text-xs text-[#5D6B63]">No academies registered under your account yet.</p>
                ) : (
                  <ul className="divide-y divide-[#C8D3C8] text-xs">
                    {myAcademies.map((a) => (
                      <li key={a.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-[#14261E]">{a.name}</p>
                          <p className="text-[#5D6B63]">
                            {a.city}, {a.state} · {a.sports.join(', ')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => startEditAcademy(a)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-[#C0CCC0] rounded-lg hover:border-[#166534] text-[#14261E] cursor-pointer shrink-0"
                        >
                          <Pencil className="w-3 h-3" aria-hidden="true" />
                          Edit
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}

            <div
              id="your-opportunities"
              className="bg-[#EAEFE9] border border-[#D4DDD4] rounded-xl p-6 space-y-3 scroll-mt-24"
            >
              <h2 className="font-editorial text-xl text-[#14261E]">
                Your Posted Opportunities ({myTrials.length})
              </h2>
              {myTrials.length === 0 ? (
                <p className="text-xs text-[#5D6B63]">No opportunities posted under your account yet.</p>
              ) : (
                <ul className="divide-y divide-[#C8D3C8] text-xs">
                  {myTrials.map((t) => {
                    const isConfirmingDelete = confirmDeleteTrialId === t.id;
                    const isBusy = busyTrialId === t.id;
                    const nextStatus: TrialStatus = t.status === 'Open' ? 'Closed' : 'Open';

                    return (
                      <li key={t.id} className="py-3 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-[#14261E]">{t.title}</p>
                            <p className="text-[#5D6B63]">
                              {t.opportunityType || 'Trial'} · {t.sport} · {t.city} ·{' '}
                              <span
                                className={
                                  t.status === 'Open'
                                    ? 'text-[#1E4D3B] font-medium'
                                    : 'text-[#5D6B63] font-medium'
                                }
                              >
                                {t.status}
                              </span>
                            </p>
                          </div>
                          <span className="font-mono text-[#14532D] shrink-0 tabular-nums">
                            {t.trialDate}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setBusyTrialId(t.id);
                              try {
                                await onToggleOpportunityStatus(t.id, nextStatus);
                              } finally {
                                setBusyTrialId(null);
                              }
                            }}
                            className="font-medium text-[#14261E] hover:text-[#14532D] cursor-pointer disabled:opacity-50"
                          >
                            {t.status === 'Open' ? 'Close Listing' : 'Reopen Listing'}
                          </button>
                          {isConfirmingDelete ? (
                            <span className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={async () => {
                                  setConfirmDeleteTrialId(null);
                                  setBusyTrialId(t.id);
                                  try {
                                    await onDeleteOpportunity(t.id);
                                  } finally {
                                    setBusyTrialId(null);
                                  }
                                }}
                                className="font-semibold text-[#991B1B] hover:underline cursor-pointer disabled:opacity-50"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteTrialId(null)}
                                className="text-[#5D6B63] hover:text-[#14261E] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteTrialId(t.id)}
                              className="inline-flex items-center gap-1 text-[#5D6B63] hover:text-[#991B1B] cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                              Delete
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
