import {
  APPLICATION_REQUIREMENTS,
  CAMPUS_GROUPS,
  CAMPUS_METADATA,
  DEFAULT_STUDENT,
  ENROLLED_COURSES,
  FACULTY_DIRECTORY,
  ISU_MISSION_TEXT,
  ISU_VISION_TEXT,
  LIBRARY_RESOURCES,
} from './data.js';
import {
  calculateAverageProgress,
  calculateTotalUnits,
  filterCoursesByQuery,
  validateLoginForm,
  validateRecoveryForm,
} from './portalLogic.js';

const STORAGE_KEYS = {
  authenticated: 'isu_roxas_authenticated',
  campus: 'isu_roxas_selected_campus',
  section: 'isu_roxas_active_section',
  email: 'isu_roxas_student_email',
};

const VALID_SECTIONS = ['Application', 'Student', 'Schedule', 'Faculty', 'Library'];
const VALID_CAMPUSES = Object.keys(CAMPUS_METADATA);

const NAV_ICONS = {
  Application: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path><path d="M14 2v4a2 2 0 0 0 2 2h4"></path><path d="M10 9H8"></path><path d="M16 13H8"></path><path d="M16 17H8"></path></svg>`,
  Student: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"></path><path d="M22 10v6"></path><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"></path></svg>`,
  Schedule: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v4"></path><path d="M16 2v4"></path><rect width="18" height="18" x="3" y="4" rx="2"></rect><path d="M3 10h18"></path></svg>`,
  Faculty: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>`,
  Library: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>`,
};

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInitialAuth() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') return true;
  return window.localStorage.getItem(STORAGE_KEYS.authenticated) === 'true';
}

function getInitialSection() {
  const params = new URLSearchParams(window.location.search);
  const viewParam = params.get('view');
  if (viewParam && VALID_SECTIONS.includes(viewParam)) return viewParam;
  const saved = window.localStorage.getItem(STORAGE_KEYS.section);
  if (saved && VALID_SECTIONS.includes(saved)) return saved;
  return 'Student';
}

function getInitialCampus() {
  const saved = window.localStorage.getItem(STORAGE_KEYS.campus);
  if (saved && VALID_CAMPUSES.includes(saved)) return saved;
  return 'Roxas';
}

const state = {
  isAuthenticated: getInitialAuth(),
  activeSection: getInitialSection(),
  selectedCampus: getInitialCampus(),
  studentEmail:
    window.localStorage.getItem(STORAGE_KEYS.email) || DEFAULT_STUDENT.email,
  courseSearch: '',
  applicationFilter: 'All',
  facultySearch: '',
  librarySearch: '',
  reservedBookIds: [],
  mobileMenuOpen: false,
  selectedCourseId: null,
};

function persistState() {
  window.localStorage.setItem(
    STORAGE_KEYS.authenticated,
    String(state.isAuthenticated)
  );
  window.localStorage.setItem(STORAGE_KEYS.section, state.activeSection);
  window.localStorage.setItem(STORAGE_KEYS.campus, state.selectedCampus);
  window.localStorage.setItem(STORAGE_KEYS.email, state.studentEmail);
}

// =========================================================================
// DOM References
// =========================================================================
const loginPageEl = document.getElementById('login-page');
const portalPageEl = document.getElementById('portal-page');
const loginPanelEl = document.getElementById('login-panel');
const forgotPanelEl = document.getElementById('forgot-panel');

const loginForm = document.getElementById('login-form');
const loginGmailInput = document.getElementById('login-gmail');
const loginPasswordInput = document.getElementById('login-password');
const loginEmailErrorEl = document.getElementById('login-email-error');
const loginPasswordErrorEl = document.getElementById('login-password-error');
const togglePasswordBtn = document.getElementById('toggle-password-btn');
const eyeOffIcon = document.getElementById('eye-off-icon');
const eyeOnIcon = document.getElementById('eye-on-icon');
const gmailInfoBtn = document.getElementById('gmail-info-btn');
const gmailTooltipEl = document.getElementById('gmail-tooltip');
const fillDemoBtn = document.getElementById('fill-demo-btn');
const openForgotBtn = document.getElementById('open-forgot-btn');

const backToLoginBtn = document.getElementById('back-to-login-btn');
const recoveryForm = document.getElementById('recovery-form');
const recoverySuccessPanel = document.getElementById('recovery-success-panel');
const recoverySuccessCopy = document.getElementById('recovery-success-copy');
const returnAfterRecoveryBtn = document.getElementById(
  'return-after-recovery-btn'
);
const recoveryMobileInput = document.getElementById('recovery-mobile');
const recoveryLrnInput = document.getElementById('recovery-lrn');
const recoveryCodeInput = document.getElementById('recovery-code');
const recoveryMobileErrorEl = document.getElementById('recovery-mobile-error');
const recoveryLrnErrorEl = document.getElementById('recovery-lrn-error');
const recoveryCodeErrorEl = document.getElementById('recovery-code-error');
const sendCodeBtn = document.getElementById('send-code-btn');
const sentCodeHintEl = document.getElementById('sent-code-hint');

