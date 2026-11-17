import type { CourseSubject } from '../types/portal';

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateGmailAddress(email: string): boolean {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed) return false;
  return /^[a-z0-9._%+-]+@gmail\.com$/.test(trimmed);
}

export function validateLoginForm(
  email: string,
  password: string
): ValidationResult {
  const errors: Record<string, string> = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = 'Please enter your given Gmail address.';
  } else if (!validateGmailAddress(trimmedEmail)) {
    errors.email = 'Use a valid @gmail.com address (for example: Juandelacruz@gmail.com).';
  }

  if (!password.trim()) {
    errors.password = 'Please enter your password.';
  } else if (password.trim().length < 4) {
    errors.password = 'Password must be at least 4 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateRecoveryForm(params: {
  mobileNumber: string;
  lrnLast4: string;
  code: string;
  requireCode?: boolean;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const digitsOnlyMobile = params.mobileNumber.replace(/\D/g, '');
  const trimmedLrn = params.lrnLast4.trim();
  const trimmedCode = params.code.trim();

  if (!digitsOnlyMobile) {
    errors.mobileNumber = 'Mobile number is required.';
  } else if (digitsOnlyMobile.length < 10 || digitsOnlyMobile.length > 13) {
    errors.mobileNumber = 'Enter a valid 10 to 13-digit mobile number.';
  }

  if (!trimmedLrn) {
    errors.lrnLast4 = 'Last 4 digits of your LRN are required.';
  } else if (!/^\d{4}$/.test(trimmedLrn)) {
    errors.lrnLast4 = 'LRN suffix must be exactly 4 numeric digits.';
  }

  if (params.requireCode !== false) {
    if (!trimmedCode) {
      errors.code = 'Enter the verification code sent to your mobile number.';
    } else if (!/^[A-Za-z0-9]{4,8}$/.test(trimmedCode)) {
      errors.code = 'Verification code must be 4 to 8 alphanumeric characters.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function calculateTotalUnits(courses: CourseSubject[]): number {
  return courses.reduce((sum, course) => sum + course.units, 0);
}

export function calculateAverageProgress(courses: CourseSubject[]): number {
  if (courses.length === 0) return 0;
  const total = courses.reduce((sum, course) => sum + course.progressPercent, 0);
  return Math.round(total / courses.length);
}

export function filterCoursesByQuery(
  courses: CourseSubject[],
  query: string
): CourseSubject[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return courses;
  return courses.filter(
    (course) =>
      course.courseTitle.toLowerCase().includes(normalized) ||
      (course.courseCode && course.courseCode.toLowerCase().includes(normalized)) ||
      course.subjectTeacher.toLowerCase().includes(normalized)
  );
}
