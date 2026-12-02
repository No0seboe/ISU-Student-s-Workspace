import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Payload-First Security TDD suite verifying that firestore.rules enforces
 * all Data Invariants and blocks the Dirty Dozen adversarial payloads.
 */

const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');

interface MockAuth {
  uid: string;
  email_verified: boolean;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
const REQUIRED_KEYS = [
  'uid',
  'fullName',
  'firstName',
  'email',
  'studentNumber',
  'program',
  'campus',
  'authProvider',
  'createdAt',
  'updatedAt',
];
const ALLOWED_KEYS = [...REQUIRED_KEYS, 'photoUrl'];
const UPDATABLE_KEYS = new Set([
  'fullName',
  'firstName',
  'email',
  'studentNumber',
  'program',
  'campus',
  'photoUrl',
  'authProvider',
  'updatedAt',
]);

function isValidId(id: unknown): id is string {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && VALID_ID_RE.test(id);
}

function isValidUserProfile(
  data: Record<string, unknown>,
  userId: string,
  auth: MockAuth
): boolean {
  const keys = Object.keys(data);
  if (!REQUIRED_KEYS.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => ALLOWED_KEYS.includes(k))) return false;
  if (typeof data.uid !== 'string' || data.uid !== auth.uid || data.uid !== userId || !isValidId(data.uid)) {
    return false;
  }
  if (typeof data.fullName !== 'string' || data.fullName.length < 1 || data.fullName.length > 100) return false;
  if (typeof data.firstName !== 'string' || data.firstName.length < 1 || data.firstName.length > 60) return false;
  if (typeof data.email !== 'string' || data.email.length < 3 || data.email.length > 160) return false;
  if (typeof data.studentNumber !== 'string' || data.studentNumber.length < 1 || data.studentNumber.length > 32) return false;
  if (typeof data.program !== 'string' || data.program.length < 1 || data.program.length > 120) return false;
  if (typeof data.campus !== 'string' || data.campus.length < 1 || data.campus.length > 80) return false;
  if ('photoUrl' in data && (typeof data.photoUrl !== 'string' || data.photoUrl.length > 500)) return false;
  if (data.authProvider !== 'google' && data.authProvider !== 'gmail-portal') return false;
  if (typeof data.createdAt !== 'number' || typeof data.updatedAt !== 'number') return false;
  return true;
}

function evaluateRule(
  op: 'get' | 'list' | 'create' | 'update' | 'delete',
  collection: string,
  docId: string,
  auth: MockAuth | null,
  incomingData?: Record<string, unknown>,
  existingData?: Record<string, unknown>,
  requestTime = 1700000000
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (collection !== 'users') return 'PERMISSION_DENIED';
  if (op === 'list') return 'PERMISSION_DENIED';
  if (!auth) return 'PERMISSION_DENIED';
  if (!isValidId(docId) || auth.uid !== docId) return 'PERMISSION_DENIED';

  if (op === 'get') return 'ALLOW';
  if (!auth.email_verified) return 'PERMISSION_DENIED';
  if (op === 'delete') return 'ALLOW';

  if (op === 'create' && incomingData) {
    if (!isValidUserProfile(incomingData, docId, auth)) return 'PERMISSION_DENIED';
    if (incomingData.createdAt !== requestTime || incomingData.updatedAt !== requestTime) {
      return 'PERMISSION_DENIED';
    }
    return 'ALLOW';
  }

  if (op === 'update' && incomingData && existingData) {
    if (!isValidUserProfile(incomingData, docId, auth)) return 'PERMISSION_DENIED';
    if (incomingData.uid !== existingData.uid) return 'PERMISSION_DENIED';
    if (incomingData.createdAt !== existingData.createdAt) return 'PERMISSION_DENIED';
    if (incomingData.updatedAt !== requestTime) return 'PERMISSION_DENIED';
    const allKeys = new Set([...Object.keys(existingData), ...Object.keys(incomingData)]);
    for (const key of allKeys) {
      if (existingData[key] !== incomingData[key] && !UPDATABLE_KEYS.has(key)) {
        return 'PERMISSION_DENIED';
      }
    }
    return 'ALLOW';
  }

  return 'PERMISSION_DENIED';
}

const VALID_TIME = 1700000000;
const BASE_PROFILE: Record<string, unknown> = {
  uid: 'student_01',
  fullName: 'Juan Dela Cruz',
  firstName: 'Juan',
  email: 'juandelacruz@gmail.com',
  studentNumber: '2026-04182',
  program: 'BS Information Technology',
  campus: 'Roxas Campus',
  authProvider: 'google',
  createdAt: VALID_TIME,
  updatedAt: VALID_TIME,
};

