import type { LiveRunningStatus } from "@/types/journey";
import type {
  NormalizedLiveStatus,
  NormalizedLiveStop,
  NormalizedPnr,
  NormalizedScheduleStop,
  NormalizedTrainSchedule,
  ProviderError,
  ProviderResult,
  RailwayDataProvider,
  RouteTrainOption,
  ScheduleOptions,
  StationSearchResult,
  TrainSearchResult,
} from "@/types/railway";

const DEFAULT_LOKO_BASE_URL = "https://lokox.devh.in";
const PNR_PATTERN = /^\d{10}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asOptionalNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function normalizeRunningStatus(raw: unknown): LiveRunningStatus {
  const value = asString(raw).toLowerCase();
  if (value === "running") {
    return "RUNNING";
  }
  if (value === "not_started" || value === "yet_to_start") {
    return "NOT_STARTED";
  }
  if (value === "end" || value === "completed" || value === "arrived") {
    return "COMPLETED";
  }
  if (value === "cancelled" || value === "canceled") {
    return "CANCELLED";
  }
  return "UNKNOWN";
}

function extractArrayEnvelope(payload: unknown): unknown[] {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (isRecord(payload) && Array.isArray(payload.value)) {
    return payload.value;
  }
  return [];
}

function pickStringField(
  source: Record<string, unknown>,
  keys: readonly string[]
): string {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
    if (typeof value === "number" && Number.isFinite(value)) {
      return String(value);
    }
  }
  return "";
}

export function isValidPnr(pnr: string): boolean {
  return PNR_PATTERN.test(pnr.trim());
}

export function maskPnr(pnr: string): string {
  const trimmed = pnr.trim();
  if (trimmed.length < 4) {
    return "••••••••••";
  }
  return `••••••${trimmed.slice(-4)}`;
}

function mapHttpError(status: number, contextLabel: string): ProviderError {
  if (status === 429) {
    return {
      code: "RATE_LIMITED",
      message:
        "The railway data provider is temporarily rate-limiting requests. Wait a moment and try again manually.",
    };
  }
  if (status === 404) {
    return {
      code: "NOT_FOUND",
      message: `${contextLabel} could not be found.`,
    };
  }
  if (status >= 500) {
    return {
      code: "UNAVAILABLE",
      message:
        "The third-party railway provider is temporarily unavailable. You can continue using manual journey entry or the delay simulator.",
    };
  }
  return {
    code: "INVALID_RESPONSE",
    message: `Unable to load ${contextLabel.toLowerCase()} (HTTP ${status}).`,
  };
}

export function normalizeTrainSearchPayload(
  payload: unknown
): TrainSearchResult[] {
  const rows = extractArrayEnvelope(payload);
  const results: TrainSearchResult[] = [];

  for (const row of rows) {
    if (!isRecord(row)) {
      continue;
    }

    if (typeof row.number === "string" && typeof row.name === "string") {
      results.push({
        trainNumber: row.number.trim(),
        trainName: row.name.trim(),
      });
      continue;
    }

    if (
      typeof row.train_number === "string" &&
      typeof row.train_name === "string"
    ) {
      results.push({
        trainNumber: row.train_number.trim(),
        trainName: row.train_name.trim(),
      });
      continue;
    }

    const entries = Object.entries(row);
    if (entries.length === 1 && typeof entries[0][1] === "string") {
      results.push({
        trainNumber: entries[0][0].trim(),
        trainName: entries[0][1].trim(),
      });
    }
  }

  return results;
}

export function normalizeStationSearchPayload(
  payload: unknown
): StationSearchResult[] {
  const rows = extractArrayEnvelope(payload);
  const results: StationSearchResult[] = [];

  for (const row of rows) {
    if (!isRecord(row)) {
      continue;
    }
    const code = asString(row.code);
    const name = asString(row.name);
    if (code && name) {
      results.push({ code, name });
    }
  }

  return results;
}

