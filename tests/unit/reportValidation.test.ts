import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildDelayReportFromForm,
  validateDelayReportForm,
} from "@/features/reports/schemas/reportValidation";

describe("reportValidation", () => {
  it("accepts a valid manual delay report", () => {
    const result = validateDelayReportForm({
      trainNumber: "12345",
      trainName: "Demo Express",
      station: "Prayagraj Junction",
      delayMinutes: "15",
      reportedAt: "2026-12-19T10:30",
      source: "MANUAL",
      description: "Dense winter fog near outer signal.",
    });

    assert.equal(result.isValid, true);
    assert.equal(result.errorCount, 0);

    const built = buildDelayReportFromForm({
      trainNumber: " 12345 ",
      trainName: "Demo Express",
      station: "Prayagraj Junction",
      delayMinutes: "15",
      reportedAt: "2026-12-19T10:30:00.000Z",
      source: "MANUAL",
      description: "Fog",
    });

    assert.equal(built.trainNumber, "12345");
    assert.equal(built.delayMinutes, 15);
    assert.equal(built.source, "MANUAL");
  });

  it("rejects missing fields, negative delay, and invalid timestamp", () => {
    const result = validateDelayReportForm({
      trainNumber: "",
      trainName: "",
      station: " ",
      delayMinutes: "-10",
      reportedAt: "not-a-date",
      source: "DEMO",
      description: "",
    });

    assert.equal(result.isValid, false);
    assert.ok(result.errors.trainNumber);
    assert.ok(result.errors.station);
    assert.ok(result.errors.delayMinutes);
    assert.ok(result.errors.reportedAt);
  });
});
