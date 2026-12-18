'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getData } from '@/lib/storage';
import { login } from '@/lib/auth';
import { Logo, Spinner } from '@/components/ui';
import ThemeToggle from '@/components/ThemeToggle';

// Demo credentials kept in code only (not rendered). Anyone can still read them in the browser bundle.
const DEMO_CREDENTIALS = {
  admin: { username: 'admin', password: 'admin123', label: 'Super Admin' },
  college: { username: 'college', password: 'college123', label: 'Institution' },
};

const FEATURES = [
  { icon: 'bi-layers-fill', title: 'Intelligent Accreditation Management', text: 'End-to-end workflow from application to certification' },
  { icon: 'bi-cpu-fill', title: 'AI-Powered Self Assessment', text: 'Evaluate, score and improve with AI-driven insights' },
  { icon: 'bi-people-fill', title: 'Peer Review & Certification', text: 'Panel reviews, scoring and accredited results' },
];

const inputBase =
  'h-11.5 w-full rounded-[10px] border bg-surface pl-10 pr-10 text-ink placeholder:text-muted focus:outline-none focus:ring-4';
const inputOk = 'border-line focus:border-accent focus:ring-accent/20';
const inputBad = 'border-danger-ink focus:border-danger-ink focus:ring-danger-ink/20';
const labelCls = 'mb-1.5 block text-sm font-semibold text-ink';
const iconLeft = 'pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted';
const autofillBtn =
  'self-start rounded-lg border border-accent-ink px-2.5 py-0.5 text-xs font-semibold text-accent-ink transition-colors hover:bg-accent hover:border-accent hover:text-on-accent';