const navContainers = document.querySelectorAll('[data-nav-container]');
const activeCampusLabels = document.querySelectorAll(
  '[data-active-campus-label]'
);
const logoutButtons = document.querySelectorAll('[data-logout-btn]');
const mobileDrawerOverlay = document.getElementById('mobile-drawer-overlay');
const mobileDrawerBackdrop = document.getElementById('mobile-drawer-backdrop');
const openMobileMenuBtn = document.getElementById('open-mobile-menu-btn');
const closeMobileMenuBtn = document.getElementById('close-mobile-menu-btn');
const topbarEmailEl = document.getElementById('topbar-email');
const topbarCampusEl = document.getElementById('topbar-campus');
const portalMainContentEl = document.getElementById('portal-main-content');

const gradeModalEl = document.getElementById('grade-modal');
const gradeModalKickerEl = document.getElementById('grade-modal-kicker');
const gradeModalTitleEl = document.getElementById('grade-modal-title');
const gradeModalSubtitleEl = document.getElementById('grade-modal-subtitle');
const gradeModalStandingEl = document.getElementById('grade-modal-standing');
const gradeModalScheduleEl = document.getElementById('grade-modal-schedule');
const gradeModalBreakdownEl = document.getElementById('grade-modal-breakdown');
const closeGradeModalX = document.getElementById('close-grade-modal-x');
const closeGradeModalBtn = document.getElementById('close-grade-modal-btn');

// =========================================================================
// Login & Recovery Helpers
// =========================================================================
function setFieldError(inputEl, errorEl, message) {
  if (message) {
    inputEl.classList.add('is-invalid');
    inputEl.setAttribute('aria-invalid', 'true');
    errorEl.textContent = message;
    errorEl.hidden = false;
  } else {
    inputEl.classList.remove('is-invalid');
    inputEl.removeAttribute('aria-invalid');
    errorEl.textContent = '';
    errorEl.hidden = true;
  }
}

function switchAuthPanel(mode) {
  if (mode === 'forgot') {
    loginPanelEl.hidden = true;
    forgotPanelEl.hidden = false;
    recoveryForm.hidden = false;
    recoverySuccessPanel.hidden = true;
    setFieldError(loginGmailInput, loginEmailErrorEl, '');
    setFieldError(loginPasswordInput, loginPasswordErrorEl, '');
  } else {
    forgotPanelEl.hidden = true;
    loginPanelEl.hidden = false;
    recoverySuccessPanel.hidden = true;
    recoveryForm.hidden = false;
    sentCodeHintEl.hidden = true;
    setFieldError(recoveryMobileInput, recoveryMobileErrorEl, '');
    setFieldError(recoveryLrnInput, recoveryLrnErrorEl, '');
    setFieldError(recoveryCodeInput, recoveryCodeErrorEl, '');
  }
}

function fillDemoCredentials() {
  loginGmailInput.value = DEFAULT_STUDENT.email;
  loginPasswordInput.value = 'isu-roxas-2026';
  setFieldError(loginGmailInput, loginEmailErrorEl, '');
  setFieldError(loginPasswordInput, loginPasswordErrorEl, '');
}