export function normalizeSchedulePayload(
  payload: unknown,
  requestedTrainNumber: string
): NormalizedTrainSchedule | null {
  if (!isRecord(payload) || !Array.isArray(payload.stations)) {
    return null;
  }

  const stops: NormalizedScheduleStop[] = [];
  for (const item of payload.stations) {
    if (!isRecord(item)) {
      continue;
    }
    const code = asString(item.code);
    const name = asString(item.name);
    if (!code || !name) {
      continue;
    }
    stops.push({
      code,
      name,
      arrivalTime: asString(item.arr_time),
      departureTime: asString(item.dep_time),
      haltMinutes: asNumber(item.halt_min, 0),
      distanceKm: asNumber(item.distance_km, 0),
      day: Math.max(1, asNumber(item.day, 1)),
      platform: asString(item.platform),
    });
  }

  if (stops.length === 0) {
    return null;
  }

  return {
    trainNumber: asString(payload.train_number, requestedTrainNumber),
    trainName: asString(payload.train_name, `Train ${requestedTrainNumber}`),
    fromStationCode: asString(payload.from_stn, stops[0].code),
    toStationCode: asString(payload.to_stn, stops[stops.length - 1].code),
    runningDays: asString(payload.running_days),
    stops,
    source: "THIRD_PARTY_LIVE",
  };
}

export function normalizeLiveStatusPayload(
  payload: unknown,
  trainNumber: string,
  date: string
): NormalizedLiveStatus | null {
  if (!isRecord(payload)) {
    return null;
  }

  const scheduleRows = Array.isArray(payload.days_schedule)
    ? payload.days_schedule
    : [];

  const stops: NormalizedLiveStop[] = [];
  for (const item of scheduleRows) {
    if (!isRecord(item)) {
      continue;
    }
    if (item.stops === false) {
      continue;
    }
    const stationCode = asString(item.station_code);
    if (!stationCode) {
      continue;
    }
    stops.push({
      stationCode,
      scheduledArrivalTime: asString(item.sch_arrival_time),
      scheduledDepartureTime: asString(item.sch_departure_time),
      actualArrivalTime: asString(item.actual_arrival_time),
      actualDepartureTime: asString(item.actual_departure_time),
      delayInArrivalMinutes: asNumber(item.delay_in_arrival, 0),
      delayInDepartureMinutes: asNumber(item.delay_in_departure, 0),
      departed: item.departed === true,
      platform: asString(item.platform),
      distanceKm: asOptionalNumber(item.distance),
      isEstimated: asString(item.source).toLowerCase() === "eta",
      updatedAt: asString(item.updated_at) || undefined,
    });
  }

  const nextStopRecord = isRecord(payload.pitstop_next_to_curstn)
    ? payload.pitstop_next_to_curstn
    : null;

  const currentStationCode = asString(payload.curStn) || null;
  const lastUpdatedIso = asString(payload.lastUpdateIsoDate) || null;
  const lastUpdatedLabel =
    asString(payload.lastUpdated) || lastUpdatedIso || "Unknown";

  const hasAnySignal =
    stops.length > 0 ||
    currentStationCode !== null ||
    typeof payload.running_status === "string" ||
    typeof payload.delay === "number";

  if (!hasAnySignal) {
    return null;
  }

  return {
    trainNumber,
    trainName: asString(payload.train_name, `Train ${trainNumber}`),
    startDate: asString(payload.start_date, date),
    runningStatus: normalizeRunningStatus(
      payload.running_status ?? payload["running status"]
    ),
    currentStationCode,
    currentStationName: null,
    delayMinutes: Math.max(0, asNumber(payload.delay, 0)),
    departed: payload.departed === true,
    departedCurrentStation: payload.departedCurStn === true,
    sourceStationCode: asString(payload.source_station),
    destinationStationCode: asString(payload.destination_station),
    nextStopStationCode: nextStopRecord
      ? asString(nextStopRecord.station_code) || null
      : null,
    lastUpdatedLabel,
    lastUpdatedIso,
    providerLabel: asString(payload.fallback_source, "loko"),
    stops,
    source: "THIRD_PARTY_LIVE",
  };
}

