import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { pageAccess } from "@/lib/access";
import { configured } from "@/lib/supabase/server";
import { modules } from "@/lib/modules";
import { AssetPreview } from "@/components/asset-preview";
import { dateZA } from "@/lib/catalog";
import { valueName } from "@/lib/portal-words";
export default async function Preview({
  params,
}: {
  params: Promise<{ module: string; id: string }>;
}) {
  if (!configured()) return null;
  const { module, id } = await params;
  const config = Object.hasOwn(modules, module) ? modules[module] : undefined;
  if (!config?.publish || !z.string().uuid().safeParse(id).success) notFound();
  const { db, role } = await pageAccess();
  if (role === "educator" && !config.educator) notFound();
  const { data: record, error } = await db
    .from(module)
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error || !record) notFound();
  const { data: attachments } =
    module === "school_projects"
      ? await db
          .from("project_media")
          .select("id,title,media_id")
          .eq("project_id", id)
      : { data: [] };
  const assetIds = [
    record.media_id,
    ...(attachments || []).map((asset) => asset.media_id),
  ].filter(Boolean);
  const { data: assets } = assetIds.length
    ? await db.from("media_assets").select("id,mime_type").in("id", assetIds)
    : { data: [] };
  const mime = (id: string) =>
    assets?.find((asset) => asset.id === id)?.mime_type;
  return (
    <>
      <Link className="text-link" href={`/admin/${module}`}>
        ← Back to {config.label.toLowerCase()}
      </Link>
      <div className="role-note mt-6">
        Preview only. {valueName(record.status)}, visible to:{" "}
        {valueName(record.visibility).toLowerCase()}.
      </div>
      <article className="prose admin-preview">
        <h1>{record.title}</h1>
        {record.starts_at && (
          <p>
            {dateZA(record.starts_at, true)} · {record.location}
          </p>
        )}
        {record.media_id && (
          <AssetPreview
            id={record.media_id}
            mime={mime(record.media_id)}
            title={record.title}
            detail
          />
        )}
        {record.body
          ?.split(/\n\s*\n/)
          .map((paragraph: string, index: number) => (
            <p key={index}>{paragraph}</p>
          ))}
        {record.subjects && <p>Subjects: {record.subjects}</p>}
        {record.development_status && (
          <p>Development status: {record.development_status}</p>
        )}
        {record.video_url && (
          <a
            className="text-link"
            href={record.video_url}
            target="_blank"
            rel="noreferrer"
          >
            Open approved video ↗
          </a>
        )}
        {attachments?.map((asset) => (
          <figure key={asset.id}>
            <AssetPreview
              id={asset.media_id}
              mime={mime(asset.media_id)}
              title={asset.title}
              detail
            />
            <figcaption className="caption">{asset.title}</figcaption>
          </figure>
        ))}
      </article>
    </>
  );
}
