// School sign-in codes: accept an invitation, or sign in again, by email.
//
// Braintiq is left alone by design. This never changes Auth settings or
// templates and never touches a password anyone can use. Only an address the
// school has invited, or one with an active school role, is ever sent a code.
import { codeEmail, invitationEmail, type Message } from "./email.ts";

const endpoint = Deno.env.get("SUPABASE_URL")!;
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const resendKey = Deno.env.get("RESEND_API_KEY")!;
// Codes are six digits, so the stored hash is keyed. Without this a copy of the
// table would be a one-million-guess offline search.
const pepper = Deno.env.get("INVITE_CODE_PEPPER")!;
const from =
  Deno.env.get("INVITE_FROM") ??
  "Tebogwana School Portal <no-reply@omnitechworks.com>";
// No default: while this is private, replies must not land in the school's
// public mailbox. Unset means the message carries no reply-to at all.
const replyTo = Deno.env.get("INVITE_REPLY_TO") ?? "";
const portalUrl =
  Deno.env.get("INVITE_PORTAL_URL") ||
  "https://tebogwana-portal.vercel.app/login";
const VALID_MINUTES = 15;
// Without these nothing can be sent, and the reply below is deliberately silent,
// so say so once at boot rather than leaving an invisible failure.
if (!resendKey || !pepper)
  console.error(
    "tebogwana-staff-invite: RESEND_API_KEY and INVITE_CODE_PEPPER must be set before any invitation can be sent.",
  );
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
  const text = await response.text();
  if (!response.ok) {
    let message = "Unavailable";
    try {
      message = JSON.parse(text).message || message;
    } catch {
      // Keep the generic message.
    }
    throw new Error(message);
  }
  return text ? JSON.parse(text) : null;
}

async function digest(email: string, code: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pepper),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${email}:${code}`),
  );
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function newCode() {
  const bytes = new Uint32Array(1);
  // Rejection sampling keeps every six-digit code equally likely.
  do crypto.getRandomValues(bytes);
  while (bytes[0] >= 4294000000);
  return String(bytes[0] % 1000000).padStart(6, "0");
}

function cleanEmail(value: unknown) {
  if (typeof value !== "string" || value.length > 254) return null;
  const mail = value.trim().toLowerCase();
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail) ? mail : null;
}

async function send(to: string, message: Message) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      ...(replyTo ? { reply_to: replyTo } : {}),
      ...message,
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Delivery failed");
}

async function auth(path: string, method: string, body: unknown) {
  const response = await fetch(`${endpoint}/auth/v1/admin/${path}`, {
    method,
    headers: {
      apikey: service,
      Authorization: `Bearer ${service}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`Auth ${path.split("/")[0]} failed`);
  return await response.json();
}

type Issued = { status: string; kind: string; display_name: string } | null;
type Invited = { status: string; display_name: string; role: string } | null;
type Checked = {
  status: string;
  kind: string;
  display_name: string;
  user_id: string | null;
  confirmed: boolean | null;
  role?: string;
};

// Settles what the page may say before anything is sent. The email itself
// follows in the background, so nobody waits for it.
async function requestCode(email: string, source: string) {
  const code = newCode();
  const issued: Issued = await rpc("issue_school_code", {
    p_email: email,
    p_hash: await digest(email, code),
    p_minutes: VALID_MINUTES,
  });
  if (!issued) {
    const plain = await rpc("may_say_unlisted", {
      p_source: await digest("source", source),
    });
    return { unlisted: plain === true };
  }
  if (issued.status === "issued")
    EdgeRuntime.waitUntil(
      deliverCode(email, code, issued).catch(report("request")),
    );
  return { unlisted: false };
}

async function deliverCode(
  email: string,
  code: string,
  issued: NonNullable<Issued>,
) {
  await send(
    email,
    codeEmail({
      name: issued.display_name || "there",
      code,
      minutes: VALID_MINUTES,
      joining: issued.kind === "invite",
      portal: portalUrl,
    }),
  );
  await rpc("mark_school_code_sent", {
    p_email: email,
    p_minutes: VALID_MINUTES,
  });
}

