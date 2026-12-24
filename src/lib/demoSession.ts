import type {
  Academy,
  AthleteProfile,
  PlayerLog,
  SavedItem,
  Trial,
  TrialApplication,
  UserAccount,
  UserRole,
} from '../types';
import { SAMPLE_ATHLETES } from '../data/sampleData';

export const DEMO_STORAGE_KEY = 'khelsetu_demo_session_v1';
export const DEMO_UID = 'demo_local_user';

export interface DemoSessionData {
  role: UserRole;
  displayName: string;
  email: string;
  athleteProfile: AthleteProfile | null;
  managedPlayers: AthleteProfile[];
  academies: Academy[];
  trials: Trial[];
  myApplications: TrialApplication[];
  incomingApplications: TrialApplication[];
  savedItems: SavedItem[];
  playerLogs: PlayerLog[];
}

export const DEMO_ROLE_META: Record<
  UserRole,
  { displayName: string; email: string; label: string }
> = {
  athlete: {
    displayName: 'Demo Athlete (Local)',
    email: 'demo.athlete@khelsetu.local',
    label: 'Athlete',
  },
  academy: {
    displayName: 'Demo Academy Coach (Local)',
    email: 'demo.academy@khelsetu.local',
    label: 'Academy / Coach',
  },
  scout: {
    displayName: 'Demo Scout (Local)',
    email: 'demo.scout@khelsetu.local',
    label: 'Scout / Recruiter',
  },
};

