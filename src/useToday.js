import { useEffect, useState } from 'react';
import { TODAY, keyOf, refreshToday } from './data';

const CHECK_MS = 30_000;

/**
 * Keeps the app on the real calendar date. Returns today's Date and re-renders the app when the day
 * changes — at midnight while open, or after the device wakes / the tab regains focus. A short interval
 * covers laptop sleep, where timers can be paused without any focus event.
 */
export default function useToday() {
  const [today, setToday] = useState(TODAY);
  useEffect(() => {
    const sync = () => {
      refreshToday();
      setToday(prev => (keyOf(prev) === keyOf(TODAY) ? prev : TODAY));
    };
    const onVisible = () => { if (document.visibilityState === 'visible') sync(); };
    sync(); // page may have been restored from cache with a stale module state
    const interval = setInterval(sync, CHECK_MS);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', sync);
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('focus', sync); };
  }, []);
  return today;
}
