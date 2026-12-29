"use client";

import { ASSISTANT_NOTICE_VERSION } from "@/config/assistant";
import type { AssistantAnswer, AssistantConsentRequest, AssistantEvent, AssistantRequest, AssistantStatusResponse } from "@/lib/contracts";
import { ApiFailure } from "./api";
import { assistantBuilt } from "./ready";

/** Off unless the build turns it on, so it cannot appear before the owner has agreed to it. */
const live = process.env.NEXT_PUBLIC_API_MODE === "live" && assistantBuilt;

async function read<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiFailure(res.status, data?.error?.code ?? "SERVER_ERROR", Number(res.headers.get("retry-after")) || null);
  return data as T;
}

/** Null while the owner's switch is off, or the server cannot answer: then there is no button. */
export async function assistantStatus(): Promise<AssistantStatusResponse | null> {
  if (!live) return null;
  try {
    return await read<AssistantStatusResponse>(await fetch("/api/assistant"));
  } catch {
    return null;
  }
}

/** The person read the notice and said they are 18 or older. */
export async function acceptNotice(): Promise<AssistantStatusResponse> {
  const body: AssistantConsentRequest = { noticeVersion: ASSISTANT_NOTICE_VERSION, ageConfirmed: true };
  return read(await fetch("/api/assistant/consent", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));
}

/** Asks one question. `onText` gets the answer so far. What comes back at the end is the only text to keep. */
export async function ask(request: AssistantRequest, onText: (soFar: string) => void, signal: AbortSignal): Promise<AssistantAnswer> {
  const res = await fetch("/api/assistant", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/x-ndjson" },
    body: JSON.stringify(request),
    signal,
  });
  if (!res.ok || !res.body) return read(res);
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let waiting = "";
  let text = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    waiting += value;
    const lines = waiting.split("\n");
    waiting = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.trim()) continue;
      const event = JSON.parse(line) as AssistantEvent;
      if (event.type === "done") return event.answer;
      if (event.type === "error") throw new ApiFailure(500, event.error.code, null);
      text = event.type === "reset" ? "" : text + event.text;
      onText(text);
    }
  }
  // The connection closed before the last line.
  throw new ApiFailure(500, "SERVER_ERROR", null);
}
