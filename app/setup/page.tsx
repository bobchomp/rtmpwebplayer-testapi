import { headers } from 'next/headers';
import { configured, settingsStatus } from '@/lib/token';
import { checkPlayer, type Check } from '@/lib/check';

export const dynamic = 'force-dynamic';

function Tick({ ok }: { ok: boolean | null }) {
  return <span className={`tick${ok === false ? ' no' : ok === null ? ' todo' : ''}`} aria-label={ok ? 'Done' : 'Not yet'}>{ok ? '✓' : ok === false ? '✕' : '–'}</span>;
}

export default async function Setup() {
  const h = await headers();
  const host = (h.get('x-forwarded-host') || h.get('host') || '').split(',')[0].trim();
  const s = settingsStatus();
  const checks: Check[] = configured() ? await checkPlayer(host) : [];

  return (
    <>
      <section className="hero">
        <div>
          <h1>Setup</h1>
          <p>What this test site needs, and a live check against the player.</p>
        </div>
      </section>

      <section className="panel">
        <h2>Settings on this site</h2>
        <p className="small quiet">Set these as environment variables (in Vercel: Settings → Environment Variables, then redeploy).</p>
        <ul className="checklist">
          <li>
            <Tick ok={s.base.set && s.base.https} />
            <div>
              <b>RWP_PLAYER_BASE</b>
              <span className="small quiet">
                {!s.base.set ? 'Not set. For the dev site: https://dev.stream.rossmackenzie.co.uk'
                  : !s.base.https ? `${s.base.value}: should start with https://` : s.base.value}
              </span>
            </div>
          </li>
          <li>
            <Tick ok={s.channel.set} />
            <div>
              <b>RWP_CHANNEL_ID</b>
              <span className="small quiet">{s.channel.set ? <span className="mono">{s.channel.value}</span> : 'Not set. Copy it from the Signed Tokens page.'}</span>
            </div>
          </li>
          <li>
            <Tick ok={s.secret.set} />
            <div>
              <b>RWP_TOKEN_SECRET</b>
              <span className="small quiet">{s.secret.set ? `Set (${s.secret.length} characters, not shown).` : 'Not set. Make one on the Signed Tokens page: it\'s shown once.'}</span>
            </div>
          </li>
        </ul>
      </section>

      <section className="panel">
        <h2>Live check</h2>
        {!configured() ? (
          <p className="quiet">Runs once all three settings are set.</p>
        ) : (
          <ul className="checklist">
            {checks.map((c) => (
              <li key={c.label}>
                <Tick ok={c.ok} />
                <div>
                  <b>{c.label}</b>
                  <span className="small quiet">{c.detail}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <h2>On the RTMP Web Player dashboard</h2>
        <ol className="steps">
          <li>On the channel&apos;s page, switch <b>Your website</b> to <b>Signed Tokens</b>.</li>
          <li>Open <b>Signed Tokens</b> in the header. Copy the channel&apos;s ID into <code>RWP_CHANNEL_ID</code>.</li>
          <li>Create a signing secret and put it in <code>RWP_TOKEN_SECRET</code>.</li>
          <li>Under <b>Club site</b>, add <code>{host || 'this site\'s domain'}</code> to the domains and press <b>Save</b>.</li>
        </ol>
      </section>
    </>
  );
}
