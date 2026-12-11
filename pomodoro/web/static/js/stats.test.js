import assert from "node:assert/strict";
import test from "node:test";
import { getTodayStats } from "./stats.js";

test("counts only completed sessions from the current local date", () => {
  const nowMs = new Date(2026, 5, 12, 12, 0).getTime();
  const sessions = [
    { completedAtMs: new Date(2026, 5, 12, 0, 1).getTime(), durationSeconds: 1500 },
    { completedAtMs: new Date(2026, 5, 12, 11, 59).getTime(), durationSeconds: 1500 },
    { completedAtMs: new Date(2026, 5, 11, 23, 59).getTime(), durationSeconds: 1500 },
    { completedAtMs: new Date(2026, 5, 13, 0, 1).getTime(), durationSeconds: 1500 },
  ];

  assert.deepEqual(getTodayStats(sessions, nowMs), {
    completedCount: 2,
    focusSeconds: 3000,
  });
});

test("uses local midnight as the day boundary", () => {
  const beforeMidnight = new Date(2026, 2, 8, 23, 59, 59).getTime();
  const afterMidnight = new Date(2026, 2, 9, 0, 0).getTime();
  const stats = getTodayStats([
    { completedAtMs: beforeMidnight, durationSeconds: 1500 },
    { completedAtMs: afterMidnight, durationSeconds: 1500 },
  ], afterMidnight);

  assert.deepEqual(stats, { completedCount: 1, focusSeconds: 1500 });
});

test("returns zeroes with no completed sessions", () => {
  assert.deepEqual(getTodayStats([], 1_700_000_000_000), {
    completedCount: 0,
    focusSeconds: 0,
  });
});

test("rejects invalid input rather than silently producing statistics", () => {
  assert.throws(() => getTodayStats({}, 0), TypeError);
  assert.throws(() => getTodayStats([], -1), RangeError);
  assert.throws(() => getTodayStats([{ completedAtMs: 0, durationSeconds: 10 }], 0), TypeError);
});
