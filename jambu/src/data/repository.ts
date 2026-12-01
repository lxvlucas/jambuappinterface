import type { JambuRepository } from "@/domain/jambu";
import { collections, currentUser, fixtureMeals, restaurants } from "./fixtures/fixtures";
import { fixtureNotifications } from "./fixtures/notifications";
import { MemoryJambuRepository } from "./memory-repository";

// Fonte de dados do app enquanto não há integração HTTP (backlog P1-1/P1-2).
// Só os hooks em src/data/*-queries.ts falam com ele; as telas nunca o importam.
export const repository: JambuRepository = new MemoryJambuRepository(
  fixtureMeals,
  currentUser,
  restaurants,
  collections,
  fixtureNotifications(Date.now()),
);
