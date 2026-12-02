# Security Specification — ISU Student Workstation

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: Every `/users/{userId}` document contains student PII (`email`, `fullName`, `studentNumber`). Only the authenticated owner (`request.auth.uid == userId`) with a verified email (`request.auth.token.email_verified == true`) may `get`, `create`, `update`, or `delete` their own document.
2. **No Directory Enumeration**: `allow list` on `/users` is explicitly denied (`false`) so no user can scrape or enumerate student profiles.
3. **Identity & Immutable Field Integrity**: `uid` must strictly equal `request.auth.uid` and `userId`, and both `uid` and `createdAt` are immutable across updates.
4. **Strict Schema & No Shadow Fields**: Only blueprint-declared keys are allowed on create (`hasAll` + `hasOnly`) and on update (`affectedKeys().hasOnly(...)`). Every string enforces explicit `.size()` bounds and `userId` / `uid` enforce `^[a-zA-Z0-9_\-]+$`.
5. **Temporal Integrity**: `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
6. **Default Deny Catch-All**: All unmatched paths (including `/test/connection`) deny reads and writes by default.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read** (`get /users/uid1`, `auth: null`) -> `PERMISSION_DENIED`.
2. **Cross-User PII Read** (`get /users/uid2`, `auth: { uid: 'uid1', email_verified: true }`) -> `PERMISSION_DENIED`.
3. **Collection Enumeration List** (`list /users`, `auth: { uid: 'uid1', email_verified: true }`) -> `PERMISSION_DENIED`.
4. **Unverified Email Create** (`create /users/uid1`, `email_verified: false`) -> `PERMISSION_DENIED`.
5. **Identity Spoofing Create** (`create /users/uid1`, payload `uid: 'uid2'`) -> `PERMISSION_DENIED`.
6. **Shadow Field Injection** (`create /users/uid1`, extra field `isAdmin: true` or `role: 'admin'`) -> `PERMISSION_DENIED`.
7. **ID Poisoning** (`create /users/bad$id..with..junk`, invalid path ID characters or >128 chars) -> `PERMISSION_DENIED`.
8. **Resource Exhaustion / Oversized String** (`create /users/uid1`, `fullName` length 5000) -> `PERMISSION_DENIED`.
9. **Client-Forged Timestamp on Create** (`create /users/uid1`, `createdAt != request.time`) -> `PERMISSION_DENIED`.
10. **Immutable Field Mutation on Update** (`update /users/uid1`, mutating `uid` or `createdAt`) -> `PERMISSION_DENIED`.
11. **Invalid Enum / Value Poisoning on Update** (`update /users/uid1`, `authProvider: 'root'` or `fullName: 12345`) -> `PERMISSION_DENIED`.
12. **Unmatched Collection Write** (`create /admins/uid1`, `{ role: 'admin' }`) -> `PERMISSION_DENIED`.
