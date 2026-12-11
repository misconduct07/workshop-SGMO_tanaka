import assert from "node:assert/strict";
import test from "node:test";
import {
  formatFocusDuration,
  formatTimerDisplay,
  getTimerPresentation,
} from "./presentation.js";
import {
  advanceTimer,
  createInitialTimer,
  pauseTimer,
  startTimer,
} from "./timer.js";

test("formats timer display with two-digit minute and second fields", () => {
  const cases = [
    [0, "00:00"],
    [5, "00:05"],
    [59, "00:59"],
    [60, "01:00"],
    [1500, "25:00"],
    [3599, "59:59"],
    [3600, "60:00"],
  ];

  for (const [seconds, expected] of cases) {
    assert.equal(formatTimerDisplay(seconds), expected);
  }
});

test("formats focus durations in Japanese hours and minutes", () => {
  const cases = [
    [0, "0分"],
    [59, "0分"],
    [60, "1分"],
    [3599, "59分"],
    [3600, "1時間"],
    [6000, "1時間40分"],
    [7200, "2時間"],
  ];

  for (const [seconds, expected] of cases) {
    assert.equal(formatFocusDuration(seconds), expected);
  }
});

test("rejects negative, fractional, and non-finite durations", () => {
  for (const invalid of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(() => formatTimerDisplay(invalid), RangeError);
    assert.throws(() => formatFocusDuration(invalid), RangeError);
  }
});

test("builds the idle timer presentation", () => {
  const view = getTimerPresentation(createInitialTimer(), 0);

  assert.equal(view.statusLabel, "作業中");
  assert.equal(view.actionLabel, "開始");
  assert.equal(view.actionDisabled, false);
  assert.equal(view.resetDisabled, false);
  assert.equal(view.displayTime, "25:00");
  assert.equal(view.datetime, "PT25M0S");
  assert.equal(view.ariaLabel, "残り25分0秒");
  assert.equal(view.progressRatio, 0);
});

test("updates timer presentation as the deadline approaches", () => {
  const running = startTimer(createInitialTimer(), 0);
  const view = getTimerPresentation(running, 750_000);

  assert.equal(view.statusLabel, "作業中");
  assert.equal(view.actionLabel, "一時停止");
  assert.equal(view.resetDisabled, false);
  assert.equal(view.displayTime, "12:30");
  assert.equal(view.datetime, "PT12M30S");
  assert.equal(view.progressRatio, 0.5);
});

test("presents paused and completed controls correctly", () => {
  const started = startTimer(createInitialTimer(), 0);
  const paused = pauseTimer(started, 100_000);
  const pausedView = getTimerPresentation(paused, 100_000);

  assert.equal(pausedView.statusLabel, "一時停止中");
  assert.equal(pausedView.actionLabel, "再開");
  assert.equal(pausedView.displayTime, "23:20");

  const completed = advanceTimer(started, 1_500_000).timer;
  const completedView = getTimerPresentation(completed, 1_500_000);
  assert.equal(completedView.statusLabel, "完了");
  assert.equal(completedView.actionDisabled, true);
  assert.equal(completedView.resetDisabled, false);
  assert.equal(completedView.progressRatio, 1);
});
