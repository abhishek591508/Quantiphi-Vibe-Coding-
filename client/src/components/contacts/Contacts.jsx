import { useState } from "react";
import { api } from "../../api";

const empty = { name: "", phone: "", note: "" };

export function Contacts({ trip, onChange }) {
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const contacts = trip.contacts || [];

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function add(event) {
    event.preventDefault();
    setError("");
    try {
      await api.addContact(trip._id, form);
      setForm(empty);
      await onChange();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(contact) {
    setError("");
    try {
      await api.deleteContact(trip._id, contact._id);
      await onChange();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Emergency contacts</h2>
        <p>Hotel, host, or someone at home. The number is a tap-to-call link.</p>
      </div>
      {error && <p className="banner" role="alert">{error}</p>}
      <ul className="check-list">
        {contacts.map((contact) => (
          <li key={contact._id}>
            <div>
              <strong>{contact.name}</strong>
              <a href={`tel:${contact.phone}`}>{contact.phone}</a>
              {contact.note && <span className="meta">{contact.note}</span>}
            </div>
            <button type="button" className="btn danger" onClick={() => remove(contact)}>Remove</button>
          </li>
        ))}
      </ul>
      {contacts.length === 0 && <p className="hint">No contacts saved.</p>}
      <form className="stack-form" onSubmit={add}>
        <label className="field">
          <span>Name</span>
          <input value={form.name} onChange={(event) => update("name", event.target.value)} required />
        </label>
        <label className="field">
          <span>Phone</span>
          <input value={form.phone} onChange={(event) => update("phone", event.target.value)} required />
        </label>
        <label className="field">
          <span>Note</span>
          <input value={form.note} onChange={(event) => update("note", event.target.value)} placeholder="Hotel front desk" />
        </label>
        <button className="btn primary" type="submit">Save contact</button>
      </form>
    </section>
  );
}
