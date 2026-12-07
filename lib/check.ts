// The Setup page's live check: asks the player site, from this server, the
// same things a viewer's browser would, and says which part isn't right.
import 'server-only';
import { playerLink } from './token';

export type Check = { ok: boolean | null; label: string; detail: string };

export async function checkPlayer(siteHost: string): Promise<Check[]> {
  const base = (process.env.RWP_PLAYER_BASE || '').replace(/\/+$/, '');
  const checks: Check[] = [];

  try {
    const res = await fetch(`${base}/healthz`, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    checks.push({ ok: res.ok, label: 'The player site answers', detail: res.ok ? base : `${base}/healthz returned ${res.status}` });
    if (!res.ok) return checks;
  } catch (err) {
    checks.push({ ok: false, label: 'The player site answers', detail: `Couldn't reach ${base} (${err instanceof Error ? err.message : err})` });
    return checks;
  }

  // A token for a pretend member, kicking off now: the same link a viewer gets.
  const link = playerLink('setup-check', { title: 'Setup check', kickoffAt: new Date().toISOString() });
  let res: Response;
  let html = '';
  try {
    res = await fetch(link.url, { cache: 'no-store', headers: { 'Sec-Fetch-Dest': 'iframe' }, signal: AbortSignal.timeout(5000) });
    html = await res.text();
  } catch (err) {
    checks.push({ ok: false, label: 'The player opens', detail: String(err) });
    return checks;
  }

  if (res.status === 404) {
    checks.push({ ok: false, label: 'The channel exists', detail: 'Not found: check RWP_CHANNEL_ID against the Signed Tokens page.' });
    return checks;
  }
  checks.push({ ok: true, label: 'The channel exists', detail: process.env.RWP_CHANNEL_ID || '' });

  const tokensMode = /var access = \{/.test(html) || res.status === 403;
  checks.push({
    ok: tokensMode,
    label: 'The channel uses Signed Tokens',
    detail: tokensMode ? 'Your website is set to Signed Tokens.' : 'Your website is still set to HTML: switch it to Signed Tokens on the channel page.',
  });
  if (!tokensMode) return checks;

  checks.push({
    ok: res.status === 200,
    label: 'A token from this site is accepted',
    detail: res.status === 200
      ? 'The secret and channel ID match.'
      : 'Refused: RWP_TOKEN_SECRET doesn\'t match the secret on the Signed Tokens page (or it was replaced since).',
  });

  const csp = res.headers.get('content-security-policy') || '';
  const listed = csp.split(/\s+/).includes(`https://${siteHost}`);
  checks.push({
    ok: listed,
    label: 'This site is on the allowed domains',
    detail: listed
      ? `${siteHost} is listed under Club site.`
      : `Add ${siteHost} under Club site on the Signed Tokens page and press Save, or the player won't appear here.`,
  });
  return checks;
}
