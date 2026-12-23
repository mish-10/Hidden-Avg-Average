import type { AthleteProfile, Trial, TrialStatus } from '../types';

export function parseRequiredDocuments(raw: string): string[] {
  if (!raw || !raw.trim()) return [];
  return raw
    .split(/[,;\n]+/)
    .map((item) => item.trim().replace(/\.+$/, ''))
    .filter((item) => item.length > 1);
}

export interface EligibilityCheckResult {
  status: 'eligible' | 'review' | 'mismatch' | 'no-profile';
  label: string;
  reason: string;
}

export function checkTrialEligibility(
  trial: Trial,
  profile: AthleteProfile | null,
): EligibilityCheckResult {
  if (!profile) {
    return {
      status: 'no-profile',
      label: 'Profile needed',
      reason: 'Create your athlete profile to check sport and age fit automatically.',
    };
  }

  const sportMatches =
    trial.sport.trim().toLowerCase() === profile.sport.trim().toLowerCase();

  const text = `${trial.title} ${trial.eligibility}`.toLowerCase();
  let minAge: number | null = null;
  let maxAge: number | null = null;

  const rangeMatch = text.match(/ages?\s*(\d{1,2})\s*(?:to|[-–])\s*(\d{1,2})/i);
  if (rangeMatch) {
    minAge = Number(rangeMatch[1]);
    maxAge = Number(rangeMatch[2]);
  } else {
    const underMatches = [...text.matchAll(/under[\s-]?(\d{1,2})/gi)].map((m) => Number(m[1]));
    if (underMatches.length > 0) {
      maxAge = Math.max(...underMatches);
    }
  }

  const ageFits =
    (minAge === null || profile.age >= minAge) &&
    (maxAge === null || profile.age <= maxAge);

  if (!sportMatches && !ageFits) {
    return {
      status: 'mismatch',
      label: 'Different sport & age bracket',
      reason: `Listed for ${trial.sport} (${minAge ? `${minAge}–` : 'up to '}${maxAge ?? 'any'} yrs), while your profile is ${profile.sport}, age ${profile.age}.`,
    };
  }

  if (!sportMatches) {
    return {
      status: 'mismatch',
      label: 'Different sport',
      reason: `Listed for ${trial.sport}; your profile is set to ${profile.sport}.`,
    };
  }

  if (!ageFits) {
    const bracket =
      minAge !== null && maxAge !== null
        ? `ages ${minAge}–${maxAge}`
        : maxAge !== null
          ? `under ${maxAge + 1}`
          : 'listed age range';
    return {
      status: 'review',
      label: 'Check age eligibility',
      reason: `Your age (${profile.age}) may fall outside ${bracket}. Confirm with the host before travelling.`,
    };
  }

  return {
    status: 'eligible',
    label: 'Likely eligible',
    reason:
      minAge !== null || maxAge !== null
        ? `Matches your sport (${profile.sport}) and age (${profile.age}). Verify required documents below.`
        : `Matches your sport (${profile.sport}). Double-check specific experience criteria below.`,
  };
}

export interface DeadlineInfo {
  label: string;
  urgent: boolean;
  expired: boolean;
}

export function getDeadlineInfo(deadlineDate: string, status: TrialStatus): DeadlineInfo {
  if (status === 'Closed') {
    return { label: 'Registrations closed', urgent: false, expired: true };
  }
  const parsed = new Date(`${deadlineDate}T23:59:59`);
  if (Number.isNaN(parsed.getTime())) {
    return { label: `Apply by ${deadlineDate}`, urgent: false, expired: false };
  }
  const now = new Date();
  const diffMs = parsed.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { label: 'Deadline passed', urgent: false, expired: true };
  }
  if (diffDays === 0) {
    return { label: 'Closes today', urgent: true, expired: false };
  }
  if (diffDays <= 7) {
    return {
      label: `Closes in ${diffDays} ${diffDays === 1 ? 'day' : 'days'}`,
      urgent: true,
      expired: false,
    };
  }
  if (diffDays <= 30) {
    return { label: `${diffDays} days left`, urgent: false, expired: false };
  }
  return { label: `Apply by ${deadlineDate}`, urgent: false, expired: false };
}

