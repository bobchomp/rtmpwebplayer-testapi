// Kick-off times are typed in UK time and sent to the API in UTC.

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
