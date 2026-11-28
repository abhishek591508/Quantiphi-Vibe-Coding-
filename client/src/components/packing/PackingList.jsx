import { useState } from "react";
import { api } from "../../api";

export function PackingList({ trip, onChange }) {
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");
  const items = trip.packingItems || [];
  const packed = items.filter((item) => item.packed).length;

  async function add(event) {
    event.preventDefault();
    setError("");
    try {
      await api.addPackingItem(trip._id, label);
      setLabel("");
      await onChange();
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggle(item) {
    setError("");
    try {
      await api.togglePackingItem(trip._id, item._id);
      await onChange();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(item) {
    setError("");
    try {
      await api.deletePackingItem(trip._id, item._id);
      await onChange();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Packing list</h2>
        <p>{packed} of {items.length} packed</p>
      </div>
      {error && <p className="banner" role="alert">{error}</p>}
      <ul className="check-list">
        {items.map((item) => (
          <li key={item._id}>
            <label>
              <input type="checkbox" checked={item.packed} onChange={() => toggle(item)} />
              <span className={item.packed ? "is-done" : ""}>{item.label}</span>
            </label>
            <button type="button" className="btn danger" onClick={() => remove(item)}>Remove</button>
          </li>
        ))}
      </ul>
      {items.length === 0 && <p className="hint">Nothing to pack yet.</p>}
      <form className="stack-form" onSubmit={add}>
        <label className="field">
          <span>Item</span>
          <input value={label} onChange={(event) => setLabel(event.target.value)} placeholder="Passport" required />
        </label>
        <button className="btn primary" type="submit">Add item</button>
      </form>
    </section>
  );
}
