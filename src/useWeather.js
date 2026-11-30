import { useEffect, useState } from 'react';
import { setLiveWeather } from './data';

const REFRESH_MS = 60 * 1000;

/**
 * Loads live weather from /api/weather into data.js (so environment(date) returns real values), refreshes it
 * every minute and when the tab regains focus. Upstream publication/hour caches live on the server.
 * Region changes abort the previous request.
 * A failed refresh keeps this region's last response; initial failures display unavailable data.
 */
export default function useWeather(locationId) {
  const [state, setState] = useState({ status: 'loading', updatedAt: null, airAvailable: false, hourly: [] });
  useEffect(() => {
    let alive = true;
    let lastLoad = 0;
    const controller = new AbortController();
    setState({ status: 'loading', updatedAt: null, airAvailable: false, hourly: [] });
    const load = async () => {
      try {
        const res = await fetch('/api/weather?location=' + encodeURIComponent(locationId), { credentials: 'same-origin', signal: controller.signal });
        if (!res.ok) throw new Error('weather-unavailable');
        const data = await res.json();
        if (!alive || data.location?.id !== locationId) return;
        setLiveWeather(data); lastLoad = Date.now();
        if (alive) setState({ status: 'live', updatedAt: data.updatedAt, airAvailable: Boolean(data.airAvailable), source: data.source,
          sources: data.sources, stale: Boolean(data.stale), airStale: Boolean(data.airStale), location: data.location,
          forecastIssuedAt: data.forecastIssuedAt, airStatus: data.airStatus, hourly: Array.isArray(data.hourly) ? data.hourly : [] });
      } catch {
        if (alive) setState(prev => (prev.status === 'live' ? { ...prev, stale: true } : { status: 'unavailable', updatedAt: null, airAvailable: false, hourly: [] }));
      }
    };
    const onVisible = () => { if (document.visibilityState === 'visible' && Date.now() - lastLoad > 10 * 60 * 1000) load(); };
    load();
    const interval = setInterval(load, REFRESH_MS);
    document.addEventListener('visibilitychange', onVisible);
    return () => { alive = false; controller.abort(); clearInterval(interval); document.removeEventListener('visibilitychange', onVisible); };
  }, [locationId]);
  return state;
}