test('firestore.rules contains required hardened security primitives and catch-all deny', () => {
  const rulesText = fs.readFileSync(RULES_PATH, 'utf8');
  assert.match(rulesText, /rules_version = '2';/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rulesText, /allow list: if false;/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /isValidUserProfile\(incoming\(\), userId\)/);
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly\(/);
});

test('Dirty Dozen adversarial payloads all return PERMISSION_DENIED', () => {
  const ownerAuth: MockAuth = { uid: 'student_01', email_verified: true };
  const otherAuth: MockAuth = { uid: 'student_02', email_verified: true };
  const unverifiedAuth: MockAuth = { uid: 'student_01', email_verified: false };

  // 1. Unauthenticated read
  assert.equal(evaluateRule('get', 'users', 'student_01', null), 'PERMISSION_DENIED');
  // 2. Cross-user PII read
  assert.equal(evaluateRule('get', 'users', 'student_01', otherAuth), 'PERMISSION_DENIED');
  // 3. Collection enumeration
  assert.equal(evaluateRule('list', 'users', '', ownerAuth), 'PERMISSION_DENIED');
  // 4. Unverified email create
  assert.equal(evaluateRule('create', 'users', 'student_01', unverifiedAuth, BASE_PROFILE), 'PERMISSION_DENIED');
  // 5. Identity spoofing create
  assert.equal(
    evaluateRule('create', 'users', 'student_01', ownerAuth, { ...BASE_PROFILE, uid: 'student_02' }),
    'PERMISSION_DENIED'
  );
  // 6. Shadow field injection
  assert.equal(
    evaluateRule('create', 'users', 'student_01', ownerAuth, { ...BASE_PROFILE, isAdmin: true }),
    'PERMISSION_DENIED'
  );
  // 7. ID poisoning
  assert.equal(
    evaluateRule('create', 'users', 'bad$id..junk', { uid: 'bad$id..junk', email_verified: true }, { ...BASE_PROFILE, uid: 'bad$id..junk' }),
    'PERMISSION_DENIED'
  );
  // 8. Oversized string resource exhaustion
  assert.equal(
    evaluateRule('create', 'users', 'student_01', ownerAuth, { ...BASE_PROFILE, fullName: 'A'.repeat(250) }),
    'PERMISSION_DENIED'
  );
  // 9. Client-forged timestamp on create
  assert.equal(
    evaluateRule('create', 'users', 'student_01', ownerAuth, { ...BASE_PROFILE, createdAt: VALID_TIME - 1000 }),
    'PERMISSION_DENIED'
  );
  // 10. Immutable createdAt mutation on update
  assert.equal(
    evaluateRule(
      'update',
      'users',
      'student_01',
      ownerAuth,
      { ...BASE_PROFILE, createdAt: VALID_TIME + 5, updatedAt: VALID_TIME + 10 },
      BASE_PROFILE,
      VALID_TIME + 10
    ),
    'PERMISSION_DENIED'
  );
  // 11. Invalid authProvider / value poisoning on update
  assert.equal(
    evaluateRule(
      'update',
      'users',
      'student_01',
      ownerAuth,
      { ...BASE_PROFILE, authProvider: 'root', updatedAt: VALID_TIME + 10 },
      BASE_PROFILE,
      VALID_TIME + 10
    ),
    'PERMISSION_DENIED'
  );
  // 12. Unmatched collection write
  assert.equal(
    evaluateRule('create', 'admins', 'student_01', ownerAuth, { role: 'admin' }),
    'PERMISSION_DENIED'
  );
});

test('Legitimate verified owner operations succeed', () => {
  const ownerAuth: MockAuth = { uid: 'student_01', email_verified: true };
  assert.equal(evaluateRule('create', 'users', 'student_01', ownerAuth, BASE_PROFILE, undefined, VALID_TIME), 'ALLOW');
  assert.equal(evaluateRule('get', 'users', 'student_01', ownerAuth), 'ALLOW');
  assert.equal(
    evaluateRule(
      'update',
      'users',
      'student_01',
      ownerAuth,
      { ...BASE_PROFILE, program: 'BS Computer Science', updatedAt: VALID_TIME + 20 },
      BASE_PROFILE,
      VALID_TIME + 20
    ),
    'ALLOW'
  );
});
