import { formatFocusDuration, getTimerPresentation } from "./presentation.js";
import {
  advanceTimer,
  createInitialTimer,
  pauseTimer,
  resetTimer,
  startTimer,
} from "./timer.js";
import {
  loadAppData,
  saveAppData,
} from "./storage.js";
import { getTodayStats } from "./stats.js";

const elements = {
  status: document.querySelector("#phase-status"),
  timer: document.querySelector("#timer-display"),
  progress: document.querySelector("#progress-value"),
  toggle: document.querySelector("#toggle-button"),
  reset: document.querySelector("#reset-button"),
  announcement: document.querySelector("#timer-announcement"),
  completedCount: document.querySelector("#completed-count"),
  focusDuration: document.querySelector("#focus-duration"),
  notice: document.querySelector("#app-notice"),
};
const circumference = 2 * Math.PI * 90;
let { data, warning } = loadAppData();
let notice = warning;

function announce(message) {
  elements.announcement.textContent = message;
}

function persist() {
  try {
    saveAppData(data);
    notice = "";
  } catch (error) {
    notice = error.message;
  }
}

function advance(nowMs) {
  const result = advanceTimer(data.timer, nowMs);
  if (result.timer !== data.timer) {
    data.timer = result.timer;
    data.sessions.push({
      completedAtMs: result.completedAtMs,
      durationSeconds: data.timer.durationSeconds,
    });
    announce("タイマーが完了しました。お疲れさまでした。");
    persist();
  }
}

function render(nowMs = Date.now()) {
  advance(nowMs);
  const view = getTimerPresentation(data.timer, nowMs);

  elements.timer.textContent = view.displayTime;
  elements.timer.setAttribute("aria-label", view.ariaLabel);
  elements.timer.setAttribute("datetime", view.datetime);
  elements.progress.style.strokeDasharray = `${circumference} ${circumference}`;
  elements.progress.style.strokeDashoffset = String(circumference * (1 - view.progressRatio));
  elements.status.textContent = view.statusLabel;
  elements.toggle.textContent = view.actionLabel;
  elements.toggle.disabled = view.actionDisabled;
  elements.reset.disabled = view.resetDisabled;
  const stats = getTodayStats(data.sessions, nowMs);
  elements.completedCount.textContent = String(stats.completedCount);
  elements.focusDuration.textContent = formatFocusDuration(stats.focusSeconds);
  elements.notice.textContent = notice;
}

elements.toggle.addEventListener("click", () => {
  const nowMs = Date.now();
  advance(nowMs);
  if (data.timer.status === "running") {
    data.timer = pauseTimer(data.timer, nowMs);
    announce("タイマーを一時停止しました。");
    persist();
  } else if (data.timer.status === "idle" || data.timer.status === "paused") {
    data.timer = startTimer(data.timer, nowMs);
    if (data.timer.status === "running") {
      announce("タイマーを開始しました。");
    }
    persist();
  }
  render(nowMs);
});

elements.reset.addEventListener("click", () => {
  const nowMs = Date.now();
  advance(nowMs);
  data.timer = resetTimer();
  announce("タイマーをリセットしました。");
  persist();
  render(nowMs);
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    render();
  }
});

if (warning) {
  data = {
    ...data,
    timer: createInitialTimer(),
  };
}
render();
window.setInterval(() => render(), 1000);
document.documentElement.classList.add("app-ready");
