import type { Journey } from "@/types/journey";

export interface JourneyStorageAdapter {
  list(): Journey[];
  getById(id: string): Journey | null;
  save(journey: Journey): Journey;
  remove(id: string): boolean;
  replaceAll(journeys: Journey[]): void;
}