function setupLoginEvents() {
  let tooltipVisible = false;
  const setTooltip = (visible) => {
    tooltipVisible = visible;
    gmailTooltipEl.hidden = !visible;
    gmailInfoBtn.setAttribute('aria-expanded', String(visible));
  };

  gmailInfoBtn.addEventListener('click', () => setTooltip(!tooltipVisible));
  gmailInfoBtn.addEventListener('mouseenter', () => setTooltip(true));
  gmailInfoBtn.addEventListener('mouseleave', () => setTooltip(false));

  togglePasswordBtn.addEventListener('click', () => {
    const isCurrentlyPassword = loginPasswordInput.type === 'password';
    loginPasswordInput.type = isCurrentlyPassword ? 'text' : 'password';
    togglePasswordBtn.setAttribute(
      'aria-label',
      isCurrentlyPassword ? 'Hide password' : 'Show password'
    );
    togglePasswordBtn.setAttribute('aria-pressed', String(isCurrentlyPassword));
    eyeOffIcon.hidden = isCurrentlyPassword;
    eyeOnIcon.hidden = !isCurrentlyPassword;
  });

  loginGmailInput.addEventListener('input', () => {
    if (!loginEmailErrorEl.hidden) setFieldError(loginGmailInput, loginEmailErrorEl, '');
  });

  loginPasswordInput.addEventListener('input', () => {
    if (!loginPasswordErrorEl.hidden) {
      setFieldError(loginPasswordInput, loginPasswordErrorEl, '');
    }
  });

  fillDemoBtn.addEventListener('click', fillDemoCredentials);
  openForgotBtn.addEventListener('click', () => switchAuthPanel('forgot'));
  backToLoginBtn.addEventListener('click', () => switchAuthPanel('login'));

  loginForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = validateLoginForm(
      loginGmailInput.value,
      loginPasswordInput.value
    );
    setFieldError(loginGmailInput, loginEmailErrorEl, result.errors.email || '');
    setFieldError(
      loginPasswordInput,
      loginPasswordErrorEl,
      result.errors.password || ''
    );
    if (!result.valid) return;

    state.studentEmail = loginGmailInput.value.trim();
    state.isAuthenticated = true;
    state.activeSection = 'Student';
    persistState();
    renderApp();
  });

  recoveryMobileInput.addEventListener('input', () => {
    if (!recoveryMobileErrorEl.hidden) {
      setFieldError(recoveryMobileInput, recoveryMobileErrorEl, '');
    }
  });

  recoveryLrnInput.addEventListener('input', () => {
    recoveryLrnInput.value = recoveryLrnInput.value.replace(/\D/g, '').slice(0, 4);
    if (!recoveryLrnErrorEl.hidden) {
      setFieldError(recoveryLrnInput, recoveryLrnErrorEl, '');
    }
  });

  recoveryCodeInput.addEventListener('input', () => {
    if (!recoveryCodeErrorEl.hidden) {
      setFieldError(recoveryCodeInput, recoveryCodeErrorEl, '');
    }
  });

  sendCodeBtn.addEventListener('click', () => {
    const partial = validateRecoveryForm({
      mobileNumber: recoveryMobileInput.value,
      lrnLast4: recoveryLrnInput.value,
      code: '',
      requireCode: false,
    });
    setFieldError(
      recoveryMobileInput,
      recoveryMobileErrorEl,
      partial.errors.mobileNumber || ''
    );
    setFieldError(
      recoveryLrnInput,
      recoveryLrnErrorEl,
      partial.errors.lrnLast4 || ''
    );
    setFieldError(recoveryCodeInput, recoveryCodeErrorEl, '');
    if (!partial.valid) return;

    const demoCode = '482915';
    recoveryCodeInput.value = demoCode;
    sentCodeHintEl.innerHTML = `Verification code sent to ${escapeHtml(
      recoveryMobileInput.value.trim()
    )}: <span class="tabular-nums" style="font-family: var(--font-mono); font-weight: 600;">${demoCode}</span>`;
    sentCodeHintEl.hidden = false;
  });

  recoveryForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = validateRecoveryForm({
      mobileNumber: recoveryMobileInput.value,
      lrnLast4: recoveryLrnInput.value,
      code: recoveryCodeInput.value,
      requireCode: true,
    });
    setFieldError(
      recoveryMobileInput,
      recoveryMobileErrorEl,
      result.errors.mobileNumber || ''
    );
    setFieldError(
      recoveryLrnInput,
      recoveryLrnErrorEl,
      result.errors.lrnLast4 || ''
    );
    setFieldError(
      recoveryCodeInput,
      recoveryCodeErrorEl,
      result.errors.code || ''
    );
    if (!result.valid) return;

    recoveryForm.hidden = true;
    recoverySuccessPanel.hidden = false;
    recoverySuccessCopy.innerHTML = `Your recovery request for mobile number <span class="tabular-nums" style="font-family: var(--font-mono); font-weight: 600; color: var(--ink-800);">${escapeHtml(
      recoveryMobileInput.value.trim()
    )}</span> has been confirmed. A temporary sign-in link has been dispatched.`;
  });

  returnAfterRecoveryBtn.addEventListener('click', () => {
    switchAuthPanel('login');
    fillDemoCredentials();
  });
}

// =========================================================================
// Portal Navigation & Mobile Drawer
// =========================================================================
function renderNavItems() {
  navContainers.forEach((container) => {
    container.innerHTML = VALID_SECTIONS.map((section) => {
      const isActive = state.activeSection === section;
      return `
        <button
          type="button"
          class="nav-item-btn ${isActive ? 'is-active' : ''}"
          data-nav-section="${section}"
          ${isActive ? 'aria-current="page"' : ''}
        >
          ${NAV_ICONS[section]}
          <span>${section}</span>
        </button>
      `;
    }).join('');
  });
}

function setMobileMenuOpen(open) {
  state.mobileMenuOpen = open;
  mobileDrawerOverlay.hidden = !open;
  openMobileMenuBtn.setAttribute('aria-expanded', String(open));
}

