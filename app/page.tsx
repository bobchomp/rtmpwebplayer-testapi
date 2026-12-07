import Link from 'next/link';
import { configured } from '@/lib/token';
import { listMatches } from '@/lib/matches';
import { canWatch, getMember } from '@/lib/member';
import { formatKickoff, kickoffFromNow } from '@/lib/time';
import { addSampleMatches, buyMatch, buySeason, cancelSeason, createMatch, deleteMatch, signIn } from './actions';

export const dynamic = 'force-dynamic';

const STATE_BADGE = { upcoming: 'off', soon: 'soon', on: 'on', past: 'off' } as const;

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const member = await getMember();
  const matches = await listMatches();

  return (
    <>
      {error && <p className="message error">{error}</p>}
      {!configured() && (
        <p className="message warn">The player isn&apos;t set up yet. See <Link href="/setup">Setup</Link>.</p>
      )}

      <section className="hero">
        <div>
          <h1>{member ? `Welcome back, ${member.id}` : 'Watch every match live'}</h1>
          <p>
            {member
              ? member.season
                ? 'Your season pass covers every match below.'
                : 'Buy a pass for a match, or a season pass for all of them.'
              : 'Sign in with any member ID to try it. Passes are free here.'}
          </p>
        </div>
        <div className="hero-actions">
          {!member ? (
            <form action={signIn} className="row">
              <label>
                Member ID
                <input name="memberId" defaultValue="member-1" required />
              </label>
              <button>Sign in</button>
            </form>
          ) : member.season ? (
            <form action={cancelSeason}><button className="ghost">Cancel season pass</button></form>
          ) : (
            <form action={buySeason}><button>Buy season pass (free)</button></form>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Matches</h2>
          <form action={addSampleMatches} className="push"><button className="secondary">Add sample matches</button></form>
        </div>

        {matches.length === 0 ? (
          <div className="empty">
            <span>No matches yet.</span>
            <form action={addSampleMatches}><button>Add three sample matches</button></form>
          </div>
        ) : (
          <div className="match-grid">
            {matches.map((m) => {
              const when = kickoffFromNow(m.kickoffAt);
              const has = canWatch(member, m.id);
              return (
                <article key={m.id} className={`match-card${when.state === 'on' ? ' on' : ''}`}>
                  <div className="match-meta">
                    <span className={`badge ${STATE_BADGE[when.state]}`}>{when.state === 'on' ? 'On now' : when.text}</span>
                    <span>{formatKickoff(m.kickoffAt)}</span>
                  </div>
                  <h3>{m.title}</h3>
                  <div className="match-meta">
                    {!member ? <span>Sign in to watch</span>
                      : has ? <span className="badge">{member.season ? 'Season pass' : 'Match pass'}</span>
                      : <span>No pass yet</span>}
                  </div>
                  <div className="match-actions">
                    {member && !has && (
                      <form action={buyMatch.bind(null, m.id)}><button>Buy pass (free)</button></form>
                    )}
                    <Link className={`button${member && has ? '' : ' secondary'}`} href={`/matches/${encodeURIComponent(m.id)}`}>
                      {when.state === 'on' ? 'Watch live' : 'Open'}
                    </Link>
                    <form action={deleteMatch.bind(null, m.id)} className="push"><button className="danger">Delete</button></form>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="panel">
        <details className="add-match">
          <summary>Add your own match</summary>
          <form action={createMatch} className="grid">
            <label>Match ID<input name="id" placeholder="fixture-2026-12-13" required /></label>
            <label>Title<input name="title" placeholder="Club vs Rivals" required /></label>
            <label>Kick-off (UK time)<input name="kickoff" type="datetime-local" required /></label>
            <button>Add match</button>
          </form>
          <p className="quiet small">
            Matches are kept in this browser only. They all play the one channel from Setup; the token just carries the match name.
          </p>
        </details>
      </section>
    </>
  );
}
