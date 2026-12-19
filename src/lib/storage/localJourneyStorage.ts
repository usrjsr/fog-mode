import type { Journey } from "@/types/journey";
import type { JourneyStorageAdapter } from "@/types/storage";

export const DEMO_JOURNEYS: readonly Journey[] = [
  {
    id: "demo-patna-delhi",
    name: "Patna to Delhi via Prayagraj",
    startStation: "Patna Junction",
    destinationStation: "New Delhi",
    travelDate: "2026-12-24",
    createdAt: "2026-12-19T08:00:00.000Z",
    updatedAt: "2026-12-19T09:15:00.000Z",
    legs: [
      {
        id: "demo-pd-1",
        trainNumber: "12345",
        trainName: "Demo Express",
        departureStation: "Patna Junction",
        arrivalStation: "Prayagraj Junction",
        departureTime: "04:10",
        arrivalTime: "10:30",
        departureDayOffset: 0,
        arrivalDayOffset: 0,
        estimatedDelayMinutes: 15,
        transferBufferMinutes: 10,
        source: "DEMO",
      },
      {
        id: "demo-pd-2",
        trainNumber: "54321",
        trainName: "Demo Express",
        departureStation: "Prayagraj Junction",
        arrivalStation: "New Delhi",
        departureTime: "11:00",
        arrivalTime: "18:45",
        departureDayOffset: 0,
        arrivalDayOffset: 0,
        estimatedDelayMinutes: 0,
        transferBufferMinutes: 0,
        source: "DEMO",
      },
    ],
  },
  {
    id: "demo-lucknow-mumbai",
    name: "Lucknow to Mumbai Overnight",
    startStation: "Lucknow NR",
    destinationStation: "Mumbai CSMT",
    travelDate: "2026-12-27",
    createdAt: "2026-12-19T08:10:00.000Z",
    updatedAt: "2026-12-19T09:30:00.000Z",
    legs: [
      {
        id: "demo-lm-1",
        trainNumber: "22101",
        trainName: "Winter Link Demo",
        departureStation: "Lucknow NR",
        arrivalStation: "Kanpur Central",
        departureTime: "22:15",
        arrivalTime: "23:40",
        departureDayOffset: 0,
        arrivalDayOffset: 0,
        estimatedDelayMinutes: 10,
        transferBufferMinutes: 15,
        source: "DEMO",
      },
      {
        id: "demo-lm-2",
        trainNumber: "22102",
        trainName: "Coastal Overnight Demo",
        departureStation: "Kanpur Central",
        arrivalStation: "Mumbai CSMT",
        departureTime: "00:35",
        arrivalTime: "21:10",
        departureDayOffset: 1,
        arrivalDayOffset: 1,
        estimatedDelayMinutes: 0,
        transferBufferMinutes: 0,
        source: "DEMO",
      },
    ],
  },
  {
    id: "demo-jaipur-kolkata",
    name: "Jaipur to Kolkata Fog Risk",
    startStation: "Jaipur Junction",
    destinationStation: "Howrah Junction",
    travelDate: "2026-12-29",
    createdAt: "2026-12-19T08:20:00.000Z",
    updatedAt: "2026-12-19T09:45:00.000Z",
    legs: [
      {
        id: "demo-jk-1",
        trainNumber: "19801",
        trainName: "Northern Fog Demo",
        departureStation: "Jaipur Junction",
        arrivalStation: "Agra Fort",
        departureTime: "06:00",
        arrivalTime: "10:15",
        departureDayOffset: 0,
        arrivalDayOffset: 0,
        estimatedDelayMinutes: 35,
        transferBufferMinutes: 12,
        source: "DEMO",
      },
      {
        id: "demo-jk-2",
        trainNumber: "19802",
        trainName: "Eastern Corridor Demo",
        departureStation: "Agra Fort",
        arrivalStation: "Howrah Junction",
        departureTime: "10:55",
        arrivalTime: "05:30",
        departureDayOffset: 0,
        arrivalDayOffset: 1,
        estimatedDelayMinutes: 0,
        transferBufferMinutes: 0,
        source: "DEMO",
      },
    ],
  },
] as const;

const STORAGE_KEY = "fog-mode:journeys:v1";
const CHANGE_EVENT = "fog-mode:journeys-updated";
const EMPTY_JOURNEYS: Journey[] = [];

let cachedRaw: string | null = null;
let cachedParsed: Journey[] = EMPTY_JOURNEYS;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isValidStoredJourney(value: unknown): value is Journey {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.startStation === "string" &&
    typeof value.destinationStation === "string" &&
    typeof value.travelDate === "string" &&
    typeof value.createdAt === "string" &&
    typeof value.updatedAt === "string" &&
    Array.isArray(value.legs)
  );
}

function readFromStorage(): Journey[] {
  if (typeof window === "undefined") {
    return EMPTY_JOURNEYS;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedParsed;
    }

    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_JOURNEYS;
      return cachedParsed;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedParsed = EMPTY_JOURNEYS;
      return cachedParsed;
    }

    cachedParsed = parsed.filter(isValidStoredJourney);
    return cachedParsed;
  } catch {
    cachedRaw = null;
    cachedParsed = EMPTY_JOURNEYS;
    return cachedParsed;
  }
}

function writeToStorage(journeys: Journey[]): void {
  if (typeof window === "undefined") {
    return;
  }

  const serialized = JSON.stringify(journeys);
  window.localStorage.setItem(STORAGE_KEY, serialized);
  cachedRaw = serialized;
  cachedParsed = journeys;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export const localJourneyStorage: JourneyStorageAdapter = {
  list(): Journey[] {
    return readFromStorage();
  },

  getById(id: string): Journey | null {
    return readFromStorage().find((journey) => journey.id === id) ?? null;
  },

  save(journey: Journey): Journey {
    const current = readFromStorage();
    const existingIndex = current.findIndex((item) => item.id === journey.id);
    const nextList =
      existingIndex >= 0
        ? current.map((item, index) => (index === existingIndex ? journey : item))
        : [journey, ...current];

    writeToStorage(nextList);
    return journey;
  },

  remove(id: string): boolean {
    const current = readFromStorage();
    const nextList = current.filter((journey) => journey.id !== id);
    if (nextList.length === current.length) {
      return false;
    }
    writeToStorage(nextList);
    return true;
  },

  replaceAll(journeys: Journey[]): void {
    writeToStorage(journeys);
  },
};

export function loadDemoJourneysIntoLocalStorage(): void {
  const cloned = DEMO_JOURNEYS.map((journey) => ({
    ...journey,
    legs: journey.legs.map((leg) => ({ ...leg })),
  }));
  const existing = readFromStorage();
  const demoIds = new Set(cloned.map((journey) => journey.id));
  const preserved = existing.filter((journey) => !demoIds.has(journey.id));
  writeToStorage([...cloned, ...preserved]);
}

export function subscribeToLocalJourneys(onStoreChange: () => void): () => void {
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

export function getLocalJourneysSnapshot(): Journey[] {
  return readFromStorage();
}

export function getLocalJourneysServerSnapshot(): Journey[] {
  return EMPTY_JOURNEYS;
}

export function invalidateLocalJourneyCache(): void {
  cachedRaw = null;
}