export function normalizePnrPayload(payload: unknown): NormalizedPnr | null {
  if (!isRecord(payload)) {
    return null;
  }

  const root = isRecord(payload.data) ? payload.data : payload;
  const trainNumber = pickStringField(root, [
    "train_number",
    "trainNumber",
    "train_no",
    "trainNo",
  ]);
  const boardingStationCode = pickStringField(root, [
    "boarding_station",
    "boardingStation",
    "boarding_point",
    "from_stn",
    "from_station",
    "from",
    "source_station",
  ]);
  const destinationStationCode = pickStringField(root, [
    "destination_station",
    "destinationStation",
    "reservation_upto",
    "to_stn",
    "to_station",
    "to",
  ]);

  if (!trainNumber || !boardingStationCode || !destinationStationCode) {
    return null;
  }

  const trainName =
    pickStringField(root, ["train_name", "trainName"]) ||
    `Train ${trainNumber}`;
  const journeyDate = pickStringField(root, [
    "journey_date",
    "journeyDate",
    "date_of_journey",
    "doj",
    "date",
  ]);

  const boardingStationName =
    pickStringField(root, [
      "boarding_station_name",
      "boardingStationName",
      "from_station_name",
    ]) || boardingStationCode;

  const destinationStationName =
    pickStringField(root, [
      "destination_station_name",
      "destinationStationName",
      "to_station_name",
    ]) || destinationStationCode;

  const chartStatus =
    pickStringField(root, ["chart_status", "chartStatus"]) ||
    (root.chart_prepared === true
      ? "Chart Prepared"
      : root.chart_prepared === false
        ? "Chart Not Prepared"
        : "");

  const scheduledDepartureTime =
    pickStringField(root, ["departure_time", "departureTime", "sch_dep"]) ||
    undefined;
  const scheduledArrivalTime =
    pickStringField(root, ["arrival_time", "arrivalTime", "sch_arr"]) ||
    undefined;

  const passengerCount = Array.isArray(root.passengers)
    ? root.passengers.length
    : Array.isArray(root.passenger_list)
      ? root.passenger_list.length
      : null;

  return {
    trainNumber,
    trainName,
    journeyDate,
    boardingStationCode,
    boardingStationName,
    destinationStationCode,
    destinationStationName,
    scheduledDepartureTime,
    scheduledArrivalTime,
    chartStatus: chartStatus || undefined,
    bookingStatusSummary:
      passengerCount !== null
        ? `${passengerCount} booked ${passengerCount === 1 ? "seat" : "seats"} (personal details omitted for privacy)`
        : undefined,
    source: "THIRD_PARTY_LIVE",
  };
}

export function normalizeRouteSearchPayload(
  payload: unknown
): RouteTrainOption[] {
  if (!isRecord(payload) || !Array.isArray(payload.trains)) {
    return [];
  }

  const results: RouteTrainOption[] = [];
  for (const item of payload.trains) {
    if (!isRecord(item)) {
      continue;
    }

    const trainNumber = asString(item.number);
    const trainName = asString(item.name);
    const departureTime = asString(item.dep_time);
    const arrivalTime = asString(item.arr_time);
    if (!trainNumber || !trainName || !departureTime || !arrivalTime) {
      continue;
    }

    const fromStop = isRecord(item.from_stop) ? item.from_stop : null;
    const toStop = isRecord(item.to_stop) ? item.to_stop : null;

    const fromDay = fromStop ? Math.max(1, asNumber(fromStop.day_num, 1)) : 1;
    const toDay = toStop ? Math.max(1, asNumber(toStop.day_num, 1)) : 1;
    const daySpan = Math.max(0, toDay - fromDay);

    results.push({
      trainNumber,
      trainName,
      fromStationCode:
        (fromStop ? asString(fromStop.stn_code) : "") ||
        asString(item.from_code),
      fromStationName:
        (fromStop ? asString(fromStop.stn_name) : "") ||
        asString(item.from_name),
      toStationCode:
        (toStop ? asString(toStop.stn_code) : "") || asString(item.to_code),
      toStationName:
        (toStop ? asString(toStop.stn_name) : "") || asString(item.to_name),
      departureTime,
      arrivalTime,
      daySpan,
      durationLabel: asString(item.duration),
      distanceKm: asNumber(item.distance_km, 0),
      runsOnDate: item.runs_today !== false,
      platform: fromStop ? asString(fromStop.platform) : "",
      source: "THIRD_PARTY_LIVE",
    });
  }

  return results;
}

