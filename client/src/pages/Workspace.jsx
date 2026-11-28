import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { Topbar } from "../components/Topbar";
import { BudgetBar } from "../components/budget/BudgetBar";
import { MapView } from "../components/map/MapView";
import { PlaceSearch } from "../components/destinations/PlaceSearch";
import { DestinationList } from "../components/destinations/DestinationList";
import { Timeline } from "../components/timeline/Timeline";
import { Documents } from "../components/documents/Documents";
import { PackingList } from "../components/packing/PackingList";
import { Contacts } from "../components/contacts/Contacts";
import { ChatDrawer } from "../components/assistant/ChatDrawer";
import { useTrip } from "../hooks/useTrip";
import { formatRange, toMoney } from "../format";

export function Workspace() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const { trip, isLoading, error, reload } = useTrip(tripId);
  const [selectedId, setSelectedId] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [settings, setSettings] = useState(null);
  const [applied, setApplied] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  // Reset the settings form only when the saved trip fields change.
  // Adding a place must not wipe a title the user has not saved yet.
  const signature = trip
    ? `${trip._id}|${trip.title}|${trip.startDate}|${trip.endDate}|${trip.currency}|${trip.budgetLimit}`
    : "";
  if (trip && applied !== signature) {
    setApplied(signature);
    setSettings({
      title: trip.title,
      startDate: trip.startDate,
      endDate: trip.endDate,
      currency: trip.currency,
      budgetLimit: trip.budgetLimit ?? "",
    });
  }

  if (isLoading) return <p className="page-note">Loading the trip…</p>;
  if (error) {
    return (
      <>
        <Topbar />
        <main className="workspace">
          <p className="banner" role="alert">{error.message}</p>
          <Link to="/">Back to trips</Link>
        </main>
      </>
    );
  }
  if (!trip || !settings) return null;

  function updateSetting(field, value) {
    setSettings((current) => ({ ...current, [field]: value }));
  }

  async function saveSettings(event) {
    event.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      const budgetRaw = settings.budgetLimit;
      await api.updateTrip(trip._id, {
        title: settings.title,
        startDate: settings.startDate,
        endDate: settings.endDate,
        currency: settings.currency,
        budgetLimit: budgetRaw === "" ? null : toMoney(budgetRaw, "Budget"),
      });
      await reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeTrip() {
    if (!window.confirm(`Delete ${trip.title}?`)) return;
    try {
      await api.deleteTrip(trip._id);
      navigate("/");
    } catch (err) {
      setFormError(err.message);
    }
  }

  return (
    <>
      <Topbar />
      <main className="workspace">
        <header className="trip-head">
          <div>
            <Link to="/" className="back-link">All trips</Link>
            <h1>{trip.title}</h1>
            <p>{formatRange(trip.startDate, trip.endDate)}</p>
          </div>
        </header>
        <BudgetBar budget={trip.budget} currency={trip.currency} />
        <form className="panel settings" onSubmit={saveSettings}>
          <div className="panel-head">
            <h2>Trip settings</h2>
            <p>Changing the dates keeps activities that still fall inside the range and drops the rest.</p>
          </div>
          {formError && <p className="banner" role="alert">{formError}</p>}
          <div className="settings-grid">
            <label className="field">
              <span>Title</span>
              <input value={settings.title} onChange={(event) => updateSetting("title", event.target.value)} required />
            </label>
            <label className="field">
              <span>Start</span>
              <input type="date" value={settings.startDate} onChange={(event) => updateSetting("startDate", event.target.value)} required />
            </label>
            <label className="field">
              <span>End</span>
              <input type="date" value={settings.endDate} onChange={(event) => updateSetting("endDate", event.target.value)} required />
            </label>
            <label className="field">
              <span>Currency</span>
              <select value={settings.currency} onChange={(event) => updateSetting("currency", event.target.value)}>
                <option value="INR">INR</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </label>
            <label className="field">
              <span>Budget limit</span>
              <input
                value={settings.budgetLimit}
                onChange={(event) => updateSetting("budgetLimit", event.target.value)}
                inputMode="decimal"
                placeholder="Optional"
              />
            </label>
          </div>
          <div className="row-actions">
            <button className="btn primary" type="submit" disabled={busy}>Save settings</button>
            <button className="btn danger" type="button" onClick={removeTrip}>Delete trip</button>
          </div>
        </form>
        <div className="split">
          <MapView destinations={trip.destinations} onSelect={setSelectedId} />
          <div className="stack">
            <PlaceSearch tripId={trip._id} onChange={reload} />
            <DestinationList trip={trip} selectedId={selectedId} onSelect={setSelectedId} onChange={reload} />
          </div>
        </div>
        <Timeline trip={trip} onChange={reload} />
        <div className="split">
          <PackingList trip={trip} onChange={reload} />
          <Contacts trip={trip} onChange={reload} />
        </div>
        <Documents trip={trip} onChange={reload} />
      </main>
      {!chatOpen && (
        <button type="button" className="assistant-launch" onClick={() => setChatOpen(true)}>
          Assistant
        </button>
      )}
      <ChatDrawer
        open={chatOpen}
        trip={trip}
        onClose={() => setChatOpen(false)}
        onTripChange={reload}
      />
    </>
  );
}
