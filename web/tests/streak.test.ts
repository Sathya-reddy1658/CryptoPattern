import { describe, expect, it } from "vitest";
import { frontmatterValue } from "@/server/admin/content-status";
import { indiaDate, NO_STREAK, recordActivity, streakToday } from "@/server/streak";

const day = (n: number) => new Date(Date.UTC(2026, 0, n)).toISOString().slice(0, 10);
const play = (...days: number[]) => days.reduce((streak, n) => recordActivity(streak, day(n)), NO_STREAK);

describe("streaks", () => {
  it("uses the date in India", () => {
    expect(indiaDate(new Date("2026-01-01T18:29:59Z"))).toBe("2026-01-01");
    expect(indiaDate(new Date("2026-01-01T18:30:00Z"))).toBe("2026-01-02");
  });
  it("counts a day once", () => {
    expect(play(1, 1, 2)).toMatchObject({ currentDays: 2, longestDays: 2, freezeDaysLeft: 2 });
  });
  it("uses freeze days for missed days", () => {
    expect(play(1, 2, 4)).toMatchObject({ currentDays: 3, freezeDaysLeft: 1 });
    expect(play(1, 4)).toMatchObject({ currentDays: 2, freezeDaysLeft: 0 });
  });
  it("starts again after too many missed days, and remembers the best", () => {
    expect(play(1, 2, 3, 7)).toMatchObject({ currentDays: 1, longestDays: 3, freezeDaysLeft: 2 });
  });
  it("earns a freeze day back at 7 days, 2 at most", () => {
    expect(play(1, 3, 4, 5, 6, 7)).toMatchObject({ currentDays: 6, freezeDaysLeft: 1 });
    expect(play(1, 3, 4, 5, 6, 7, 8)).toMatchObject({ currentDays: 7, freezeDaysLeft: 2 });
    expect(play(1, 2, 3, 4, 5, 6, 7)).toMatchObject({ currentDays: 7, freezeDaysLeft: 2 });
  });
  it("shows today's position without saving it", () => {
    const streak = play(1, 2);
    expect(streakToday(streak, day(3))).toMatchObject({ currentDays: 2, freezeDaysLeft: 2 });
    expect(streakToday(streak, day(5))).toMatchObject({ currentDays: 2, freezeDaysLeft: 0 });
    expect(streakToday(streak, day(6))).toMatchObject({ currentDays: 0, longestDays: 2 });
  });
});

describe("content status", () => {
  it("reads simple frontmatter lines only from the top block", () => {
    const source = '---\ntitle: "What is a candle?"\nstatus: draft\n---\nstatus: reviewed\n';
    expect(frontmatterValue(source, "title")).toBe("What is a candle?");
    expect(frontmatterValue(source, "status")).toBe("draft");
    expect(frontmatterValue("no block\nstatus: draft", "status")).toBe("");
  });
});
