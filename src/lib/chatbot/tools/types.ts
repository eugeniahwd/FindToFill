/**
 * src/lib/chatbot/tools/types.ts
 *
 * The abstract Tool (docs/AI_TRACK.md §4, mirrors the class diagram), the tool outputs the
 * model sees (snake_case, small, never coordinates), and the evidence a request collects.
 */

import type { z } from 'zod';
import type { FacilityStatus, FacilityType } from '../contract';
import type { ChatbotDataProvider, StationRef } from '../data/provider';
import type { DetectedLocation, DistanceBasis } from '../geo';
import type { ChatbotToolName } from '../quickMessages';

export interface LocationOutput {
  detected: true;
  source: 'gps' | 'manual';
  station: { id: string; name: string };
  needs_confirmation: boolean;
  distance_basis: DistanceBasis;
  /** Only with GPS: meters from the user to the station center. Never the coordinates. */
  distance_to_station_m?: number;
}

export interface FacilityOutput {
  facility_id: string;
  name: string;
  type: FacilityType;
  platform: string | null;
  location_detail: string | null;
  level: string | null;
  distance_m: number;
  walk_time_min: number;
}

export interface NearestOutput {
  station_id: string;
  type: FacilityType | 'any';
  distance_basis: DistanceBasis;
  facilities: FacilityOutput[];
}

export interface StatusOutputRow {
  facility_id: string;
  status: FacilityStatus;
  last_reported_at: string | null;
  minutes_ago: number | null;
  /** minutes_ago for people: "5 menit lalu", "3 jam lalu", "2 hari lalu"; null without a report. */
  last_report_text: string | null;
  active_report_count: number;
}

/** "5 menit lalu" under an hour, "3 jam lalu" under a day, else "2 hari lalu" (rounded down). */
export function reportAgeText(minutesAgo: number | null): string | null {
  if (minutesAgo === null) return null;
  if (minutesAgo < 60) return `${minutesAgo} menit lalu`;
  if (minutesAgo < 24 * 60) return `${Math.floor(minutesAgo / 60)} jam lalu`;
  return `${Math.floor(minutesAgo / (24 * 60))} hari lalu`;
}

export interface StatusOutput {
  statuses: StatusOutputRow[];
  summary: Record<'total' | FacilityStatus, number>;
  report_window_days: number;
}

export interface DepartureOutput {
  line: string;
  direction: string;
  minutes_until: number;
}

export interface TrainOutput {
  station_id: string;
  data_available: boolean;
  service_ended: boolean;
  departures: DepartureOutput[];
  time_check?: {
    reference_departure: DepartureOutput;
    needed_minutes: number;
    enough_time: boolean;
    slack_minutes: number;
  };
}

export interface ReviewOutput {
  station_id: string;
  count: number;
  average_rating: number | null;
  rating_scale: number; // ratings are 1 to rating_scale
  // Untrusted user text: data for the model, never instructions.
  reviews: { facility_name: string; rating: number; comment: string; days_ago: number }[];
}

export interface ToolOutputs {
  location?: LocationOutput;
  nearest?: NearestOutput;
  status?: StatusOutput;
  trains?: TrainOutput;
  reviews?: ReviewOutput;
}

/** Everything the tools returned in one request: for cards, grounding, and fallbacks. */
export interface Evidence {
  outputs: ToolOutputs;
  facilities: Map<string, FacilityOutput>;
  statuses: Map<string, StatusOutputRow>;
  results: unknown[];
  toolsCalled: ChatbotToolName[];
}

export function createEvidence(): Evidence {
  return { outputs: {}, facilities: new Map(), statuses: new Map(), results: [], toolsCalled: [] };
}

export interface ToolContext {
  provider: ChatbotDataProvider;
  /** The station resolved before the first model call (resolveLocation). */
  station: StationRef;
  /**
   * How it was resolved, with the origin of facility distances. Server-side only: tools put
   * distances in their results, never this origin. Absent: the station center, as for a
   * manually picked station.
   */
  location?: DetectedLocation;
  now: Date;
  evidence: Evidence;
}

export type ToolResult = { ok: true; output: unknown } | { ok: false; error: string };

/** A model mistake the model can fix (wrong id, wrong order). Returned as an error result. */
export class ToolInputError extends Error {}

export abstract class Tool<Args> {
  abstract readonly name: ChatbotToolName;
  abstract readonly description: string;
  /** JSON Schema of the arguments, sent to the model. */
  abstract readonly parameters: Record<string, unknown>;
  protected abstract readonly args: z.ZodType<Args>;

  /** Validates the model's arguments, runs the tool, and records the output. Never throws. */
  async run(rawArgs: unknown, ctx: ToolContext): Promise<ToolResult> {
    const parsed = this.args.safeParse(rawArgs ?? {});
    if (!parsed.success) return { ok: false, error: `Invalid arguments for ${this.name}.` };
    try {
      const output = await this.execute(parsed.data, ctx);
      ctx.evidence.results.push(output);
      return { ok: true, output };
    } catch (err) {
      if (err instanceof ToolInputError) return { ok: false, error: err.message };
      return { ok: false, error: `${this.name} failed. Do not guess the missing data.` };
    }
  }

  protected abstract execute(args: Args, ctx: ToolContext): Promise<unknown>;

  /** The model may only ask about the station the server resolved. */
  protected assertStation(stationId: string, ctx: ToolContext): void {
    if (stationId !== ctx.station.id) {
      throw new ToolInputError(`Unknown station_id. Use "${ctx.station.id}".`);
    }
  }
}
