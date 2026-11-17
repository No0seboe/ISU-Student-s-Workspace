export function validateGmailAddress(email) {
  const trimmed = String(email || '').trim().toLowerCase();
  if (!trimmed) return false;
  return /^[a-z0-9._%+-]+@gmail\.com$/.test(trimmed);
}

export function validateLoginForm(email, password) {
  const errors = {};
  const trimmedEmail = String(email || '').trim();
  const trimmedPassword = String(password || '').trim();

  if (!trimmedEmail) {
    errors.email = 'Please enter your given Gmail address.';
  } else if (!validateGmailAddress(trimmedEmail)) {
    errors.email =
      'Use a valid @gmail.com address (for example: Juandelacruz@gmail.com).';
  }

  if (!trimmedPassword) {
    errors.password = 'Please enter your password.';
  } else if (trimmedPassword.length < 4) {
    errors.password = 'Password must be at least 4 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateRecoveryForm({
  mobileNumber,
  lrnLast4,
  code,
  requireCode = true,
}) {
  const errors = {};
  const digitsOnlyMobile = String(mobileNumber || '').replace(/\D/g, '');
  const trimmedLrn = String(lrnLast4 || '').trim();
  const trimmedCode = String(code || '').trim();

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

  if (requireCode !== false) {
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

export function calculateTotalUnits(courses) {
  return courses.reduce((sum, course) => sum + course.units, 0);
}

export function calculateAverageProgress(courses) {
  if (courses.length === 0) return 0;
  const total = courses.reduce((sum, course) => sum + course.progressPercent, 0);
  return Math.round(total / courses.length);
}

export function filterCoursesByQuery(courses, query) {
  const normalized = String(query || '').trim().toLowerCase();
  if (!normalized) return courses;
  return courses.filter(
    (course) =>
      course.courseTitle.toLowerCase().includes(normalized) ||
      (course.courseCode &&
        course.courseCode.toLowerCase().includes(normalized)) ||
      course.subjectTeacher.toLowerCase().includes(normalized)
  );
}
