import assert from "node:assert/strict";
import test from "node:test";
import {
  createInitialData,
  loadAppData,
  saveAppData,
  STORAGE_KEY,
} from "./storage.js";
import { startTimer } from "./timer.js";

class MemoryStorage {
  values = new Map();
  writes = 0;

  getItem(key) {
    return this.values.get(key) ?? null;
  }

  setItem(key, value) {
    this.writes += 1;
    this.values.set(key, value);
  }
}

test("loads empty storage with an initial timer and no warning", () => {
  assert.deepEqual(loadAppData(new MemoryStorage()), {
    data: createInitialData(),
    warning: null,
  });
});

test("saves and restores one consistent timer and session snapshot", () => {
  const storage = new MemoryStorage();
  const data = createInitialData();
  data.timer = startTimer(data.timer, 10_000);
  data.sessions.push({ completedAtMs: 1_700_000_000_000, durationSeconds: 1500 });

  saveAppData(data, storage);
  const result = loadAppData(storage);

  assert.equal(storage.writes, 1);
  assert.deepEqual(JSON.parse(storage.getItem(STORAGE_KEY)), data);
  assert.deepEqual(result, { data, warning: null });
});

test("reports malformed JSON and unsupported data without restoring it", () => {
  const storage = new MemoryStorage();
  storage.setItem(STORAGE_KEY, "{invalid");
  assert.match(loadAppData(storage).warning, /形式が正しくない/);

  storage.setItem(STORAGE_KEY, JSON.stringify({ version: 9 }));
  const result = loadAppData(storage);
  assert.deepEqual(result.data, createInitialData());
  assert.match(result.warning, /正しくない/);
});

test("rejects invalid timer and session records", () => {
  const storage = new MemoryStorage();
  const invalidTimer = createInitialData();
  invalidTimer.timer.remainingSeconds = -1;
  storage.setItem(STORAGE_KEY, JSON.stringify(invalidTimer));
  assert.match(loadAppData(storage).warning, /正しくない/);

  const invalidSession = createInitialData();
  invalidSession.sessions.push({ completedAtMs: -1, durationSeconds: 1500 });
  storage.setItem(STORAGE_KEY, JSON.stringify(invalidSession));
  assert.match(loadAppData(storage).warning, /正しくない/);
});

test("surfaces read and write storage errors", () => {
  const unreadable = { getItem() { throw new Error("blocked"); } };
  assert.match(loadAppData(unreadable).warning, /保存データを読み込めません/);

  const unwritable = { setItem() { throw new Error("quota"); } };
  assert.throws(() => saveAppData(createInitialData(), unwritable), /データを保存できません/);
});

test("does not save invalid data", () => {
  const storage = new MemoryStorage();
  const invalid = createInitialData();
  invalid.timer.status = "unknown";

  assert.throws(() => saveAppData(invalid, storage), TypeError);
  assert.equal(storage.writes, 0);
});
