import { useState } from "react";
import { api } from "../../api";

export function PlaceSearch({ tripId, onChange }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [custom, setCustom] = useState({ name: "", address: "", lat: "", lng: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function search(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api.searchPlaces(query);
      setResults(data.places);
      if (data.places.length === 0) setError("No places matched that search.");
    } catch (err) {
      setResults([]);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function addPlace(placeId) {
    setBusy(true);
    setError("");
    try {
      await api.addDestination(tripId, { placeId });
      setResults([]);
      setQuery("");
      await onChange();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function addCustom(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const lat = Number(custom.lat);
      const lng = Number(custom.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        throw new Error("Enter a latitude and a longitude.");
      }
      await api.addDestination(tripId, {
        name: custom.name,
        address: custom.address,
        lat,
        lng,
      });
      setCustom({ name: "", address: "", lat: "", lng: "" });
      await onChange();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Add a place</h2>
        <p>Search uses Google Places. A custom pin uses the same destination record if you do not have a key yet.</p>
      </div>
      {error && <p className="banner" role="alert">{error}</p>}
      <form className="stack-form" onSubmit={search}>
        <label className="field">
          <span>Search</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Amber Fort, Jaipur" />
        </label>
        <button className="btn primary" type="submit" disabled={busy}>Search</button>
      </form>
      {results.length > 0 && (
        <ul className="results">
          {results.map((place) => (
            <li key={place.placeId}>
              <div>
                <strong>{place.name}</strong>
                <span>{place.address}</span>
              </div>
              <button type="button" className="btn ghost" disabled={busy} onClick={() => addPlace(place.placeId)}>Add</button>
            </li>
          ))}
        </ul>
      )}
      <form className="stack-form custom-pin" onSubmit={addCustom}>
        <h3>Pin by coordinates</h3>
        <label className="field">
          <span>Name</span>
          <input value={custom.name} onChange={(event) => setCustom({ ...custom, name: event.target.value })} required />
        </label>
        <label className="field">
          <span>Address</span>
          <input value={custom.address} onChange={(event) => setCustom({ ...custom, address: event.target.value })} />
        </label>
        <div className="pair">
          <label className="field">
            <span>Latitude</span>
            <input value={custom.lat} onChange={(event) => setCustom({ ...custom, lat: event.target.value })} inputMode="decimal" required />
          </label>
          <label className="field">
            <span>Longitude</span>
            <input value={custom.lng} onChange={(event) => setCustom({ ...custom, lng: event.target.value })} inputMode="decimal" required />
          </label>
        </div>
        <button className="btn ghost" type="submit" disabled={busy}>Add custom pin</button>
      </form>
    </section>
  );
}
