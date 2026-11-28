import { useEffect, useState } from "react";
import { api } from "../../api";
import { formatDay, formatMoney, toMoney } from "../../format";

const emptyActivity = {
  title: "",
  startTime: "",
  notes: "",
  estimatedCost: "",
  actualCost: "",
  destinationId: "",
};

export function Timeline({ trip, onChange }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Itinerary</h2>
        <p>Days are the calendar range of the trip. Costs you enter here move the budget bar after the server recalculates it.</p>
      </div>
      <div className="timeline">
        {trip.days.map((day) => (
          <DayGroup key={day.date} trip={trip} day={day} onChange={onChange} />
        ))}
      </div>
    </section>
  );
}

function DayGroup({ trip, day, onChange }) {
  const [form, setForm] = useState(emptyActivity);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function add(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.addActivity(trip._id, day.date, {
        title: form.title,
        startTime: form.startTime,
        notes: form.notes,
        estimatedCost: toMoney(form.estimatedCost, "Estimated cost"),
        actualCost: toMoney(form.actualCost, "Actual cost"),
        destinationId: form.destinationId || null,
      });
      setForm(emptyActivity);
      await onChange();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="day">
      <h3>{formatDay(day.date)}</h3>
      <p className="meta">{day.date}</p>
      {day.activities.length === 0 && <p className="hint">Nothing planned.</p>}
      {day.activities.map((activity) => (
        <ActivityEditor key={activity._id} trip={trip} date={day.date} activity={activity} onChange={onChange} />
      ))}
      {error && <p className="banner" role="alert">{error}</p>}
      <form className="activity is-new" onSubmit={add}>
        <ActivityFields trip={trip} form={form} onChange={update} />
        <button className="btn primary" type="submit" disabled={busy}>Add to this day</button>
      </form>
    </section>
  );
}

function ActivityEditor({ trip, date, activity, onChange }) {
  const [form, setForm] = useState(() => toForm(activity));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm(toForm(activity));
  }, [activity]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.updateActivity(trip._id, date, activity._id, payload(form));
      await onChange();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Delete “${activity.title}”?`)) return;
    setBusy(true);
    setError("");
    try {
      await api.deleteActivity(trip._id, date, activity._id);
      await onChange();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="activity" onSubmit={save}>
      {error && <p className="banner" role="alert">{error}</p>}
      <ActivityFields trip={trip} form={form} onChange={update} />
      <p className="meta">
        Plan {formatMoney(activity.estimatedCost, trip.currency)}
        {" · "}
        Spent {formatMoney(activity.actualCost, trip.currency)}
      </p>
      <div className="row-actions">
        <button className="btn primary" type="submit" disabled={busy}>Save activity</button>
        <button className="btn danger" type="button" disabled={busy} onClick={remove}>Delete</button>
      </div>
    </form>
  );
}

function ActivityFields({ trip, form, onChange }) {
  return (
    <>
      <div className="activity-grid">
        <label className="field">
          <span>Activity</span>
          <input value={form.title} onChange={(event) => onChange("title", event.target.value)} required />
        </label>
        <label className="field">
          <span>Time</span>
          <input value={form.startTime} onChange={(event) => onChange("startTime", event.target.value)} placeholder="09:30" />
        </label>
        <label className="field">
          <span>Place</span>
          <select value={form.destinationId} onChange={(event) => onChange("destinationId", event.target.value)}>
            <option value="">No linked place</option>
            {trip.destinations.map((destination) => (
              <option key={destination._id} value={destination._id}>{destination.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Estimated</span>
          <input value={form.estimatedCost} onChange={(event) => onChange("estimatedCost", event.target.value)} inputMode="decimal" />
        </label>
        <label className="field">
          <span>Actual</span>
          <input value={form.actualCost} onChange={(event) => onChange("actualCost", event.target.value)} inputMode="decimal" />
        </label>
      </div>
      <label className="field">
        <span>Notes</span>
        <input value={form.notes} onChange={(event) => onChange("notes", event.target.value)} />
      </label>
    </>
  );
}

function toForm(activity) {
  return {
    title: activity.title || "",
    startTime: activity.startTime || "",
    notes: activity.notes || "",
    estimatedCost: activity.estimatedCost ?? "",
    actualCost: activity.actualCost ?? "",
    destinationId: activity.destinationId || "",
  };
}

function payload(form) {
  return {
    title: form.title,
    startTime: form.startTime,
    notes: form.notes,
    estimatedCost: toMoney(form.estimatedCost, "Estimated cost"),
    actualCost: toMoney(form.actualCost, "Actual cost"),
    destinationId: form.destinationId || null,
  };
}
