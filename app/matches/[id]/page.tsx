import Link from 'next/link';
import { configured, playerLink, type TokenTest } from '@/lib/token';
import { getMatch } from '@/lib/matches';
import { canWatch, getMember } from '@/lib/member';
import { formatKickoff, kickoffFromNow } from '@/lib/time';
import { buyMatch, buySeason } from '../../actions';
import Countdown from '../../components/Countdown';

export const dynamic = 'force-dynamic';

const TESTS: { value: TokenTest; label: string; expect: string }[] = [
  { value: 'normal', label: 'Normal token', expect: 'Plays once the stream is live. Lasts until 4 hours after kick-off.' },
  { value: 'one-minute', label: 'Ends in 1 minute', expect: 'Plays, then stops with "Your access to this stream has ended" about a minute after the countdown ends (the player allows a minute for clocks being slightly out).' },
  { value: 'expired', label: 'Already expired', expect: '"Your access to this stream has ended", with a link back here.' },
  { value: 'wrong-secret', label: 'Wrong secret', expect: 'Your club message, with a link to the club site.' },
  { value: 'too-long', label: 'Lasts 13 hours', expect: 'Your club message: tokens can last 12 hours at most.' },
  { value: 'other-channel', label: 'Another channel', expect: 'Your club message.' },
];

function when(seconds: unknown) {
  return new Date(Number(seconds) * 1000).toLocaleString('en-GB', {
    timeZone: 'Europe/London', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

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
  const base = `/matches/${encodeURIComponent(id)}`;

  if (!match) {
    return (
      <>
        <p><Link href="/">← All matches</Link></p>
        <p className="message error">There&apos;s no match with that ID in this browser. Matches are kept per browser: add it on the home page first.</p>
      </>
    );
  }

  const status = kickoffFromNow(match.kickoffAt);
  // Only a paying member gets a token, and a fresh one each time the page loads.
  const link = member && canWatch(member, match.id) && configured() ? playerLink(member.id, match, test.value) : null;
  const testHref = (t: TokenTest) => (t === 'normal' ? base : `${base}?test=${t}`);

  return (
    <>
      <p><Link href="/">← All matches</Link></p>
      <div>
        <div className="match-meta" style={{ marginBottom: 6 }}>
          <span className={`badge ${status.state === 'on' ? 'on' : status.state === 'soon' ? 'soon' : 'off'}`}>{status.state === 'on' ? 'On now' : status.text}</span>
          <span>Kick-off {formatKickoff(match.kickoffAt)}</span>
        </div>
        <h1>{match.title}</h1>
      </div>

      {!member ? (
        <section className="panel"><p>Sign in on the <Link href="/">home page</Link> to watch.</p></section>
      ) : !canWatch(member, match.id) ? (
        <section className="panel">
          <h2>You need a pass for this match</h2>
          <div className="row">
            <form action={buyMatch.bind(null, match.id)}><button>Buy match pass (free)</button></form>
            <form action={buySeason}><button className="secondary">Buy season pass (free)</button></form>
          </div>
        </section>
      ) : !link ? (
        <p className="message warn">The player isn&apos;t set up yet. See <Link href="/setup">Setup</Link>.</p>
      ) : (
        <div className="match-layout">
          <div>
            {/* key: a new iframe for each token, so switching tests reloads the player. */}
            <iframe key={link.url} className="player" src={link.url} allow="autoplay *; fullscreen *" allowFullScreen title={match.title} />
            {test.value !== 'normal' && (
              <p className="message warn" style={{ marginTop: 12 }}>
                Testing with: <b>{test.label}</b>. Expected: {test.expect} <Link href={base}>Back to a normal token</Link>
              </p>
            )}
          </div>

          <aside className="side">
            <section className="panel">
              <h2>One device at a time</h2>
              <p className="small quiet" style={{ marginTop: 0 }}>
                Each page load counts as a device. Open this match again and this one stops, with a <b>Watch here instead</b> button.
              </p>
              <a className="button secondary" href={base} target="_blank" rel="noopener">Open as a second device</a>
            </section>

            <section className="panel">
              <h2>Try a different token</h2>
              <div className="test-list">
                {TESTS.map((t) => (
                  <Link key={t.value} href={testHref(t.value)} className={`test-option${t.value === test.value ? ' current' : ''}`}>
                    <b>{t.label}</b>
                    <span>{t.expect}</span>
                  </Link>
                ))}
              </div>
            </section>

            <section className="panel">
              <h2>This token</h2>
              <table className="claims">
                <tbody>
                  <tr><td>sub</td><td className="mono">{String(link.claims.sub)}</td></tr>
                  <tr><td>ch</td><td className="mono">{String(link.claims.ch)}</td></tr>
                  <tr><td>match</td><td>{String(link.claims.match)}</td></tr>
                  <tr><td>iat</td><td>{when(link.claims.iat)}</td></tr>
                  <tr><td>exp</td><td>{when(link.claims.exp)}<br /><Countdown exp={Number(link.claims.exp)} /></td></tr>
                </tbody>
              </table>
              <details style={{ marginTop: 10 }}>
                <summary className="small">Player link</summary>
                <p className="small quiet">Paste it into a new tab or another site to check it&apos;s refused there.</p>
                <p className="mono small">{link.url}</p>
              </details>
            </section>
          </aside>
        </div>
      )}
    </>
  );
}
