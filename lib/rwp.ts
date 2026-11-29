// Calls the RTMP Web Player API from the server, with the key from
// .env.local. Never import this into a client component: the key must not
// reach a browser.
import 'server-only';

export type Channel = { id: string; name: string; isLive: boolean };
export type Match = { id: string; channelId: string; title: string; kickoffAt: string };
export type Pass = { matchId: string; viewerId: string; playerUrl: string; validFrom: string };

export class RwpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function configured() {
  return Boolean(process.env.RWP_API_BASE && process.env.RWP_API_KEY);
}

export async function rwp<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  if (!configured()) throw new RwpError(0, 'Set RWP_API_BASE and RWP_API_KEY in .env.local first.');
  const res = await fetch(process.env.RWP_API_BASE!.replace(/\/$/, '') + path, {
    ...init,
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${process.env.RWP_API_KEY}`,
      'Content-Type': 'application/json',
      ...init.headers,
    },
  });
  if (res.status === 204) return null as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new RwpError(res.status, body.error || `The API answered ${res.status}`);
  return body as T;
}
