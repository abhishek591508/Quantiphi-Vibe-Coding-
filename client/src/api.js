const base = import.meta.env.VITE_API_URL || "";

async function request(path, options = {}) {
  const headers = new Headers(options.headers);
  let body;
  if (options.form) {
    body = options.form;
  } else if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.body);
  }

  const response = await fetch(`${base}${path}`, {
    method: options.method || "GET",
    credentials: "include",
    headers,
    body,
  });

  const type = response.headers.get("content-type") || "";
  const payload = type.includes("application/json") ? await response.json() : null;
  if (!response.ok) {
    const error = new Error(payload?.error?.message || `Request failed (${response.status}).`);
    error.code = payload?.error?.code || "HTTP";
    error.status = response.status;
    throw error;
  }
  return payload;
}

export const api = {
  health: () => request("/api/health"),
  me: () => request("/api/auth/me"),
  register: (body) => request("/api/auth/register", { method: "POST", body }),
  login: (body) => request("/api/auth/login", { method: "POST", body }),
  logout: () => request("/api/auth/logout", { method: "POST" }),

  listTrips: () => request("/api/trips"),
  createTrip: (body) => request("/api/trips", { method: "POST", body }),
  getTrip: (id) => request(`/api/trips/${id}`),
  updateTrip: (id, body) => request(`/api/trips/${id}`, { method: "PATCH", body }),
  deleteTrip: (id) => request(`/api/trips/${id}`, { method: "DELETE" }),

  searchPlaces: (q) => request(`/api/places/search?q=${encodeURIComponent(q)}`),
  addDestination: (id, body) => request(`/api/trips/${id}/destinations`, { method: "POST", body }),
  updateDestination: (id, destId, body) => request(`/api/trips/${id}/destinations/${destId}`, { method: "PATCH", body }),
  deleteDestination: (id, destId) => request(`/api/trips/${id}/destinations/${destId}`, { method: "DELETE" }),

  addActivity: (id, date, body) => request(`/api/trips/${id}/days/${date}/activities`, { method: "POST", body }),
  updateActivity: (id, date, activityId, body) => request(`/api/trips/${id}/days/${date}/activities/${activityId}`, { method: "PATCH", body }),
  deleteActivity: (id, date, activityId) => request(`/api/trips/${id}/days/${date}/activities/${activityId}`, { method: "DELETE" }),

  addPackingItem: (id, label) => request(`/api/trips/${id}/packing`, { method: "POST", body: { label } }),
  togglePackingItem: (id, itemId) => request(`/api/trips/${id}/packing/${itemId}`, { method: "PATCH" }),
  deletePackingItem: (id, itemId) => request(`/api/trips/${id}/packing/${itemId}`, { method: "DELETE" }),
  addContact: (id, body) => request(`/api/trips/${id}/contacts`, { method: "POST", body }),
  deleteContact: (id, contactId) => request(`/api/trips/${id}/contacts/${contactId}`, { method: "DELETE" }),

  uploadDocument: (id, file) => {
    const form = new FormData();
    form.append("file", file);
    return request(`/api/trips/${id}/documents`, { method: "POST", form });
  },
  deleteDocument: (id, docId) => request(`/api/trips/${id}/documents/${docId}`, { method: "DELETE" }),
  documentFileUrl: (id, docId) => `${base}/api/trips/${id}/documents/${docId}/file`,

  listMessages: (id, mode) => request(`/api/trips/${id}/assistant/messages?mode=${mode}`),
  askItinerary: (id, text) => request(`/api/trips/${id}/assistant/itinerary`, { method: "POST", body: { text } }),
  askDocuments: (id, text) => request(`/api/trips/${id}/assistant/documents`, { method: "POST", body: { text } }),
  acceptSuggestion: (id, messageId) => request(`/api/trips/${id}/assistant/messages/${messageId}/accept`, { method: "POST" }),
  dismissSuggestion: (id, messageId) => request(`/api/trips/${id}/assistant/messages/${messageId}/dismiss`, { method: "POST" }),
};
