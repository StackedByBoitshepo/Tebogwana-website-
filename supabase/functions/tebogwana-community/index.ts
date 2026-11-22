// Anonymous-only bridge. No Auth admin API, arbitrary RPC names, identities or logging.
// The gateway verifies the project JWT; Next forwards a public anon JWT, never a learner session.
const endpoint = Deno.env.get("SUPABASE_URL")!;
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const headers = {
  "Content-Type": "application/json",
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
};
async function rpc(name: string, args: Record<string, unknown>) {
  const response = await fetch(`${endpoint}/rest/v1/rpc/tebogwana_${name}`, {
    method: "POST",
    headers: {
      apikey: service,
      Authorization: `Bearer ${service}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Unavailable");
  return await response.json();
}
// Remove every ancillary PNG chunk, including EXIF/text metadata, on direct requests too.
function evidence(value: unknown) {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string" || value.length > 1400000)
    throw new Error("Invalid image");
  const bytes = Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
  if (
    bytes.length > 1048576 ||
    bytes.slice(0, 8).join(",") !== "137,80,78,71,13,10,26,10"
  )
    throw new Error("Invalid PNG");
  const view = new DataView(bytes.buffer),
    parts = [bytes.slice(0, 8)];
  let pos = 8,
    ended = false,
    seenHeader = false,
    seenData = false;
  while (pos + 12 <= bytes.length) {
    const length = view.getUint32(pos),
      end = pos + 12 + length;
    if (end > bytes.length) throw new Error("Invalid PNG");
    const type = String.fromCharCode(...bytes.slice(pos + 4, pos + 8));
    if (!seenHeader && type !== "IHDR") throw new Error("Invalid PNG");
    if (type === "IHDR") {
      if (
        seenHeader ||
        length !== 13 ||
        view.getUint32(pos + 8) < 1 ||
        view.getUint32(pos + 12) < 1 ||
        view.getUint32(pos + 8) > 1400 ||
        view.getUint32(pos + 12) > 1400
      )
        throw new Error("Invalid dimensions");
      seenHeader = true;
    }
    if (type === "IDAT") seenData = true;
    if (["IHDR", "PLTE", "tRNS", "IDAT", "IEND"].includes(type))
      parts.push(bytes.slice(pos, end));
    pos = end;
    if (type === "IEND") {
      ended = true;
      break;
    }
  }
  if (!ended || !seenData || pos !== bytes.length)
    throw new Error("Invalid PNG");
  let binary = "";
  for (const part of parts)
    for (const byte of part) binary += String.fromCharCode(byte);
  return btoa(binary);
}
Deno.serve(async (request) => {
  if (request.method !== "POST")
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers,
    });
  try {
    const reader = request.body?.getReader();
    if (!reader) throw new Error("Missing body");
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 1450000) {
          await reader.cancel();
          throw new Error("Too large");
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    const joined = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      joined.set(chunk, offset);
      offset += chunk.length;
    }
    const body = JSON.parse(new TextDecoder().decode(joined));
    if (
      Object.keys(body).some((k) => !["action", "args"].includes(k)) ||
      !body.args ||
      Array.isArray(body.args) ||
      typeof body.args !== "object"
    )
      throw new Error("Invalid body");
    if (body.action === "check") {
      if (
        Object.keys(body.args).length !== 1 ||
        !/^[a-f0-9]{64}$/.test(body.args.p_hash)
      )
        throw new Error("Invalid reference");
      return new Response(
        JSON.stringify({ data: await rpc("check_safety_reply", body.args) }),
        { headers },
      );
    }
    if (body.action !== "submit") throw new Error("Invalid action");
    if (!(await rpc("reporting_ready", {})))
      return new Response(
        JSON.stringify({ error: "Online reporting is closed" }),
        { status: 503, headers },
      );
    if (
      Object.keys(body.args).some(
        (k) =>
          ![
            "p_hash",
            "p_type",
            "p_location",
            "p_happened",
            "p_involved",
            "p_description",
            "p_evidence",
          ].includes(k),
      ) ||
      !/^[a-f0-9]{64}$/.test(body.args.p_hash)
    )
      throw new Error("Invalid report");
    body.args.p_evidence = evidence(body.args.p_evidence);
    await rpc("submit_safety_report", body.args);
    return new Response(JSON.stringify({ data: true }), {
      status: 201,
      headers,
    });
  } catch {
    return new Response(
      JSON.stringify({ error: "The request could not be completed" }),
      { status: 400, headers },
    );
  }
});
