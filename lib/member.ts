// A pretend sign-in and pretend purchases, kept in cookies. Just enough to
// act as a club site: anyone can "sign in" as any member ID, and "buying"
// costs nothing. A real site has real accounts and payments here.
import 'server-only';
import { cookies } from 'next/headers';

export type Member = { id: string; season: boolean; matches: string[] };

const COOKIE = 'testapi-member';

export async function getMember(): Promise<Member | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  try {
    const m = JSON.parse(raw);
    return typeof m.id === 'string' ? { id: m.id, season: !!m.season, matches: Array.isArray(m.matches) ? m.matches : [] } : null;
  } catch {
    return null;
  }
}

export async function saveMember(member: Member | null) {
  const jar = await cookies();
  if (!member) jar.delete(COOKIE);
  else jar.set(COOKIE, JSON.stringify(member), { httpOnly: true, sameSite: 'lax', path: '/' });
}

export function canWatch(member: Member | null, matchId: string) {
  return !!member && (member.season || member.matches.includes(matchId));
}
