import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api";
import { formatMoney } from "../../format";

export function ChatDrawer({ open, trip, onClose, onTripChange }) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState("itinerary");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const messagesQuery = useQuery({
    queryKey: ["messages", trip._id, mode],
    queryFn: () => api.listMessages(trip._id, mode),
    enabled: open,
  });

  useEffect(() => {
    if (!open) return undefined;
    function onKey(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const messages = messagesQuery.data?.messages || [];

  async function send(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "itinerary") await api.askItinerary(trip._id, text);
      else await api.askDocuments(trip._id, text);
      setText("");
      await queryClient.invalidateQueries({ queryKey: ["messages", trip._id, mode] });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function accept(message) {
    setBusy(true);
    setError("");
    try {
      await api.acceptSuggestion(trip._id, message._id);
      await onTripChange();
      await queryClient.invalidateQueries({ queryKey: ["messages", trip._id, mode] });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function dismiss(message) {
    setBusy(true);
    setError("");
    try {
      await api.dismissSuggestion(trip._id, message._id);
      await queryClient.invalidateQueries({ queryKey: ["messages", trip._id, mode] });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="drawer-backdrop" aria-label="Close assistant" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="assistant-title">
        <div className="drawer-head">
          <h2 id="assistant-title">Assistant</h2>
          <button type="button" className="btn ghost" onClick={onClose}>Close</button>
        </div>
        <div className="mode-switch" role="tablist">
          <button type="button" role="tab" aria-selected={mode === "itinerary"} onClick={() => setMode("itinerary")}>Copilot</button>
          <button type="button" role="tab" aria-selected={mode === "documents"} onClick={() => setMode("documents")}>Documents</button>
        </div>
        <p className="hint drawer-hint">
          {mode === "itinerary"
            ? "Suggestions stay in this chat until you add them. Accept uses the same save path as the timeline."
            : "Answers are limited to text extracted from PDFs and text files on this trip."}
        </p>
        <div className="thread">
          {messagesQuery.isLoading && <p className="hint">Loading the conversation…</p>}
          {messages.length === 0 && !messagesQuery.isLoading && <p className="hint">No messages yet.</p>}
          {messages.map((message) => (
            <article key={message._id} className={`bubble ${message.role}`}>
              <p>{message.content}</p>
              {message.proposal?.activities?.length > 0 && (
                <ul className="proposal">
                  {message.proposal.activities.map((activity, index) => (
                    <li key={`${activity.date}-${activity.title}-${index}`}>
                      <strong>{activity.date}</strong> {activity.startTime} {activity.title}
                      {activity.estimatedCost ? ` · ${formatMoney(activity.estimatedCost, trip.currency)}` : ""}
                    </li>
                  ))}
                </ul>
              )}
              {message.proposalStatus === "pending" && (
                <div className="row-actions">
                  <button type="button" className="btn primary" disabled={busy} onClick={() => accept(message)}>Add to timeline</button>
                  <button type="button" className="btn ghost" disabled={busy} onClick={() => dismiss(message)}>Dismiss</button>
                </div>
              )}
              {message.proposalStatus === "accepted" && <p className="meta">Added to the timeline.</p>}
              {message.proposalStatus === "dismissed" && <p className="meta">Dismissed.</p>}
            </article>
          ))}
        </div>
        {error && <p className="banner" role="alert">{error}</p>}
        <form className="composer" onSubmit={send}>
          <label className="field">
            <span className="sr-only">Message</span>
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={3}
              required
              placeholder={mode === "itinerary"
                ? "Plan a slow morning on the first day, under 1500."
                : "What time is hotel check-in?"}
            />
          </label>
          <button className="btn primary" type="submit" disabled={busy}>{busy ? "Working…" : "Send"}</button>
        </form>
      </aside>
    </>
  );
}