// What an administrator sends. The invited person asks for their own code when
// they are ready, because one sent now would run out before they read it.
async function invite(email: string) {
  const issued: Invited = await rpc("issue_staff_invitation", {
    p_email: email,
  });
  if (issued?.status !== "issued") return;
  await send(
    email,
    invitationEmail({
      name: issued.display_name || "there",
      email,
      role: issued.role,
      portal: portalUrl,
    }),
  );
  // Zero minutes: it was sent, and there is no code waiting to be used.
  await rpc("mark_school_code_sent", { p_email: email, p_minutes: 0 });
}

async function redeem(email: string, code: string) {
  const checked: Checked = await rpc("check_school_code", {
    p_email: email,
    p_hash: await digest(email, code),
  });
  if (checked?.status !== "ok") return null;
  let role = checked.role;
  if (checked.kind === "invite") {
    let id = checked.user_id;
    if (!id)
      id = (
        await auth("users", "POST", {
          email,
          email_confirm: true,
          user_metadata: { display_name: checked.display_name },
        })
      ).id;
    else if (!checked.confirmed)
      // Somebody registered this address and never proved they own it. Whoever
      // that was may know its password, so it is replaced before the account
      // is confirmed for the person who did prove it.
      await auth(`users/${id}`, "PUT", {
        password: crypto.randomUUID() + crypto.randomUUID(),
        email_confirm: true,
      });
    role = await rpc("accept_staff_invitation", { p_email: email, p_user: id });
  }
  // Traded for a session on the site's own server. It never reaches a browser.
  const link = await auth("generate_link", "POST", {
    type: "magiclink",
    email,
  });
  const token = link.hashed_token ?? link.properties?.hashed_token;
  if (!token) throw new Error("No sign-in token");
  return { role, token: String(token) };
}

declare const EdgeRuntime: { waitUntil(work: Promise<unknown>): void };

// The reason is logged without the address, so a configuration fault shows in
// the function logs instead of silently doing nothing.
const report = (action: string) => (error: unknown) =>
  console.error(
    `${action} failed:`,
    error instanceof Error ? error.message : "unknown error",
  );

const reply = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers });

Deno.serve(async (request) => {
  if (request.method !== "POST")
    return reply({ error: "Method not allowed" }, 405);
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return reply({ error: "Invalid request" }, 400);
  }
  const email = cleanEmail(body.email);

  if (body.action === "request") {
    if (!email) return reply({ error: "Invalid email address" }, 400);
    const source =
      typeof body.source === "string" ? body.source.slice(0, 100) : "";
    try {
      const result = await requestCode(email, source);
      return reply({ data: result }, 202);
    } catch (error) {
      report("request")(error);
      return reply({ error: "Unavailable" }, 503);
    }
  }

  // An administrator's page waits, to report whether the invitation went.
  if (body.action === "invite") {
    if (email) await invite(email).catch(report("invite"));
    return reply({ data: true }, 202);
  }

  if (body.action === "redeem") {
    const code =
      typeof body.code === "string" ? body.code.replace(/\D/g, "") : "";
    // One message for wrong, expired, used up and unknown, for the same reason.
    const refused = reply(
      {
        error:
          "That code is not right or has expired. Check the newest email, or send a new code.",
      },
      400,
    );
    if (!email || !/^\d{6}$/.test(code)) return refused;
    try {
      const session = await redeem(email, code);
      return session ? reply({ data: session }, 200) : refused;
    } catch (error) {
      const raw = error instanceof Error ? error.message : "unknown error";
      console.error("code redemption failed:", raw);
      return reply(
        {
          error: raw.includes("already has a school role")
            ? "This address already has a learner or parent account. Ask the school office to change its role."
            : "Your code was right, but we could not sign you in. Please send a new code and try again.",
        },
        raw.includes("already has a school role") ? 409 : 503,
      );
    }
  }
  return reply({ error: "Invalid action" }, 400);
});
