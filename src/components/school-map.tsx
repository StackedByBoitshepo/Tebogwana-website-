"use client";
import { useState } from "react";
export function SchoolMap({ address, url }: { address: string; url: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <section className="school-map" aria-label="School location">
      <p>
        <a
          className="text-link"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Get directions in Google Maps ↗
        </a>
      </p>
      {loaded ? (
        <iframe
          title="Map showing Tebogwana Engineering School of Specialisation"
          src={`https://maps.google.com/maps?q=${encodeURIComponent(address + ", South Africa")}&z=16&output=embed`}
          loading="lazy"
          referrerPolicy="no-referrer"
          allowFullScreen
        />
      ) : (
        <div className="map-placeholder">
          <p>Find us in Ga-Rankuwa, Unit 7.</p>
          <button
            className="button button-outline"
            type="button"
            onClick={() => setLoaded(true)}
          >
            Load Google map
          </button>
          <p className="caption">
            Loading the map connects to Google. You can also use the directions
            link above.
          </p>
        </div>
      )}
    </section>
  );
}