export function createInitialDemoSession(role: UserRole): DemoSessionData {
  const meta = DEMO_ROLE_META[role];
  const sampleAth1 = SAMPLE_ATHLETES[0];
  const sampleAth2 = SAMPLE_ATHLETES[1] || SAMPLE_ATHLETES[0];

  const demoAcademy: Academy = {
    id: 'demo_acad_1',
    ownerId: DEMO_UID,
    name: 'Khelsetu Demo District Track Club',
    state: 'Haryana',
    city: 'Rohtak',
    district: 'Rohtak',
    address: 'Sector 6 Community Sports Ground',
    sports: ['Athletics', 'Kabaddi', 'Wrestling'],
    coachingInfo: 'Morning and evening district-level conditioning, sprint mechanics, and trial prep.',
    description:
      'Local demo academy profile created for testing the Academy Desk, opportunity posting, and applicant shortlisting.',
    facilities: '400m clay track, strength room, kabaddi mat',
    feeModel: 'Low-cost / Merit Scholarship Available',
    contactEmail: 'demo.academy@khelsetu.local',
    contactPhone: '90000 00000',
    isSample: true,
  };

  const demoTrial: Trial = {
    id: 'demo_trial_1',
    academyId: demoAcademy.id,
    academyName: demoAcademy.name,
    ownerId: DEMO_UID,
    posterRole: 'academy',
    opportunityType: 'Trial',
    title: 'Demo U-19 Athletics Open Selection Trial',
    sport: 'Athletics',
    state: 'Haryana',
    city: 'Rohtak',
    venue: 'Sector 6 Community Sports Ground',
    trialDate: '2027-02-20',
    registrationDeadline: '2027-02-12',
    eligibility: 'Under-17 & Under-19 (Ages 14 to 19)',
    requiredDocuments: 'Birth certificate, school ID, guardian approval (if under 18)',
    description: 'Sample trial listing so you can test application review and status updates locally.',
    status: 'Open',
    isSample: true,
  };

  const demoOwnAthlete: AthleteProfile = {
    id: 'demo_ath_self',
    ownerId: DEMO_UID,
    name: 'Ananya Verma (Demo)',
    age: 17,
    ageGroup: 'Under-19',
    position: '100m & 200m Sprinter',
    interests: 'Residential coaching, state trials, scholarship support',
    contactPreference: 'Platform Application Only',
    isMinor: true,
    guardianApproved: true,
    guardianName: 'Rajesh Verma (Demo)',
    state: 'Haryana',
    city: 'Rohtak',
    district: 'Rohtak',
    sport: 'Athletics',
    experience: '3 years district and school-level track events.',
    achievements: 'District Silver — 100m (2026); Inter-school 200m Finalist',
    personalBests: '100m: 12.6s · 200m: 26.1s',
    certificateUrls: ['District Athletics Meet 2026 Certificate (Demo)'],
    visibility: 'public',
    bio: 'Demo athlete profile pre-filled so you can explore applications, AI matching, and progress graphs immediately.',
    isSample: true,
  };

  const demoLogs: PlayerLog[] = [
    {
      id: 'demo_log_1',
      ownerId: DEMO_UID,
      athleteId: demoOwnAthlete.id,
      athleteName: demoOwnAthlete.name,
      sport: 'Athletics',
      metricName: '100m Sprint',
      value: 13.4,
      unit: 's',
      recordedDate: '2026-08-10',
      notes: 'Baseline school ground timing',
    },
    {
      id: 'demo_log_2',
      ownerId: DEMO_UID,
      athleteId: demoOwnAthlete.id,
      athleteName: demoOwnAthlete.name,
      sport: 'Athletics',
      metricName: '100m Sprint',
      value: 13.0,
      unit: 's',
      recordedDate: '2026-09-18',
      notes: 'After starting-block drills',
    },
    {
      id: 'demo_log_3',
      ownerId: DEMO_UID,
      athleteId: demoOwnAthlete.id,
      athleteName: demoOwnAthlete.name,
      sport: 'Athletics',
      metricName: '100m Sprint',
      value: 12.8,
      unit: 's',
      recordedDate: '2026-10-25',
      notes: 'Inter-district qualifier heat',
    },
    {
      id: 'demo_log_4',
      ownerId: DEMO_UID,
      athleteId: demoOwnAthlete.id,
      athleteName: demoOwnAthlete.name,
      sport: 'Athletics',
      metricName: '100m Sprint',
      value: 12.6,
      unit: 's',
      recordedDate: '2026-12-05',
      notes: 'Personal best at winter camp',
    },
  ];

  const demoIncomingApps: TrialApplication[] = sampleAth1
    ? [
        {
          id: 'demo_inc_app_1',
          trialId: demoTrial.id,
          trialTitle: demoTrial.title,
          academyId: demoAcademy.id,
          academyName: demoAcademy.name,
          academyOwnerId: DEMO_UID,
          athleteId: sampleAth1.id,
          athleteOwnerId: sampleAth1.ownerId,
          athleteName: sampleAth1.name,
          athleteCity: sampleAth1.city,
          athleteState: sampleAth1.state,
          sport: sampleAth1.sport,
          position: sampleAth1.position || '',
          experience: sampleAth1.experience,
          personalBest: sampleAth1.personalBests || '',
          note: 'Eager to attend the morning trial session.',
          guardianApproved: sampleAth1.guardianApproved,
          status: 'Under Review',
        },
        ...(sampleAth2 && sampleAth2.id !== sampleAth1.id
          ? [
              {
                id: 'demo_inc_app_2',
                trialId: demoTrial.id,
                trialTitle: demoTrial.title,
                academyId: demoAcademy.id,
                academyName: demoAcademy.name,
                academyOwnerId: DEMO_UID,
                athleteId: sampleAth2.id,
                athleteOwnerId: sampleAth2.ownerId,
                athleteName: sampleAth2.name,
                athleteCity: sampleAth2.city,
                athleteState: sampleAth2.state,
                sport: sampleAth2.sport,
                position: sampleAth2.position || '',
                experience: sampleAth2.experience,
                personalBest: sampleAth2.personalBests || '',
                note: 'Seeking scholarship guidance and coaching feedback.',
                guardianApproved: sampleAth2.guardianApproved,
                status: 'Applied' as const,
              },
            ]
          : []),
      ]
    : [];

  const demoSaved: SavedItem[] = sampleAth1
    ? [
        {
          id: 'demo_saved_ath_1',
          ownerId: DEMO_UID,
          itemType: 'athlete',
          itemId: sampleAth1.id,
          itemTitle: sampleAth1.name,
          itemSubtitle: `${sampleAth1.city}, ${sampleAth1.state}`,
          itemSport: sampleAth1.sport,
          stage: 'Shortlisted',
          notes: 'Demo shortlisted prospect — test changing stage or adding notes.',
        },
      ]
    : [];

  return {
    role,
    displayName: meta.displayName,
    email: meta.email,
    athleteProfile: demoOwnAthlete,
    managedPlayers: [demoOwnAthlete],
    academies: [demoAcademy],
    trials: [demoTrial],
    myApplications: [],
    incomingApplications: demoIncomingApps,
    savedItems: demoSaved,
    playerLogs: demoLogs,
  };
}

export function loadDemoSession(): DemoSessionData | null {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoSessionData;
    if (
      parsed &&
      (parsed.role === 'athlete' || parsed.role === 'academy' || parsed.role === 'scout')
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveDemoSession(session: DemoSessionData | null): void {
  try {
    if (!session) {
      localStorage.removeItem(DEMO_STORAGE_KEY);
    } else {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export function demoSessionToAccount(session: DemoSessionData): UserAccount {
  return {
    id: DEMO_UID,
    ownerId: DEMO_UID,
    role: session.role,
    displayName: session.displayName,
    email: session.email,
  };
}
