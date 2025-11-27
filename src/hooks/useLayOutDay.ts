import { useEffect, useState } from 'react';
import type { RawEvent } from '../components/layout';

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