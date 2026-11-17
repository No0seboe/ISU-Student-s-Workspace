import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAverageProgress,
  calculateTotalUnits,
  filterCoursesByQuery,
  validateGmailAddress,
  validateLoginForm,
  validateRecoveryForm,
} from './portalLogic';
import { ENROLLED_COURSES } from '../data/portalData';

test('validateGmailAddress accepts valid @gmail.com emails and rejects non-gmail', () => {
  assert.equal(validateGmailAddress('magbualdarwin@gmail.com'), true);
  assert.equal(validateGmailAddress('Juandelacruz@gmail.com'), true);
  assert.equal(validateGmailAddress('student@yahoo.com'), false);
  assert.equal(validateGmailAddress(''), false);
});

test('validateLoginForm enforces Gmail and password rules', () => {
  const empty = validateLoginForm('', '');
  assert.equal(empty.valid, false);
  assert.ok(empty.errors.email);
  assert.ok(empty.errors.password);

  const nonGmail = validateLoginForm('darwin@outlook.com', 'secret123');
  assert.equal(nonGmail.valid, false);
  assert.ok(nonGmail.errors.email);

  const valid = validateLoginForm('magbualdarwin@gmail.com', 'isu2026');
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('validateRecoveryForm checks mobile number, 4-digit LRN, and verification code', () => {
  const invalid = validateRecoveryForm({
    mobileNumber: '123',
    lrnLast4: '12',
    code: '',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.mobileNumber);
  assert.ok(invalid.errors.lrnLast4);
  assert.ok(invalid.errors.code);

  const valid = validateRecoveryForm({
    mobileNumber: '09171234567',
    lrnLast4: '4829',
    code: '849201',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('course unit and progress calculations match enrolled subjects', () => {
  assert.equal(calculateTotalUnits(ENROLLED_COURSES), 6);
  assert.equal(calculateAverageProgress(ENROLLED_COURSES), 25);
});

test('filterCoursesByQuery matches course code and title', () => {
  const byCode = filterCoursesByQuery(ENROLLED_COURSES, '1064');
  assert.equal(byCode.length, 1);
  assert.equal(byCode[0].courseTitle, 'Understanding the Self');

  const byTitle = filterCoursesByQuery(ENROLLED_COURSES, 'nstp');
  assert.equal(byTitle.length, 1);
  assert.equal(byTitle[0].courseTitle, 'NSTP 2 CWTS/LTS/MS');
});
