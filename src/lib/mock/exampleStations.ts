import { KRL_LINES } from '../map/krlLines';
import type { FacilityWithStatus, Station } from '../types';
import coordinates from './krlCoordinates.json';
import { KRL_STATION_LINES } from './krlStations';

/**
 * Example data for KRL stations that are not in the database yet, so they can be browsed.
 * Nothing here is real facility data: the UI labels it and blocks reports, reviews, and favorites.
 */
const PREFIX = 'mock-';
const COORDS = coordinates as unknown as Record<string, [number, number]>;
const LINE_COLORS = new Map(KRL_LINES.map((l) => [l.id, l.color]));
const INTERCHANGE_COLOR = '#011638';

export const isMockId = (id: string): boolean => id.startsWith(PREFIX);

const slug = (name: string) => name.toLowerCase().replace(/\s+/g, '-');

const linesOf = (name: string) => KRL_STATION_LINES.filter((l) => l.stations.includes(name));

export const lineColor = (lineId: string): string => LINE_COLORS.get(lineId as never) ?? INTERCHANGE_COLOR;

/** Marker colour: the line colour, or navy where lines meet. */
export function stationColor(name: string): string {
  const lines = linesOf(name);
  return lines.length === 1 ? lineColor(lines[0].lineId) : INTERCHANGE_COLOR;
}

const EXAMPLE_STATIONS: Station[] = [...new Set(KRL_STATION_LINES.flatMap((l) => l.stations))].map((name) => ({
  id: PREFIX + slug(name),
  name,
  lines: linesOf(name).map((l) => l.line),
  latitude: COORDS[name][0],
  longitude: COORDS[name][1],
  isPilot: false,
  isDemoData: true,
}));

/** Database stations first, then an example station for every name the database lacks. */
export function withExampleStations(real: Station[]): Station[] {
  const names = new Set(real.map((s) => s.name));
  return [...real, ...EXAMPLE_STATIONS.filter((s) => !names.has(s.name))];
}

export const findExampleStation = (id: string): Station | null =>
  EXAMPLE_STATIONS.find((s) => s.id === id) ?? null;

export function exampleFacilities(stationId: string): FacilityWithStatus[] {
  const station = findExampleStation(stationId);
  if (!station) return [];
  const facility = (type: 'water' | 'charging', name: string, offset: number): FacilityWithStatus => ({
    id: `${stationId}-${type}`,
    stationId,
    type,
    name,
    platform: 'Lokasi contoh',
    locationDetail: 'Data contoh, belum disurvei',
    level: 'L1',
    latitude: station.latitude + offset,
    longitude: station.longitude + offset,
    isActive: true,
    isDemoData: true,
    currentStatus: 'unknown',
    lastReportedAt: null,
    lastPhotoUrl: null,
    activeReportCount: 0,
  });
  return [facility('water', 'Dispenser Air (contoh)', 0.0001), facility('charging', 'Isi Daya (contoh)', -0.0001)];
}
