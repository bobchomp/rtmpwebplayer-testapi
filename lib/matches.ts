// The club's fixtures. A real club site keeps these in its own database;
// this test site keeps them in a cookie, per browser. The RTMP Web Player
// never sees this list: each token just carries the match's name.
import 'server-only';
import { cookies } from 'next/headers';

export type Match = { id: string; title: string; kickoffAt: string };

const COOKIE = 'testapi-matches';

export async function listMatches(): Promise<Match[]> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list)
      ? list.filter((m) => m && typeof m.id === 'string' && typeof m.title === 'string' && typeof m.kickoffAt === 'string')
      : [];
  } catch {
    return [];
  }
}

export async function getMatch(id: string): Promise<Match | null> {
  return (await listMatches()).find((m) => m.id === id) || null;
}

export async function saveMatches(list: Match[]) {
  const sorted = [...list].sort((a, b) => a.kickoffAt.localeCompare(b.kickoffAt));
  (await cookies()).set(COOKIE, JSON.stringify(sorted.slice(-30)), { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 90 });
}
