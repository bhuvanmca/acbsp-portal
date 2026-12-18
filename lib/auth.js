'use client';

// Demo-only, client-side login. Not real security: anyone can edit browser storage.
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getData } from './storage';

const SESSION_KEY = 'accredPortal.session';

export function dashboardFor(role) {
  return role === 'admin' ? '/admin/dashboard' : '/college/dashboard';
}

function read(store) {
  try { return JSON.parse(store.getItem(SESSION_KEY) || 'null'); } catch { return null; }
}

export function getSession() {
  if (typeof window === 'undefined') return null;
  return read(sessionStorage) || read(localStorage);
}

export function logout() {
  try { localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
}

export function login(loginType, username, password, remember) {
  const user = getData().users.find(
    (u) => u.username.toLowerCase() === String(username).toLowerCase() && u.password === password,
  );
  if (!user) return { ok: false, error: 'Invalid username or password.' };
  if (loginType && loginType !== 'auto' && loginType !== user.role) {
    return { ok: false, error: 'These credentials do not match the selected account type.' };
  }
  const session = {
    username: user.username,
    name: user.name,
    email: user.email,
    loginType: user.role,
    institutionId: user.institutionId || null,
    loginAt: new Date().toISOString(),
  };
  logout();
  (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(session));
  return { ok: true, session, redirect: dashboardFor(user.role) };
}

// Guard for dashboard pages. Returns the session once checked, or null while
// checking / redirecting (render nothing in that case).
export function useRequireRole(role) {
  const router = useRouter();
  const [session, setSession] = useState(null);
  useEffect(() => {
    const s = getSession();
    if (!s) router.replace('/login');
    else if (s.loginType !== role) router.replace(dashboardFor(s.loginType));
    else setSession(s);
  }, [role, router]);
  return session;
}
