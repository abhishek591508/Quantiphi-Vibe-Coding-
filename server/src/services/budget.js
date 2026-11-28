// The only place trip totals are calculated. Routes return this object.
// The progress bar displays it and does not add the numbers again.

function round2(value) {
  return Math.round(value * 100) / 100;
}

function round1(value) {
  return Math.round(value * 10) / 10;
}

export function calculateBudget(trip) {
  const activities = (trip.days || []).flatMap((day) => day.activities || []);
  const estimatedTotal = round2(
    activities.reduce((sum, activity) => sum + (Number(activity.estimatedCost) || 0), 0)
  );
  const actualTotal = round2(
    activities.reduce((sum, activity) => sum + (Number(activity.actualCost) || 0), 0)
  );
  const limit = Number(trip.budgetLimit);
  const hasLimit = Number.isFinite(limit) && limit > 0;

  return {
    budgetLimit: hasLimit ? limit : null,
    estimatedTotal,
    actualTotal,
    remainingEstimated: hasLimit ? round2(limit - estimatedTotal) : null,
    remainingActual: hasLimit ? round2(limit - actualTotal) : null,
    percentEstimated: hasLimit ? round1((estimatedTotal / limit) * 100) : null,
    percentActual: hasLimit ? round1((actualTotal / limit) * 100) : null,
  };
}
