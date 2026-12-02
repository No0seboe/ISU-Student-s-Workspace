import { DEFAULT_STUDENT } from './data.js';
import {
  validateLoginForm,
  validateRecoveryForm,
  validateRegisterForm,
} from './portalLogic.js';
import { initLiveWavesCanvas } from './liveWaves.js';
import {
  initLoginLiveBackground,
  readStoredWorkstationTheme,
} from './loginLiveBg.js';
import {
  resetBootSessionFlag,
  runBootTransition,
  shouldTriggerBootTransition,
} from './bootTransition.js';
import {
  formatFirebaseAuthError,
  mapFirebaseUserToSession,
  signInWithGoogleAccount,
  signOutFirebaseAccount,
  subscribeFirebaseAuth,
} from '../firebase.ts';
import {
  mountStudentWorkstation,
  unmountStudentWorkstation,
} from '../workstation/mountWorkstation.tsx';

const STORAGE_KEYS = {
  authenticated: 'isu_roxas_authenticated',
  email: 'isu_roxas_student_email',
  session: 'isu_roxas_student_session',
  accounts: 'isu_roxas_registered_accounts',
};

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function hashPortalSecret(secret) {
  const normalized = `isu-ws-v1:${String(secret || '')}`;
  if (
    typeof window !== 'undefined' &&
    window.crypto &&
    window.crypto.subtle &&
    typeof TextEncoder !== 'undefined'
  ) {
    const bytes = new TextEncoder().encode(normalized);
    const digest = await window.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return normalized;
}

function loadRegisteredAccounts() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.accounts);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRegisteredAccounts(accounts) {
  try {
    window.localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors
  }
}

function findRegisteredAccountByEmail(email) {
  const target = String(email || '').trim().toLowerCase();
  if (!target) return null;
  return (
    loadRegisteredAccounts().find(
      (acct) => String(acct.email || '').trim().toLowerCase() === target
    ) || null
  );
}

function loadSavedSession() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.session);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.email === 'string' && typeof parsed.fullName === 'string') {
      return parsed;
    }
  } catch {
    // Ignore malformed session
  }
  return null;
}

function getInitialAuth() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') return true;
  return window.localStorage.getItem(STORAGE_KEYS.authenticated) === 'true';
}

function deriveStudentSession(email) {
  const cleanEmail = (email || DEFAULT_STUDENT.email).trim();
  const registered = findRegisteredAccountByEmail(cleanEmail);
  if (registered) {
    const firstName =
      registered.firstName ||
      String(registered.fullName || 'Student').trim().split(/\s+/)[0] ||
      'Student';
    return {
      firstName,
      fullName: registered.fullName || firstName,
      email: registered.email,
      studentNumber: registered.studentNumber || DEFAULT_STUDENT.studentNumber,
      program: registered.program || DEFAULT_STUDENT.program,
      campus: registered.campus || 'Roxas Campus',
      authProvider: 'gmail-portal',
    };
  }

  if (cleanEmail.toLowerCase() === DEFAULT_STUDENT.email.toLowerCase()) {
    return {
      firstName: DEFAULT_STUDENT.firstName,
      fullName: DEFAULT_STUDENT.fullName,
      email: cleanEmail,
      studentNumber: DEFAULT_STUDENT.studentNumber,
      program: DEFAULT_STUDENT.program,
      campus: 'Roxas Campus',
      authProvider: 'gmail-portal',
    };
  }
  const handle = cleanEmail.split('@')[0] || 'Student';
  const prettyName = handle
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
  const firstName = prettyName.split(' ')[0] || 'Student';
  return {
    firstName,
    fullName: prettyName,
    email: cleanEmail,
    studentNumber: DEFAULT_STUDENT.studentNumber,
    program: DEFAULT_STUDENT.program,
    campus: 'Roxas Campus',
    authProvider: 'gmail-portal',
  };
}

const state = {
  isAuthenticated: getInitialAuth(),
  studentEmail:
    window.localStorage.getItem(STORAGE_KEYS.email) || DEFAULT_STUDENT.email,
  studentSession: loadSavedSession(),
  googleAuthInFlight: false,
};

function persistState() {
  window.localStorage.setItem(
    STORAGE_KEYS.authenticated,
    String(state.isAuthenticated)
  );
  window.localStorage.setItem(STORAGE_KEYS.email, state.studentEmail);
  if (state.isAuthenticated && state.studentSession) {
    window.localStorage.setItem(
      STORAGE_KEYS.session,
      JSON.stringify(state.studentSession)
    );
  } else {
    window.localStorage.removeItem(STORAGE_KEYS.session);
  }
}

