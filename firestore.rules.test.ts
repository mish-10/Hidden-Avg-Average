/**
 * KHELSETU Security Rules Verification Payloads (Dirty Dozen)
 * Run against the Firestore emulator with @firebase/rules-unit-testing if installed.
 */
export const dirtyDozenCases = [
  { id: 1, name: 'Shadow user field (isAdmin)', path: '/users/u1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-user PII read', path: '/users/u1', operation: 'get', actor: 'u2', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Spoofed athlete ownerId', path: '/athletes/a1', operation: 'create', actor: 'u1', payloadOwnerId: 'u2', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Private athlete leak', path: '/athletes/a_private', operation: 'get', actor: 'u2', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Unverified academy write', path: '/academies/ac1', operation: 'create', emailVerified: false, expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Giant academy description poisoning', path: '/academies/ac1', operation: 'create', sizeBytes: 50000, expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Invalid document ID with spaces', path: '/academies/bad id', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Orphaned trial without academy', path: '/trials/t1', operation: 'create', academyId: 'missing', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Trial hijack on foreign academy', path: '/trials/t1', operation: 'create', actor: 'u2', academyOwner: 'u1', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Application status shortcutting', path: '/applications/app1', operation: 'create', status: 'Shortlisted', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Athlete self-approving application status', path: '/applications/app1', operation: 'update', actor: 'athlete', status: 'Shortlisted', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Client timestamp forgery', path: '/academies/ac1', operation: 'create', createdAt: '2020-01-01T00:00:00Z', expected: 'PERMISSION_DENIED' },
] as const;