function setupPortalChromeEvents() {
  document.addEventListener('click', (event) => {
    const navBtn = event.target.closest('[data-nav-section]');
    if (navBtn) {
      const section = navBtn.getAttribute('data-nav-section');
      if (section && VALID_SECTIONS.includes(section)) {
        state.activeSection = section;
        setMobileMenuOpen(false);
        persistState();
        renderPortalView();
      }
    }
  });

  openMobileMenuBtn.addEventListener('click', () => setMobileMenuOpen(true));
  closeMobileMenuBtn.addEventListener('click', () => setMobileMenuOpen(false));
  mobileDrawerBackdrop.addEventListener('click', () => setMobileMenuOpen(false));

  logoutButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.isAuthenticated = false;
      state.activeSection = 'Student';
      setMobileMenuOpen(false);
      persistState();
      renderApp();
    });
  });

  closeGradeModalX.addEventListener('click', closeGradeModal);
  closeGradeModalBtn.addEventListener('click', closeGradeModal);
  gradeModalEl.addEventListener('click', (event) => {
    if (event.target === gradeModalEl) closeGradeModal();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!gradeModalEl.hidden) closeGradeModal();
      if (state.mobileMenuOpen) setMobileMenuOpen(false);
    }
  });
}

// =========================================================================
// Portal Section Renderers
// =========================================================================
function renderStudentDashboard() {
  const campusInfo = CAMPUS_METADATA[state.selectedCampus];

  const clusterColsHtml = CAMPUS_GROUPS.map((group) => {
    const buttonsHtml = group.campuses
      .map((campus) => {
        const isSelected = state.selectedCampus === campus;
        return `
          <button
            type="button"
            class="campus-btn ${isSelected ? 'is-selected' : ''}"
            data-campus-btn="${escapeHtml(campus)}"
            aria-pressed="${isSelected}"
          >
            ${escapeHtml(campus)}
          </button>
        `;
      })
      .join('');

    return `
      <div class="campus-cluster-col">
        <p class="cluster-label">${escapeHtml(group.label)}</p>
        <div class="campus-btn-group">${buttonsHtml}</div>
      </div>
    `;
  }).join('');

  portalMainContentEl.innerHTML = `
    <div class="view-stack">
      <div class="view-header-row">
        <div>
          <p class="section-kicker">Student Portal Overview</p>
          <h2 class="section-title">Student Dashboard</h2>
        </div>
        <button type="button" id="dashboard-to-schedule-btn" class="btn-primary btn-primary-inline">
          <span>View Grades & Schedule</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M5 12h14"></path>
            <path d="m12 5 7 7-7 7"></path>
          </svg>
        </button>
      </div>

      <section aria-label="Academic Summary" class="portal-card">
        <div class="summary-grid">
          <div class="summary-cell">
            <p class="summary-label">Student Number</p>
            <p class="summary-value-mono tabular-nums">${escapeHtml(DEFAULT_STUDENT.studentNumber)}</p>
          </div>
          <div class="summary-cell">
            <p class="summary-label">Degree Program</p>
            <p class="summary-value">${escapeHtml(DEFAULT_STUDENT.program)}</p>
          </div>
          <div class="summary-cell">
            <p class="summary-label">Standing & Term</p>
            <p class="summary-value">${escapeHtml(DEFAULT_STUDENT.yearLevel)} · ${escapeHtml(DEFAULT_STUDENT.semester)}</p>
          </div>
          <div class="summary-cell">
            <p class="summary-label">Selected Campus</p>
            <p class="summary-value is-green">${escapeHtml(state.selectedCampus)} (${escapeHtml(campusInfo.registrarCode)})</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="campus-selection-heading" class="portal-card">
        <div class="campus-header-row">
          <div class="campus-title-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>
            <h3 id="campus-selection-heading" class="campus-title">Campus Selection</h3>
          </div>
          <p class="summary-label">Select an Isabela State University campus to inspect its academic focus</p>
        </div>

        <div class="campus-clusters-grid">${clusterColsHtml}</div>

        <div class="campus-detail-bar">
          <div>
            <strong style="color: var(--ink-900);">ISU ${escapeHtml(state.selectedCampus)} Campus</strong>
            <span aria-hidden="true" style="margin: 0 0.5rem; color: var(--border-300);">·</span>
            <span>${escapeHtml(campusInfo.provinceArea)}</span>
            <span aria-hidden="true" style="margin: 0 0.5rem; color: var(--border-300);">·</span>
            <span>${escapeHtml(campusInfo.focus)}</span>
          </div>
          <span class="tabular-nums" style="font-family: var(--font-mono); color: var(--ink-500);">${escapeHtml(campusInfo.registrarCode)}</span>
        </div>
      </section>

      <div class="vision-mission-grid">
        <section aria-labelledby="isu-vision-heading" class="vision-card">
          <div>
            <div class="vision-heading-row">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10"></circle>
                <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon>
              </svg>
              <h3 id="isu-vision-heading" class="vision-heading">Vision</h3>
            </div>
            <p class="vision-body">${escapeHtml(ISU_VISION_TEXT)}</p>
          </div>
          <p class="vision-footer">Isabela State University · Strategic Horizon 2030</p>
        </section>

        <section aria-labelledby="isu-mission-heading" class="mission-card">
          <div>
            <div class="mission-heading-row">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10"></circle>
                <circle cx="12" cy="12" r="6"></circle>
                <circle cx="12" cy="12" r="2"></circle>
              </svg>
              <h3 id="isu-mission-heading" class="mission-heading">Mission</h3>
            </div>
            <p class="mission-body">${escapeHtml(ISU_MISSION_TEXT)}</p>
          </div>
          <p class="mission-footer">SMART-Green Higher Education Commitment</p>
        </section>
      </div>
    </div>
  `;

  document
    .getElementById('dashboard-to-schedule-btn')
    .addEventListener('click', () => {
      state.activeSection = 'Schedule';
      persistState();
      renderPortalView();
    });

  portalMainContentEl.querySelectorAll('[data-campus-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const campus = btn.getAttribute('data-campus-btn');
      if (campus && VALID_CAMPUSES.includes(campus)) {
        state.selectedCampus = campus;
        persistState();
        renderPortalView();
      }
    });
  });
}

