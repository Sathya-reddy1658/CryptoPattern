import { vi } from "vitest";
import { askAll } from "./assistant-questions";
import { createWorld, world } from "./assistant-world";

vi.mock("@/server/assistant/model", async (original) => ({ ...(await original<object>()), chatModel: () => world.model }));
createWorld();
askAll("hinglish");
