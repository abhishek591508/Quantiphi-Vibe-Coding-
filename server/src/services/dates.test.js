import test from "node:test";
import assert from "node:assert/strict";
import { eachDate, mergeDayPlan } from "./dates.js";

test("includes the first and last day and crosses a month boundary", () => {
  assert.deepEqual(eachDate("2026-01-31", "2026-02-02"), [
    "2026-01-31",
    "2026-02-01",
    "2026-02-02",
  ]);
});

test("rejects a reversed range and a range past 45 days", () => {
  assert.throws(() => eachDate("2026-02-02", "2026-02-01"), (error) => error.code === "VALIDATION");
  assert.throws(() => eachDate("2026-01-01", "2026-02-15"), (error) => error.code === "VALIDATION");
  assert.equal(eachDate("2026-01-01", "2026-02-14").length, 45);
});

test("keeps activities on days that remain and adds empty days", () => {
  const merged = mergeDayPlan(
    [
      { date: "2026-03-01", activities: [{ _id: "a1", title: "Train", estimatedCost: 40, actualCost: 40 }] },
      { date: "2026-03-02", activities: [{ _id: "a2", title: "Museum", estimatedCost: 10, actualCost: 0 }] },
    ],
    "2026-03-02",
    "2026-03-03"
  );

  assert.deepEqual(merged.map((day) => day.date), ["2026-03-02", "2026-03-03"]);
  assert.equal(merged[0].activities[0].title, "Museum");
  assert.equal(merged[0].activities[0]._id, "a2");
  assert.deepEqual(merged[1].activities, []);
});
