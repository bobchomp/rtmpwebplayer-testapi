import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'Club TV test site',
  description: "A pretend club TV site for testing the RTMP Web Player's Signed Tokens.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="top">
          <Link href="/" className="brand">Club TV <span>test site</span></Link>
          <span className="note">For testing Signed Tokens only. Sign-in and payments are pretend.</span>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
