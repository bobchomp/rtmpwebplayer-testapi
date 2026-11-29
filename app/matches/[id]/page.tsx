import Link from 'next/link';
import { rwp, type Match, type Pass } from '@/lib/rwp';
import { canWatch, getMember } from '@/lib/member';
import { formatKickoff } from '@/lib/time';
import { buyMatch, stopOtherDevices } from '../../actions';

export const dynamic = 'force-dynamic';

export default async function MatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; stopped?: string }>;
}) {
  const { id } = await params;
  const { error, stopped } = await searchParams;
  const member = await getMember();

  let match: Match | null = null;
  let pass: Pass | null = null;
  let problem: string | null = null;
  try {
    ({ match } = await rwp<{ match: Match }>(`/matches/${encodeURIComponent(id)}`));
    // Only a paid member gets a pass, and a fresh one each time the page loads.
    if (match && canWatch(member, match.id)) {
      ({ pass } = await rwp<{ pass: Pass }>('/passes', {
        method: 'POST',
        body: JSON.stringify({ matchId: match.id, viewerId: member!.id }),
      }));
    }
  } catch (err) {
    problem = err instanceof Error ? err.message : String(err);
  }

  return (
    <>
      <p><Link href="/">← All matches</Link></p>
      {error && <p className="message error">{error}</p>}
      {stopped !== undefined && (
        <p className="message">Stopped {stopped} other device{stopped === '1' ? '' : 's'}. The player below can start now.</p>
      )}
      {problem && <p className="message error">API: {problem}</p>}

      {match && (
        <section className="panel">
          <h1>{match.title}</h1>
          <p className="quiet">Kick-off {formatKickoff(match.kickoffAt)} · match ID <span className="mono">{match.id}</span></p>

          {!member ? (
            <p>Sign in on the <Link href="/">home page</Link> to watch.</p>
          ) : !pass ? (
            <div className="row">
              <span>You need a pass for this match.</span>
              <form action={buyMatch.bind(null, match.id)}><button>Buy match pass (free)</button></form>
            </div>
          ) : (
            <>
              <iframe className="player" src={pass.playerUrl} allow="autoplay; fullscreen" allowFullScreen title={match.title} />
              <div className="row" style={{ marginTop: 12 }}>
                <form action={stopOtherDevices.bind(null, match.id)}><button className="secondary">Stop watching on other devices</button></form>
                <span className="quiet small">Watching as member <span className="mono">{member.id}</span>. Pass works from {formatKickoff(pass.validFrom)}.</span>
              </div>
              <details style={{ marginTop: 12 }}>
                <summary>Testing: this viewer&apos;s player link</summary>
                <p className="small quiet">Paste it into another site or a new tab to check it&apos;s refused there.</p>
                <p className="mono">{pass.playerUrl}</p>
              </details>
            </>
          )}
        </section>
      )}
    </>
  );
}
