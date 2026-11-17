import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Mail,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { DEFAULT_STUDENT } from '../data/portalData';
import { validateLoginForm, validateRecoveryForm } from '../utils/portalLogic';

interface LoginViewProps {
  onLoginSuccess: (email: string) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [mode, setMode] = useState<'login' | 'forgot'>('login');

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showGmailTooltip, setShowGmailTooltip] = useState(false);
  const [loginErrors, setLoginErrors] = useState<Record<string, string>>({});

  // Forgot password state
  const [mobileNumber, setMobileNumber] = useState('');
  const [lrnLast4, setLrnLast4] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [sentCodeHint, setSentCodeHint] = useState<string | null>(null);
  const [recoveryErrors, setRecoveryErrors] = useState<Record<string, string>>({});
  const [recoverySuccess, setRecoverySuccess] = useState(false);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateLoginForm(email, password);
    if (!result.valid) {
      setLoginErrors(result.errors);
      return;
    }
    setLoginErrors({});
    onLoginSuccess(email.trim());
  };

  const handleFillDemo = () => {
    setEmail(DEFAULT_STUDENT.email);
    setPassword('isu-roxas-2026');
    setLoginErrors({});
  };

  const handleSendCode = () => {
    const partialCheck = validateRecoveryForm({
      mobileNumber,
      lrnLast4,
      code: '',
      requireCode: false,
    });
    if (!partialCheck.valid) {
      setRecoveryErrors(partialCheck.errors);
      return;
    }
    setRecoveryErrors({});
    setSentCodeHint('482915');
    setVerificationCode('482915');
  };

  const handleRecoverySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateRecoveryForm({
      mobileNumber,
      lrnLast4,
      code: verificationCode,
      requireCode: true,
    });
    if (!result.valid) {
      setRecoveryErrors(result.errors);
      return;
    }
    setRecoveryErrors({});
    setRecoverySuccess(true);
  };

  const switchToForgot = () => {
    setMode('forgot');
    setLoginErrors({});
    setRecoveryErrors({});
    setRecoverySuccess(false);
  };

  const switchToLogin = () => {
    setMode('login');
    setRecoveryErrors({});
    setRecoverySuccess(false);
    setSentCodeHint(null);
  };

  return (
    <div className="min-h-screen bg-[#EEF2EF] flex flex-col justify-between px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Institutional Header */}
      <header className="w-full max-w-5xl mx-auto flex flex-col items-center text-center pt-2 pb-6">
        <div className="flex items-center justify-center gap-3 mb-3">
          <div
            className="w-12 h-12 rounded-xl bg-[#14532D] flex items-center justify-center shadow-sm border border-[#166534]"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 40 40"
              className="w-7 h-7 text-[#FACC15]"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M20 4L33 9.5V19.5C33 27.6 27.4 34.4 20 36.5C12.6 34.4 7 27.6 7 19.5V9.5L20 4Z"
                stroke="currentColor"
                strokeWidth="2.2"
              />
              <path
                d="M20 11V28M14 17.5C14 14.5 16.7 12.5 20 12.5C23.3 12.5 26 14.5 26 17.5C26 20.8 22.8 22.8 20 25"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="text-left">
            <p className="text-xs font-medium tracking-wider text-[#166534]">
              Isabela State University
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F3D22]">
              ISU-ROXAS ENROLLMENT
            </h1>
          </div>
        </div>
        <p className="text-sm text-slate-600 max-w-md">
          Official student enrollment, class schedule, and academic records portal for the Roxas Campus.
        </p>
      </header>

      {/* Centered Card Container */}
      <main className="w-full max-w-md mx-auto my-auto">
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          {/* Thin Academic Forest Green & Gold Header Bar */}
          <div className="h-1.5 bg-gradient-to-r from-[#14532D] via-[#166534] to-[#CA8A04]" />

          <div className="p-6 sm:p-8">
            {mode === 'login' ? (
              <div>
                <div className="mb-6">
                  <h2 className="text-lg font-bold tracking-tight text-slate-900">
                    LOG-IN VIA GMAIL
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Sign in using your registered university Gmail account.
                  </p>
                </div>

                <form onSubmit={handleLoginSubmit} noValidate className="space-y-5">
                  {/* GMAIL Field */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="login-gmail"
                        className="block text-xs font-semibold tracking-wide text-slate-700"
                      >
                        GMAIL
                      </label>
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setShowGmailTooltip((prev) => !prev)}
                          onMouseEnter={() => setShowGmailTooltip(true)}
                          onMouseLeave={() => setShowGmailTooltip(false)}
                          aria-label="Gmail account information"
                          aria-expanded={showGmailTooltip}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#166534] hover:text-[#14532D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] rounded px-1 py-0.5 transition-colors"
                        >
                          <AlertCircle className="w-4 h-4" />
                          <span>Note</span>
                        </button>
                        {showGmailTooltip && (
                          <div
                            role="tooltip"
                            className="absolute right-0 bottom-full mb-2 w-60 rounded-lg bg-slate-900 text-white text-xs p-2.5 shadow-lg z-20"
                          >
                            Make sure to use your given Gmail.
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="relative">
                      <Mail
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="login-gmail"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (loginErrors.email) {
                            setLoginErrors((prev) => ({ ...prev, email: '' }));
                          }
                        }}
                        placeholder="for example: Juandelacruz@gmail.com"
                        aria-invalid={Boolean(loginErrors.email)}
                        className={`w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg border bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                          loginErrors.email
                            ? 'border-red-400 focus:ring-red-500/20 focus:border-red-500'
                            : 'border-slate-300 focus:ring-[#166534]/20 focus:border-[#166534]'
                        }`}
                      />
                    </div>

                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600">
                      <Info className="w-3.5 h-3.5 text-[#CA8A04] shrink-0" aria-hidden="true" />
                      <span>Make sure to use your given Gmail.</span>
                    </p>

                    {loginErrors.email && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                        {loginErrors.email}
                      </p>
                    )}
                  </div>

                  {/* PASSWORD Field */}
                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold tracking-wide text-slate-700 mb-1.5"
                    >
                      PASSWORD
                    </label>
                    <div className="relative">
                      <KeyRound
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (loginErrors.password) {
                            setLoginErrors((prev) => ({ ...prev, password: '' }));
                          }
                        }}
                        placeholder="Enter your portal password"
                        aria-invalid={Boolean(loginErrors.password)}
                        className={`w-full pl-10 pr-11 py-2.5 text-sm rounded-lg border bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                          loginErrors.password
                            ? 'border-red-400 focus:ring-red-500/20 focus:border-red-500'
                            : 'border-slate-300 focus:ring-[#166534]/20 focus:border-[#166534]'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] transition-colors"
                      >
                        {showPassword ? (
                          <Eye className="w-4 h-4" />
                        ) : (
                          <EyeOff className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    {loginErrors.password && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                        {loginErrors.password}
                      </p>
                    )}
                  </div>

                  {/* Primary Action */}
                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-lg bg-[#14532D] hover:bg-[#0F3D22] active:bg-[#0B2E1A] text-white text-sm font-semibold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CA8A04] focus-visible:ring-offset-2 cursor-pointer"
                  >
                    LOG IN
                  </button>
                </form>

                {/* Demo quick-fill helper + Forgot Password trigger */}
                <div className="mt-6 pt-5 border-t border-slate-200 space-y-3 text-center">
                  <p className="text-xs text-slate-600">
                    If you cannot remember the password:{' '}
                    <button
                      type="button"
                      onClick={switchToForgot}
                      className="font-bold text-[#14532D] hover:text-[#CA8A04] underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] rounded px-1 cursor-pointer transition-colors"
                    >
                      TAP HERE
                    </button>
                  </p>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleFillDemo}
                      className="text-xs font-medium text-slate-500 hover:text-[#14532D] underline underline-offset-2 cursor-pointer transition-colors"
                    >
                      Fill student demo account ({DEFAULT_STUDENT.email})
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <button
                    type="button"
                    onClick={switchToLogin}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#14532D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] rounded px-1.5 py-1 -ml-1.5 cursor-pointer transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Log In</span>
                  </button>
                  <span className="text-xs font-medium text-slate-500">
                    Password Recovery
                  </span>
                </div>

                {/* Warning Text Box */}
                <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50/70 p-3.5">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p className="text-xs leading-relaxed text-amber-950 font-medium">
                      ATTENTION! Make sure to input the words correctly and no errors, double check it before proceeding. Are you sure you inserted the correct data for yourself?
                    </p>
                  </div>
                </div>

                {recoverySuccess ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center space-y-3">
                    <CheckCircle2 className="w-9 h-9 text-[#166534] mx-auto" />
                    <h3 className="text-base font-bold text-slate-900">
                      Identity Verified
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Your recovery request for mobile number{' '}
                      <span className="font-mono font-semibold text-slate-800">
                        {mobileNumber}
                      </span>{' '}
                      has been confirmed. A temporary sign-in link has been dispatched.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        switchToLogin();
                        handleFillDemo();
                      }}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#14532D] hover:bg-[#0F3D22] text-white text-sm font-semibold transition-colors cursor-pointer"
                    >
                      Return to Login
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleRecoverySubmit} noValidate className="space-y-4">
                    {/* Mobile Number */}
                    <div>
                      <label
                        htmlFor="recovery-mobile"
                        className="block text-xs font-semibold tracking-wide text-slate-700 mb-1.5"
                      >
                        MOBILE NUMBER
                      </label>
                      <div className="relative">
                        <Phone
                          className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="recovery-mobile"
                          type="tel"
                          inputMode="tel"
                          value={mobileNumber}
                          onChange={(e) => {
                            setMobileNumber(e.target.value);
                            if (recoveryErrors.mobileNumber) {
                              setRecoveryErrors((prev) => ({
                                ...prev,
                                mobileNumber: '',
                              }));
                            }
                          }}
                          placeholder="09XX XXX XXXX"
                          className={`w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg border bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors tabular-nums ${
                            recoveryErrors.mobileNumber
                              ? 'border-red-400 focus:ring-red-500/20 focus:border-red-500'
                              : 'border-slate-300 focus:ring-[#166534]/20 focus:border-[#166534]'
                          }`}
                        />
                      </div>
                      {recoveryErrors.mobileNumber && (
                        <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                          {recoveryErrors.mobileNumber}
                        </p>
                      )}
                    </div>

                    {/* LAST 4 DIGIT OF YOUR LRN */}
                    <div>
                      <label
                        htmlFor="recovery-lrn"
                        className="block text-xs font-semibold tracking-wide text-slate-700 mb-1.5"
                      >
                        LAST 4 DIGIT OF YOUR LRN
                      </label>
                      <input
                        id="recovery-lrn"
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={lrnLast4}
                        onChange={(e) => {
                          setLrnLast4(e.target.value.replace(/\D/g, '').slice(0, 4));
                          if (recoveryErrors.lrnLast4) {
                            setRecoveryErrors((prev) => ({ ...prev, lrnLast4: '' }));
                          }
                        }}
                        placeholder="e.g. 4829"
                        className={`w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors tabular-nums ${
                          recoveryErrors.lrnLast4
                            ? 'border-red-400 focus:ring-red-500/20 focus:border-red-500'
                            : 'border-slate-300 focus:ring-[#166534]/20 focus:border-[#166534]'
                        }`}
                      />
                      {recoveryErrors.lrnLast4 && (
                        <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                          {recoveryErrors.lrnLast4}
                        </p>
                      )}
                    </div>

                    {/* Code Input + Request SMS button */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="recovery-code"
                          className="block text-xs font-semibold tracking-wide text-slate-700"
                        >
                          CODE
                        </label>
                        <button
                          type="button"
                          onClick={handleSendCode}
                          className="text-xs font-semibold text-[#166534] hover:text-[#14532D] underline underline-offset-2 cursor-pointer"
                        >
                          Send Verification Code
                        </button>
                      </div>
                      <div className="relative">
                        <ShieldCheck
                          className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="recovery-code"
                          type="text"
                          value={verificationCode}
                          onChange={(e) => {
                            setVerificationCode(e.target.value);
                            if (recoveryErrors.code) {
                              setRecoveryErrors((prev) => ({ ...prev, code: '' }));
                            }
                          }}
                          placeholder="Enter SMS verification code"
                          className={`w-full pl-10 pr-3.5 py-2.5 text-sm font-mono rounded-lg border bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors tabular-nums ${
                            recoveryErrors.code
                              ? 'border-red-400 focus:ring-red-500/20 focus:border-red-500'
                              : 'border-slate-300 focus:ring-[#166534]/20 focus:border-[#166534]'
                          }`}
                        />
                      </div>
                      {recoveryErrors.code && (
                        <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                          {recoveryErrors.code}
                        </p>
                      )}
                      {sentCodeHint && (
                        <p className="mt-1.5 text-xs text-[#166534] font-medium">
                          Verification code sent to {mobileNumber}:{' '}
                          <span className="font-mono font-semibold">{sentCodeHint}</span>
                        </p>
                      )}
                    </div>

                    {/* Info Text */}
                    <p className="text-[11px] leading-relaxed text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                      A CODE WILL APPEAR FROM THE TEXT YOU&apos;VE BEEN SENT. PLEASE BE PATIENT AS WE WERE SENDING THE CODE FROM YOUR NUMBER.
                    </p>

                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 rounded-lg bg-[#14532D] hover:bg-[#0F3D22] active:bg-[#0B2E1A] text-white text-sm font-semibold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CA8A04] focus-visible:ring-offset-2 cursor-pointer"
                    >
                      OKAY / PROCEED
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Quiet Academic Footer */}
      <footer className="w-full max-w-5xl mx-auto text-center pt-6 text-xs text-slate-500">
        Isabela State University · Roxas Campus · SMART-Green University Portal
      </footer>
    </div>
  );
};
