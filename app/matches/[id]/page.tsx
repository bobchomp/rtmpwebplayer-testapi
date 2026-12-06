import Link from 'next/link';
import { configured, playerLink, type TokenTest } from '@/lib/token';
import { getMatch } from '@/lib/matches';
import { canWatch, getMember } from '@/lib/member';
import { formatKickoff } from '@/lib/time';
import { buyMatch } from '../../actions';

export const dynamic = 'force-dynamic';

const TESTS: { value: TokenTest; label: string; expect: string }[] = [
  { value: 'normal', label: 'A normal token', expect: 'Plays (once the stream is live).' },
  { value: 'expired', label: 'An expired token', expect: '"Your access to this stream has ended", with a link back here.' },
  { value: 'wrong-secret', label: 'Signed with the wrong secret', expect: 'The club message, with a link to the club site.' },
  { value: 'too-long', label: 'Lasting 13 hours', expect: 'The club message (tokens can last 12 hours at most).' },
  { value: 'other-channel', label: 'For another channel', expect: 'The club message.' },
];

export default async function MatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ test?: string }>;
}) {
  const { id } = await params;
  const { test: testParam } = await searchParams;
  const test = TESTS.find((t) => t.value === testParam) || TESTS[0];
  const member = await getMember();
  const match = await getMatch(id);

  if (!match) {
    return (
      <>
        <p><Link href="/">← All matches</Link></p>
        <p className="message error">No match with that ID in this browser.</p>
      </>
    );
  }

  // Only a paying member gets a token, and a fresh one each time the page loads.
  const link = member && canWatch(member, match.id) && configured() ? playerLink(member.id, match, test.value) : null;

  return (
    <>
      <p><Link href="/">← All matches</Link></p>
      <section className="panel">
        <h1>{match.title}</h1>
        <p className="quiet">Kick-off {formatKickoff(match.kickoffAt)} · match ID <span className="mono">{match.id}</span></p>

        {!member ? (
          <p>Sign in on the <Link href="/">home page</Link> to watch.</p>
        ) : !canWatch(member, match.id) ? (
          <div className="row">
            <span>You need a pass for this match.</span>
            <form action={buyMatch.bind(null, match.id)}><button>Buy match pass (free)</button></form>
          </div>
        ) : !link ? (
          <p className="message error">Set RWP_PLAYER_BASE, RWP_CHANNEL_ID and RWP_TOKEN_SECRET first.</p>
        ) : (
          <>
            <iframe className="player" src={link.url} allow="autoplay *; fullscreen *" allowFullScreen title={match.title} />
            <p className="quiet small" style={{ marginTop: 12 }}>
              Watching as member <span className="mono">{member.id}</span>. Open this page in another browser signed in as the same member,
              and this one stops with a Watch here instead button.
            </p>

            <details style={{ marginTop: 16 }} open={test.value !== 'normal'}>
              <summary>Testing</summary>
              <p className="small">Try the player with a broken token, to see each message:</p>
              <div className="row">
                {TESTS.map((t) => (
                  <Link key={t.value} className={`button${t.value === test.value ? '' : ' secondary'}`} href={t.value === 'normal' ? `/matches/${encodeURIComponent(match.id)}` : `/matches/${encodeURIComponent(match.id)}?test=${t.value}`}>
                    {t.label}
                  </Link>
                ))}
              </div>
              <p className="small">Expected: {test.expect}</p>
              <p className="small quiet">What this token says:</p>
              <pre className="mono small">{JSON.stringify({
                ...link.claims,
                iat: `${link.claims.iat} (${new Date(Number(link.claims.iat) * 1000).toISOString()})`,
                exp: `${link.claims.exp} (${new Date(Number(link.claims.exp) * 1000).toISOString()})`,
              }, null, 2)}</pre>
              <p className="small quiet">The player link. Paste it into a new tab or another site to check it&apos;s refused there:</p>
              <p className="mono small">{link.url}</p>
            </details>
          </>
        )}
      </section>
    </>
  );
}
