export type UserRole = 'athlete' | 'academy' | 'scout';

export type AgeGroup = 'Under-14' | 'Under-17' | 'Under-19' | 'Senior';

export type OpportunityType = 'Trial' | 'Scholarship' | 'Admission' | 'Programme';

export type ApplicationStatus = 'Applied' | 'Under Review' | 'Shortlisted' | 'Not Selected';

export type TrialStatus = 'Open' | 'Closed';

export interface UserAccount {
  id: string;
  ownerId: string;
  role: UserRole;
  displayName: string;
  email?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AthleteProfile {
  id: string;
  ownerId: string;
  name: string;
  age: number;
  ageGroup?: AgeGroup;
  position?: string;
  interests?: string;
  contactPreference?: string;
  isMinor: boolean;
  guardianApproved: boolean;
  guardianName?: string;
  state: string;
  city: string;
  district: string;
  sport: string;
  experience: string;
  achievements?: string;
  personalBests?: string;
  photoUrl?: string;
  certificateUrls?: string[];
  visibility: 'public' | 'private';
  bio?: string;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Academy {
  id: string;
  ownerId: string;
  name: string;
  state: string;
  city: string;
  district: string;
  address?: string;
  sports: string[];
  coachingInfo: string;
  description?: string;
  contactEmail?: string;
  contactPhone?: string;
  facilities?: string;
  imageUrl?: string;
  feeModel?: string;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Trial {
  id: string;
  academyId: string;
  academyName: string;
  ownerId: string;
  posterRole?: 'academy' | 'scout';
  opportunityType?: OpportunityType;
  title: string;
  sport: string;
  state: string;
  city: string;
  venue?: string;
  trialDate: string;
  registrationDeadline: string;
  eligibility: string;
  requiredDocuments: string;
  description?: string;
  status: TrialStatus;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TrialApplication {
  id: string;
  trialId: string;
  trialTitle: string;
  academyId: string;
  academyName: string;
  academyOwnerId: string;
  athleteId: string;
  athleteOwnerId: string;
  athleteName: string;
  athleteCity: string;
  athleteState: string;
  sport: string;
  position?: string;
  experience?: string;
  personalBest?: string;
  note?: string;
  guardianApproved: boolean;
  status: ApplicationStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ShortlistStage = 'Shortlisted' | 'Contacted' | 'Invited to Trial' | 'Selected';

export const SHORTLIST_STAGES: ShortlistStage[] = [
  'Shortlisted',
  'Contacted',
  'Invited to Trial',
  'Selected',
];

export interface SavedItem {
  id: string;
  ownerId: string;
  itemType: 'academy' | 'athlete';
  itemId: string;
  itemTitle: string;
  itemSubtitle?: string;
  itemSport?: string;
  stage?: ShortlistStage;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlayerLog {
  id: string;
  ownerId: string;
  athleteId: string;
  athleteName: string;
  sport: string;
  metricName: string;
  value: number;
  unit: string;
  recordedDate: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const METRIC_UNITS = ['s', 'm', 'cm', 'pts', '%', 'kg', 'reps', 'goals', 'hrs'] as const;

export const METRIC_SUGGESTIONS: Array<{ name: string; unit: string }> = [
  { name: '100m Sprint', unit: 's' },
  { name: '400m Run', unit: 's' },
  { name: 'Long Jump', unit: 'm' },
  { name: 'Javelin Throw', unit: 'm' },
  { name: 'Shooting Score', unit: 'pts' },
  { name: 'Raid Success Rate', unit: '%' },
  { name: 'Training Attendance', unit: '%' },
  { name: 'Weekly Training Hours', unit: 'hrs' },
];

export interface GeminiAcademyRecommendation {
  academyId: string;
  academyName: string;
  location: string;
  fitReason: string;
  strengths?: string[];
  gapsToCheck?: string[];
  nextSteps: string[];
}

export interface GeminiOpportunityRecommendation {
  opportunityId: string;
  title: string;
  opportunityType: string;
  academyName: string;
  location: string;
  fitReason: string;
  documentsToPrepare?: string[];
  gapsToCheck?: string[];
  nextSteps: string[];
}

export interface RecommendationResponse {
  overallGuidance: string;
  recommendations: GeminiAcademyRecommendation[];
  opportunityRecommendations?: GeminiOpportunityRecommendation[];
  source: string;
}

export interface GrassrootsStory {
  id: string;
  title: string;
  subtitle: string;
  city: string;
  state: string;
  sport: string;
  readTime: string;
  excerpt: string;
  pullQuote: string;
  body: string[];
  imageUrl: string;
  caption: string;
  featuredAthleteName: string;
}

export type AppView =
  | 'home'
  | 'academies'
  | 'academy-detail'
  | 'trials'
  | 'athletes'
  | 'ai-match'
  | 'stories'
  | 'dashboard';

export const SPORTS_LIST = [
  'Athletics',
  'Kabaddi',
  'Badminton',
  'Archery',
  'Wrestling',
  'Football',
  'Hockey',
  'Boxing',
] as const;

export const AGE_GROUPS: AgeGroup[] = ['Under-14', 'Under-17', 'Under-19', 'Senior'];

export const OPPORTUNITY_TYPES: OpportunityType[] = [
  'Trial',
  'Scholarship',
  'Admission',
  'Programme',
];

export const CONTACT_PREFERENCES = [
  'Coach / Academy Referral Only',
  'Email Inquiry (Through Guardian if Minor)',
  'Phone Inquiry (Guardian Approved)',
  'Platform Application Only',
] as const;

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
] as const;

export function deriveAgeGroup(age: number): AgeGroup {
  if (age < 14) return 'Under-14';
  if (age < 17) return 'Under-17';
  if (age < 19) return 'Under-19';
  return 'Senior';
}
