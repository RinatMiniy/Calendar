// App.tsx
import './App.css';
import { CalendarApp } from './components/Calendar';
import type { RawEvent } from './components/layout';
import { useLayOutDay } from './hooks/useLayOutDay';

const DEFAULT_EVENTS: RawEvent[] = [
  { start: 30, end: 150 },
  { start: 540, end: 600 },
  { start: 560, end: 620 },
  { start: 610, end: 670 }
];

function App() {
  const { events } = useLayOutDay(DEFAULT_EVENTS);

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-200">
      <CalendarApp events={events} />
    </div>
  );
}

export default App;