import { FileText } from "lucide-react";
export function AssetPreview({
  id,
  mime,
  title,
  detail = false,
}: {
  id: string;
  mime?: string;
  title: string;
  detail?: boolean;
}) {
  if (mime?.startsWith("video/"))
    return (
      <video
        controls
        preload="metadata"
        aria-label={title}
        className={detail ? "article-image" : "w-full"}
      >
        <source src={`/api/media/${id}`} type={mime} />
        <a href={`/api/media/${id}`}>Download video</a>
      </video>
    );
  if (mime?.startsWith("image/"))
    return (
      <a
        className={detail ? "" : "media-preview"}
        href={`/api/media/${id}`}
        target="_blank"
        rel="noreferrer"
      >
        <img
          className={detail ? "article-image" : ""}
          src={`/api/media/${id}`}
          alt={title}
          loading="lazy"
        />
      </a>
    );
  return (
    <a
      className="media-preview text-link"
      href={`/api/media/${id}`}
      target="_blank"
      rel="noreferrer"
    >
      <FileText size={28} /> Open {title}
    </a>
  );
}
