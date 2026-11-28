import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { Topbar } from "../components/Topbar";
import { formatMoney, formatRange, localIso, toMoney } from "../format";

export function Home() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const tripsQuery = useQuery({ queryKey: ["trips"], queryFn: api.listTrips });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function create(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const budgetRaw = String(form.get("budgetLimit") || "");
      const created = await api.createTrip({
        title: form.get("title"),
        startDate: form.get("startDate"),
        endDate: form.get("endDate"),
        currency: form.get("currency"),
        budgetLimit: budgetRaw === "" ? null : toMoney(budgetRaw, "Budget"),
      });
      await queryClient.invalidateQueries({ queryKey: ["trips"] });
      navigate(`/trips/${created.trip._id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function remove(trip) {
    if (!window.confirm(`Delete ${trip.title}?`)) return;
    setError("");
    try {
      await api.deleteTrip(trip._id);
      await queryClient.invalidateQueries({ queryKey: ["trips"] });
    } catch (err) {
      setError(err.message);
    }
  }

  const trips = tripsQuery.data?.trips || [];

  return (
    <>
      <Topbar />
      <main className="home">
        <section>
          <p className="mark">Your trips</p>
          <h1>Where are you going?</h1>
          {tripsQuery.isLoading && <p className="hint">Loading trips…</p>}
          {tripsQuery.error && <p className="banner" role="alert">{tripsQuery.error.message}</p>}
          {error && <p className="banner" role="alert">{error}</p>}
          {!tripsQuery.isLoading && trips.length === 0 && (
            <p className="hint">Create a trip to pin places, lay out the days, and track a budget.</p>
          )}
          <div className="trip-grid">
            {trips.map((trip) => (
              <article key={trip._id} className="trip-card">
                <button type="button" className="card-select" onClick={() => navigate(`/trips/${trip._id}`)}>
                  <h2>{trip.title}</h2>
                  <p>{formatRange(trip.startDate, trip.endDate)}</p>
                  <p className="meta">
                    {trip.destinationCount} places · {trip.activityCount} activities
                  </p>
                  <p>
                    {trip.budget.budgetLimit
                      ? `${formatMoney(trip.budget.actualTotal, trip.currency)} of ${formatMoney(trip.budget.budgetLimit, trip.currency)}`
                      : `Actual ${formatMoney(trip.budget.actualTotal, trip.currency)}`}
                  </p>
                </button>
                <button type="button" className="btn danger" onClick={() => remove(trip)}>Delete</button>
              </article>
            ))}
          </div>
        </section>
        <aside className="panel create-panel">
          <h2>New trip</h2>
          <form className="stack-form" onSubmit={create}>
            <label className="field">
              <span>Title</span>
              <input name="title" required placeholder="Jaipur in December" />
            </label>
            <div className="pair">
              <label className="field">
                <span>Start</span>
                <input name="startDate" type="date" required defaultValue={localIso(0)} />
              </label>
              <label className="field">
                <span>End</span>
                <input name="endDate" type="date" required defaultValue={localIso(2)} />
              </label>
            </div>
            <div className="pair">
              <label className="field">
                <span>Currency</span>
                <select name="currency" defaultValue="INR">
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </label>
              <label className="field">
                <span>Budget limit</span>
                <input name="budgetLimit" inputMode="decimal" placeholder="Optional" />
              </label>
            </div>
            <button className="btn primary" type="submit" disabled={busy}>{busy ? "Creating…" : "Create trip"}</button>
          </form>
        </aside>
      </main>
    </>
  );
}
