import { getRemainingSeconds } from "./timer.js";

function validateDuration(totalSeconds) {
  if (!Number.isSafeInteger(totalSeconds) || totalSeconds < 0) {
    throw new RangeError("Duration must be a non-negative safe integer number of seconds.");
  }
}

export function formatTimerDisplay(totalSeconds) {
  validateDuration(totalSeconds);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function formatFocusDuration(totalSeconds) {
  validateDuration(totalSeconds);
  const totalMinutes = Math.floor(totalSeconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${totalMinutes}分`;
  }
  if (minutes === 0) {
    return `${hours}時間`;
  }
  return `${hours}時間${minutes}分`;
}

export function getTimerPresentation(timer, nowMs) {
  const remainingSeconds = getRemainingSeconds(timer, nowMs);
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const statusLabels = {
    idle: "作業中",
    running: "作業中",
    paused: "一時停止中",
    completed: "完了",
  };
  const actionLabels = {
    idle: "開始",
    running: "一時停止",
    paused: "再開",
    completed: "完了",
  };

  return {
    statusLabel: statusLabels[timer.status],
    actionLabel: actionLabels[timer.status],
    actionDisabled: timer.status === "completed",
    resetDisabled: false,
    displayTime: formatTimerDisplay(remainingSeconds),
    datetime: `PT${minutes}M${seconds}S`,
    ariaLabel: `残り${minutes}分${seconds}秒`,
    progressRatio: Math.max(0, Math.min(1, 1 - remainingSeconds / timer.durationSeconds)),
  };
}
