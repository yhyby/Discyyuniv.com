# Ironline Security Specification

## 1. Data Invariants
1. **PII Isolation**: Private athlete emails and settings live exclusively in `/users/{userId}` and can only be read or updated by `request.auth.uid == userId`. Public weekly leaderboard entries in `/leaderboard/{userId}` contain zero PII.
2. **Ownership Integrity**: Every personal document (`protocols`, `dailyLogs`, `workoutLogs`, `challengeEntries`, `leaderboard`) must bind `userId == request.auth.uid` on creation and preserve `userId` immutability on updates.
3. **Terminal Reward Locking & Monotonic State**: A `/challengeEntries/{entryId}` document starts at `progressValue == 0` with `status == 'active'`, transitions strictly forward (`active` -> `completed` -> `claimed`), and permits no further mutations once `status == 'claimed'`.
4. **Temporal & Boundary Integrity**: All `createdAt`, `joinedAt`, and `updatedAt` fields must equal `request.time`. All XP (`workoutLogs.xpEarned` in `0..1000`, allowing honest `0` XP on Day 1–6 streak check-ins), duration, RPE, and leaderboard single-update delta fields (`weeklyPoints`/`totalPoints` `+1500`, `weeklyMinutes` `+720`, `weeklySessions` `+10`, including across `weekKey` rollover) are strictly bounded to prevent score inflation.
5. **Query Security**: All `allow list` rules explicitly validate `existing()` fields (`existing().userId == request.auth.uid` for private collections, `existing().isPublic == true` for public leaderboard/challenges).
6. **Atomic Ledger Consistency**: Client multi-document mutations (workout logging, goal payout, Duolingo 7-day streak bonus, workout deletion, protocol toggle, challenge claim) run inside Firestore transactions (`runTransaction`) so leaderboard totals and source records never drift.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Protocol Create**: Creating `/protocols/p1` with `userId: "victim_uid"` while authenticated as `"attacker_uid"` -> `PERMISSION_DENIED`.
2. **PII Cross-Read**: Reading `/users/victim_uid` while authenticated as `"attacker_uid"` -> `PERMISSION_DENIED`.
3. **Shadow Ghost Field Injection**: Creating `/leaderboard/attacker_uid` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
4. **Unverified Email Write**: Creating `/workoutLogs/w1` when `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
5. **ID Poisoning**: Creating `/protocols/bad$id_with_1500_chars...` violating `^[a-zA-Z0-9_\\-]+$` and `<= 128` -> `PERMISSION_DENIED`.
6. **Client-Spoofed Timestamp**: Creating `/workoutLogs/w1` with a backdated `createdAt` not equal to `request.time` -> `PERMISSION_DENIED`.
7. **XP & Total-Point Score Inflation**: Creating `/workoutLogs/w1` with `xpEarned: 999999` (`> 1000`), creating `/leaderboard/attacker` with `totalPoints: 1000000`, or rotating `weekKey` to jump `weeklyPoints > 1500` in one update -> `PERMISSION_DENIED`.
8. **Double-Claim / Regression Challenge Attack**: Updating `/challengeEntries/attacker_c1` when existing `status == 'claimed'`, regressing `completed` -> `active`, or creating with `progressValue > 0` -> `PERMISSION_DENIED`.
9. **Immutable Creator Tampering**: Updating `/challenges/c1` to change `creatorId` or `createdAt` -> `PERMISSION_DENIED`.
10. **Array Exhaustion / Trailing Poisoning**: Updating `/dailyLogs/d1` with `completedIds` containing 100 elements (`> 25`) or a non-string trailing element -> `PERMISSION_DENIED`.
11. **Non-Owner Challenge Delete**: Deleting `/challenges/c1` owned by another `creatorId` -> `PERMISSION_DENIED`.
12. **Unscoped Private List Scrape**: Listing `/workoutLogs` without filtering `where('userId', '==', uid)` -> `PERMISSION_DENIED`.
