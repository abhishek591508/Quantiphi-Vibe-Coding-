import { useState } from "react";
import { api } from "../../api";

export function Documents({ trip, onChange }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      await api.uploadDocument(trip._id, file);
      await onChange();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(document) {
    if (!window.confirm(`Delete ${document.originalName}?`)) return;
    setBusy(true);
    setError("");
    try {
      await api.deleteDocument(trip._id, document._id);
      await onChange();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Documents</h2>
        <p>PDFs and text files are stored, and their text is extracted for the document assistant. Images are stored without text.</p>
      </div>
      {error && <p className="banner" role="alert">{error}</p>}
      <label className="btn ghost file-btn">
        {busy ? "Uploading…" : "Upload a file"}
        <input type="file" accept=".pdf,.txt,.md,.png,.jpg,.jpeg,.webp" onChange={upload} disabled={busy} />
      </label>
      {trip.documents.length === 0 ? (
        <p className="hint">No documents yet.</p>
      ) : (
        <ul className="doc-list">
          {trip.documents.map((document) => (
            <li key={document._id}>
              <div>
                <a href={api.documentFileUrl(trip._id, document._id)} target="_blank" rel="noreferrer">
                  {document.originalName}
                </a>
                <p>{document.hasText ? document.extractedTextPreview : "No text extracted."}</p>
              </div>
              <button type="button" className="btn danger" disabled={busy} onClick={() => remove(document)}>Delete</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
