import Link from 'next/link';
import { configured, rwp, type Channel, type Match } from '@/lib/rwp';
import { canWatch, getMember } from '@/lib/member';
import { formatKickoff } from '@/lib/time';
import { buyMatch, buySeason, cancelSeason, createMatch, deleteMatch, signIn, signOut } from './actions';

export const dynamic = 'force-dynamic';

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const member = await getMember();

  let channels: Channel[] = [];
  let matches: Match[] = [];
  let apiError: string | null = null;
  if (configured()) {
    try {
      [{ channels }, { matches }] = await Promise.all([
        rwp<{ channels: Channel[] }>('/channels'),
        rwp<{ matches: Match[] }>('/matches'),
      ]);
    } catch (err) {
      apiError = err instanceof Error ? err.message : String(err);
    }
  } else {
    apiError = 'Set RWP_API_BASE and RWP_API_KEY in .env.local, then restart.';
  }
  const channelName = (id: string) => channels.find((c) => c.id === id)?.name || id;

  return (
    <>
      {error && <p className="message error">{error}</p>}
      {apiError && <p className="message error">API: {apiError}</p>}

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
              Member ID (sent to the app as the viewer ID)
              <input name="memberId" defaultValue="member-1" required />
            </label>
            <button>Sign in</button>
            <span className="quiet small">Use two browsers with the same ID to test the one-device rule.</span>
          </form>
        )}
      </section>

      <section className="panel">
        <h2>Matches</h2>
        {matches.length === 0 ? (
          <p className="quiet">No matches yet. Create one below.</p>
        ) : (
          <table>
            <thead><tr><th>Kick-off</th><th>Match</th><th>Channel</th><th>Your access</th><th /></tr></thead>
            <tbody>
              {matches.map((m) => (
                <tr key={m.id}>
                  <td>{formatKickoff(m.kickoffAt)}</td>
                  <td>{m.title}</td>
                  <td>{channelName(m.channelId)}</td>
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
        <h2>Create a match</h2>
        {channels.length === 0 ? (
          <p className="quiet">No channels in API mode. On the RTMP Web Player channel page, switch Your website to API.</p>
        ) : (
          <form action={createMatch} className="grid">
            <label>Match ID<input name="id" placeholder="fixture-2026-12-05" required /></label>
            <label>Title<input name="title" placeholder="Club vs Rivals" required /></label>
            <label>Kick-off (UK time)<input name="kickoff" type="datetime-local" required /></label>
            <label>
              Channel
              <select name="channelId">{channels.map((c) => <option key={c.id} value={c.id}>{c.name}{c.isLive ? ' (live)' : ''}</option>)}</select>
            </label>
            <button>Create match</button>
          </form>
        )}
        <p className="quiet small">A pass works from 2 hours before kick-off. Going live picks the match with the nearest kick-off.</p>
      </section>
    </>
  );
}
