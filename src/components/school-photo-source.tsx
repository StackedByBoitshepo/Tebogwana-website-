import { ArrowUpRight, Camera } from "lucide-react";
export function SchoolPhotoSource() {
  return (
    <section
      className="school-photo-source"
      aria-labelledby="school-photo-source-title"
    >
      <Camera size={24} strokeWidth={1.4} aria-hidden="true" />
      <div>
        <p className="section-kicker">AROUND OUR SCHOOL</p>
        <h2 id="school-photo-source-title">Tebogwana, in pictures.</h2>
        <p>
          Explore photographs of the school and grounds in our Google Maps
          listing.
        </p>
        <a
          className="editorial-link"
          href="https://maps.app.goo.gl/RBLEKMSv7TLkdngj6"
          target="_blank"
          rel="noopener noreferrer"
        >
          View school photos on Google Maps <ArrowUpRight size={20} />
        </a>
        <p className="caption">
          Photographs remain on the original listing with their contributor
          credits.
        </p>
      </div>
    </section>
  );
}
