import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { SAMPLE_ACADEMIES, SAMPLE_ATHLETES, SAMPLE_TRIALS } from '../data/sampleData';
import { deriveAgeGroup } from '../types';

export async function seedSampleCommunityData(userId: string): Promise<{
  academiesSeeded: number;
  trialsSeeded: number;
  athletesSeeded: number;
}> {
  let academiesSeeded = 0;
  let trialsSeeded = 0;
  let athletesSeeded = 0;

  // Deterministic IDs scoped per user so demo seeding is idempotent
  // and lets the signed-in user test Athlete -> Scout -> Academy workflows end-to-end.
  const suffix = userId.slice(0, 8);

  for (const acad of SAMPLE_ACADEMIES.slice(0, 4)) {
    const id = `${acad.id}-${suffix}`;
    const path = `academies/${id}`;
    try {
      await setDoc(doc(db, 'academies', id), {
        ownerId: userId,
        name: acad.name,
        state: acad.state,
        city: acad.city,
        district: acad.district,
        address: acad.address || '',
        sports: acad.sports,
        coachingInfo: acad.coachingInfo,
        description: acad.description || '',
        contactEmail: acad.contactEmail || '',
        contactPhone: acad.contactPhone || '',
        facilities: acad.facilities || '',
        imageUrl: acad.imageUrl || '',
        feeModel: acad.feeModel || '',
        isSample: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      academiesSeeded += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  for (const trial of SAMPLE_TRIALS.slice(0, 4)) {
    const targetAcadId = `${trial.academyId}-${suffix}`;
    const matchesSeeded = SAMPLE_ACADEMIES.slice(0, 4).some((a) => a.id === trial.academyId);
    if (!matchesSeeded) continue;
    const id = `${trial.id}-${suffix}`;
    const path = `trials/${id}`;
    try {
      await setDoc(doc(db, 'trials', id), {
        academyId: targetAcadId,
        academyName: trial.academyName,
        ownerId: userId,
        posterRole: 'academy',
        opportunityType: trial.opportunityType || 'Trial',
        title: trial.title,
        sport: trial.sport,
        state: trial.state,
        city: trial.city,
        venue: trial.venue || '',
        trialDate: trial.trialDate,
        registrationDeadline: trial.registrationDeadline,
        eligibility: trial.eligibility,
        requiredDocuments: trial.requiredDocuments,
        description: trial.description || '',
        status: trial.status,
        isSample: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      trialsSeeded += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  for (const athlete of SAMPLE_ATHLETES.slice(0, 2)) {
    const id = `${athlete.id}-${suffix}`;
    const path = `athletes/${id}`;
    try {
      await setDoc(doc(db, 'athletes', id), {
        ownerId: userId,
        name: athlete.name,
        age: athlete.age,
        ageGroup: athlete.ageGroup || deriveAgeGroup(athlete.age),
        position: athlete.position || '',
        interests: athlete.interests || '',
        contactPreference: athlete.contactPreference || 'Coach / Academy Referral Only',
        isMinor: athlete.isMinor,
        guardianApproved: true,
        guardianName: athlete.guardianName || '',
        state: athlete.state,
        city: athlete.city,
        district: athlete.district,
        sport: athlete.sport,
        experience: athlete.experience,
        achievements: athlete.achievements || '',
        personalBests: athlete.personalBests || '',
        photoUrl: athlete.photoUrl || '',
        certificateUrls: athlete.certificateUrls || [],
        visibility: 'public',
        bio: athlete.bio || '',
        isSample: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      athletesSeeded += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  return { academiesSeeded, trialsSeeded, athletesSeeded };
}
