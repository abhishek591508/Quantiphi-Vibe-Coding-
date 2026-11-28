import { config } from "../config.js";
import { fail } from "../errors.js";

const SEARCH_URL = "https://places.googleapis.com/v1/places:searchText";
const SEARCH_MASK = "places.id,places.displayName,places.formattedAddress,places.rating,places.location";
const DETAIL_MASK = "id,displayName,formattedAddress,rating,location";

function requireKey() {
  if (!config.googlePlacesKey) {
    throw fail(
      503,
      "PLACES_UNAVAILABLE",
      "Set GOOGLE_PLACES_API_KEY in server/.env and enable Places API (New)."
    );
  }
}

function toPlace(place) {
  const lat = place.location?.latitude;
  const lng = place.location?.longitude;
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  return {
    placeId: String(place.id || "").replace(/^places\//, ""),
    name: place.displayName?.text || "Untitled place",
    address: place.formattedAddress || "",
    lat,
    lng,
    rating: typeof place.rating === "number" ? place.rating : null,
    notes: "",
  };
}

async function googleFetch(url, options) {
  let response;
  try {
    response = await fetch(url, { ...options, signal: AbortSignal.timeout(12000) });
  } catch {
    throw fail(502, "PLACES_ERROR", "Google Places did not respond.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw fail(502, "PLACES_ERROR", data.error?.message || "Google Places rejected the request.");
  }
  return data;
}

export async function searchPlaces(query) {
  requireKey();
  const text = query.trim();
  if (text.length < 2) {
    throw fail(400, "VALIDATION", "Type at least 2 characters to search.");
  }

  const data = await googleFetch(SEARCH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": config.googlePlacesKey,
      "X-Goog-FieldMask": SEARCH_MASK,
    },
    body: JSON.stringify({ textQuery: text, pageSize: 6 }),
  });

  return (data.places || []).map(toPlace).filter(Boolean);
}

export async function fetchPlace(placeId) {
  requireKey();
  const id = placeId.replace(/^places\//, "");
  const data = await googleFetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}`, {
    headers: {
      "X-Goog-Api-Key": config.googlePlacesKey,
      "X-Goog-FieldMask": DETAIL_MASK,
    },
  });
  const place = toPlace(data);
  if (!place) {
    throw fail(502, "PLACES_ERROR", "Google did not return coordinates for that place.");
  }
  return place;
}
