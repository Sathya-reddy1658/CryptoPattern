// Run from web/:  npx tsx --test lib/ui/*.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import en from "@/content/en/copy/home.json";
import hinglish from "@/content/hinglish/copy/home.json";
import { BEATS, breakout, HITS, LEVELS, losing, priceOf, storyAt, tipOf, winning } from "./trade";

test("each target is reached on its own bar and not before", () => {
  for (const k of ["tp1", "tp2", "tp3"] as const) {
    assert.ok(winning[HITS[k] - 1].high >= LEVELS[k], `${k} is reached`);
    assert.ok(winning.slice(0, HITS[k] - 1).every((b) => b.high < LEVELS[k]), `${k} is not reached early`);
  }
});
test("the winning trade never touches a stop", () => {
  assert.ok(winning.slice(0, HITS.tp1).every((b) => b.low > LEVELS.stop));
  assert.ok(winning.slice(HITS.tp1).every((b) => b.low > LEVELS.entry));
  assert.ok(winning.slice(HITS.tp2).every((b) => b.low > LEVELS.tp1));
});
test("the losing trade hits the stop on its last bar only, and no target", () => {
  assert.ok(losing.at(-1)!.low <= LEVELS.stop);
  assert.ok(losing.slice(0, -1).every((b) => b.low > LEVELS.stop));
  assert.ok(losing.every((b) => b.high < LEVELS.tp1));
  assert.ok(breakout.high >= LEVELS.entry && breakout.low > LEVELS.stop);
});
test("the story moves smoothly in both directions", () => {
  const step = 0.0005;
  let before = tipOf(storyAt(0));
  for (let p = step; p <= 1; p += step) {
    const now = tipOf(storyAt(p));
    assert.ok(Math.abs(now.y - before.y) < 0.6, `the price jumps at ${p.toFixed(4)}: ${before.y} to ${now.y}`);
    before = now;
  }
  assert.deepEqual(storyAt(0.6), storyAt(0.6));
  assert.equal(storyAt(0.82).win, 0);
  assert.equal(storyAt(0.56).stop, LEVELS.entry);
  assert.equal(storyAt(0.82).stop, LEVELS.stop);
});
test("the picture and the copy show the same prices and beats", () => {
  for (const copy of [en, hinglish]) {
    const { values } = copy.scene2Hero.terminal;
    for (const k of ["entry", "stop", "tp1", "tp2", "tp3"] as const) {
      assert.equal(Math.round(priceOf(LEVELS[k])), values[k]);
      assert.ok(copy.scene4Story.lineLabels[k].endsWith(values[k].toLocaleString("en-US")));
    }
    assert.equal(copy.scene4Story.beats.length, BEATS.length);
  }
});
