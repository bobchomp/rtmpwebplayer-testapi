// Kick-off times are typed in UK time and stored in UTC.

const LONDON = 'Europe/London';

// "2026-12-05T15:00" (as typed, UK time) -> "2026-12-05T15:00:00.000Z" form.
export function londonToIso(local: string): string {
  const asUtc = new Date(`${local}:00Z`);
  if (Number.isNaN(asUtc.getTime())) throw new Error('Pick a kick-off date and time.');
  // How far London is ahead of UTC at that moment (0 or 1 hour).
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: LONDON, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(asUtc);
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  const londonAsUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
  return new Date(asUtc.getTime() - (londonAsUtc - asUtc.getTime())).toISOString();
}

export function formatKickoff(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    timeZone: LONDON, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

// "in 2 hours", "started 20 min ago", for the match cards.
export function kickoffFromNow(iso: string, now = Date.now()): { text: string; state: 'upcoming' | 'soon' | 'on' | 'past' } {
  const mins = Math.round((Date.parse(iso) - now) / 60000);
  const span = (m: number) => {
    const a = Math.abs(m);
    if (a < 60) return `${a} min`;
    const h = Math.round(a / 60);
    if (h < 48) return `${h} hour${h === 1 ? '' : 's'}`;
    const d = Math.round(h / 24);
    return `${d} days`;
  };
  if (mins > 120) return { text: `in ${span(mins)}`, state: 'upcoming' };
  if (mins > 0) return { text: `in ${span(mins)}`, state: 'soon' };
  if (mins > -180) return { text: mins === 0 ? 'kicking off now' : `started ${span(mins)} ago`, state: 'on' };
  return { text: `${span(mins)} ago`, state: 'past' };
}