// =========================================================================
// Login, Register & Account Recovery DOM References
// =========================================================================
const loginPageEl = document.getElementById('login-page');
const workstationRootEl = document.getElementById('workstation-root');
const authModeTabsEl = document.getElementById('auth-mode-tabs');
const tabSigninBtn = document.getElementById('tab-signin-btn');
const tabRegisterBtn = document.getElementById('tab-register-btn');

const loginPanelEl = document.getElementById('login-panel');
const registerPanelEl = document.getElementById('register-panel');
const forgotPanelEl = document.getElementById('forgot-panel');

const googleLoginBtn = document.getElementById('google-login-btn');
const googleLoginLabel = document.getElementById('google-login-label');
const loginAuthErrorEl = document.getElementById('login-auth-error');

const googleRegisterBtn = document.getElementById('google-register-btn');
const googleRegisterLabel = document.getElementById('google-register-label');
const registerAuthErrorEl = document.getElementById('register-auth-error');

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
const openRegisterBtn = document.getElementById('open-register-btn');
const openLoginFromRegisterBtn = document.getElementById(
  'open-login-from-register-btn'
);

const registerForm = document.getElementById('register-form');
const registerNameInput = document.getElementById('register-name');
const registerGmailInput = document.getElementById('register-gmail');
const registerStudentNoInput = document.getElementById('register-student-no');
const registerProgramInput = document.getElementById('register-program');
const registerPasswordInput = document.getElementById('register-password');
const registerConfirmInput = document.getElementById('register-confirm');
const registerNameErrorEl = document.getElementById('register-name-error');
const registerEmailErrorEl = document.getElementById('register-email-error');
const registerStudentNoErrorEl = document.getElementById(
  'register-student-no-error'
);
const registerProgramErrorEl = document.getElementById(
  'register-program-error'
);
const registerPasswordErrorEl = document.getElementById(
  'register-password-error'
);
const registerConfirmErrorEl = document.getElementById(
  'register-confirm-error'
);
const toggleRegisterPasswordBtn = document.getElementById(
  'toggle-register-password-btn'
);
const regEyeOffIcon = document.getElementById('reg-eye-off-icon');
const regEyeOnIcon = document.getElementById('reg-eye-on-icon');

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

const loginLiveBg = initLoginLiveBackground('login-live-bg', {
  theme: readStoredWorkstationTheme(),
  paused: state.isAuthenticated,
});

function syncLoginTheme() {
  const activeTheme = readStoredWorkstationTheme();
  if (loginPageEl) {
    loginPageEl.setAttribute('data-login-theme', activeTheme);
  }
  loginLiveBg.setTheme(activeTheme);
}

