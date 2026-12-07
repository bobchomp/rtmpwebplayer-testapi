'use client';

import { useEffect, useState } from 'react';

// Time left on the token, ticking down, so you can watch a short token run out.
export default function Countdown({ exp }: { exp: number }) {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, []);
  const left = exp - now;
  if (left <= 0) return <span className="countdown ended">Expired</span>;
  const h = Math.floor(left / 3600);
  const m = Math.floor((left % 3600) / 60);
  const s = left % 60;
  const two = (n: number) => String(n).padStart(2, '0');
  return <span className="countdown">{h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`} left</span>;
}
