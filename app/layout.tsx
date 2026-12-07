import type { Metadata } from 'next';
import Link from 'next/link';
import { getMember } from '@/lib/member';
import { signOut } from './actions';
import './globals.css';

export const metadata: Metadata = {
  title: 'Club TV test site',
  description: "A pretend club TV site for testing the RTMP Web Player's Signed Tokens.",
  robots: { index: false, follow: false },
};

function Crest() {
  return (
    <svg width="34" height="38" viewBox="0 0 34 38" aria-hidden="true">
      <path d="M17 1 L32 6 V18 C32 27 25 33 17 37 C9 33 2 27 2 18 V6 Z" fill="#8c1d2f" stroke="#e0b44c" strokeWidth="2" />
      <text x="17" y="23" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff" fontFamily="-apple-system, Segoe UI, Roboto, sans-serif">CTV</text>
    </svg>
  );
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const member = await getMember();
  return (
    <html lang="en">
      <body>
        <div className="test-strip">Test site for Signed Tokens: sign-in and payments are pretend.</div>
        <header className="site-header">
          <div className="site-header-inner">
            <Link href="/" className="brand">
              <Crest />
              <span>Club TV<small>Every match, live</small></span>
            </Link>
            <nav className="site-nav">
              <Link href="/">Matches</Link>
              <Link href="/setup">Setup</Link>
            </nav>
            {member && (
              <div className="member-chip">
                Member <b>{member.id}</b>
                {member.season && <span className="badge">Season pass</span>}
                <form action={signOut} className="inline"><button className="ghost">Sign out</button></form>
              </div>
            )}
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
