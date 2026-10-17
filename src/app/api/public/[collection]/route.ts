import { browsePublic } from "@/lib/content";
import { publicCollections, publicBrowseParams } from "@/lib/browse";
import { apiError, HttpError } from "@/lib/access";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ collection: string }> },
) {
  try {
    const { collection } = await params;
    if (
      !publicCollections.includes(
        collection as (typeof publicCollections)[number],
      )
    )
      throw new HttpError(404, "Collection not found.");
    const filters = publicBrowseParams(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (
      collection !== "events" &&
      (filters.month || filters.view === "calendar")
    )
      throw new HttpError(400, "Calendar filters apply only to events.");
    const result = await browsePublic(collection, filters);
    return Response.json(result, {
      status: result.state === "ready" ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    return apiError(e);
  }
}
