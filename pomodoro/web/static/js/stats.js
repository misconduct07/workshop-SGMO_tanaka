import { SESSION_DURATION_SECONDS } from "./timer.js";

export function getTodayStats(sessions, nowMs) {
  if (!Array.isArray(sessions)) {
    throw new TypeError("Sessions must be an array.");
  }
  if (!Number.isSafeInteger(nowMs) || nowMs < 0 || nowMs > 8.64e15) {
    throw new RangeError("Current time must be a valid timestamp.");
  }

  const today = localDateKey(nowMs);
  let completedCount = 0;
  let focusSeconds = 0;

  for (const session of sessions) {
    if (!isValidSession(session)) {
      throw new TypeError("Invalid completed session.");
    }
    if (localDateKey(session.completedAtMs) === today) {
      completedCount += 1;
      focusSeconds += session.durationSeconds;
    }
  }

  if (!Number.isSafeInteger(focusSeconds)) {
    throw new RangeError("Today's focus duration exceeds the supported range.");
  }
  return { completedCount, focusSeconds };
}

function isValidSession(session) {
  return Boolean(
    session
    && Number.isSafeInteger(session.completedAtMs)
    && session.completedAtMs >= 0
    && session.completedAtMs <= 8.64e15
    && session.durationSeconds === SESSION_DURATION_SECONDS,
  );
}

function localDateKey(timestampMs) {
  const date = new Date(timestampMs);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
