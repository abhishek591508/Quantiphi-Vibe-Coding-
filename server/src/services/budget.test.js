import test from "node:test";
import assert from "node:assert/strict";
import { calculateBudget } from "./budget.js";

test("sums estimated and actual across every day", () => {
  const result = calculateBudget({
    budgetLimit: 1000,
    days: [
      { activities: [{ estimatedCost: 100, actualCost: 80 }, { estimatedCost: 50, actualCost: 0 }] },
      { activities: [{ estimatedCost: 20.5, actualCost: 20.5 }] },
    ],
  });

  assert.equal(result.estimatedTotal, 170.5);
  assert.equal(result.actualTotal, 100.5);
  assert.equal(result.remainingEstimated, 829.5);
  assert.equal(result.remainingActual, 899.5);
  assert.equal(result.percentEstimated, 17.1);
  assert.equal(result.percentActual, 10.1);
});

test("does not clamp a percent above 100", () => {
  const result = calculateBudget({
    budgetLimit: 100,
    days: [{ activities: [{ estimatedCost: 150, actualCost: 40 }] }],
  });

  assert.equal(result.percentEstimated, 150);
  assert.equal(result.percentActual, 40);
  assert.equal(result.remainingActual, 60);
});

test("a missing or zero cap leaves percents empty", () => {
  const result = calculateBudget({
    budgetLimit: null,
    days: [{ activities: [{ estimatedCost: 10, actualCost: 4 }] }],
  });

  assert.equal(result.budgetLimit, null);
  assert.equal(result.percentEstimated, null);
  assert.equal(result.percentActual, null);
  assert.equal(result.estimatedTotal, 10);
  assert.equal(result.actualTotal, 4);
});

test("a missing cost counts as zero", () => {
  const result = calculateBudget({
    budgetLimit: 100,
    days: [{ activities: [{ estimatedCost: 25 }] }],
  });

  assert.equal(result.estimatedTotal, 25);
  assert.equal(result.actualTotal, 0);
});