export class LokoRailwayProvider implements RailwayDataProvider {
  private readonly baseUrl: string;

  constructor(
    baseUrl: string = process.env.NEXT_PUBLIC_LOKO_API_BASE_URL ??
      DEFAULT_LOKO_BASE_URL
  ) {
    this.baseUrl = (baseUrl.trim() || DEFAULT_LOKO_BASE_URL).replace(/\/+$/, "");
  }

  private async requestJson(
    path: string,
    init: RequestInit,
    contextLabel: string
  ): Promise<ProviderResult<unknown>> {
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers: {
          "Content-Type": "application/json",
          ...(init.headers ?? {}),
        },
      });

      if (!response.ok) {
        return {
          ok: false,
          error: mapHttpError(response.status, contextLabel),
        };
      }

      const data: unknown = await response.json();
      return { ok: true, data };
    } catch {
      return {
        ok: false,
        error: {
          code: "NETWORK_ERROR",
          message:
            "Unable to reach the railway data provider. Check your network connection or switch to manual entry.",
        },
      };
    }
  }

  async searchTrains(
    query: string
  ): Promise<ProviderResult<TrainSearchResult[]>> {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return {
        ok: false,
        error: {
          code: "INVALID_INPUT",
          message: "Enter at least 2 characters of a train number or name.",
        },
      };
    }

    const res = await this.requestJson(
      `/api/v1/search/train?q=${encodeURIComponent(trimmed)}`,
      { method: "GET" },
      "Train search"
    );
    if (!res.ok) {
      return res;
    }

    return { ok: true, data: normalizeTrainSearchPayload(res.data) };
  }

  async searchStations(
    query: string
  ): Promise<ProviderResult<StationSearchResult[]>> {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return {
        ok: false,
        error: {
          code: "INVALID_INPUT",
          message: "Enter at least 2 characters of a station code or name.",
        },
      };
    }

    const res = await this.requestJson(
      `/api/v1/search/station?q=${encodeURIComponent(trimmed)}`,
      { method: "GET" },
      "Station search"
    );
    if (!res.ok) {
      return res;
    }

    return { ok: true, data: normalizeStationSearchPayload(res.data) };
  }

  async resolveStationNames(
    stationCodes: string[]
  ): Promise<ProviderResult<Record<string, string>>> {
    const unique = [
      ...new Set(stationCodes.map((code) => code.trim()).filter(Boolean)),
    ];
    if (unique.length === 0) {
      return { ok: true, data: {} };
    }

    const res = await this.requestJson(
      "/api/v1/resolve/names",
      {
        method: "POST",
        body: JSON.stringify({ request_stations: unique }),
      },
      "Station names"
    );
    if (!res.ok) {
      return res;
    }

    if (!isRecord(res.data) || !isRecord(res.data.stations)) {
      return { ok: true, data: {} };
    }

    const resolved: Record<string, string> = {};
    for (const [code, name] of Object.entries(res.data.stations)) {
      if (typeof name === "string" && name.trim().length > 0) {
        resolved[code] = name.trim();
      }
    }
    return { ok: true, data: resolved };
  }

  async getPnrDetails(pnr: string): Promise<ProviderResult<NormalizedPnr>> {
    const trimmed = pnr.trim();
    if (!isValidPnr(trimmed)) {
      return {
        ok: false,
        error: {
          code: "INVALID_INPUT",
          message: "PNR must be exactly 10 digits.",
        },
      };
    }

    const res = await this.requestJson(
      "/api/v1/pnr-details",
      {
        method: "POST",
        body: JSON.stringify({ pnr: trimmed }),
      },
      "PNR details"
    );
    if (!res.ok) {
      return res;
    }

    const normalized = normalizePnrPayload(res.data);
    if (!normalized) {
      return {
        ok: false,
        error: {
          code: "INVALID_RESPONSE",
          message:
            "The provider returned incomplete PNR details. Use general ticket search or manual entry instead.",
        },
      };
    }

    return { ok: true, data: normalized };
  }

  async getTrainSchedule(
    trainNumber: string,
    options?: ScheduleOptions
  ): Promise<ProviderResult<NormalizedTrainSchedule>> {
    const trimmed = trainNumber.trim();
    if (trimmed.length === 0) {
      return {
        ok: false,
        error: {
          code: "INVALID_INPUT",
          message: "Train number is required to load a schedule.",
        },
      };
    }

    const body: Record<string, string> = { train: trimmed };
    if (options?.stopFrom) {
      body.stop_from = options.stopFrom.trim();
    }
    if (options?.stopTo) {
      body.stop_to = options.stopTo.trim();
    }

    const res = await this.requestJson(
      "/api/v1/train/schedule",
      {
        method: "POST",
        body: JSON.stringify(body),
      },
      "Train schedule"
    );
    if (!res.ok) {
      return res;
    }

    const normalized = normalizeSchedulePayload(res.data, trimmed);
    if (!normalized) {
      return {
        ok: false,
        error: {
          code: "NOT_FOUND",
          message: `No schedule stops found for train ${trimmed}.`,
        },
      };
    }

    return { ok: true, data: normalized };
  }

  async getLiveTrainStatus(
    trainNumber: string,
    date: string
  ): Promise<ProviderResult<NormalizedLiveStatus>> {
    const trimmedTrain = trainNumber.trim();
    const trimmedDate = date.trim();

    if (trimmedTrain.length === 0) {
      return {
        ok: false,
        error: {
          code: "INVALID_INPUT",
          message: "Train number is required for live status.",
        },
      };
    }

    if (!DATE_PATTERN.test(trimmedDate)) {
      return {
        ok: false,
        error: {
          code: "INVALID_INPUT",
          message: "Journey date must use YYYY-MM-DD format.",
        },
      };
    }

    const res = await this.requestJson(
      "/api/v1/train/live/status",
      {
        method: "POST",
        body: JSON.stringify({
          train_number: trimmedTrain,
          date: trimmedDate,
        }),
      },
      "Live train status"
    );
    if (!res.ok) {
      return res;
    }

    const normalized = normalizeLiveStatusPayload(
      res.data,
      trimmedTrain,
      trimmedDate
    );
    if (!normalized) {
      return {
        ok: false,
        error: {
          code: "NOT_FOUND",
          message: `Live status is not available for train ${trimmedTrain} on ${trimmedDate}.`,
        },
      };
    }

    return { ok: true, data: normalized };
  }

  async searchRouteTrains(
    fromCode: string,
    toCode: string,
    date: string
  ): Promise<ProviderResult<RouteTrainOption[]>> {
    const cleanFrom = fromCode.trim().toUpperCase();
    const cleanTo = toCode.trim().toUpperCase();
    const cleanDate = date.trim();

    if (!cleanFrom || !cleanTo) {
      return {
        ok: false,
        error: {
          code: "INVALID_INPUT",
          message:
            "Both connecting station and destination station codes are required to find alternatives.",
        },
      };
    }

    if (!DATE_PATTERN.test(cleanDate)) {
      return {
        ok: false,
        error: {
          code: "INVALID_INPUT",
          message: "Travel date must use YYYY-MM-DD format.",
        },
      };
    }

    const res = await this.requestJson(
      "/api/v1/search/route",
      {
        method: "POST",
        body: JSON.stringify({
          from: cleanFrom,
          to: cleanTo,
          date: cleanDate,
        }),
      },
      "Alternative route search"
    );
    if (!res.ok) {
      return res;
    }

    return { ok: true, data: normalizeRouteSearchPayload(res.data) };
  }
}

export const defaultLokoProvider = new LokoRailwayProvider();
