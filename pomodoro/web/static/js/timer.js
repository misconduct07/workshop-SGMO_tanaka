export const SESSION_DURATION_SECONDS = 25 * 60;

const timerStatuses = new Set(["idle", "running", "paused", "completed"]);
const maxTimestampMs = 8.64e15;

export function createInitialTimer() {
  return {
    status: "idle",
    durationSeconds: SESSION_DURATION_SECONDS,
    remainingSeconds: SESSION_DURATION_SECONDS,
    deadlineMs: null,
  };
}

export function isValidTimerState(timer) {
  if (
    !timer
    || !timerStatuses.has(timer.status)
    || timer.durationSeconds !== SESSION_DURATION_SECONDS
    || !Number.isSafeInteger(timer.remainingSeconds)
    || timer.remainingSeconds < 0
    || timer.remainingSeconds > SESSION_DURATION_SECONDS
  ) {
    return false;
  }

  if (timer.status === "idle") {
    return timer.remainingSeconds === SESSION_DURATION_SECONDS && timer.deadlineMs === null;
  }
  if (timer.status === "running") {
    return timer.remainingSeconds > 0
      && Number.isSafeInteger(timer.deadlineMs)
      && timer.deadlineMs >= 0
      && timer.deadlineMs <= maxTimestampMs;
  }
  if (timer.status === "paused") {
    return timer.remainingSeconds > 0 && timer.deadlineMs === null;
  }
  return timer.remainingSeconds === 0 && timer.deadlineMs === null;
}

export function startTimer(timer, nowMs) {
  assertTimer(timer);
  assertTimestamp(nowMs);
  if (timer.status === "running" || timer.status === "completed") {
    return timer;
  }

  const deadlineMs = nowMs + timer.remainingSeconds * 1000;
  if (!Number.isSafeInteger(deadlineMs) || deadlineMs > maxTimestampMs) {
    throw new RangeError("Timer deadline is outside the supported date range.");
  }

  return {
    ...timer,
    status: "running",
    deadlineMs,
  };
}

export function pauseTimer(timer, nowMs) {
  assertTimer(timer);
  assertTimestamp(nowMs);
  if (timer.status !== "running") {
    return timer;
  }

  const remainingSeconds = getRemainingSeconds(timer, nowMs);
  if (remainingSeconds === 0) {
    return {
      ...timer,
      status: "completed",
      remainingSeconds: 0,
      deadlineMs: null,
    };
  }

  return {
    ...timer,
    status: "paused",
    remainingSeconds,
    deadlineMs: null,
  };
}

export function resetTimer() {
  return createInitialTimer();
}

export function getRemainingSeconds(timer, nowMs) {
  assertTimer(timer);
  assertTimestamp(nowMs);
  if (timer.status !== "running") {
    return timer.remainingSeconds;
  }

  const secondsUntilDeadline = Math.ceil((timer.deadlineMs - nowMs) / 1000);
  return Math.min(timer.durationSeconds, Math.max(0, secondsUntilDeadline));
}

export function advanceTimer(timer, nowMs) {
  assertTimer(timer);
  assertTimestamp(nowMs);
  if (timer.status !== "running" || getRemainingSeconds(timer, nowMs) > 0) {
    return { timer, completedAtMs: null };
  }

  return {
    timer: {
      ...timer,
      status: "completed",
      remainingSeconds: 0,
      deadlineMs: null,
    },
    completedAtMs: timer.deadlineMs,
  };
}

function assertTimer(timer) {
  if (!isValidTimerState(timer)) {
    throw new TypeError("Invalid timer state.");
  }
}

function assertTimestamp(timestampMs) {
  if (!Number.isSafeInteger(timestampMs) || timestampMs < 0 || timestampMs > maxTimestampMs) {
    throw new RangeError("Timestamp must be a valid non-negative date.");
  }
}
