'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getMember, saveMember } from '@/lib/member';
import { listMatches, saveMatches } from '@/lib/matches';
import { londonToIso } from '@/lib/time';

function back(path: string, error?: unknown): never {
  if (!error) redirect(path);
  const message = error instanceof Error ? error.message : String(error);
  redirect(`${path}${path.includes('?') ? '&' : '?'}error=${encodeURIComponent(message)}`);
}

// ---- Pretend member ----

export async function signIn(form: FormData) {
  const id = String(form.get('memberId') || '').trim();
  if (!/^[A-Za-z0-9_.:@-]{1,100}$/.test(id)) back('/', 'Member ID: letters, numbers, - _ . : or @');
  await saveMember({ id, season: false, matches: [] });
  back('/');
}

export async function signOut() {
  await saveMember(null);
  back('/');
}

export async function buySeason() {
  const m = await getMember();
  if (m) await saveMember({ ...m, season: true });
  revalidatePath('/', 'layout');
}

export async function cancelSeason() {
  const m = await getMember();
  if (m) await saveMember({ ...m, season: false });
  revalidatePath('/', 'layout');
}

export async function buyMatch(matchId: string) {
  const m = await getMember();
  if (m && !m.matches.includes(matchId)) await saveMember({ ...m, matches: [...m.matches, matchId] });
  revalidatePath('/', 'layout');
}

// ---- Fixtures (the club's own list) ----

export async function createMatch(form: FormData) {
  const id = String(form.get('id') || '').trim();
  const title = String(form.get('title') || '').trim();
  let kickoffAt: string;
  try {
    if (!/^[A-Za-z0-9_.:-]{1,100}$/.test(id)) throw new Error('Match ID: letters, numbers, - _ . or :');
    if (!title || title.length > 200) throw new Error('Give the match a title.');
    kickoffAt = londonToIso(String(form.get('kickoff') || ''));
  } catch (err) {
    back('/', err);
  }
  const list = await listMatches();
  if (list.some((m) => m.id === id)) back('/', 'That match ID is already used.');
  await saveMatches([...list, { id, title, kickoffAt }]);
  back('/');
}

export async function deleteMatch(matchId: string) {
  await saveMatches((await listMatches()).filter((m) => m.id !== matchId));
  back('/');
}

// Three matches around now, so there's something to try straight away:
// one already under way, one later today and one tomorrow.
export async function addSampleMatches() {
  const now = Date.now();
  const hour = 60 * 60 * 1000;
  const stamp = new Date(now).toISOString().slice(0, 10).replace(/-/g, '');
  const roundTo15 = (t: number) => new Date(Math.round(t / (15 * 60 * 1000)) * 15 * 60 * 1000).toISOString();
  const samples = [
    { id: `sample-${stamp}-1`, title: 'Club vs Rivals FC', kickoffAt: roundTo15(now - 0.5 * hour) },
    { id: `sample-${stamp}-2`, title: 'Club vs Northfield City', kickoffAt: roundTo15(now + 3 * hour) },
    { id: `sample-${stamp}-3`, title: 'Harbour Town vs Club', kickoffAt: roundTo15(now + 26 * hour) },
  ];
  const list = await listMatches();
  await saveMatches([...list, ...samples.filter((s) => !list.some((m) => m.id === s.id))]);
  back('/');
}
