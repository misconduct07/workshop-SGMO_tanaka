import { isValidTimerState, SESSION_DURATION_SECONDS } from "./timer.js";

export const STORAGE_KEY = "pomodoro-app-v1";

export function createInitialData() {
  return {
    version: 1,
    timer: {
      status: "idle",
      durationSeconds: SESSION_DURATION_SECONDS,
      remainingSeconds: SESSION_DURATION_SECONDS,
      deadlineMs: null,
    },
    sessions: [],
  };
}

export function loadAppData(storage) {
  let target;
  try {
    target = storage ?? globalThis.localStorage;
  } catch {
    return loadFailure("ブラウザーの保存領域を利用できません。");
  }
  if (!target || typeof target.getItem !== "function") {
    return loadFailure("ブラウザーの保存領域を利用できません。");
  }

  let raw;
  try {
    raw = target.getItem(STORAGE_KEY);
  } catch {
    return loadFailure("保存データを読み込めません。ブラウザーの保存領域を確認してください。");
  }
  if (raw === null) {
    return { data: createInitialData(), warning: null };
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return loadFailure("保存データの形式が正しくないため、初期状態で起動しました。");
  }
  if (!isValidData(parsed)) {
    return loadFailure("保存データが正しくないため、初期状態で起動しました。");
  }

  return { data: parsed, warning: null };
}

export function saveAppData(data, storage) {
  if (!isValidData(data)) {
    throw new TypeError("Cannot save invalid Pomodoro data.");
  }

  let target;
  try {
    target = storage ?? globalThis.localStorage;
  } catch (error) {
    throw new Error("ブラウザーの保存領域を利用できません。", { cause: error });
  }
  if (!target || typeof target.setItem !== "function") {
    throw new Error("ブラウザーの保存領域を利用できません。");
  }

  try {
    target.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    throw new Error("データを保存できません。ブラウザーの保存領域を確認してください。", {
      cause: error,
    });
  }
}

function isValidData(data) {
  if (
    !data
    || data.version !== 1
    || !isValidTimerState(data.timer)
    || !Array.isArray(data.sessions)
  ) {
    return false;
  }

  return data.sessions.every((session) => (
    session
    && Number.isSafeInteger(session.completedAtMs)
    && session.completedAtMs >= 0
    && session.completedAtMs <= 8.64e15
    && session.durationSeconds === SESSION_DURATION_SECONDS
  ));
}

function loadFailure(warning) {
  return { data: createInitialData(), warning };
}