function escapeIcsText(val: string): string {
  return val
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildTrialIcs(trial: Trial): string {
  const dateCompact = trial.trialDate.replace(/-/g, '');
  const validDate = /^\d{8}$/.test(dateCompact);
  const startDate = validDate ? dateCompact : '20270115';
  const nextDateObj = new Date(
    Number(startDate.slice(0, 4)),
    Number(startDate.slice(4, 6)) - 1,
    Number(startDate.slice(6, 8)) + 1,
  );
  const endDate = `${nextDateObj.getFullYear()}${String(nextDateObj.getMonth() + 1).padStart(2, '0')}${String(nextDateObj.getDate()).padStart(2, '0')}`;
  const location = [trial.venue, trial.city, trial.state].filter(Boolean).join(', ');
  const description = [
    `Host: ${trial.academyName}`,
    `Type: ${trial.opportunityType || 'Trial'} (${trial.sport})`,
    `Eligibility: ${trial.eligibility}`,
    `Required Documents: ${trial.requiredDocuments}`,
    `Registration Deadline: ${trial.registrationDeadline}`,
  ].join('\n');

  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KHELSETU//Grassroots Sports Calendar//EN',
    'BEGIN:VEVENT',
    `UID:${trial.id}@khelsetu.local`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${startDate}`,
    `DTEND;VALUE=DATE:${endDate}`,
    `SUMMARY:${escapeIcsText(`${trial.title} (${trial.sport})`)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildTrialBriefText(trial: Trial): string {
  const location = [trial.venue, trial.city, trial.state].filter(Boolean).join(', ');
  return [
    `${trial.title} (${trial.opportunityType || 'Trial'} · ${trial.sport})`,
    `Host: ${trial.academyName}`,
    `Date: ${trial.trialDate} | Apply by: ${trial.registrationDeadline}`,
    `Location: ${location}`,
    `Eligibility: ${trial.eligibility}`,
    `Required Documents: ${trial.requiredDocuments}`,
  ].join('\n');
}

export function buildAthleteProfileSummary(athlete: AthleteProfile): string {
  const lines = [
    `${athlete.name} — ${athlete.sport}${athlete.position ? ` (${athlete.position})` : ''}`,
    `Age: ${athlete.age} (${athlete.ageGroup || 'Grassroots'}) | Location: ${athlete.city}, ${athlete.district}, ${athlete.state}`,
    athlete.personalBests ? `Personal Bests: ${athlete.personalBests}` : '',
    `Experience: ${athlete.experience}`,
    athlete.achievements ? `Achievements: ${athlete.achievements}` : '',
    athlete.interests ? `Goals: ${athlete.interests}` : '',
    `Contact Preference: ${athlete.contactPreference || 'Coach / Academy Referral Only'}`,
    athlete.isMinor
      ? athlete.guardianApproved
        ? 'Safety: Minor athlete (guardian approval recorded)'
        : 'Safety: Minor athlete (guardian approval pending)'
      : '',
  ];
  return lines.filter(Boolean).join('\n');
}

export function buildInviteMessage(
  athleteName: string,
  trial: Trial,
  senderName: string,
): string {
  const location = [trial.venue, trial.city, trial.state].filter(Boolean).join(', ');
  return [
    `Hello ${athleteName} (and parent/guardian if under 18),`,
    '',
    `We noticed your profile on KHELSETU and would like to invite you to consider the following ${trial.opportunityType || 'Trial'}:`,
    `${trial.title} (${trial.sport})`,
    `Hosted by: ${trial.academyName}`,
    `Date: ${trial.trialDate} | Apply by: ${trial.registrationDeadline}`,
    `Venue: ${location}`,
    `Eligibility: ${trial.eligibility}`,
    `Please bring: ${trial.requiredDocuments}`,
    '',
    `You can review full details and apply through KHELSETU.`,
    `Warm regards,`,
    senderName,
  ].join('\n');
}

export function getProfileCompletion(profile: AthleteProfile | null): {
  completed: number;
  total: number;
  missing: string[];
} {
  const checks: Array<{ label: string; done: boolean }> = [
    { label: 'Core details (name, age, city, sport)', done: Boolean(profile?.name && profile?.city && profile?.sport) },
    { label: 'Position or event', done: Boolean(profile?.position?.trim()) },
    { label: 'Personal best records', done: Boolean(profile?.personalBests?.trim()) },
    { label: 'Achievements & meets', done: Boolean(profile?.achievements?.trim()) },
    { label: 'Goals & interests (for AI matching)', done: Boolean(profile?.interests?.trim()) },
    { label: 'Profile photo uploaded', done: Boolean(profile?.photoUrl?.trim()) },
    {
      label: 'Certificates or merit records',
      done: Boolean(profile?.certificateUrls && profile.certificateUrls.length > 0),
    },
    {
      label: 'Public directory visibility',
      done: profile?.visibility === 'public',
    },
  ];
  const completed = checks.filter((c) => c.done).length;
  const missing = checks.filter((c) => !c.done).map((c) => c.label);
  return { completed, total: checks.length, missing };
}

export function isScholarshipOrFree(feeModel?: string): boolean {
  if (!feeModel) return false;
  const lower = feeModel.toLowerCase();
  return (
    lower.includes('free') ||
    lower.includes('scholarship') ||
    lower.includes('subsid') ||
    lower.includes('waiver')
  );
}