export default function LoginPage() {
  const router = useRouter();
  const [loginType, setLoginType] = useState('auto');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({ username: false, password: false, form: '' });
  const [submitting, setSubmitting] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotResult, setForgotResult] = useState('');

  useEffect(() => { getData(); }, []);

  function showToast(message) {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }

  function autofill(type) {
    const c = DEMO_CREDENTIALS[type];
    setLoginType(type);
    setUsername(c.username);
    setPassword(c.password);
    setShowPassword(false);
    setErrors({ username: false, password: false, form: '' });
    showToast(`${c.label} demo credentials filled successfully.`);
  }

  function handleSubmit(e) {
    e.preventDefault();
    const uname = username.trim();
    const pwd = password.trim();
    const next = { username: !uname, password: !pwd, form: '' };
    setErrors(next);
    if (next.username || next.password) return;

    setSubmitting(true);
    setTimeout(() => {
      const res = login(loginType, uname, pwd, remember);
      if (res.ok) {
        router.push(res.redirect);
      } else {
        setSubmitting(false);
        setErrors({ username: false, password: false, form: res.error });
      }
    }, 350);
  }

  function closeForgot() {
    setForgotOpen(false);
    setForgotEmail('');
    setForgotResult('');
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(1200px_700px_at_15%_-10%,var(--color-navy-700),var(--color-navy-900)_55%,var(--color-navy-950))]">
      {/* Background: contour waves + faded campus */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
        <g fill="none" stroke="rgba(92,225,213,0.10)" strokeWidth="1">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
            <path key={n} d={`M${-40 + n * 30},${-20} C${360 + n * 25},${180 + n * 12} ${900 + n * 20},${40 + n * 10} ${1500},${120 + n * 14}`} />
          ))}
        </g>
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/accredited-campus.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-64 w-full object-cover opacity-15 [mask-image:linear-gradient(to_top,black_20%,transparent)]"
      />

      <ThemeToggle className="absolute right-4 top-4 z-20 text-slate-300 hover:bg-white/10 hover:text-white" />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-4 py-8">
        {/* Brand */}
        <div className="mb-4 flex items-center gap-3">
          <Logo size={48} />
          <div>
            <div className="text-xl font-bold leading-tight text-white">ACBSP Portal</div>
            <div className="text-sm font-medium text-cyan-300">Accreditation Lifecycle Suite</div>
          </div>
        </div>

        <h1 className="mb-2 text-center text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
          Excellence in Education. Confidence in <span className="text-cyan-300">Accreditation.</span>
        </h1>
        <p className="mb-6 max-w-xl text-center text-[15px] text-slate-300">
          A unified digital platform to manage accreditation, institutional quality assurance and continuous improvement.
        </p>

        {/* Login card */}
        <div className="w-full max-w-110 rounded-[20px] border border-line bg-surface px-7 py-7 text-ink shadow-[0_24px_60px_rgba(0,0,0,0.35)] sm:px-8">
          <div className="mb-6">
            <h2 className="mb-1 text-[1.6rem] font-bold text-ink">Welcome Back</h2>
            <p className="mb-3 text-sm text-muted">Access your accreditation workspace securely.</p>
            <div className="h-1 w-14 rounded bg-linear-to-r from-teal-500 to-cyan-300" />
          </div>

          {errors.form && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger-ink" role="alert">
              <i className="bi bi-exclamation-circle-fill" />{errors.form}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-4">
              <label htmlFor="usernameInput" className={labelCls}>Username</label>
              <div className="relative">
                <i className={`bi bi-person-fill ${iconLeft}`} />
                <input
                  type="text"
                  id="usernameInput"
                  className={`${inputBase} ${errors.username ? inputBad : inputOk}`}
                  placeholder="Enter username"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => { setUsername(e.target.value); setLoginType('auto'); }}
                />
              </div>
              {errors.username && <div className="mt-1 text-sm text-danger-ink">Please enter your username.</div>}
            </div>

            <div className="mb-4">
              <label htmlFor="passwordInput" className={labelCls}>Password</label>
              <div className="relative">
                <i className={`bi bi-key-fill ${iconLeft}`} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="passwordInput"
                  className={`${inputBase} ${errors.password ? inputBad : inputOk}`}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-1.5 py-1 text-muted hover:text-ink"
                  onClick={() => setShowPassword((v) => !v)}
                >
                  <i className={`bi ${showPassword ? 'bi-eye-slash-fill' : 'bi-eye-fill'}`} />
                </button>
              </div>
              {errors.password && <div className="mt-1 text-sm text-danger-ink">Please enter your password.</div>}
            </div>

            <div className="mb-5 flex items-center justify-between">
              <label htmlFor="rememberMeCheck" className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  id="rememberMeCheck"
                  className="h-4 w-4 accent-teal-700 dark:accent-cyan-300"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                Remember Me
              </label>
              <button type="button" className="text-sm font-semibold text-link hover:underline" onClick={() => setForgotOpen(true)}>
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mb-4 flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-linear-to-r from-navy-900 via-navy-700 to-teal-700 font-semibold text-white shadow-[0_8px_20px_rgba(7,27,50,0.25)] transition hover:brightness-110 disabled:opacity-80 dark:bg-none dark:bg-accent dark:text-on-accent dark:shadow-none dark:hover:bg-accent-hover"
            >
              {submitting ? (
                <><Spinner className="mr-2 h-4 w-4" /><span>Signing in...</span></>
              ) : (
                <><i className="bi bi-box-arrow-in-right" /><span>Sign In to Accreditation Portal</span></>
              )}
            </button>
          </form>

          <div className="rounded-xl border border-dashed border-line bg-subtle px-3.5 py-3">
            <div
              className="group flex cursor-pointer select-none items-center justify-between"
              role="button"
              aria-expanded={demoOpen}
              onClick={() => setDemoOpen((v) => !v)}
            >
              <span className="text-sm font-semibold text-ink">
                <i className="bi bi-info-circle-fill mr-1.5 text-link" />Demo Access
              </span>
              <i className="bi bi-chevron-down text-sm text-muted transition-transform group-aria-expanded:rotate-180" />
            </div>
            {demoOpen && (
              <div className="mt-2.5 grid grid-cols-1 gap-2 border-t border-line pt-2.5 sm:grid-cols-2">
                <div className="flex flex-col gap-2 rounded-[10px] border border-line bg-surface px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <i className="bi bi-shield-fill-check text-ink" />
                    <span className="text-sm font-semibold text-ink">Super Admin</span>
                  </div>
                  <button type="button" className={autofillBtn} onClick={() => autofill('admin')}>Auto-fill</button>
                </div>
                <div className="flex flex-col gap-2 rounded-[10px] border border-line bg-surface px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <i className="bi bi-bank2 text-accent-ink" />
                    <span className="text-sm font-semibold text-ink">Institution / College</span>
                  </div>
                  <button type="button" className={autofillBtn} onClick={() => autofill('college')}>Auto-fill</button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Feature row */}
        <div className="mt-6 grid w-full max-w-4xl grid-cols-1 gap-3 sm:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="flex items-start gap-3 rounded-xl border border-cyan-300/15 bg-white/5 p-3.5 backdrop-blur-sm">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-500/20 text-cyan-300">
                <i className={`bi ${f.icon}`} />
              </div>
              <div>
                <div className="text-sm font-semibold text-white">{f.title}</div>
                <div className="text-xs text-slate-300">{f.text}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-center gap-2 text-sm font-medium text-slate-300">
          <i className="bi bi-mortarboard-fill text-cyan-300" />
          <span>Empowering Institutional Excellence</span>
        </div>
      </div>

      {/* Toasts */}
      <div className="fixed bottom-0 right-0 z-[1090] flex flex-col gap-2 p-4">
        {toasts.map((t) => (
          <div key={t.id} role="alert" className="flex min-w-70 items-center rounded-lg bg-accent text-on-accent shadow-lg">
            <div className="flex-1 px-3 py-2.5 text-sm font-semibold">
              <i className="bi bi-check-circle-fill mr-2" />{t.message}
            </div>
            <button type="button" aria-label="Close" className="px-3 opacity-80 hover:opacity-100" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}>
              <i className="bi bi-x-lg" />
            </button>
          </div>
        ))}
      </div>

      {/* Forgot password modal */}
      {forgotOpen && (
        <div
          className="fixed inset-0 z-[1055] flex items-center justify-center overflow-y-auto bg-navy-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          tabIndex={-1}
          onClick={(e) => { if (e.target === e.currentTarget) closeForgot(); }}
        >
          <div className="w-full max-w-125 overflow-hidden rounded-2xl border border-line bg-surface text-ink shadow-2xl">
            <div className="flex items-center justify-between bg-navy-900 px-5 py-3.5 text-white">
              <h6 className="text-base font-semibold"><i className="bi bi-envelope-check-fill mr-2 text-cyan-300" />Forgot Password</h6>
              <button type="button" aria-label="Close" className="text-white/80 hover:text-white" onClick={closeForgot}>
                <i className="bi bi-x-lg" />
              </button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); setForgotResult(`Simulated recovery instructions have been sent to ${forgotEmail.trim()}.`); }}>
              <div className="p-5">
                <p className="mb-4 text-sm text-muted">Enter your registered institutional or administrator email address to receive simulated password recovery instructions.</p>
                <div className="mb-4">
                  <label htmlFor="forgotIdentifier" className="mb-1.5 block text-sm font-semibold text-ink">Registered Email</label>
                  <input
                    type="email"
                    id="forgotIdentifier"
                    required
                    placeholder="name@institution.edu"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/20"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                  />
                </div>
                {forgotResult && <div className="rounded-lg bg-success-bg px-3 py-2 text-sm text-success-ink">{forgotResult}</div>}
              </div>
              <div className="flex justify-end gap-2 border-t border-line bg-subtle px-5 py-3">
                <button type="button" className="rounded-lg border border-line bg-surface px-3.5 py-1.5 text-sm text-ink hover:bg-subtle" onClick={closeForgot}>Cancel</button>
                <button type="submit" className="rounded-lg bg-accent px-3.5 py-1.5 text-sm font-medium text-on-accent hover:bg-accent-hover">Submit Request</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
