import type { DelayReport } from "@/types/report";
import type { DataSource } from "@/types/risk";

const STORAGE_KEY = "fog-mode:reports:v1";
const CHANGE_EVENT = "fog-mode:reports-updated";
const EMPTY_REPORTS: DelayReport[] = [];

let cachedRaw: string | null = null;
let cachedParsed: DelayReport[] = EMPTY_REPORTS;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isDataSource(value: unknown): value is DataSource {
  return (
    value === "MANUAL" ||
    value === "DEMO" ||
    value === "THIRD_PARTY_LIVE" ||
    value === "VERIFIED_EXTERNAL"
  );
}

function isValidReport(value: unknown): value is DelayReport {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === "string" &&
    typeof value.trainNumber === "string" &&
    typeof value.station === "string" &&
    typeof value.delayMinutes === "number" &&
    typeof value.reportedAt === "string" &&
    isDataSource(value.source)
  );
}

function readFromStorage(): DelayReport[] {
  if (typeof window === "undefined") {
    return EMPTY_REPORTS;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedParsed;
    }

    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_REPORTS;
      return cachedParsed;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedParsed = EMPTY_REPORTS;
      return cachedParsed;
    }

    cachedParsed = parsed
      .filter(isValidReport)
      .sort((left, right) => right.reportedAt.localeCompare(left.reportedAt));
    return cachedParsed;
  } catch {
    cachedRaw = null;
    cachedParsed = EMPTY_REPORTS;
    return cachedParsed;
  }
}

function writeToStorage(reports: DelayReport[]): void {
  if (typeof window === "undefined") {
    return;
  }

  const sorted = [...reports].sort((left, right) =>
    right.reportedAt.localeCompare(left.reportedAt)
  );
  const serialized = JSON.stringify(sorted);
  window.localStorage.setItem(STORAGE_KEY, serialized);
  cachedRaw = serialized;
  cachedParsed = sorted;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export const localReportStorage = {
  list(): DelayReport[] {
    return readFromStorage();
  },

  listByTrainNumber(trainNumber: string): DelayReport[] {
    const target = trainNumber.trim().toLowerCase();
    return readFromStorage().filter(
      (report) => report.trainNumber.trim().toLowerCase() === target
    );
  },

  save(report: DelayReport): DelayReport {
    const current = readFromStorage();
    writeToStorage([report, ...current.filter((item) => item.id !== report.id)]);
    return report;
  },

  remove(id: string): void {
    const current = readFromStorage();
    writeToStorage(current.filter((item) => item.id !== id));
  },
};

export function subscribeToLocalReports(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      cachedRaw = null;
      onStoreChange();
    }
  };

  window.addEventListener(CHANGE_EVENT, onStoreChange);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
    window.removeEventListener("storage", handleStorage);
  };
}

export function getLocalReportsSnapshot(): DelayReport[] {
  return readFromStorage();
}

export function getLocalReportsServerSnapshot(): DelayReport[] {
  return EMPTY_REPORTS;
}
