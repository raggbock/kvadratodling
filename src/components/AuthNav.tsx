'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { SignOutButton } from '@/components/SignOutButton';
import { createClient } from '@/utils/supabase/client';

// Auth-aware bits of the root layout. They resolve the session in the browser
// so the layout never calls cookies(): that call made EVERY page dynamic, and
// each crawler hit cost a full server render. The server HTML (and first paint)
// shows the logged-out state; logged-in users see it switch after hydration.

function useUserEmail(): string | null {
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return;
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user.email ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return email;
}

export function HeaderNavLinks() {
  const email = useUserEmail();
  if (!email) return null;
  return (
    <Link href="/gardens" className="hover:text-brand-default">
      Mina odlingar
    </Link>
  );
}

export function HeaderAccount() {
  const email = useUserEmail();
  if (email) {
    return (
      <>
        <Link
          href="/settings"
          className="hidden text-sm text-text-muted hover:text-brand-default sm:block"
          title="Inställningar"
        >
          {email}
        </Link>
        <SignOutButton />
      </>
    );
  }
  return (
    <>
      <Link
        href="/auth/login"
        className="rounded-md border border-brand-default px-3 py-1.5 text-sm font-medium text-brand-default hover:bg-brand-subtle"
      >
        Logga in
      </Link>
      <Link
        href="/auth/signup"
        className="rounded-md bg-brand-default px-3 py-1.5 text-sm font-medium text-text-inverse hover:bg-brand-emphasis"
      >
        Skapa konto
      </Link>
    </>
  );
}

export function FooterAccountLinks() {
  const email = useUserEmail();
  if (email) {
    return (
      <>
        <li><Link href="/gardens" className="hover:text-brand-default">Mina odlingar</Link></li>
        <li><Link href="/settings" className="hover:text-brand-default">Inställningar</Link></li>
      </>
    );
  }
  return (
    <>
      <li><Link href="/auth/login" className="hover:text-brand-default">Logga in</Link></li>
      <li><Link href="/auth/signup" className="hover:text-brand-default">Skapa konto</Link></li>
    </>
  );
}
