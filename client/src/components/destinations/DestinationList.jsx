import { useEffect, useState } from "react";
import { api } from "../../api";

export function DestinationList({ trip, selectedId, onSelect, onChange }) {
  useEffect(() => {
    if (!selectedId) return;
    document.getElementById(`dest-${selectedId}`)?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  if (trip.destinations.length === 0) {
    return (
      <section className="panel">
        <h2>Destinations</h2>
        <p className="hint">Places you add show up here and as pins. Notes stay on the destination, separate from the daily timeline.</p>
      </section>
    );
  }

  return (
    <section className="stack">
      {trip.destinations.map((destination) => (
        <DestinationCard
          key={destination._id}
          tripId={trip._id}
          destination={destination}
          selected={destination._id === selectedId}
          onSelect={onSelect}
          onChange={onChange}
        />
      ))}
    </section>
  );
}

function DestinationCard({ tripId, destination, selected, onSelect, onChange }) {
  const [notes, setNotes] = useState(destination.notes || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setNotes(destination.notes || "");
  }, [destination.notes]);

  async function saveNotes(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.updateDestination(tripId, destination._id, { notes });
      await onChange();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Remove ${destination.name} from this trip?`)) return;
    setBusy(true);
    setError("");
    try {
      await api.deleteDestination(tripId, destination._id);
      await onChange();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <article id={`dest-${destination._id}`} className={`card${selected ? " is-selected" : ""}`}>
      <button type="button" className="card-select" onClick={() => onSelect(destination._id)}>
        <h3>{destination.name}</h3>
        <p>{destination.address || "No address"}</p>
      </button>
      <p className="meta">
        {destination.rating != null ? `${destination.rating.toFixed(1)} / 5` : "No rating"}
        {" · "}
        {destination.placeId ? "Google Places" : "Custom pin"}
        {" · "}
        {destination.lat.toFixed(4)}, {destination.lng.toFixed(4)}
      </p>
      {error && <p className="banner" role="alert">{error}</p>}
      <form onSubmit={saveNotes}>
        <label className="field">
          <span>Your notes</span>
          <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} />
        </label>
        <div className="row-actions">
          <button className="btn primary" type="submit" disabled={busy}>Save notes</button>
          <button className="btn danger" type="button" disabled={busy} onClick={remove}>Remove</button>
        </div>
      </form>
    </article>
  );
}