// =========================================================================
// Auth Validation & Panel Switching Helpers
// =========================================================================
function setFieldError(inputEl, errorEl, message) {
  if (!inputEl || !errorEl) return;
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

function setBannerError(el, message) {
  if (!el) return;
  if (message) {
    el.textContent = message;
    el.hidden = false;
  } else {
    el.textContent = '';
    el.hidden = true;
  }
}

function clearAllAuthErrors() {
  setBannerError(loginAuthErrorEl, '');
  setBannerError(registerAuthErrorEl, '');
  setFieldError(loginGmailInput, loginEmailErrorEl, '');
  setFieldError(loginPasswordInput, loginPasswordErrorEl, '');
  setFieldError(registerNameInput, registerNameErrorEl, '');
  setFieldError(registerGmailInput, registerEmailErrorEl, '');
  setFieldError(registerStudentNoInput, registerStudentNoErrorEl, '');
  setFieldError(registerProgramInput, registerProgramErrorEl, '');
  setFieldError(registerPasswordInput, registerPasswordErrorEl, '');
  setFieldError(registerConfirmInput, registerConfirmErrorEl, '');
  setFieldError(recoveryMobileInput, recoveryMobileErrorEl, '');
  setFieldError(recoveryLrnInput, recoveryLrnErrorEl, '');
  setFieldError(recoveryCodeInput, recoveryCodeErrorEl, '');
}

function switchAuthPanel(mode) {
  clearAllAuthErrors();

  if (mode === 'forgot') {
    authModeTabsEl.hidden = true;
    loginPanelEl.hidden = true;
    registerPanelEl.hidden = true;
    forgotPanelEl.hidden = false;
    recoveryForm.hidden = false;
    recoverySuccessPanel.hidden = true;
    return;
  }

  authModeTabsEl.hidden = false;
  forgotPanelEl.hidden = true;
  recoverySuccessPanel.hidden = true;
  recoveryForm.hidden = false;
  sentCodeHintEl.hidden = true;

  const isRegister = mode === 'register';
  loginPanelEl.hidden = isRegister;
  registerPanelEl.hidden = !isRegister;

  tabSigninBtn.classList.toggle('is-active', !isRegister);
  tabSigninBtn.setAttribute('aria-selected', String(!isRegister));
  tabRegisterBtn.classList.toggle('is-active', isRegister);
  tabRegisterBtn.setAttribute('aria-selected', String(isRegister));
}

function fillDemoCredentials() {
  switchAuthPanel('login');
  loginGmailInput.value = DEFAULT_STUDENT.email;
  loginPasswordInput.value = 'isu-roxas-2026';
  setFieldError(loginGmailInput, loginEmailErrorEl, '');
  setFieldError(loginPasswordInput, loginPasswordErrorEl, '');
  setBannerError(loginAuthErrorEl, '');
}

function completeAuthenticatedEntry(studentSession, { userInitiated = true } = {}) {
  state.studentEmail = studentSession.email;
  state.studentSession = studentSession;
  state.isAuthenticated = true;
  persistState();

  if (shouldTriggerBootTransition({ userInitiated })) {
    runBootTransition({
      portalTitle: 'ISU STUDENT WORKSTATION',
      subtitle: 'ISABELA STATE UNIVERSITY · ROXAS CAMPUS',
      onRevealDashboard: () => {
        renderApp();
      },
    });
  } else {
    renderApp();
  }
}

async function handleLogout() {
  await signOutFirebaseAccount();
  state.isAuthenticated = false;
  state.studentSession = null;
  resetBootSessionFlag();
  persistState();
  syncLoginTheme();
  switchAuthPanel('login');
  renderApp();
}

function setGoogleButtonsLoading(loading) {
  state.googleAuthInFlight = loading;
  if (googleLoginBtn) {
    googleLoginBtn.disabled = loading;
    googleLoginBtn.classList.toggle('is-loading', loading);
  }
  if (googleRegisterBtn) {
    googleRegisterBtn.disabled = loading;
    googleRegisterBtn.classList.toggle('is-loading', loading);
  }
  if (googleLoginLabel) {
    googleLoginLabel.textContent = loading
      ? 'Connecting to Google...'
      : 'Continue with Google';
  }
  if (googleRegisterLabel) {
    googleRegisterLabel.textContent = loading
      ? 'Connecting to Google...'
      : 'Sign up with Google';
  }
}

async function handleGoogleAuth(errorTargetEl) {
  if (state.googleAuthInFlight) return;
  setBannerError(loginAuthErrorEl, '');
  setBannerError(registerAuthErrorEl, '');
  setGoogleButtonsLoading(true);

  try {
    const session = await signInWithGoogleAccount();
    setGoogleButtonsLoading(false);
    completeAuthenticatedEntry(session, { userInitiated: true });
  } catch (error) {
    setGoogleButtonsLoading(false);
    setBannerError(errorTargetEl, formatFirebaseAuthError(error));
  }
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

  tabSigninBtn.addEventListener('click', () => switchAuthPanel('login'));
  tabRegisterBtn.addEventListener('click', () => switchAuthPanel('register'));
  openRegisterBtn.addEventListener('click', () => switchAuthPanel('register'));
  openLoginFromRegisterBtn.addEventListener('click', () =>
    switchAuthPanel('login')
  );

  googleLoginBtn.addEventListener('click', () =>
    handleGoogleAuth(loginAuthErrorEl)
  );
  googleRegisterBtn.addEventListener('click', () =>
    handleGoogleAuth(registerAuthErrorEl)
  );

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

  toggleRegisterPasswordBtn.addEventListener('click', () => {
    const isCurrentlyPassword = registerPasswordInput.type === 'password';
    registerPasswordInput.type = isCurrentlyPassword ? 'text' : 'password';
    toggleRegisterPasswordBtn.setAttribute(
      'aria-label',
      isCurrentlyPassword ? 'Hide password' : 'Show password'
    );
    toggleRegisterPasswordBtn.setAttribute(
      'aria-pressed',
      String(isCurrentlyPassword)
    );
    regEyeOffIcon.hidden = isCurrentlyPassword;
    regEyeOnIcon.hidden = !isCurrentlyPassword;
  });

  loginGmailInput.addEventListener('input', () => {
    if (!loginEmailErrorEl.hidden) {
      setFieldError(loginGmailInput, loginEmailErrorEl, '');
    }
    setBannerError(loginAuthErrorEl, '');
  });

  loginPasswordInput.addEventListener('input', () => {
    if (!loginPasswordErrorEl.hidden) {
      setFieldError(loginPasswordInput, loginPasswordErrorEl, '');
    }
    setBannerError(loginAuthErrorEl, '');
  });

  const registerFieldPairs = [
    [registerNameInput, registerNameErrorEl],
    [registerGmailInput, registerEmailErrorEl],
    [registerStudentNoInput, registerStudentNoErrorEl],
    [registerProgramInput, registerProgramErrorEl],
    [registerPasswordInput, registerPasswordErrorEl],
    [registerConfirmInput, registerConfirmErrorEl],
  ];
  for (const [inputEl, errEl] of registerFieldPairs) {
    inputEl.addEventListener('input', () => {
      if (!errEl.hidden) setFieldError(inputEl, errEl, '');
      setBannerError(registerAuthErrorEl, '');
    });
  }

  fillDemoBtn.addEventListener('click', fillDemoCredentials);
  openForgotBtn.addEventListener('click', () => switchAuthPanel('forgot'));
  backToLoginBtn.addEventListener('click', () => switchAuthPanel('login'));

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    setBannerError(loginAuthErrorEl, '');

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

    const cleanEmail = loginGmailInput.value.trim();
    const registered = findRegisteredAccountByEmail(cleanEmail);
    if (registered && registered.passwordHash) {
      const candidateHash = await hashPortalSecret(
        loginPasswordInput.value.trim()
      );
      if (candidateHash !== registered.passwordHash) {
        setFieldError(
          loginPasswordInput,
          loginPasswordErrorEl,
          'Incorrect password for this registered student account.'
        );
        return;
      }
    }

    const session = deriveStudentSession(cleanEmail);
    completeAuthenticatedEntry(session, { userInitiated: true });
  });

  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    setBannerError(registerAuthErrorEl, '');

    const existingAccounts = loadRegisteredAccounts();
    const existingEmails = existingAccounts.map((acct) => acct.email);

    const result = validateRegisterForm({
      fullName: registerNameInput.value,
      email: registerGmailInput.value,
      studentNumber: registerStudentNoInput.value,
      program: registerProgramInput.value,
      password: registerPasswordInput.value,
      confirmPassword: registerConfirmInput.value,
      existingEmails,
    });

    setFieldError(
      registerNameInput,
      registerNameErrorEl,
      result.errors.fullName || ''
    );
    setFieldError(
      registerGmailInput,
      registerEmailErrorEl,
      result.errors.email || ''
    );
    setFieldError(
      registerStudentNoInput,
      registerStudentNoErrorEl,
      result.errors.studentNumber || ''
    );
    setFieldError(
      registerProgramInput,
      registerProgramErrorEl,
      result.errors.program || ''
    );
    setFieldError(
      registerPasswordInput,
      registerPasswordErrorEl,
      result.errors.password || ''
    );
    setFieldError(
      registerConfirmInput,
      registerConfirmErrorEl,
      result.errors.confirmPassword || ''
    );
    if (!result.valid) return;

    const fullName = registerNameInput.value.trim();
    const firstName = fullName.split(/\s+/)[0] || fullName;
    const email = registerGmailInput.value.trim().toLowerCase();
    const studentNumber = registerStudentNoInput.value.trim();
    const program = registerProgramInput.value.trim();
    const passwordHash = await hashPortalSecret(
      registerPasswordInput.value.trim()
    );

    const newAccount = {
      firstName,
      fullName,
      email,
      studentNumber,
      program,
      campus: 'Roxas Campus',
      passwordHash,
      createdAt: new Date().toISOString(),
    };

    saveRegisteredAccounts([...existingAccounts, newAccount]);
    registerForm.reset();

    completeAuthenticatedEntry(
      {
        firstName: newAccount.firstName,
        fullName: newAccount.fullName,
        email: newAccount.email,
        studentNumber: newAccount.studentNumber,
        program: newAccount.program,
        campus: newAccount.campus,
        authProvider: 'gmail-portal',
      },
      { userInitiated: true }
    );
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
// Main View Switcher: Login UI <-> Student Workstation
// =========================================================================
function renderApp() {
  if (!state.isAuthenticated) {
    unmountStudentWorkstation();
    workstationRootEl.hidden = true;
    syncLoginTheme();
    loginPageEl.hidden = false;
    loginLiveBg.setPaused(false);
  } else {
    loginPageEl.hidden = true;
    loginLiveBg.setPaused(true);
    workstationRootEl.hidden = false;
    const student =
      state.studentSession &&
      state.studentSession.email.toLowerCase() ===
        state.studentEmail.toLowerCase()
        ? state.studentSession
        : deriveStudentSession(state.studentEmail);
    mountStudentWorkstation(workstationRootEl, student, handleLogout);
  }
}

// Keep Google Auth sessions restored cleanly on page reload
subscribeFirebaseAuth((firebaseUser) => {
  if (firebaseUser && !state.isAuthenticated && !state.googleAuthInFlight) {
    const restored = mapFirebaseUserToSession(
      firebaseUser,
      state.studentSession || undefined
    );
    state.studentEmail = restored.email;
    state.studentSession = restored;
    state.isAuthenticated = true;
    persistState();
    renderApp();
  }
});

initLiveWavesCanvas('live-waves-bg');
syncLoginTheme();
setupLoginEvents();
renderApp();
