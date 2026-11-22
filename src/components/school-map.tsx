"use client";
import { useState } from "react";
import { schoolDirections } from "@/lib/directions";
export function SchoolMap({ address, url }: { address: string; url: string }) {
  const [loaded, setLoaded] = useState(false);
  const directions = schoolDirections();
  return (
    <section className="school-map" aria-label="School location">
      <details className="directions-picker">
        <summary className="button button-navy">Get directions ↗</summary>
        <div className="directions-options" aria-label="Choose a maps app">
          <a href={directions.google} rel="noopener noreferrer">
            Google Maps ↗
          </a>
          <a href={directions.apple} rel="noopener noreferrer">
            Apple Maps ↗
          </a>
        </div>
      </details>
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
            options above.
          </p>
        </div>
      )}
      <p className="caption">
        <a href={url} target="_blank" rel="noopener noreferrer">
          School location listing ↗
        </a>
      </p>
    </section>
  );
}
