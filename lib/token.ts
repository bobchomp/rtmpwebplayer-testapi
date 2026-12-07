// Making the player link: the one thing a club site needs from the RTMP Web
// Player. A signed token says which member this is, for which channel and
// until when; the secret never leaves this server.
import 'server-only';
import jwt from 'jsonwebtoken';

export function configured() {
  return !!(process.env.RWP_PLAYER_BASE && process.env.RWP_CHANNEL_ID && process.env.RWP_TOKEN_SECRET);
}

export function channelId() {
  return process.env.RWP_CHANNEL_ID || '';
}

const HOUR = 60 * 60;

// What the test page can ask for, to see each refusal the player gives.
export type TokenTest = 'normal' | 'one-minute' | 'expired' | 'wrong-secret' | 'too-long' | 'other-channel';

// The three settings, for the Setup page: which are set, and what they look
// like without giving the secret away.
export function settingsStatus() {
  const base = process.env.RWP_PLAYER_BASE || '';
  const secret = process.env.RWP_TOKEN_SECRET || '';
  return {
    base: { set: !!base, value: base, https: base.startsWith('https://') },
    channel: { set: !!process.env.RWP_CHANNEL_ID, value: process.env.RWP_CHANNEL_ID || '' },
    secret: { set: !!secret, length: secret.length },
  };
}

export type PlayerLink = { url: string; claims: Record<string, unknown> };

export function playerLink(memberId: string, match: { title: string; kickoffAt: string }, test: TokenTest = 'normal'): PlayerLink {
  const now = Math.floor(Date.now() / 1000);
  const kickoff = Math.floor(Date.parse(match.kickoffAt) / 1000);
  // From kick-off, not from now, so it can't run out during the match;
  // capped at the player's 12-hour limit.
  let exp = Math.min(kickoff + 4 * HOUR, now + 12 * HOUR);
  let iat = now;
  let ch = channelId();
  let secret = process.env.RWP_TOKEN_SECRET!;

  if (test === 'one-minute') exp = now + 60;
  if (test === 'expired') { iat = now - 2 * HOUR; exp = now - HOUR; }
  if (test === 'too-long') exp = now + 13 * HOUR;
  if (test === 'wrong-secret') secret = `${secret}-not-the-real-one`;
  if (test === 'other-channel') ch = 'some-other-channel';

  const claims = { sub: memberId, ch, match: match.title, iat, exp };
  const token = jwt.sign(claims, secret, { algorithm: 'HS256' });
  const base = process.env.RWP_PLAYER_BASE!.replace(/\/+$/, '');
  return { url: `${base}/embed/${encodeURIComponent(channelId())}?token=${token}`, claims };
}
