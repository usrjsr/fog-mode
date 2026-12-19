import type {
  AlternativeConnectionOption,
  TrainDataProvider,
  TrainSchedule,
  TrainStatus,
} from "@/types/train";

const DEMO_SCHEDULES: readonly TrainSchedule[] = [
  {
    trainNumber: "12345",
    trainName: "Demo Express",
    originStation: "Patna Junction",
    destinationStation: "Prayagraj Junction",
    departureTime: "04:10",
    arrivalTime: "10:30",
    source: "DEMO",
  },
  {
    trainNumber: "54321",
    trainName: "Demo Express",
    originStation: "Prayagraj Junction",
    destinationStation: "New Delhi",
    departureTime: "11:00",
    arrivalTime: "18:45",
    source: "DEMO",
  },
  {
    trainNumber: "19801",
    trainName: "Northern Fog Demo",
    originStation: "Jaipur Junction",
    destinationStation: "Agra Fort",
    departureTime: "06:00",
    arrivalTime: "10:15",
    source: "DEMO",
  },
] as const;

const DEMO_ALTERNATIVES: readonly AlternativeConnectionOption[] = [
  {
    id: "alt-prayagraj-delhi-1",
    trainNumber: "54399",
    trainName: "Backup Corridor Demo",
    connectingStation: "Prayagraj Junction",
    destinationStation: "New Delhi",
    departureTime: "11:45",
    arrivalTime: "19:50",
    departureDayOffset: 0,
    arrivalDayOffset: 0,
    estimatedDelayMinutes: 0,
    source: "DEMO",
    note: "Fictional demonstration backup departing 45 minutes later.",
  },
  {
    id: "alt-prayagraj-delhi-2",
    trainNumber: "54412",
    trainName: "Midday Link Demo",
    connectingStation: "Prayagraj Junction",
    destinationStation: "New Delhi",
    departureTime: "12:30",
    arrivalTime: "21:10",
    departureDayOffset: 0,
    arrivalDayOffset: 0,
    estimatedDelayMinutes: 0,
    source: "DEMO",
    note: "Fictional demonstration backup with generous fog buffer.",
  },
  {
    id: "alt-agra-howrah-1",
    trainNumber: "19850",
    trainName: "Eastern Relief Demo",
    connectingStation: "Agra Fort",
    destinationStation: "Howrah Junction",
    departureTime: "12:05",
    arrivalTime: "07:10",
    departureDayOffset: 0,
    arrivalDayOffset: 1,
    estimatedDelayMinutes: 0,
    source: "DEMO",
    note: "Fictional demonstration backup departing after fog clearance window.",
  },
] as const;

function normalize(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export class DemoTrainDataProvider implements TrainDataProvider {
  readonly source = "DEMO" as const;

  async getTrainStatus(
    trainNumber: string,
    date: string
  ): Promise<TrainStatus | null> {
    const schedule = DEMO_SCHEDULES.find(
      (item) => item.trainNumber === trainNumber.trim()
    );
    if (!schedule) {
      return null;
    }

    return {
      trainNumber: schedule.trainNumber,
      trainName: schedule.trainName,
      date,
      estimatedDelayMinutes: schedule.trainNumber === "12345" ? 15 : 0,
      lastStation: schedule.originStation,
      reportedAt: `${date}T06:00:00.000Z`,
      source: "DEMO",
    };
  }

  async getTrainSchedule(trainNumber: string): Promise<TrainSchedule | null> {
    const found = DEMO_SCHEDULES.find(
      (item) => item.trainNumber === trainNumber.trim()
    );
    return found ? { ...found } : null;
  }

  async getAlternativeConnections(
    connectingStation: string,
    destinationStation: string
  ): Promise<AlternativeConnectionOption[]> {
    const targetStation = normalize(connectingStation);
    const targetDestination = normalize(destinationStation);

    const exact = DEMO_ALTERNATIVES.filter(
      (option) =>
        normalize(option.connectingStation) === targetStation &&
        normalize(option.destinationStation) === targetDestination
    );

    if (exact.length > 0) {
      return exact.map((option) => ({ ...option }));
    }

    return DEMO_ALTERNATIVES.filter(
      (option) => normalize(option.connectingStation) === targetStation
    ).map((option) => ({ ...option }));
  }
}
