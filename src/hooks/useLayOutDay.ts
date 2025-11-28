import { useEffect, useState } from 'react';
import type { RawEvent } from '../components/layout';

declare global {
  interface Window {
    layOutDay?: (incoming: RawEvent[]) => void;
  }
}

/**
 * Stores the current set of events and exposes a `window.layOutDay` helper so
 * designers can push new samples from the DevTools console without rebuilding.
 */
export function useLayOutDay(initialEvents: RawEvent[]) {
  const [events, setEvents] = useState<RawEvent[]>(initialEvents);

  useEffect(() => {
    const handler = (incoming: RawEvent[]) => {
      setEvents(
        incoming.map((e) => ({
          start: e.start,
          end: e.end
        }))
      );
    };

    window.layOutDay = handler;

    return () => {
      if (window.layOutDay === handler) {
        window.layOutDay = undefined;
      }
    };
  }, []);

  return { events, setEvents };
}
