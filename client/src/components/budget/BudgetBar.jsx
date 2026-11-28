import { formatMoney } from "../../format";

export function BudgetBar({ budget, currency }) {
  if (!budget) return null;
  const hasLimit = budget.budgetLimit != null;
  const estimatedWidth = hasLimit ? Math.min(budget.percentEstimated, 100) : 0;
  const actualWidth = hasLimit ? Math.min(budget.percentActual, 100) : 0;
  const over = hasLimit && budget.percentActual > 100;
  const label = hasLimit
    ? `Estimated ${formatMoney(budget.estimatedTotal, currency)}, actual ${formatMoney(budget.actualTotal, currency)}, limit ${formatMoney(budget.budgetLimit, currency)}`
    : `Estimated ${formatMoney(budget.estimatedTotal, currency)}, actual ${formatMoney(budget.actualTotal, currency)}, no limit set`;

  return (
    <section className="budget" aria-label="Trip budget">
      <div className="budget-top">
        <h2>Trip budget</h2>
        <p>
          {hasLimit
            ? `${formatMoney(budget.actualTotal, currency)} spent of ${formatMoney(budget.budgetLimit, currency)}`
            : "Set a limit in trip settings to draw the bar"}
        </p>
      </div>
      <div className="budget-track" role="img" aria-label={label}>
        {hasLimit && <span className="budget-estimated" style={{ width: `${estimatedWidth}%` }} />}
        {hasLimit && <span className={`budget-actual${over ? " is-over" : ""}`} style={{ width: `${actualWidth}%` }} />}
      </div>
      <div className="budget-legend">
        <span><i className="swatch gold" /> Estimated {formatMoney(budget.estimatedTotal, currency)}</span>
        <span><i className={`swatch${over ? " clay" : " sea"}`} /> Actual {formatMoney(budget.actualTotal, currency)}</span>
        {hasLimit && (
          <span>
            {budget.remainingActual < 0
              ? `Over by ${formatMoney(Math.abs(budget.remainingActual), currency)}`
              : `${formatMoney(budget.remainingActual, currency)} left`}
          </span>
        )}
      </div>
      <p className="hint">Estimated is the plan. Actual is what you have spent. The server adds these up.</p>
    </section>
  );
}
