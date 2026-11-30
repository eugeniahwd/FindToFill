import { KRL_STATION_LINES } from '@/lib/mock/krlStations';
import { runningTrains, stopsFor } from '@/lib/trains/allTrains';
import { directionSlides } from '@/lib/trains/nextTrains';
import type { ServiceClock } from '@/lib/trains/clock';

const weekday = (minute: number): ServiceClock => ({ minute, dayType: 'weekday', nextDayType: 'weekday' });
const allNames = [...new Set(KRL_STATION_LINES.flatMap((l) => l.stations))];

describe('all-station train data', () => {
  it('has departures for every listed station', () => {
    expect(allNames.filter((name) => stopsFor(name).length === 0)).toEqual([]);
  });

  it('matches times printed in the timetable', () => {
    // KA 2001 Tangerang -> Duri leaves Tangerang 04:27; KA 358 leaves Serang 06:38.
    expect(stopsFor('Tangerang')).toContainEqual(expect.objectContaining({ train: '2001', minute: 267 }));
    expect(stopsFor('Serang')).toContainEqual(expect.objectContaining({ train: '358', minute: 398 }));
  });

  it('gives next-train slides outside the pilot stations', () => {
    expect(directionSlides('Serpong', weekday(600)).map((s) => s.direction)).toEqual([
      'Rangkasbitung',
      'Tanah Abang',
    ]);
  });

  it('places trains of every line on the map during the day', () => {
    // Merak runs only a few trains, so sample the whole day.
    const colors = new Set<string>();
    for (let minute = 300; minute < 1380; minute += 5) {
      runningTrains('Bogor', weekday(minute)).forEach((t) => colors.add(t.color));
    }
    expect(colors.size).toBe(6);
  });

  it('labels only the trains heading to the selected station', () => {
    const trains = runningTrains('Serpong', weekday(480));
    expect(trains.length).toBeGreaterThan(20);
    for (const t of trains) expect(t.label !== '').toBe(t.detail.station === 'Serpong');
  });
});