function renderCircularProgressSvg(percent, label) {
  const size = 76;
  const strokeWidth = 6.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  return `
    <div
      class="circular-progress"
      role="img"
      aria-label="${escapeHtml(label)}: ${percent}% course completion"
    >
      <svg width="${size}" height="${size}">
        <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="#E2E8F0" stroke-width="${strokeWidth}"></circle>
        <circle
          cx="${size / 2}"
          cy="${size / 2}"
          r="${radius}"
          fill="none"
          stroke="#166534"
          stroke-width="${strokeWidth}"
          stroke-dasharray="${circumference}"
          stroke-dashoffset="${strokeDashoffset}"
          stroke-linecap="round"
        ></circle>
      </svg>
      <span class="circular-progress-value tabular-nums">${percent}%</span>
    </div>
  `;
}

function renderCoursesListMarkup(courses) {
  if (courses.length === 0) {
    return `
      <div class="empty-state-card">
        <p style="font-weight: 600; color: var(--ink-900);">
          No enrolled subjects match &ldquo;${escapeHtml(state.courseSearch)}&rdquo;
        </p>
        <p style="font-size: 0.875rem; color: var(--ink-500);">
          Try clearing your filter to view all registered subjects for this semester.
        </p>
        <button type="button" id="reset-course-filter-btn" class="btn-primary btn-primary-inline">
          Reset Filter
        </button>
      </div>
    `;
  }

  return `
    <div class="courses-grid">
      ${courses
        .map(
          (course) => `
          <article class="course-card">
            <div class="course-card-info">
              <div>
                <p class="course-code-kicker tabular-nums">
                  ${
                    course.courseCode
                      ? `Course Code: ${escapeHtml(course.courseCode)}`
                      : 'NSTP Required Course'
                  }
                </p>
                <h3 class="course-title">${escapeHtml(course.courseTitle)}</h3>
              </div>

              <div class="course-meta-row">
                <span>Subject Teacher: ${escapeHtml(course.subjectTeacher)}</span>
                <span aria-hidden="true" style="color: var(--border-300);">|</span>
                <span class="course-units tabular-nums">Units: ${course.units}</span>
              </div>

              <div class="course-schedule-row">
                <span class="inline-icon-text">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5"></path>
                    <path d="M16 2v4"></path>
                    <path d="M8 2v4"></path>
                    <path d="M3 10h5"></path>
                    <path d="M17.5 17.5 16 16.3V14"></path>
                    <circle cx="16" cy="16" r="6"></circle>
                  </svg>
                  <span>${escapeHtml(course.scheduleDay)} · ${escapeHtml(course.scheduleTime)}</span>
                </span>
                <span class="inline-icon-text">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                  <span>${escapeHtml(course.room)}</span>
                </span>
              </div>

              <div>
                <button
                  type="button"
                  class="check-grade-btn"
                  data-check-grade-id="${escapeHtml(course.id)}"
                >
                  check grade
                </button>
              </div>
            </div>

            <div class="course-progress-aside">
              ${renderCircularProgressSvg(course.progressPercent, course.courseTitle)}
              <span class="progress-caption">Term Completion</span>
            </div>
          </article>
        `
        )
        .join('')}
    </div>
  `;
}

function bindGradesDynamicEvents() {
  const resetBtn = document.getElementById('reset-course-filter-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      state.courseSearch = '';
      renderGradesScheduleView();
    });
  }

  portalMainContentEl.querySelectorAll('[data-check-grade-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const courseId = btn.getAttribute('data-check-grade-id');
      openGradeModal(courseId);
    });
  });
}

