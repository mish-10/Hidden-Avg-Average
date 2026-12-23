/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  getAuthErrorMessage,
  googleProvider,
  handleFirestoreError,
  OperationType,
  sanitizeIdSegment,
  testConnection,
} from './lib/firebase';
import { seedSampleCommunityData } from './lib/seedData';
import {
  GRASSROOTS_STORIES,
  SAMPLE_ACADEMIES,
  SAMPLE_ATHLETES,
  SAMPLE_TRIALS,
} from './data/sampleData';
import type {
  Academy,
  ApplicationStatus,
  AppView,
  AthleteProfile,
  GrassrootsStory,
  OpportunityType,
  PlayerLog,
  SavedItem,
  ShortlistStage,
  Trial,
  TrialApplication,
  TrialStatus,
  UserAccount,
  UserRole,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { HomeView } from './components/HomeView';
import { AcademiesView } from './components/AcademiesView';
import { TrialsView } from './components/TrialsView';
import { AthletesView } from './components/AthletesView';
import { StoriesView } from './components/StoriesView';
import { AiMatchView } from './components/AiMatchView';
import { DashboardView } from './components/DashboardView';

function KhelsetuApp() {
  const [currentView, setCurrentView] = useState<AppView>('home');
  const [selectedSportFilter, setSelectedSportFilter] = useState('');
  const [selectedAcademy, setSelectedAcademy] = useState<Academy | null>(null);
  const [selectedAthlete, setSelectedAthlete] = useState<AthleteProfile | null>(null);
  const [selectedStory, setSelectedStory] = useState<GrassrootsStory | null>(null);
  const [initialTrialToApply, setInitialTrialToApply] = useState<Trial | null>(null);
  const [initialCompareIds, setInitialCompareIds] = useState<string[] | undefined>(undefined);

  const [authReady, setAuthReady] = useState(false);
  const [accountLoading, setAccountLoading] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalRole, setAuthModalRole] = useState<UserRole>('athlete');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [verificationBusy, setVerificationBusy] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);

  const [firestoreAcademies, setFirestoreAcademies] = useState<Academy[]>([]);
  const [firestoreTrials, setFirestoreTrials] = useState<Trial[]>([]);
  const [firestoreAthletes, setFirestoreAthletes] = useState<AthleteProfile[]>([]);
  const [myAthleteProfile, setMyAthleteProfile] = useState<AthleteProfile | null>(null);
  const [myOwnedAthletes, setMyOwnedAthletes] = useState<AthleteProfile[]>([]);
  const [myApplications, setMyApplications] = useState<TrialApplication[]>([]);
  const [incomingApplications, setIncomingApplications] = useState<TrialApplication[]>([]);
  const [savedItems, setSavedItems] = useState<SavedItem[]>([]);
  const [playerLogs, setPlayerLogs] = useState<PlayerLog[]>([]);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3500);
  }, []);

  const firestoreTrialIds = useMemo(
    () => new Set(firestoreTrials.map((t) => t.id)),
    [firestoreTrials],
  );

  // Merge live Firestore data with clearly-labeled Demo Data records
  // so visitors always see a rich recruitment directory immediately.
  const allAcademies = useMemo(() => {
    const names = new Set(firestoreAcademies.map((a) => `${a.name}|${a.city}`.toLowerCase()));
    const remainingSamples = SAMPLE_ACADEMIES.filter(
      (s) => !names.has(`${s.name}|${s.city}`.toLowerCase()),
    );
    return [...firestoreAcademies, ...remainingSamples];
  }, [firestoreAcademies]);

  const allTrials = useMemo(() => {
    const titles = new Set(firestoreTrials.map((t) => `${t.title}|${t.city}`.toLowerCase()));
    const remainingSamples = SAMPLE_TRIALS.filter(
      (s) => !titles.has(`${s.title}|${s.city}`.toLowerCase()),
    );
    return [...firestoreTrials, ...remainingSamples];
  }, [firestoreTrials]);

  const allAthletes = useMemo(() => {
    const names = new Set(firestoreAthletes.map((a) => `${a.name}|${a.city}`.toLowerCase()));
    const remainingSamples = SAMPLE_ATHLETES.filter(
      (s) => !names.has(`${s.name}|${s.city}`.toLowerCase()),
    );
    return [...firestoreAthletes, ...remainingSamples];
  }, [firestoreAthletes]);

  const savedAcademyIds = useMemo(
    () => new Set(savedItems.filter((s) => s.itemType === 'academy').map((s) => s.itemId)),
    [savedItems],
  );

  const savedAthleteIds = useMemo(
    () => new Set(savedItems.filter((s) => s.itemType === 'athlete').map((s) => s.itemId)),
    [savedItems],
  );

  const appliedTrialIds = useMemo(
    () => new Set(myApplications.map((a) => a.trialId)),
    [myApplications],
  );

  const loadPublicData = useCallback(async () => {
    try {
      const acadSnap = await getDocs(query(collection(db, 'academies'), limit(50)));
      setFirestoreAcademies(
        acadSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Academy, 'id'>) })),
      );
    } catch (err) {
      console.warn('Could not load Firestore academies yet:', err);
    }

    try {
      const trialSnap = await getDocs(
        query(collection(db, 'trials'), where('status', 'in', ['Open', 'Closed']), limit(50)),
      );
      setFirestoreTrials(
        trialSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Trial, 'id'>) })),
      );
    } catch (err) {
      console.warn('Could not load Firestore opportunities yet:', err);
    }

    try {
      const athSnap = await getDocs(
        query(collection(db, 'athletes'), where('visibility', '==', 'public'), limit(50)),
      );
      setFirestoreAthletes(
        athSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AthleteProfile, 'id'>) })),
      );
    } catch (err) {
      console.warn('Could not load Firestore public athletes yet:', err);
    }
  }, []);

  const readPendingProfile = useCallback((uid: string): { role: UserRole; displayName: string } | null => {
    try {
      const raw = localStorage.getItem(`khelsetu_pending_profile_${uid}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { role?: unknown; displayName?: unknown };
      if (parsed.role === 'athlete' || parsed.role === 'academy' || parsed.role === 'scout') {
        return {
          role: parsed.role,
          displayName: typeof parsed.displayName === 'string' ? parsed.displayName : 'Khelsetu Member',
        };
      }
      return null;
    } catch {
      return null;
    }
  }, []);

  const savePendingProfile = useCallback((uid: string, role: UserRole, displayName: string) => {
    try {
      localStorage.setItem(
        `khelsetu_pending_profile_${uid}`,
        JSON.stringify({ role, displayName }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const clearPendingProfile = useCallback((uid: string) => {
    try {
      localStorage.removeItem(`khelsetu_pending_profile_${uid}`);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const loadUserData = useCallback(async (uid: string) => {
    setAccountLoading(true);
    try {
      const currentAuthUser = auth.currentUser;
      const userSnap = await getDoc(doc(db, 'users', uid));
      if (userSnap.exists()) {
        const data = userSnap.data() as Omit<UserAccount, 'id'>;
        setUserAccount({
          id: userSnap.id,
          ...data,
          role:
            data.role === 'academy' || data.role === 'scout' || data.role === 'athlete'
              ? data.role
              : 'athlete',
        });
        clearPendingProfile(uid);
      } else {
        const pending = readPendingProfile(uid);
        if (pending && currentAuthUser?.uid === uid && currentAuthUser.emailVerified) {
          const newAccount: Omit<UserAccount, 'id'> = {
            ownerId: uid,
            role: pending.role,
            displayName: pending.displayName || currentAuthUser.displayName || 'Khelsetu Member',
            email: currentAuthUser.email || '',
          };
          await setDoc(doc(db, 'users', uid), {
            ...newAccount,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setUserAccount({ id: uid, ...newAccount });
          clearPendingProfile(uid);
        } else if (pending) {
          setUserAccount({
            id: uid,
            ownerId: uid,
            role: pending.role,
            displayName: pending.displayName || currentAuthUser?.displayName || 'Khelsetu Member',
            email: currentAuthUser?.email || '',
          });
        } else if (currentAuthUser?.uid === uid) {
          setUserAccount({
            id: uid,
            ownerId: uid,
            role: 'athlete',
            displayName: currentAuthUser.displayName || 'Khelsetu Member',
            email: currentAuthUser.email || '',
          });
        }
      }
    } catch (err) {
      console.warn('Could not read user account:', err);
    } finally {
      setAccountLoading(false);
    }

    try {
      const myAthSnap = await getDocs(
        query(collection(db, 'athletes'), where('ownerId', '==', uid), limit(50)),
      );
      const owned = myAthSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AthleteProfile, 'id'>),
      }));
      const nonSampleOwned = owned.filter((a) => !a.isSample);
      setMyOwnedAthletes(nonSampleOwned);
      const ownPrimary =
        nonSampleOwned.find((a) => a.id === `ath_${sanitizeIdSegment(uid)}`) ||
        nonSampleOwned[0] ||
        owned[0] ||
        null;
      setMyAthleteProfile(ownPrimary);
    } catch (err) {
      console.warn('Could not load own athlete profile:', err);
    }

    try {
      const myAppSnap = await getDocs(
        query(collection(db, 'applications'), where('athleteOwnerId', '==', uid), limit(50)),
      );
      setMyApplications(
        myAppSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TrialApplication, 'id'>) })),
      );
    } catch (err) {
      console.warn('Could not load athlete applications:', err);
    }

    try {
      const incAppSnap = await getDocs(
        query(collection(db, 'applications'), where('academyOwnerId', '==', uid), limit(50)),
      );
      setIncomingApplications(
        incAppSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TrialApplication, 'id'>) })),
      );
    } catch (err) {
      console.warn('Could not load incoming applications:', err);
    }

    try {
      const savedSnap = await getDocs(
        query(collection(db, 'savedItems'), where('ownerId', '==', uid), limit(100)),
      );
      setSavedItems(
        savedSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavedItem, 'id'>) })),
      );
    } catch (err) {
      console.warn('Could not load saved items:', err);
    }

    try {
      const logsSnap = await getDocs(
        query(collection(db, 'playerLogs'), where('ownerId', '==', uid), limit(200)),
      );
      setPlayerLogs(
        logsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PlayerLog, 'id'>) })),
      );
    } catch (err) {
      console.warn('Could not load player progress logs:', err);
    }
  }, [clearPendingProfile, readPendingProfile]);

  useEffect(() => {
    void testConnection();
    void loadPublicData();
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setEmailVerified(Boolean(firebaseUser?.emailVerified));
      setAuthReady(true);
      if (firebaseUser) {
        void loadUserData(firebaseUser.uid);
      } else {
        setUserAccount(null);
        setMyAthleteProfile(null);
        setMyOwnedAthletes([]);
        setMyApplications([]);
        setIncomingApplications([]);
        setSavedItems([]);
        setPlayerLogs([]);
      }
    });
    return unsub;
  }, [loadPublicData, loadUserData]);

  const handleOpenAuth = (role: UserRole = 'athlete') => {
    setAuthModalRole(role);
    setAuthError(null);
    setAuthNotice(null);
    setAuthModalOpen(true);
  };

  const roleToastLabel = (role: UserRole) =>
    role === 'academy'
      ? 'Academy Desk'
      : role === 'scout'
        ? 'Scout Desk'
        : 'Athlete Dashboard';

  const persistUserRoleAfterAuth = async (
    u: User,
    role: UserRole,
    displayNameOverride?: string,
  ): Promise<boolean> => {
    const resolvedName = (displayNameOverride || u.displayName || 'Khelsetu Member').slice(0, 120);

    // Firestore write rules require email_verified == true.
    // For unverified Email/Password sign-ups, remember the selected role locally
    // and sync it automatically to /users/{uid} once the verification link is clicked.
    if (!u.emailVerified) {
      savePendingProfile(u.uid, role, resolvedName);
      setUserAccount({
        id: u.uid,
        ownerId: u.uid,
        role,
        displayName: resolvedName,
        email: u.email || '',
      });
      return false;
    }

    const userRef = doc(db, 'users', u.uid);
    const snap = await getDoc(userRef);

    if (!snap.exists()) {
      const newAccount: Omit<UserAccount, 'id'> = {
        ownerId: u.uid,
        role,
        displayName: resolvedName,
        email: u.email || '',
      };
      await setDoc(userRef, {
        ...newAccount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setUserAccount({ id: u.uid, ...newAccount });
    } else {
      const existingData = snap.data() as Omit<UserAccount, 'id'>;
      if (existingData.role !== role) {
        await updateDoc(userRef, {
          role,
          displayName: existingData.displayName || resolvedName,
          updatedAt: serverTimestamp(),
        });
        setUserAccount({ id: snap.id, ...existingData, role });
      } else {
        setUserAccount({ id: snap.id, ...existingData });
      }
    }
    clearPendingProfile(u.uid);
    return true;
  };

  const handleGoogleSignIn = async (role: UserRole) => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await persistUserRoleAfterAuth(cred.user, role);
      await Promise.all([loadUserData(cred.user.uid), loadPublicData()]);
      setAuthModalOpen(false);
      setCurrentView('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`Signed in to your ${roleToastLabel(role)}.`);
    } catch (err) {
      setAuthError(getAuthErrorMessage(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailSignIn = async (role: UserRole, email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const synced = await persistUserRoleAfterAuth(cred.user, role);
      await Promise.all([loadUserData(cred.user.uid), loadPublicData()]);
      setAuthModalOpen(false);
      setCurrentView('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(
        synced
          ? `Signed in to your ${roleToastLabel(role)}.`
          : `Signed in to ${roleToastLabel(role)}. Verify your email to save changes.`,
      );
    } catch (err) {
      setAuthError(getAuthErrorMessage(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailSignUp = async (
    role: UserRole,
    fullName: string,
    email: string,
    password: string,
  ) => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (fullName) {
        await updateProfile(cred.user, { displayName: fullName.slice(0, 120) });
      }
      let verificationSent = false;
      try {
        await sendEmailVerification(cred.user);
        verificationSent = true;
      } catch (verErr) {
        console.warn('Could not send verification email:', verErr);
      }
      await persistUserRoleAfterAuth(cred.user, role, fullName);
      setAuthModalOpen(false);
      setCurrentView('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(
        verificationSent
          ? `Account created! Verify your email link to save data in your ${roleToastLabel(role)}.`
          : `Account created for ${roleToastLabel(role)}. Use Resend Verification Email in the dashboard.`,
      );
    } catch (err) {
      setAuthError(getAuthErrorMessage(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePasswordReset = async (email: string) => {
    setAuthError(null);
    setAuthNotice(null);
    if (!email) {
      setAuthError('Enter your email address above first, then click Forgot password.');
      return;
    }
    setAuthLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setAuthNotice(`Password reset link sent to ${email}. Check your inbox and spam folder.`);
    } catch (err) {
      setAuthError(getAuthErrorMessage(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setVerificationBusy(true);
    try {
      await sendEmailVerification(user);
      showToast(`Verification link sent to ${user.email || 'your email'}.`);
    } catch (err) {
      showToast(getAuthErrorMessage(err));
    } finally {
      setVerificationBusy(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!user) return;
    setVerificationBusy(true);
    try {
      await user.reload();
      const refreshed = auth.currentUser;
      if (refreshed?.emailVerified) {
        await refreshed.getIdToken(true);
        const pending = readPendingProfile(refreshed.uid);
        const roleToSync: UserRole = pending?.role || userAccount?.role || 'athlete';
        await persistUserRoleAfterAuth(refreshed, roleToSync, pending?.displayName);
        setUser(refreshed);
        setEmailVerified(true);
        await Promise.all([loadUserData(refreshed.uid), loadPublicData()]);
        showToast('Email verified! Your role is now saved and Firestore writes are enabled.');
      } else {
        setEmailVerified(false);
        showToast('Email is not verified yet. Open the link from your inbox, then refresh again.');
      }
    } catch (err) {
      showToast(getAuthErrorMessage(err));
    } finally {
      setVerificationBusy(false);
    }
  };

  const handleSwitchRole = async (role: UserRole) => {
    if (!user) return;
    if (!user.emailVerified) {
      const displayName = userAccount?.displayName || user.displayName || 'Khelsetu Member';
      savePendingProfile(user.uid, role, displayName);
      setUserAccount((prev) =>
        prev
          ? { ...prev, role }
          : { id: user.uid, ownerId: user.uid, role, displayName, email: user.email || '' },
      );
      showToast(`Switched preview to ${roleToastLabel(role)}. Verify your email to save permanently.`);
      return;
    }

    const userRef = doc(db, 'users', user.uid);
    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const newAccount: Omit<UserAccount, 'id'> = {
          ownerId: user.uid,
          role,
          displayName: user.displayName || 'Khelsetu Member',
          email: user.email || '',
        };
        await setDoc(userRef, {
          ...newAccount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setUserAccount({ id: user.uid, ...newAccount });
      } else {
        await updateDoc(userRef, {
          role,
          updatedAt: serverTimestamp(),
        });
        setUserAccount((prev) =>
          prev
            ? { ...prev, role }
            : { id: snap.id, ...(snap.data() as Omit<UserAccount, 'id'>), role },
        );
      }
      showToast(`Switched to ${roleToastLabel(role)}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to switch workspace role.');
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setCurrentView('home');
    showToast('Signed out.');
  };

  const handleSaveAthleteProfile = async (
    data: Omit<AthleteProfile, 'id' | 'ownerId' | 'isSample' | 'createdAt' | 'updatedAt'>,
  ) => {
    if (!user) throw new Error('Please sign in first.');
    const existingOwn =
      myAthleteProfile && !myAthleteProfile.isSample ? myAthleteProfile : null;
    const athId = existingOwn ? existingOwn.id : `ath_${sanitizeIdSegment(user.uid)}`;
    const path = `athletes/${athId}`;
    try {
      if (existingOwn) {
        await updateDoc(doc(db, 'athletes', athId), {
          ...data,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'athletes', athId), {
          ownerId: user.uid,
          ...data,
          isSample: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await loadUserData(user.uid);
      await loadPublicData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleSaveManagedPlayer = async (
    data: Omit<AthleteProfile, 'id' | 'ownerId' | 'isSample' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => {
    if (!user) throw new Error('Please sign in first.');
    const playerId =
      existingId || `ply_${Date.now()}_${sanitizeIdSegment(user.uid).slice(0, 8)}`;
    const path = `athletes/${playerId}`;
    try {
      if (existingId) {
        await updateDoc(doc(db, 'athletes', playerId), {
          ...data,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'athletes', playerId), {
          ownerId: user.uid,
          ...data,
          isSample: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await Promise.all([loadUserData(user.uid), loadPublicData()]);
      showToast(existingId ? 'Player profile updated.' : 'Player added to your roster.');
    } catch (err) {
      handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  };

  const handleDeleteManagedPlayer = async (athleteId: string) => {
    if (!user) return;
    const path = `athletes/${athleteId}`;
    try {
      await deleteDoc(doc(db, 'athletes', athleteId));
      await Promise.all([loadUserData(user.uid), loadPublicData()]);
      showToast('Player removed from your roster.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete player.');
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleAddPlayerLog = async (payload: {
    athleteId: string;
    athleteName: string;
    sport: string;
    metricName: string;
    value: number;
    unit: string;
    recordedDate: string;
    notes: string;
  }) => {
    if (!user) throw new Error('Please sign in first.');
    const logId = `log_${Date.now()}_${sanitizeIdSegment(user.uid).slice(0, 8)}`;
    const path = `playerLogs/${logId}`;
    try {
      await setDoc(doc(db, 'playerLogs', logId), {
        ownerId: user.uid,
        athleteId: sanitizeIdSegment(payload.athleteId),
        athleteName: payload.athleteName.slice(0, 120),
        sport: payload.sport.slice(0, 60),
        metricName: payload.metricName.slice(0, 80),
        value: payload.value,
        unit: payload.unit.slice(0, 24),
        recordedDate: payload.recordedDate.slice(0, 40),
        notes: payload.notes.slice(0, 300),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await loadUserData(user.uid);
      showToast('Progress log saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleDeletePlayerLog = async (logId: string) => {
    if (!user) return;
    const path = `playerLogs/${logId}`;
    try {
      await deleteDoc(doc(db, 'playerLogs', logId));
      await loadUserData(user.uid);
      showToast('Progress entry deleted.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete progress entry.');
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleSaveAcademy = async (
    data: Omit<Academy, 'id' | 'ownerId' | 'isSample' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => {
    if (!user) throw new Error('Please sign in first.');
    const acadId =
      existingId || `acad_${Date.now()}_${sanitizeIdSegment(user.uid).slice(0, 8)}`;
    const path = `academies/${acadId}`;
    try {
      if (existingId) {
        await updateDoc(doc(db, 'academies', acadId), {
          ...data,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'academies', acadId), {
          ownerId: user.uid,
          ...data,
          isSample: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await loadPublicData();
    } catch (err) {
      handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  };

  const handlePublishOpportunity = async (payload: {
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
  }) => {
    if (!user) throw new Error('Please sign in first.');
    const trialId = `trial_${Date.now()}_${sanitizeIdSegment(user.uid).slice(0, 8)}`;
    const path = `trials/${trialId}`;
    try {
      await setDoc(doc(db, 'trials', trialId), {
        ...payload,
        ownerId: user.uid,
        status: 'Open',
        isSample: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await loadPublicData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleSubmitApplication = async (
    trial: Trial,
    payload: {
      experience: string;
      personalBest: string;
      note: string;
      guardianApproved: boolean;
    },
  ) => {
    if (!user) {
      handleOpenAuth('athlete');
      return;
    }
    if (!myAthleteProfile) {
      throw new Error('Create your athlete profile in the Dashboard before applying.');
    }
    if (trial.isSample && !firestoreTrials.some((t) => t.id === trial.id)) {
      throw new Error(
        'This demo opportunity is not persisted in Firestore yet. Click "Load Demo Opportunities into Firestore" first.',
      );
    }
    const appId = `app_${sanitizeIdSegment(trial.id)}_${sanitizeIdSegment(user.uid).slice(0, 12)}`;
    const path = `applications/${appId}`;
    try {
      await setDoc(doc(db, 'applications', appId), {
        trialId: trial.id,
        trialTitle: trial.title,
        academyId: trial.academyId,
        academyName: trial.academyName,
        academyOwnerId: trial.ownerId,
        athleteId: myAthleteProfile.id,
        athleteOwnerId: user.uid,
        athleteName: myAthleteProfile.name,
        athleteCity: myAthleteProfile.city,
        athleteState: myAthleteProfile.state,
        sport: trial.sport,
        position: myAthleteProfile.position || '',
        experience: payload.experience,
        personalBest: payload.personalBest,
        note: payload.note,
        guardianApproved: payload.guardianApproved,
        status: 'Applied',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await loadUserData(user.uid);
      showToast('Application submitted to Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleUpdateApplicationStatus = async (
    applicationId: string,
    status: ApplicationStatus,
  ) => {
    if (!user) return;
    const path = `applications/${applicationId}`;
    try {
      await updateDoc(doc(db, 'applications', applicationId), {
        status,
        updatedAt: serverTimestamp(),
      });
      await loadUserData(user.uid);
      showToast(`Application updated to ${status}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update application status.');
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleWithdrawApplication = async (applicationId: string) => {
    if (!user) return;
    const path = `applications/${applicationId}`;
    try {
      await deleteDoc(doc(db, 'applications', applicationId));
      await loadUserData(user.uid);
      showToast('Application withdrawn.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to withdraw application.');
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleUpdateApplicationDetails = async (
    applicationId: string,
    payload: { note: string; experience: string; personalBest: string },
  ) => {
    if (!user) return;
    const path = `applications/${applicationId}`;
    try {
      await updateDoc(doc(db, 'applications', applicationId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      await loadUserData(user.uid);
      showToast('Application updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update application.');
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleToggleOpportunityStatus = async (trialId: string, nextStatus: TrialStatus) => {
    if (!user) return;
    const path = `trials/${trialId}`;
    try {
      await updateDoc(doc(db, 'trials', trialId), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await loadPublicData();
      showToast(`Opportunity marked as ${nextStatus}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update opportunity status.');
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleDeleteOpportunity = async (trialId: string) => {
    if (!user) return;
    const path = `trials/${trialId}`;
    try {
      await deleteDoc(doc(db, 'trials', trialId));
      await loadPublicData();
      showToast('Opportunity deleted.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete opportunity.');
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleToggleSave = async (
    itemType: 'academy' | 'athlete',
    itemId: string,
    itemTitle: string,
    itemSubtitle: string,
    itemSport: string,
    initialNotes?: string,
  ) => {
    if (!user) {
      handleOpenAuth(itemType === 'academy' ? 'athlete' : 'scout');
      return;
    }
    const savedId = sanitizeIdSegment(`${user.uid.slice(0, 16)}_${itemType}_${itemId}`);
    const existing = savedItems.find((s) => s.itemType === itemType && s.itemId === itemId);
    try {
      if (existing) {
        await deleteDoc(doc(db, 'savedItems', existing.id));
        showToast('Removed from shortlist / saved list.');
      } else {
        await setDoc(doc(db, 'savedItems', savedId), {
          ownerId: user.uid,
          itemType,
          itemId: sanitizeIdSegment(itemId),
          itemTitle: itemTitle.slice(0, 160),
          itemSubtitle: itemSubtitle.slice(0, 160),
          itemSport: itemSport.slice(0, 80),
          ...(itemType === 'athlete' ? { stage: 'Shortlisted', notes: (initialNotes || '').slice(0, 500) } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(
          itemType === 'athlete' ? `Shortlisted ${itemTitle}.` : `Saved ${itemTitle}.`,
        );
      }
      await loadUserData(user.uid);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update saved list.');
      handleFirestoreError(err, OperationType.WRITE, `savedItems/${savedId}`);
    }
  };

  const handleUpdateShortlistItem = async (
    savedId: string,
    payload: { stage: ShortlistStage; notes: string },
  ) => {
    if (!user) return;
    const path = `savedItems/${savedId}`;
    try {
      await updateDoc(doc(db, 'savedItems', savedId), {
        stage: payload.stage,
        notes: payload.notes.slice(0, 500),
        updatedAt: serverTimestamp(),
      });
      await loadUserData(user.uid);
      showToast(`Candidate updated (${payload.stage}).`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update candidate record.');
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleShortlistFromApplication = async (app: TrialApplication) => {
    if (!user) return;
    const alreadySaved = savedItems.some(
      (s) => s.itemType === 'athlete' && s.itemId === sanitizeIdSegment(app.athleteId),
    );
    try {
      if (!alreadySaved) {
        const savedId = sanitizeIdSegment(`${user.uid.slice(0, 16)}_athlete_${app.athleteId}`);
        await setDoc(doc(db, 'savedItems', savedId), {
          ownerId: user.uid,
          itemType: 'athlete',
          itemId: sanitizeIdSegment(app.athleteId),
          itemTitle: app.athleteName.slice(0, 160),
          itemSubtitle: `${app.athleteCity}, ${app.athleteState}`.slice(0, 160),
          itemSport: app.sport.slice(0, 80),
          stage: 'Shortlisted',
          notes: `Shortlisted from application: ${app.trialTitle}`.slice(0, 500),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      if (app.status !== 'Shortlisted' && app.status !== 'Not Selected') {
        await updateDoc(doc(db, 'applications', app.id), {
          status: 'Shortlisted',
          updatedAt: serverTimestamp(),
        });
      }
      await loadUserData(user.uid);
      showToast(`${app.athleteName} added to your Shortlist.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to shortlist candidate.');
      handleFirestoreError(err, OperationType.WRITE, `applications/${app.id}`);
    }
  };

  const handleSeedSampleData = async () => {
    if (!user) {
      handleOpenAuth('athlete');
      return;
    }
    setSeeding(true);
    try {
      const res = await seedSampleCommunityData(user.uid);
      await loadPublicData();
      await loadUserData(user.uid);
      showToast(
        `Loaded ${res.academiesSeeded} demo academies, ${res.trialsSeeded} opportunities, and ${res.athletesSeeded} athletes into Firestore.`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to seed demo records.');
    } finally {
      setSeeding(false);
    }
  };

  const myAcademies = useMemo(
    () => (user ? firestoreAcademies.filter((a) => a.ownerId === user.uid) : []),
    [firestoreAcademies, user],
  );
  const myTrials = useMemo(
    () => (user ? firestoreTrials.filter((t) => t.ownerId === user.uid) : []),
    [firestoreTrials, user],
  );

  const navigate = (view: AppView) => {
    setCurrentView(view);
    if (view !== 'academies' && view !== 'academy-detail') {
      setSelectedAcademy(null);
    }
    if (view !== 'athletes') {
      setSelectedAthlete(null);
    }
    if (view !== 'stories') {
      setSelectedStory(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F6F2] text-[#14261E]">
      <Navbar
        currentView={currentView}
        onNavigate={navigate}
        userAccount={userAccount}
        isSignedIn={Boolean(user)}
        onOpenAuth={() => handleOpenAuth('athlete')}
      />

      {toast ? (
        <div
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#14261E] text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg"
          role="status"
        >
          {toast}
        </div>
      ) : null}

      <main className="flex-1">
        {currentView === 'home' ? (
          <HomeView
            academies={allAcademies}
            trials={allTrials}
            athletes={allAthletes}
            stories={GRASSROOTS_STORIES}
            onNavigate={navigate}
            onFilterBySport={(sport) => {
              setSelectedSportFilter(sport);
              setSelectedAcademy(null);
              navigate('academies');
            }}
            onSelectAcademy={(academy) => {
              setSelectedAcademy(academy);
              navigate('academy-detail');
            }}
            onSelectAthlete={(athlete) => {
              setSelectedAthlete(athlete);
              setCurrentView('athletes');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenTrial={(trial) => {
              setInitialTrialToApply(trial);
              navigate('trials');
            }}
            onOpenAuth={handleOpenAuth}
            onSelectStory={(story) => {
              setSelectedStory(story);
              navigate('stories');
            }}
            onToggleSaveAcademy={(acad) =>
              handleToggleSave(
                'academy',
                acad.id,
                acad.name,
                `${acad.city}, ${acad.state}`,
                acad.sports.join(', '),
              )
            }
            savedAcademyIds={savedAcademyIds}
          />
        ) : null}

        {currentView === 'academies' || currentView === 'academy-detail' ? (
          <AcademiesView
            academies={allAcademies}
            trials={allTrials}
            initialSportFilter={selectedSportFilter}
            selectedAcademy={selectedAcademy}
            onSelectAcademy={(acad) => {
              setSelectedAcademy(acad);
              setCurrentView(acad ? 'academy-detail' : 'academies');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            savedAcademyIds={savedAcademyIds}
            onToggleSaveAcademy={(acad) =>
              handleToggleSave(
                'academy',
                acad.id,
                acad.name,
                `${acad.city}, ${acad.state}`,
                acad.sports.join(', '),
              )
            }
            onApplyToTrial={(trial) => {
              setInitialTrialToApply(trial);
              navigate('trials');
            }}
            appliedTrialIds={appliedTrialIds}
            initialCompareIds={initialCompareIds}
            onClearInitialCompare={() => setInitialCompareIds(undefined)}
          />
        ) : null}

        {currentView === 'trials' ? (
          <TrialsView
            trials={allTrials}
            firestoreTrialIds={firestoreTrialIds}
            applications={myApplications}
            myAthleteProfile={myAthleteProfile}
            isSignedIn={Boolean(user)}
            initialTrialToApply={initialTrialToApply}
            onClearInitialTrial={() => setInitialTrialToApply(null)}
            onOpenAuth={() => handleOpenAuth('athlete')}
            onSeedSampleData={handleSeedSampleData}
            seeding={seeding}
            onSubmitApplication={handleSubmitApplication}
          />
        ) : null}

        {currentView === 'athletes' ? (
          <AthletesView
            athletes={allAthletes}
            academies={allAcademies}
            openTrials={allTrials.filter((t) => t.status === 'Open')}
            recruiterName={userAccount?.displayName || user?.email || 'KHELSETU Scout / Academy Desk'}
            selectedAthlete={selectedAthlete}
            onSelectAthlete={setSelectedAthlete}
            savedAthleteIds={savedAthleteIds}
            onToggleSaveAthlete={(ath) =>
              handleToggleSave(
                'athlete',
                ath.id,
                ath.name,
                `${ath.city}, ${ath.state}`,
                ath.sport,
              )
            }
          />
        ) : null}

        {currentView === 'stories' ? (
          <StoriesView
            stories={GRASSROOTS_STORIES}
            athletes={allAthletes}
            selectedStory={selectedStory}
            onSelectStory={setSelectedStory}
            onFilterBySport={(sport) => {
              setSelectedSportFilter(sport);
              setSelectedAcademy(null);
              navigate('academies');
            }}
            onSelectAthlete={(athlete) => {
              setSelectedAthlete(athlete);
              setCurrentView('athletes');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : null}

        {currentView === 'ai-match' ? (
          <AiMatchView
            academies={allAcademies}
            opportunities={allTrials}
            myAthleteProfile={myAthleteProfile}
            savedAcademyIds={savedAcademyIds}
            onToggleSaveAcademy={(acad) =>
              handleToggleSave(
                'academy',
                acad.id,
                acad.name,
                `${acad.city}, ${acad.state}`,
                acad.sports.join(', '),
              )
            }
            onSelectAcademy={(acad) => {
              setSelectedAcademy(acad);
              navigate('academy-detail');
            }}
            onOpenOpportunity={(opp) => {
              setInitialTrialToApply(opp);
              navigate('trials');
            }}
            onBrowseManually={() => navigate('academies')}
          />
        ) : null}

        {currentView === 'dashboard' ? (
          authReady && user ? (
            <DashboardView
              userId={user.uid}
              userEmail={user.email}
              userAccount={userAccount}
              accountLoading={accountLoading}
              emailVerified={emailVerified}
              verificationBusy={verificationBusy}
              onResendVerification={handleResendVerification}
              onRefreshVerification={handleRefreshVerification}
              allAthletes={allAthletes}
              allAcademies={allAcademies}
              myAthleteProfile={myAthleteProfile}
              myOwnedAthletes={myOwnedAthletes}
              playerLogs={playerLogs}
              myAcademies={myAcademies}
              myTrials={myTrials}
              allOpenTrials={allTrials.filter((t) => t.status === 'Open')}
              myApplications={myApplications}
              incomingApplications={incomingApplications}
              savedItems={savedItems}
              onSwitchRole={handleSwitchRole}
              onSignOut={handleSignOut}
              onSaveAthleteProfile={handleSaveAthleteProfile}
              onSaveManagedPlayer={handleSaveManagedPlayer}
              onDeleteManagedPlayer={handleDeleteManagedPlayer}
              onAddPlayerLog={handleAddPlayerLog}
              onDeletePlayerLog={handleDeletePlayerLog}
              onSaveAcademy={handleSaveAcademy}
              onPublishOpportunity={handlePublishOpportunity}
              onToggleOpportunityStatus={handleToggleOpportunityStatus}
              onDeleteOpportunity={handleDeleteOpportunity}
              onUpdateApplicationStatus={handleUpdateApplicationStatus}
              onWithdrawApplication={handleWithdrawApplication}
              onUpdateApplicationDetails={handleUpdateApplicationDetails}
              onShortlistFromApplication={handleShortlistFromApplication}
              onUpdateShortlistItem={handleUpdateShortlistItem}
              onRemoveSavedItem={async (id) => {
                try {
                  await deleteDoc(doc(db, 'savedItems', id));
                  await loadUserData(user.uid);
                  showToast('Removed record.');
                } catch (err) {
                  showToast(err instanceof Error ? err.message : 'Unable to remove record.');
                  handleFirestoreError(err, OperationType.DELETE, `savedItems/${id}`);
                }
              }}
              onOpenSavedAthlete={(athId) => {
                const match = allAthletes.find((a) => a.id === athId) || null;
                setSelectedAthlete(match);
                setCurrentView('athletes');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenSavedAcademy={(acadId) => {
                const match = allAcademies.find((a) => a.id === acadId) || null;
                setSelectedAcademy(match);
                setCurrentView(match ? 'academy-detail' : 'academies');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onCompareSavedAcademies={(ids) => {
                setInitialCompareIds(ids);
                setSelectedAcademy(null);
                setCurrentView('academies');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onSeedSampleData={handleSeedSampleData}
              seeding={seeding}
              onNavigate={navigate}
              firestoreCounts={{
                athletes: firestoreAthletes.length,
                academies: firestoreAcademies.length,
                opportunities: firestoreTrials.length,
              }}
            />
          ) : (
            <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
              <h1 className="font-editorial text-3xl text-[#14261E]">
                Sign in to open your Dashboard
              </h1>
              <p className="text-sm text-[#37443D]">
                Create your athlete profile, shortlist prospects, manage your academy, or post
                opportunities.
              </p>
              <button
                type="button"
                onClick={() => handleOpenAuth('athlete')}
                className="px-6 py-3 bg-[#166534] hover:bg-[#14532D] text-white text-sm font-medium rounded-lg cursor-pointer"
              >
                Continue with Google
              </button>
            </div>
          )
        ) : null}
      </main>

      <Footer onNavigate={navigate} onOpenAuth={handleOpenAuth} />

      <AuthModal
        open={authModalOpen}
        initialRole={authModalRole}
        onClose={() => setAuthModalOpen(false)}
        onGoogleSignIn={handleGoogleSignIn}
        onEmailSignIn={handleEmailSignIn}
        onEmailSignUp={handleEmailSignUp}
        onPasswordReset={handlePasswordReset}
        errorMessage={authError}
        noticeMessage={authNotice}
        onClearMessages={() => {
          setAuthError(null);
          setAuthNotice(null);
        }}
        loading={authLoading}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <KhelsetuApp />
    </ErrorBoundary>
  );
}
