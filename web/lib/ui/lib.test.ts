// Run from web/:  npx tsx --test lib/ui/lib.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { href, rupees, swapLocale } from "./i18n";
import { futuresTaxViews, positionSize, readNumber, spotTax, wipeOutDay, wipeOutPrice } from "./money";
import { coinTossOdds, emptyProgress, indiaDate, luckRange, recordGuess, recordLearningDay, visibleStreak } from "./progress";

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

test("wipe-out price moves closer as leverage rises", () => {
  assert.equal(wipeOutPrice(100, 1, "long"), null);
  near(wipeOutPrice(100, 10, "long")!, 90.5);
  near(wipeOutPrice(100, 10, "short")!, 109.5);
});
test("wipe-out day uses the low for longs and the high for shorts", () => {
  const d = [{ open: 100, high: 104, low: 97, close: 99 }, { open: 99, high: 111, low: 89, close: 100 }];
  assert.equal(wipeOutDay(d, 10, "long"), 1);
  assert.equal(wipeOutDay(d, 10, "short"), 1);
  assert.equal(wipeOutDay(d, 40, "long"), 0);
  assert.equal(wipeOutDay(d, 1, "long"), null);
});
test("position size", () => {
  const p = positionSize(50_000, 1, 100, 95)!;
  near(p.risk, 500);
  near(p.position, 10_000);
  assert.equal(p.needsBorrowing, false);
  assert.equal(positionSize(50_000, 2, 100, 99)!.needsBorrowing, true);
  assert.equal(positionSize(50_000, 1, 100, 100), null);
  assert.equal(positionSize(NaN, 1, 100, 95), null);
});
test("spot tax ignores losses, as in the research example", () => {
  const t = spotTax([{ buy: 200_000, sell: 300_000 }, { buy: 160_000, sell: 100_000 }]);
  near(t.base, 30_000);
  near(t.tax, 31_200);
  near(t.tds, 4_000);
  near(t.losses, 60_000);
});
test("futures shows two views", () => {
  const v = futuresTaxViews(100_000, 0.2);
  near(v.asVda, 31_200);
  near(v.asBusiness, 20_800);
});
test("typed numbers", () => {
  assert.equal(readNumber("₹1,50,000"), 150000);
  assert.equal(readNumber(".5"), 0.5);
  assert.ok(Number.isNaN(readNumber("abc")) && Number.isNaN(readNumber("")) && Number.isNaN(readNumber("1e9")));
});
test("streak: one lesson a day, freeze days cover gaps, then restart", () => {
  let s = recordLearningDay(emptyProgress.streak, "2026-01-01");
  s = recordLearningDay(s, "2026-01-01");
  assert.equal(s.currentDays, 1);
  s = recordLearningDay(s, "2026-01-02");
  s = recordLearningDay(s, "2026-01-04");
  assert.deepEqual([s.currentDays, s.freezeDaysLeft], [3, 1]);
  assert.equal(visibleStreak(s, "2026-01-06"), 3);
  assert.equal(visibleStreak(s, "2026-01-07"), 0);
  s = recordLearningDay(s, "2026-01-20");
  assert.deepEqual([s.currentDays, s.longestDays, s.freezeDaysLeft], [1, 3, 2]);
});
test("India date rolls over at 18:30 UTC", () => {
  assert.equal(indiaDate(Date.UTC(2026, 0, 1, 18, 29)), "2026-01-01");
  assert.equal(indiaDate(Date.UTC(2026, 0, 1, 18, 30)), "2026-01-02");
});
test("luck", () => {
  near(coinTossOdds(10).reduce((a, b) => a + b), 1);
  near((coinTossOdds(10)[4] + coinTossOdds(10)[5] + coinTossOdds(10)[6]) * 1024, 672);
  const [lo, hi] = luckRange(10);
  assert.deepEqual([lo, hi], [3, 7]);
  assert.deepEqual(recordGuess({ played: 4, correct: 2, currentStreak: 2, bestStreak: 2, expectedByChance: 2 }, true), { played: 5, correct: 3, currentStreak: 3, bestStreak: 3, expectedByChance: 2.5 });
});
test("language links and rupees", () => {
  assert.equal(href("hinglish", "/"), "/hinglish");
  for (const p of ["/", "/play", "/patterns/hammer"]) assert.equal(swapLocale(swapLocale(p)), p);
  assert.equal(rupees(1234567), "₹12,34,567");
});