function renderGradesScheduleView() {
  const totalUnits = calculateTotalUnits(ENROLLED_COURSES);
  const avgProgress = calculateAverageProgress(ENROLLED_COURSES);
  const filtered = filterCoursesByQuery(ENROLLED_COURSES, state.courseSearch);

  portalMainContentEl.innerHTML = `
    <div class="view-stack">
      <div class="view-header-row">
        <div>
          <p class="section-kicker">Academic Records & Timetable</p>
          <h2 class="section-title">Grades & Schedule</h2>
        </div>

        <div class="grades-metrics-strip">
          <div>
            <p class="summary-label">Enrolled Subjects</p>
            <p class="metric-value tabular-nums">${ENROLLED_COURSES.length}</p>
          </div>
          <div class="metric-divider" aria-hidden="true"></div>
          <div>
            <p class="summary-label">Total Units</p>
            <p class="metric-value tabular-nums">${totalUnits}</p>
          </div>
          <div class="metric-divider" aria-hidden="true"></div>
          <div>
            <p class="summary-label">Term Progress</p>
            <p class="metric-value is-green tabular-nums">${avgProgress}%</p>
          </div>
        </div>
      </div>

      <div class="filter-toolbar">
        <div class="search-box-wrap">
          <label for="course-search-input" class="sr-only">Filter enrolled courses</label>
          <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8"></circle>
            <path d="m21 21-4.3-4.3"></path>
          </svg>
          <input
            id="course-search-input"
            type="search"
            class="search-input"
            placeholder="Filter by course code or subject title..."
            value="${escapeHtml(state.courseSearch)}"
          />
        </div>
        <p id="course-filter-count" class="filter-count-label tabular-nums">
          Showing ${filtered.length} of ${ENROLLED_COURSES.length} enrolled subjects
        </p>
      </div>

      <div id="courses-list-region">${renderCoursesListMarkup(filtered)}</div>
    </div>
  `;

  const searchInput = document.getElementById('course-search-input');
  const countLabel = document.getElementById('course-filter-count');
  const listRegion = document.getElementById('courses-list-region');

  searchInput.addEventListener('input', (event) => {
    state.courseSearch = event.target.value;
    const nextFiltered = filterCoursesByQuery(ENROLLED_COURSES, state.courseSearch);
    countLabel.textContent = `Showing ${nextFiltered.length} of ${ENROLLED_COURSES.length} enrolled subjects`;
    listRegion.innerHTML = renderCoursesListMarkup(nextFiltered);
    bindGradesDynamicEvents();
  });

  bindGradesDynamicEvents();
}

