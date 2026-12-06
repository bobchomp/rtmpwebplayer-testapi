import Link from 'next/link';
import { channelId, configured } from '@/lib/token';
import { listMatches } from '@/lib/matches';
import { canWatch, getMember } from '@/lib/member';
import { formatKickoff } from '@/lib/time';
import { buyMatch, buySeason, cancelSeason, createMatch, deleteMatch, signIn, signOut } from './actions';

export const dynamic = 'force-dynamic';

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const member = await getMember();
  const matches = await listMatches();

  return (
    <>
      {error && <p className="message error">{error}</p>}
      {!configured() && <p className="message error">Set RWP_PLAYER_BASE, RWP_CHANNEL_ID and RWP_TOKEN_SECRET, then restart.</p>}

      <section className="panel">
        <h2>Your account</h2>
        {member ? (
          <div className="row">
            <span>Signed in as member <b className="mono">{member.id}</b></span>
            {member.season ? <span className="badge">Season pass</span> : <span className="badge off">No season pass</span>}
            {member.season ? (
              <form action={cancelSeason}><button className="secondary">Cancel season pass</button></form>
            ) : (
              <form action={buySeason}><button>Buy season pass (free)</button></form>
            )}
            <form action={signOut}><button className="secondary">Sign out</button></form>
          </div>
        ) : (
          <form action={signIn} className="row">
            <label>
              Member ID (sent to the player as the viewer ID)
              <input name="memberId" defaultValue="member-1" required />
            </label>
            <button>Sign in</button>
            <span className="quiet small">Sign in with the same ID in two browsers to test one device at a time.</span>
          </form>
        )}
      </section>

      <section className="panel">
        <h2>Matches</h2>
        {matches.length === 0 ? (
          <p className="quiet">No matches yet. Add one below.</p>
        ) : (
          <table>
            <thead><tr><th>Kick-off</th><th>Match</th><th>Your access</th><th /></tr></thead>
            <tbody>
              {matches.map((m) => (
                <tr key={m.id}>
                  <td>{formatKickoff(m.kickoffAt)}</td>
                  <td>{m.title}</td>
                  <td>
                    {!member ? <span className="quiet">Sign in</span>
                      : canWatch(member, m.id) ? <span className="badge">{member.season ? 'Season pass' : 'Match pass'}</span>
                      : <form action={buyMatch.bind(null, m.id)} className="inline"><button className="secondary">Buy match pass (free)</button></form>}
                  </td>
                  <td>
                    <Link className="button" href={`/matches/${encodeURIComponent(m.id)}`}>Watch</Link>{' '}
                    <form action={deleteMatch.bind(null, m.id)} className="inline"><button className="danger">Delete</button></form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="panel">
        <h2>Add a match</h2>
        <form action={createMatch} className="grid">
          <label>Match ID<input name="id" placeholder="fixture-2026-12-13" required /></label>
          <label>Title<input name="title" placeholder="Club vs Rivals" required /></label>
          <label>Kick-off (UK time)<input name="kickoff" type="datetime-local" required /></label>
          <button>Add match</button>
        </form>
        <p className="quiet small">
          Matches are kept in this browser only. Every match plays the one channel set in RWP_CHANNEL_ID
          {channelId() ? <> (<span className="mono">{channelId()}</span>)</> : null}; the token just carries the match name.
        </p>
      </section>
    </>
  );
}
