import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { evaluateJourneyConnections } from "@/features/risk-engine/services/connectionRiskEngine";
import {
  applyLiveStatusToLeg,
  buildGeneralTicketJourney,
  buildPnrJourney,
  evaluateDataFreshness,
  validateRouteStopsSelection,
} from "@/features/tracking/services/liveTrackingService";
import {
  LokoRailwayProvider,
  isValidPnr,
  maskPnr,
  normalizeLiveStatusPayload,
  normalizePnrPayload,
  normalizeRouteSearchPayload,
  normalizeSchedulePayload,
  normalizeStationSearchPayload,
  normalizeTrainSearchPayload,
} from "@/infrastructure/adapters/lokoRailwayProvider";

describe("LokoRailwayProvider and liveTrackingService", () => {
  it("normalizes Loko single-key train search and station search payloads", () => {
    const trains = normalizeTrainSearchPayload([
      { "12951": "Mumbai Ctrl - New Delhi Tejas Rajdhani Express" },
      { "12952": "New Delhi - Mumbai Ctrl Tejas Rajdhani Express" },
    ]);
    assert.equal(trains.length, 2);
    assert.equal(trains[0].trainNumber, "12951");
    assert.match(trains[0].trainName, /Tejas Rajdhani/);

    const stations = normalizeStationSearchPayload([
      { code: "NDLS", name: "New Delhi" },
      { code: "BVI", name: "Borivali" },
    ]);
    assert.equal(stations.length, 2);
    assert.equal(stations[0].code, "NDLS");
  });

  it("normalizes schedule payload and validates route station ordering", () => {
    const schedule = normalizeSchedulePayload(
      {
        train_number: "12951",
        train_name: "Mumbai Ctrl - New Delhi Tejas Rajdhani Express",
        from_stn: "MMCT",
        to_stn: "NDLS",
        running_days: "1111111",
        stations: [
          {
            code: "MMCT",
            name: "Mumbai Ctrl",
            arr_time: "",
            dep_time: "17:00",
            halt_min: 0,
            distance_km: 0,
            day: 1,
            platform: "1",
          },
          {
            code: "KOTA",
            name: "Kota Jn",
            arr_time: "03:15",
            dep_time: "03:20",
            halt_min: 5,
            distance_km: 920,
            day: 2,
            platform: "1",
          },
          {
            code: "NDLS",
            name: "New Delhi",
            arr_time: "08:32",
            dep_time: "",
            halt_min: 0,
            distance_km: 1386,
            day: 2,
            platform: "1;3",
          },
        ],
      },
      "12951"
    );

    assert.ok(schedule);
    assert.equal(schedule.stops.length, 3);

    const validSlice = validateRouteStopsSelection(schedule, "MMCT", "KOTA");
    assert.equal(validSlice.ok, true);

    const reversedSlice = validateRouteStopsSelection(schedule, "NDLS", "KOTA");
    assert.equal(reversedSlice.ok, false);

    const missingSlice = validateRouteStopsSelection(schedule, "MMCT", "HWH");
    assert.equal(missingSlice.ok, false);

    if (validSlice.ok) {
      const journey = buildGeneralTicketJourney({
        schedule,
        boardingStop: validSlice.boardingStop,
        destinationStop: validSlice.destinationStop,
        travelDate: "2026-12-19",
      });
      assert.equal(journey.journeySource, "GENERAL_TICKET");
      assert.equal(journey.pnrMasked, undefined);
      assert.equal(journey.legs[0].arrivalDayOffset, 1);
    }
  });

  it("normalizes live status payload, checks freshness, and recalculates risk", () => {
    const live = normalizeLiveStatusPayload(
      {
        curStn: "DRL",
        delay: 38,
        departed: true,
        departedCurStn: true,
        source_station: "MMCT",
        destination_station: "NDLS",
        fallback_source: "railyatri",
        lastUpdateIsoDate: "2026-12-19T22:35:00+05:30",
        lastUpdated: "19 Dec 2026 22:35",
        running_status: "running",
        pitstop_next_to_curstn: { sno: 126, station_code: "RTM" },
        days_schedule: [
          {
            station_code: "MMCT",
            sch_arrival_time: "17:00",
            sch_departure_time: "17:00",
            actual_arrival_time: "17:00",
            actual_departure_time: "17:00",
            delay_in_arrival: 0,
            delay_in_departure: 0,
            departed: true,
            platform: "1",
            source: "actual",
            stops: true,
          },
          {
            station_code: "KOTA",
            sch_arrival_time: "03:15",
            sch_departure_time: "03:20",
            actual_arrival_time: "03:53",
            actual_departure_time: "03:58",
            delay_in_arrival: 38,
            delay_in_departure: 38,
            departed: false,
            platform: "1",
            distance: 918.9,
            source: "eta",
            stops: true,
          },
        ],
      },
      "12951",
      "2026-12-19"
    );

    assert.ok(live);
    assert.equal(live.runningStatus, "RUNNING");
    assert.equal(live.delayMinutes, 38);
    assert.equal(live.currentStationCode, "DRL");
    assert.equal(live.nextStopStationCode, "RTM");
    assert.equal(live.stops.length, 2);
    assert.equal(live.stops[1].isEstimated, true);

    const updatedMs = Date.parse("2026-12-19T22:35:00+05:30");
    assert.equal(
      evaluateDataFreshness("2026-12-19T22:35:00+05:30", updatedMs + 5 * 60000)
        .status,
      "FRESH"
    );
    assert.equal(
      evaluateDataFreshness("2026-12-19T22:35:00+05:30", updatedMs + 90 * 60000)
        .status,
      "STALE"
    );

    const leg1 = applyLiveStatusToLeg(
      {
        id: "leg-1",
        trainNumber: "12951",
        trainName: "Tejas Rajdhani",
        departureStation: "Mumbai Ctrl",
        arrivalStation: "Kota Jn",
        departureStationCode: "MMCT",
        arrivalStationCode: "KOTA",
        departureTime: "17:00",
        arrivalTime: "03:15",
        departureDayOffset: 0,
        arrivalDayOffset: 1,
        estimatedDelayMinutes: 0,
        transferBufferMinutes: 10,
        source: "THIRD_PARTY_LIVE",
      },
      live
    );
    assert.equal(leg1.estimatedDelayMinutes, 38);
    assert.equal(leg1.estimatedArrivalTime, "03:53");

    const risk = evaluateJourneyConnections({
      id: "j-live-1",
      name: "Live Connection",
      startStation: "Mumbai Ctrl",
      destinationStation: "Jaipur",
      travelDate: "2026-12-19",
      createdAt: "2026-12-19T12:00:00.000Z",
      updatedAt: "2026-12-19T12:00:00.000Z",
      legs: [
        leg1,
        {
          id: "leg-2",
          trainNumber: "99999",
          trainName: "Connecting Express",
          departureStation: "Kota Jn",
          arrivalStation: "Jaipur",
          departureTime: "04:00",
          arrivalTime: "08:00",
          departureDayOffset: 1,
          arrivalDayOffset: 1,
          estimatedDelayMinutes: 0,
          transferBufferMinutes: 0,
          source: "MANUAL",
        },
      ],
    });
    assert.equal(risk.ok, true);
    if (risk.ok) {
      assert.equal(risk.data.overallRiskLevel, "CRITICAL");
    }
  });

  it("validates, masks, and strips passenger PII from PNR responses", () => {
    assert.equal(isValidPnr("1234567890"), true);
    assert.equal(isValidPnr("12345"), false);
    assert.equal(isValidPnr("123456789A"), false);
    assert.equal(maskPnr("1234567890"), "••••••7890");

    const normalized = normalizePnrPayload({
      train_number: "12951",
      train_name: "Mumbai Rajdhani",
      journey_date: "2026-12-20",
      boarding_station: "MMCT",
      boarding_station_name: "Mumbai Ctrl",
      destination_station: "NDLS",
      destination_station_name: "New Delhi",
      chart_status: "Chart Not Prepared",
      passengers: [
        { name: "PRIVATE NAME", age: 30, gender: "M", berth: "LB 12" },
      ],
    });

    assert.ok(normalized);
    const serialized = JSON.stringify(normalized);
    assert.equal(serialized.includes("PRIVATE NAME"), false);
    assert.equal(serialized.includes("LB 12"), false);

    const journey = buildPnrJourney({
      pnr: "1234567890",
      normalized,
      schedule: null,
    });
    assert.equal(journey.journeySource, "PNR");
    assert.equal(journey.pnrMasked, "••••••7890");
    assert.equal(JSON.stringify(journey).includes("1234567890"), false);
  });

  it("handles HTTP 429 rate limiting and network errors gracefully", async () => {
    const originalFetch = globalThis.fetch;
    try {
      globalThis.fetch = async () =>
        new Response("Too Many Requests", { status: 429 });

      const provider = new LokoRailwayProvider("https://example.test");
      const rateLimited = await provider.searchTrains("12951");
      assert.equal(rateLimited.ok, false);
      if (!rateLimited.ok) {
        assert.equal(rateLimited.error.code, "RATE_LIMITED");
      }

      globalThis.fetch = async () => {
        throw new Error("Network down");
      };
      const offline = await provider.getLiveTrainStatus("12951", "2026-12-19");
      assert.equal(offline.ok, false);
      if (!offline.ok) {
        assert.equal(offline.error.code, "NETWORK_ERROR");
      }
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("normalizes live Loko /api/v1/search/route alternative trains", () => {
    const options = normalizeRouteSearchPayload({
      count: 1,
      date: "2026-12-20",
      from: "PRYJ",
      to: "NDLS",
      trains: [
        {
          number: "12423",
          name: "Dibrugarh - New Delhi Rajdhani Express",
          dep_time: "02:52",
          arr_time: "10:30",
          duration: "7h 38m",
          distance_km: 634,
          runs_today: true,
          from_stop: {
            stn_code: "PRYJ",
            stn_name: "Prayagraj Junction",
            day_num: 3,
            platform: "1",
          },
          to_stop: {
            stn_code: "NDLS",
            stn_name: "New Delhi",
            day_num: 3,
            platform: "16",
          },
        },
      ],
    });

    assert.equal(options.length, 1);
    assert.equal(options[0].trainNumber, "12423");
    assert.equal(options[0].fromStationCode, "PRYJ");
    assert.equal(options[0].toStationCode, "NDLS");
    assert.equal(options[0].daySpan, 0);
    assert.equal(options[0].platform, "1");
    assert.equal(options[0].source, "THIRD_PARTY_LIVE");
  });
});