function openGradeModal(courseId) {
  const course = ENROLLED_COURSES.find((c) => c.id === courseId);
  if (!course) return;
  state.selectedCourseId = courseId;

  gradeModalKickerEl.textContent = course.courseCode
    ? `Course Code: ${course.courseCode}`
    : '';
  gradeModalKickerEl.hidden = !course.courseCode;
  gradeModalTitleEl.textContent = course.courseTitle;
  gradeModalSubtitleEl.textContent = `Subject Teacher: ${course.subjectTeacher} · Units: ${course.units}`;
  gradeModalStandingEl.textContent = course.currentGrade;
  gradeModalScheduleEl.textContent = `${course.scheduleDay} · ${course.scheduleTime}`;

  gradeModalBreakdownEl.innerHTML = course.gradeComponents
    .map(
      (comp) => `
      <div class="breakdown-row">
        <div>
          <p style="font-weight: 500; color: var(--ink-900);">${escapeHtml(comp.term)}</p>
          <p style="font-size: 0.75rem; color: var(--ink-500);">Weight: <span class="tabular-nums" style="font-family: var(--font-mono);">${escapeHtml(comp.weight)}</span></p>
        </div>
        <div style="display: flex; align-items: center; gap: 0.75rem; flex-shrink: 0;">
          <span class="breakdown-status">
            ${
              comp.status === 'Completed'
                ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#166534" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="m9 12 2 2 4-4"></path></svg>`
                : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#CA8A04" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`
            }
            <span>${escapeHtml(comp.status)}</span>
          </span>
          <span class="breakdown-score tabular-nums">${escapeHtml(comp.score)}</span>
        </div>
      </div>
    `
    )
    .join('');

  gradeModalEl.hidden = false;
}

function closeGradeModal() {
  state.selectedCourseId = null;
  gradeModalEl.hidden = true;
}

function renderApplicationView() {
  const filtered =
    state.applicationFilter === 'All'
      ? APPLICATION_REQUIREMENTS
      : APPLICATION_REQUIREMENTS.filter(
          (item) => item.status === state.applicationFilter
        );

  portalMainContentEl.innerHTML = `
    <div class="view-stack">
      <div class="view-header-row">
        <div>
          <p class="section-kicker">Enrollment Clearance</p>
          <h2 class="section-title">Application & Requirements</h2>
        </div>

        <div class="segmented-tabs" role="tablist" aria-label="Requirement status filter">
          ${['All', 'Verified', 'Submitted']
            .map(
              (tab) => `
            <button
              type="button"
              class="segmented-tab ${state.applicationFilter === tab ? 'is-active' : ''}"
              data-app-filter="${tab}"
            >
              ${tab}
            </button>
          `
            )
            .join('')}
        </div>
      </div>

      <section class="portal-card">
        <div style="display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.75rem; padding-bottom: 1rem; border-bottom: 1px solid var(--border-100);">
          <div>
            <p style="font-size: 0.875rem; font-weight: 700; color: var(--ink-900);">
              ${escapeHtml(DEFAULT_STUDENT.fullName)} · ${escapeHtml(DEFAULT_STUDENT.studentNumber)}
            </p>
            <p style="font-size: 0.75rem; color: var(--ink-500); margin-top: 0.125rem;">
              ${escapeHtml(DEFAULT_STUDENT.program)} · ISU ${escapeHtml(state.selectedCampus)} Campus
            </p>
          </div>
          <span style="font-size: 0.75rem; font-weight: 600; color: var(--forest-700);">
            Status: Officially Enrolled
          </span>
        </div>

        <div style="margin-top: 0.5rem;">
          ${filtered
            .map(
              (req) => `
            <div class="list-divider-row">
              <div>
                <p style="font-size: 0.875rem; font-weight: 600; color: var(--ink-900);">${escapeHtml(req.title)}</p>
                <p style="font-size: 0.75rem; color: var(--ink-500); margin-top: 0.125rem;">
                  ${escapeHtml(req.category)} · Updated ${escapeHtml(req.updatedAt)}
                </p>
              </div>
              <span class="inline-icon-text" style="font-size: 0.75rem; font-weight: 600; color: ${
                req.status === 'Verified' ? 'var(--forest-700)' : 'var(--gold-600)'
              };">
                ${
                  req.status === 'Verified'
                    ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="m9 12 2 2 4-4"></path></svg>`
                    : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`
                }
                <span>${escapeHtml(req.status)}</span>
              </span>
            </div>
          `
            )
            .join('')}
        </div>
      </section>
    </div>
  `;

  portalMainContentEl.querySelectorAll('[data-app-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.applicationFilter = btn.getAttribute('data-app-filter') || 'All';
      renderApplicationView();
    });
  });
}

function renderFacultyCardsMarkup(members) {
  return members
    .map(
      (member) => `
    <article class="faculty-card">
      <div>
        <div class="faculty-top">
          <div class="faculty-avatar" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <polyline points="16 11 18 13 22 9"></polyline>
            </svg>
          </div>
          <div style="min-width: 0;">
            <h3 style="font-size: 0.875rem; font-weight: 700; color: var(--ink-900);">${escapeHtml(member.name)}</h3>
            <p style="font-size: 0.75rem; font-weight: 500; color: var(--forest-700);">${escapeHtml(member.department)}</p>
          </div>
        </div>
        <p style="font-size: 0.75rem; color: var(--ink-700); margin-top: 0.625rem; line-height: 1.5;">
          ${escapeHtml(member.designation)}
        </p>
      </div>

      <div class="faculty-footer">
        <p>Consultation: ${escapeHtml(member.consultationHours)}</p>
        <a href="mailto:${escapeHtml(member.email)}" class="faculty-email">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect width="20" height="16" x="2" y="4" rx="2"></rect>
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
          </svg>
          <span>${escapeHtml(member.email)}</span>
        </a>
      </div>
    </article>
  `
    )
    .join('');
}

function renderFacultyView() {
  const q = state.facultySearch.trim().toLowerCase();
  const filtered = q
    ? FACULTY_DIRECTORY.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.department.toLowerCase().includes(q) ||
          f.designation.toLowerCase().includes(q)
      )
    : FACULTY_DIRECTORY;

  portalMainContentEl.innerHTML = `
    <div class="view-stack">
      <div>
        <p class="section-kicker">ISU ${escapeHtml(state.selectedCampus)} Academic Directory</p>
        <h2 class="section-title">Faculty & Coordinators</h2>
      </div>

      <div class="search-box-wrap">
        <label for="faculty-search-input" class="sr-only">Search faculty</label>
        <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8"></circle>
          <path d="m21 21-4.3-4.3"></path>
        </svg>
        <input
          id="faculty-search-input"
          type="search"
          class="search-input"
          placeholder="Search by instructor, department, or subject..."
          value="${escapeHtml(state.facultySearch)}"
        />
      </div>

      <div id="faculty-grid-region" class="faculty-grid">
        ${renderFacultyCardsMarkup(filtered)}
      </div>
    </div>
  `;

  document
    .getElementById('faculty-search-input')
    .addEventListener('input', (event) => {
      state.facultySearch = event.target.value;
      const query = state.facultySearch.trim().toLowerCase();
      const next = query
        ? FACULTY_DIRECTORY.filter(
            (f) =>
              f.name.toLowerCase().includes(query) ||
              f.department.toLowerCase().includes(query) ||
              f.designation.toLowerCase().includes(query)
          )
        : FACULTY_DIRECTORY;
      document.getElementById('faculty-grid-region').innerHTML =
        renderFacultyCardsMarkup(next);
    });
}

function renderLibraryRowsMarkup(books) {
  return books
    .map((book) => {
      const isReserved = state.reservedBookIds.includes(book.id);
      const isAvailable = book.availability === 'Available';
      return `
      <div class="library-row">
        <div style="min-width: 0;">
          <div style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.75rem; color: var(--ink-500);">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#166534" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
            </svg>
            <span>${escapeHtml(book.category)}</span>
            <span aria-hidden="true">·</span>
            <span class="tabular-nums" style="font-family: var(--font-mono);">${escapeHtml(book.callNumber)}</span>
          </div>
          <h3 style="font-size: 0.875rem; font-weight: 700; color: var(--ink-900); margin-top: 0.25rem;">
            ${escapeHtml(book.title)}
          </h3>
          <p style="font-size: 0.75rem; color: var(--ink-600); margin-top: 0.125rem;">
            ${escapeHtml(book.author)}
          </p>
        </div>

        <div class="library-actions">
          <span style="font-size: 0.75rem; font-weight: 600; color: ${
            isAvailable ? 'var(--forest-700)' : 'var(--ink-500)'
          };">
            ${isReserved ? 'Reserved for Pickup' : escapeHtml(book.availability)}
          </span>
          <button
            type="button"
            class="hold-btn ${isReserved ? 'is-reserved' : isAvailable ? 'is-available' : ''}"
            data-book-hold-id="${escapeHtml(book.id)}"
            ${!isAvailable && !isReserved ? 'disabled' : ''}
          >
            ${
              isReserved
                ? 'Cancel Hold'
                : isAvailable
                ? 'Place Hold'
                : 'Unavailable'
            }
          </button>
        </div>
      </div>
    `;
    })
    .join('');
}

function bindLibraryHoldEvents() {
  portalMainContentEl.querySelectorAll('[data-book-hold-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-book-hold-id');
      if (!id) return;
      if (state.reservedBookIds.includes(id)) {
        state.reservedBookIds = state.reservedBookIds.filter((item) => item !== id);
      } else {
        state.reservedBookIds = [...state.reservedBookIds, id];
      }
      renderLibraryView();
    });
  });
}

function renderLibraryView() {
  const q = state.librarySearch.trim().toLowerCase();
  const filtered = q
    ? LIBRARY_RESOURCES.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.callNumber.toLowerCase().includes(q)
      )
    : LIBRARY_RESOURCES;

  portalMainContentEl.innerHTML = `
    <div class="view-stack">
      <div>
        <p class="section-kicker">SMART-Green Learning Commons</p>
        <h2 class="section-title">Campus Library Catalog</h2>
      </div>

      <div class="search-box-wrap">
        <label for="library-search-input" class="sr-only">Search library catalog</label>
        <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8"></circle>
          <path d="m21 21-4.3-4.3"></path>
        </svg>
        <input
          id="library-search-input"
          type="search"
          class="search-input"
          placeholder="Search books by title, author, or call number..."
          value="${escapeHtml(state.librarySearch)}"
        />
      </div>

      <div id="library-list-region" class="library-card-list">
        ${renderLibraryRowsMarkup(filtered)}
      </div>
    </div>
  `;

  document
    .getElementById('library-search-input')
    .addEventListener('input', (event) => {
      state.librarySearch = event.target.value;
      const query = state.librarySearch.trim().toLowerCase();
      const next = query
        ? LIBRARY_RESOURCES.filter(
            (b) =>
              b.title.toLowerCase().includes(query) ||
              b.author.toLowerCase().includes(query) ||
              b.callNumber.toLowerCase().includes(query)
          )
        : LIBRARY_RESOURCES;
      document.getElementById('library-list-region').innerHTML =
        renderLibraryRowsMarkup(next);
      bindLibraryHoldEvents();
    });

  bindLibraryHoldEvents();
}

// =========================================================================
// Main Render Coordinator
// =========================================================================
function renderPortalView() {
  renderNavItems();
  topbarEmailEl.textContent = state.studentEmail;
  topbarCampusEl.textContent = `${state.selectedCampus} Campus`;
  activeCampusLabels.forEach((el) => {
    el.textContent = `ISU · ${state.selectedCampus}`;
  });

  if (state.activeSection === 'Student') {
    renderStudentDashboard();
  } else if (state.activeSection === 'Schedule') {
    renderGradesScheduleView();
  } else if (state.activeSection === 'Application') {
    renderApplicationView();
  } else if (state.activeSection === 'Faculty') {
    renderFacultyView();
  } else if (state.activeSection === 'Library') {
    renderLibraryView();
  }
}

function renderApp() {
  if (!state.isAuthenticated) {
    loginPageEl.hidden = false;
    portalPageEl.hidden = true;
  } else {
    loginPageEl.hidden = true;
    portalPageEl.hidden = false;
    renderPortalView();
  }
}

setupLoginEvents();
setupPortalChromeEvents();
renderApp();
