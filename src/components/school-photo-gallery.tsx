import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { schoolPhotos } from "@/lib/school-photos";
export function SchoolPhotoGallery({ home = false }: { home?: boolean }) {
  const photos = home ? schoolPhotos.slice(0, 2) : schoolPhotos;
  return (
    <section
      className="school-photographs"
      aria-labelledby="school-photographs-title"
    >
      <header className="photograph-heading">
        <div>
          <p className="section-kicker">PEOPLE & PLACE</p>
          <h2 id="school-photographs-title">
            This is <i>Tebogwana.</i>
          </h2>
        </div>
        {home && (
          <Link className="editorial-link" href="/gallery">
            Explore the gallery <ArrowUpRight size={19} />
          </Link>
        )}
      </header>
      <div className="school-photo-grid">
        {photos.map((photo, index) => (
          <figure className={`school-photo photo-${photo.id}`} key={photo.id}>
            <Image
              src={photo.src}
              width={photo.width}
              height={photo.height}
              sizes={
                photo.id === "garden"
                  ? "(max-width: 800px) 100vw, 1000px"
                  : "(max-width: 700px) 100vw, (max-width: 1100px) 55vw, 720px"
              }
              alt={photo.alt}
              quality={85}
            />
            <figcaption>
              <span className="photo-number">0{index + 1}</span>
              <div>
                <h3>{photo.title}</h3>
                <p>
                  {photo.date} · Photo:{" "}
                  <a
                    href={photo.source}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {photo.credit}
                  </a>{" "}
                  / Google Maps
                </p>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
