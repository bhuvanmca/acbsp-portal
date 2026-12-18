'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getData } from '@/lib/storage';
import { getSession, dashboardFor } from '@/lib/auth';
import { Logo, Spinner } from '@/components/ui';

export default function SplashPage() {
  const router = useRouter();

  useEffect(() => {
    getData(); // seed demo data on first visit
    const session = getSession();
    router.replace(session ? dashboardFor(session.loginType) : '/login');
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(1200px_700px_at_15%_-10%,var(--color-navy-700),var(--color-navy-900)_55%,var(--color-navy-950))]">
      <div className="text-center text-white">
        <div className="mx-auto mb-4 flex justify-center"><Logo size={64} /></div>
        <h3 className="mb-2 text-2xl font-bold">ACBSP Accreditation Management Portal</h3>
        <p className="mb-6 text-slate-300">Initializing local workspace...</p>
        <Spinner className="mb-4 h-8 w-8 text-cyan-300" />
        <div>
          <Link href="/login" className="inline-block rounded-lg bg-teal-700 px-6 py-2 text-sm font-medium text-white hover:brightness-110">
            Continue to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
