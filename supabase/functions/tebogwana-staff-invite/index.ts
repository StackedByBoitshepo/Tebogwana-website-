// School sign-in codes: accept an invitation, or sign in again, by email.
//
// Braintiq is left alone by design. This never changes Auth settings or
// templates and never touches a password anyone can use. Only an address the
// school has invited, or one with an active school role, is ever sent a code.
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
// Manrope matches omnitechworks.com but almost no mail client will load it, so
// the fallbacks are what most people actually see.
const font =
  "'Manrope',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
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

// Names are typed by an administrator, so they are text, never markup.
const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

async function sendCode(
  email: string,
  name: string,
  code: string,
  invited: boolean,
) {
  const intro = invited
    ? "You have been invited to the staff portal. Enter this code to open your account."
    : "Enter this code on the school portal to sign in.";
  const spaced = `${code.slice(0, 3)} ${code.slice(3)}`;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      ...(replyTo ? { reply_to: replyTo } : {}),
      subject: `${spaced} is your Tebogwana sign-in code`,
      text: [
        `Hello ${name},`,
        "",
        intro,
        "",
        `Your sign-in code is ${code}`,
        "",
        `It expires in ${VALID_MINUTES} minutes and works once.`,
        `Portal: ${portalUrl}`,
        "",
        "Not expecting this? Ignore the email and reply to let us know. We will never ask you for this code.",
        "",
        "---",
        "OmnitechWorks (Pty) Ltd, Pretoria, South Africa",
        "Sent on behalf of Tebogwana Engineering School of Specialisation.",
        "hello@omnitechworks.com",
        "Terms: https://omnitechworks.com/terms-of-service.html",
        "Privacy: https://omnitechworks.com/privacy-policy.html",
        "Policies: https://omnitechworks.com/legal",
      ]
        .filter(Boolean)
        .join("\n"),
      html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>Your sign-in code</title></head>
<body style="margin:0;padding:0;background:#f4f6f0;-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">Your code is ${spaced}. It expires in ${VALID_MINUTES} minutes.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f6f0">
<tr><td align="center" style="padding:40px 16px 48px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px">

<tr><td style="padding:0 2px 20px">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="vertical-align:middle"><img src="https://omnitechworks.com/favicon.png" width="30" height="30" alt="" style="display:block;border:0;border-radius:7px"></td>
<td style="vertical-align:middle;padding-left:9px;font:700 17px/30px ${font};color:#183e3f;letter-spacing:-0.3px">Omnitech<span style="font-weight:500;color:#5a7a6b">Works.</span></td>
</tr></table>
</td></tr>

<tr><td style="background:#ffffff;border:1px solid #e4e9df;border-radius:16px;padding:36px 32px 30px">

<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="width:36px;height:3px;background:#183e3f;line-height:3px;font-size:0">&nbsp;</td></tr></table>
<p style="margin:18px 0 0;font:600 10px/1.5 ${font};color:#8a9a90;letter-spacing:1.8px;text-transform:uppercase">Tebogwana Engineering School</p>
<h1 style="margin:8px 0 0;font:700 28px/1.25 ${font};color:#182c2d;letter-spacing:-0.6px">Your sign-in code</h1>
<p style="margin:14px 0 0;font:400 15px/1.7 ${font};color:#55685e">Hello ${escape(name)}. ${intro}</p>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 0"><tr>
<td align="center" style="background:#eef3e9;border:1px solid #dde6d4;border-radius:12px;padding:26px 16px 20px">
<div style="font:700 34px/1.1 ${font};color:#183e3f;letter-spacing:7px;text-indent:7px;white-space:nowrap">${code.slice(0, 3)}<span style="padding-left:14px">${code.slice(3)}</span></div>
<div style="margin-top:14px;font:500 12px/1.5 ${font};color:#7b8e82">Expires in ${VALID_MINUTES} minutes &middot; works once</div>
<div style="margin-top:6px;font:400 11px/1.5 ${font};color:#9aa89f">Select the code to copy it</div>
</td></tr></table>

<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 0"><tr><td style="background:#183e3f;border-radius:999px"><a href="${portalUrl}" style="display:inline-block;padding:13px 28px;font:600 15px/1 ${font};color:#ffffff;text-decoration:none">Open the school portal</a></td></tr></table>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:30px 0 0"><tr>
<td style="border-top:1px solid #eef1ea;padding-top:20px">
<p style="margin:0;font:400 13px/1.7 ${font};color:#8a9a90">Not expecting this? Ignore the email and reply to let us know. We will never ask you for this code.</p>
</td></tr></table>

</td></tr>

<tr><td align="center" style="padding:26px 20px 0">
<p style="margin:0 0 6px;font:400 12px/1.75 ${font};color:#8a9a90">Sent by <span style="color:#5a7a6b;font-weight:600">OmnitechWorks (Pty) Ltd</span>, Pretoria, South Africa<br>on behalf of Tebogwana Engineering School of Specialisation</p>
<p style="margin:0 0 12px;font:400 12px/1.75 ${font}"><a href="mailto:hello@omnitechworks.com" style="color:#5a7a6b;text-decoration:none">hello@omnitechworks.com</a></p>
<p style="margin:0;font:400 12px/1.75 ${font};color:#aab6ad">
<a href="https://omnitechworks.com/terms-of-service.html" style="color:#7b8e82;text-decoration:none">Terms</a>
<span style="color:#cbd5c8">&nbsp;&nbsp;&middot;&nbsp;&nbsp;</span>
<a href="https://omnitechworks.com/privacy-policy.html" style="color:#7b8e82;text-decoration:none">Privacy</a>
<span style="color:#cbd5c8">&nbsp;&nbsp;&middot;&nbsp;&nbsp;</span>
<a href="https://omnitechworks.com/legal" style="color:#7b8e82;text-decoration:none">Policies</a>
</p>
<p style="margin:14px 0 0;font:400 11px/1.6 ${font};color:#b6c1b8">&copy; 2026 OmnitechWorks (Pty) Ltd &middot; a one-time account message, not marketing</p>
</td></tr>

</table>
</td></tr></table></body></html>`,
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
type Checked = {
  status: string;
  kind: string;
  display_name: string;
  user_id: string | null;
  confirmed: boolean | null;
  role?: string;
};

async function requestCode(email: string) {
  const code = newCode();
  const issued: Issued = await rpc("issue_school_code", {
    p_email: email,
    p_hash: await digest(email, code),
    p_minutes: VALID_MINUTES,
  });
  if (issued?.status !== "issued") return;
  await sendCode(
    email,
    issued.display_name || "there",
    code,
    issued.kind === "invite",
  );
  await rpc("mark_school_code_sent", {
    p_email: email,
    p_minutes: VALID_MINUTES,
  });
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
    // The reason is logged without the address, so a configuration fault shows
    // in the function logs instead of silently doing nothing.
    const work = email
      ? requestCode(email).catch((error) =>
          console.error(
            "code request failed:",
            error instanceof Error ? error.message : "unknown error",
          ),
        )
      : Promise.resolve();
    // The public form is answered at once, so neither the reply nor how long it
    // took says whether the address is known. An administrator's resend waits.
    if (body.wait === true) await work;
    else EdgeRuntime.waitUntil(work);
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
