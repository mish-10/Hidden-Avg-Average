# KHELSETU Security Specification (Phase 0)

## 1. Data Invariants
1. A private user record (`/users/{userId}`) can only be read or written by the matching authenticated user (`request.auth.uid == userId`).
2. An athlete profile (`/athletes/{athleteId}`) contains no private email/phone/home address. Its `ownerId` must match `request.auth.uid` on create and remain immutable on update. Minors (`age < 18`) must have `isMinor == true`. Public listing exposes only `visibility == 'public'` records (or the owner's own records).
3. A sports academy (`/academies/{academyId}`) can be read publicly, created only by verified signed-in users whose `ownerId == request.auth.uid`, and updated/deleted only by its owner.
4. A trial (`/trials/{trialId}`) can only be created when `ownerId == request.auth.uid` and the referenced `academyId` exists and is owned by `request.auth.uid`.
5. A trial application (`/applications/{applicationId}`) can only be created by the athlete (`athleteOwnerId == request.auth.uid`) against an existing trial, must start with `status == 'Applied'`, and can only be read by `athleteOwnerId` or `academyOwnerId`. Only `academyOwnerId` may update `status` through valid state transitions (`Applied` -> `Under Review` -> `Shortlisted` / `Not Selected`), and terminal status `'Not Selected'` is locked.
6. Saved items (`/savedItems/{savedId}`) are strictly owner-scoped (`ownerId == request.auth.uid`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow User Field**: `/users/u1` create containing `isAdmin: true`. Rejected by `hasOnly(...)`.
2. **Cross-User PII Read**: Authenticated user `u2` attempting `get /users/u1`. Rejected by `request.auth.uid == userId`.
3. **Spoofed Athlete Owner**: User `u1` creating `/athletes/a1` with `ownerId: "u2"`. Rejected by `data.ownerId == request.auth.uid`.
4. **Private Athlete Leak**: User `u2` attempting `get /athletes/a_private` where `visibility == 'private'`. Rejected by `visibility == 'public' || ownerId == request.auth.uid`.
5. **Unverified Write**: Unverified auth token (`email_verified: false`) attempting create on `/academies/ac1`. Rejected by `isVerified()`.
6. **Giant String Poisoning**: Academy `description` of 50KB. Rejected by `.size() <= 1200`.
7. **ID Poisoning**: Document path ID containing spaces or > 128 chars. Rejected by `isValidId()`.
8. **Orphaned Trial**: Creating `/trials/t1` referencing non-existent `academyId: "missing"`. Rejected by `exists(...)`.
9. **Trial Hijack**: User `u2` creating `/trials/t1` pointing to academy owned by `u1`. Rejected by `get(academy).data.ownerId == request.auth.uid`.
10. **Status Shortcutting**: Athlete creating `/applications/app1` directly with `status: "Shortlisted"`. Rejected by `incoming().status == 'Applied'`.
11. **Application Status Self-Update**: Athlete updating their own application `status` to `"Shortlisted"`. Rejected because only `academyOwnerId` can change `status`.
12. **Client Timestamp Forgery**: Creating a document with `createdAt: "2020-01-01"`. Rejected by `incoming().createdAt == request.time`.
