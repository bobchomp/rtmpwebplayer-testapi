'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { rwp, RwpError } from '@/lib/rwp';
import { getMember, saveMember } from '@/lib/member';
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

// ---- Matches (as the club would set them up) ----

export async function createMatch(form: FormData) {
  try {
    await rwp('/matches', {
      method: 'POST',
      body: JSON.stringify({
        id: String(form.get('id') || '').trim(),
        channelId: String(form.get('channelId') || ''),
        title: String(form.get('title') || '').trim(),
        kickoffAt: londonToIso(String(form.get('kickoff') || '')),
      }),
    });
  } catch (err) {
    back('/', err);
  }
  back('/');
}

export async function deleteMatch(matchId: string) {
  try {
    await rwp(`/matches/${encodeURIComponent(matchId)}`, { method: 'DELETE' });
  } catch (err) {
    if (!(err instanceof RwpError && err.status === 404)) back('/', err);
  }
  back('/');
}

// ---- Stop watching on other devices ----

export async function stopOtherDevices(matchId: string) {
  const m = await getMember();
  if (!m) back('/');
  let stopped = 0;
  try {
    const res = await rwp<{ stopped: number }>(`/viewers/${encodeURIComponent(m.id)}/stop`, {
      method: 'POST',
      body: JSON.stringify({ matchId }),
    });
    stopped = res.stopped;
  } catch (err) {
    back(`/matches/${encodeURIComponent(matchId)}`, err);
  }
  back(`/matches/${encodeURIComponent(matchId)}?stopped=${stopped}`);
}
