import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceTimer,
  createInitialTimer,
  getRemainingSeconds,
  isValidTimerState,
  pauseTimer,
  resetTimer,
  startTimer,
} from "./timer.js";

test("initial timer is idle and valid", () => {
  const timer = createInitialTimer();
  assert.deepEqual(timer, {
    status: "idle",
    durationSeconds: 1500,
    remainingSeconds: 1500,
    deadlineMs: null,
  });
  assert.equal(isValidTimerState(timer), true);
});

test("start sets a deadline and remaining time follows the clock", () => {
  const started = startTimer(createInitialTimer(), 1000);

  assert.equal(started.status, "running");
  assert.equal(started.deadlineMs, 1_501_000);
  assert.equal(getRemainingSeconds(started, 2000), 1499);
  assert.equal(getRemainingSeconds(started, 1000), 1500);
  assert.equal(getRemainingSeconds(started, 2_000_000), 0);
  assert.equal(getRemainingSeconds(started, 0), 1500);
});

test("pause freezes remaining time and resume creates a new deadline", () => {
  const started = startTimer(createInitialTimer(), 1000);
  const paused = pauseTimer(started, 61_000);

  assert.equal(paused.status, "paused");
  assert.equal(paused.remainingSeconds, 1440);
  assert.equal(paused.deadlineMs, null);
  assert.equal(isValidTimerState(paused), true);

  const resumed = startTimer(paused, 100_000);
  assert.equal(resumed.status, "running");
  assert.equal(resumed.deadlineMs, 1_540_000);
});

test("timer completes once at its deadline", () => {
  const started = startTimer(createInitialTimer(), 0);
  const first = advanceTimer(started, 1_500_000);

  assert.equal(first.timer.status, "completed");
  assert.equal(first.timer.remainingSeconds, 0);
  assert.equal(first.completedAtMs, 1_500_000);
  assert.equal(isValidTimerState(first.timer), true);

  const second = advanceTimer(first.timer, 1_501_000);
  assert.equal(second.timer, first.timer);
  assert.equal(second.completedAtMs, null);
});

test("pause at the deadline completes instead of creating a zero-second pause", () => {
  const started = startTimer(createInitialTimer(), 0);
  const paused = pauseTimer(started, 1_500_000);

  assert.equal(paused.status, "completed");
  assert.equal(paused.remainingSeconds, 0);
});

test("reset returns a fresh idle timer without mutating prior state", () => {
  const started = startTimer(createInitialTimer(), 0);
  const reset = resetTimer();

  assert.deepEqual(reset, createInitialTimer());
  assert.equal(started.status, "running");
});

test("invalid timer states and timestamps are rejected", () => {
  assert.equal(isValidTimerState({ ...createInitialTimer(), remainingSeconds: -1 }), false);
  assert.throws(() => startTimer({ status: "unknown" }, 0), TypeError);
  assert.throws(() => startTimer(createInitialTimer(), -1), RangeError);
  assert.throws(() => startTimer(createInitialTimer(), 8.64e15), RangeError);
  assert.throws(() => getRemainingSeconds(createInitialTimer(), Number.NaN), RangeError);
});
