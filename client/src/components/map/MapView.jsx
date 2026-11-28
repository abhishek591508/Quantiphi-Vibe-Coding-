import { useEffect, useRef, useState } from "react";

const mapsKey = import.meta.env.VITE_GOOGLE_MAPS_KEY || "";
let mapsPromise;

function loadGoogleMaps(key) {
  if (window.google?.maps) return Promise.resolve();
  if (!mapsPromise) {
    mapsPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}`;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("The Google Maps script did not load."));
      document.head.appendChild(script);
    });
  }
  return mapsPromise;
}

export function MapView({ destinations, onSelect }) {
  const frame = useRef(null);
  const onSelectRef = useRef(onSelect);
  const destinationsRef = useRef(destinations);
  onSelectRef.current = onSelect;
  destinationsRef.current = destinations;
  const [loadError, setLoadError] = useState("");
  const pinKey = destinations.map((destination) => `${destination._id}:${destination.lat}:${destination.lng}:${destination.name}`).join("|");

  useEffect(() => {
    if (!mapsKey || !frame.current) return undefined;
    const currentDestinations = destinationsRef.current;
    let cancelled = false;
    loadGoogleMaps(mapsKey)
      .then(() => {
        if (cancelled || !frame.current) return;
        const first = currentDestinations[0];
        const map = new window.google.maps.Map(frame.current, {
          center: first ? { lat: first.lat, lng: first.lng } : { lat: 20, lng: 0 },
          zoom: first ? 12 : 2,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });
        if (currentDestinations.length === 0) return;
        const bounds = new window.google.maps.LatLngBounds();
        currentDestinations.forEach((destination) => {
          const marker = new window.google.maps.Marker({
            map,
            position: { lat: destination.lat, lng: destination.lng },
            title: destination.name,
          });
          marker.addListener("click", () => onSelectRef.current?.(destination._id));
          bounds.extend(marker.getPosition());
        });
        if (currentDestinations.length > 1) map.fitBounds(bounds);
      })
      .catch((error) => {
        if (!cancelled) setLoadError(error.message);
      });
    return () => {
      cancelled = true;
    };
  }, [pinKey]);

  return (
    <section className="panel map-panel">
      <div className="panel-head">
        <h2>Map</h2>
        <p>Pins come from the coordinates saved on this trip.</p>
      </div>
      {mapsKey && !loadError ? (
        <div ref={frame} className="map-frame" />
      ) : (
        <div className="map-fallback">
          <p>{loadError || "Add VITE_GOOGLE_MAPS_KEY in client/.env to draw the map. Restart Vite after you save the file."}</p>
          {destinations.length === 0 ? (
            <p>No pins yet.</p>
          ) : (
            <ul className="pin-list">
              {destinations.map((destination) => (
                <li key={destination._id}>
                  <button type="button" onClick={() => onSelect?.(destination._id)}>
                    {destination.name}
                    <span>{destination.lat.toFixed(4)}, {destination.lng.toFixed(4)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
