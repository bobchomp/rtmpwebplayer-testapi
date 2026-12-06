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
