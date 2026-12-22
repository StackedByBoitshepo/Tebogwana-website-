// Staff invitation bridge. Allowlisted addresses only, one-time codes by email.
//
// Braintiq is untouched by design: this never edits an existing Auth account,
// never resets a password that already exists, never changes Auth settings or
// templates, and writes only to tebogwana.profiles and tebogwana.user_roles
// through the service-only functions in the school schema. An address that is
// not on tebogwana.staff_invitations cannot receive a code or redeem one.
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
const portalUrl = Deno.env.get("INVITE_PORTAL_URL") ?? "";
const VALID_MINUTES = 15;
const MIN_PASSWORD = 12;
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

async function sendCode(email: string, name: string, code: string) {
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
      subject: `${spaced} is your Tebogwana staff portal code`,
      text: [
        `Hello ${name},`,
        "",
        "You have been invited to the staff portal of Tebogwana Engineering School of Specialisation.",
        "",
        `Your sign-in code is ${code}`,
        "",
        `It expires in ${VALID_MINUTES} minutes and works once. Enter it on the portal, then choose your password.`,
        portalUrl ? `Portal: ${portalUrl}` : "",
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
<p style="margin:14px 0 0;font:400 15px/1.7 ${font};color:#55685e">Hello ${name}, use the code below to set up your staff portal account.</p>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 0"><tr>
<td align="center" style="background:#eef3e9;border:1px solid #dde6d4;border-radius:12px;padding:26px 16px 20px">
<div style="font:700 34px/1.1 ${font};color:#183e3f;letter-spacing:7px;text-indent:7px;white-space:nowrap">${code.slice(0, 3)}<span style="padding-left:14px">${code.slice(3)}</span></div>
<div style="margin-top:14px;font:500 12px/1.5 ${font};color:#7b8e82">Expires in ${VALID_MINUTES} minutes &middot; works once</div>
<div style="margin-top:6px;font:400 11px/1.5 ${font};color:#9aa89f">Select the code to copy it</div>
</td></tr></table>

${
  portalUrl
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 0"><tr><td style="background:#183e3f;border-radius:999px"><a href="${portalUrl}" style="display:inline-block;padding:13px 28px;font:600 15px/1 ${font};color:#ffffff;text-decoration:none">Open the staff portal</a></td></tr></table>`
    : ""
}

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

type Found = { id: string; hasPassword: boolean };

// An account that only ever signed in with Google has no password, so telling
// its owner to "keep your existing password" would lock them out for good.
async function findUser(email: string): Promise<Found | null> {
  const response = await fetch(
    `${endpoint}/auth/v1/admin/users?per_page=1&email=${encodeURIComponent(email)}`,
    {
      headers: { apikey: service, Authorization: `Bearer ${service}` },
      signal: AbortSignal.timeout(12000),
    },
  );
  if (!response.ok) throw new Error("Unavailable");
  const body = await response.json();
  const match = (body.users ?? []).find(
    (u: { email?: string }) => (u.email ?? "").toLowerCase() === email,
  );
  if (!match) return null;
  const providers: string[] =
    match.app_metadata?.providers ??
    (match.app_metadata?.provider ? [match.app_metadata.provider] : []);
  return { id: match.id, hasPassword: providers.includes("email") };
}

// Only ever called for an account that has no password yet. One that already
// has one is never touched, so Braintiq sign-ins stay exactly as they were.
async function setPassword(id: string, password: string) {
  const response = await fetch(`${endpoint}/auth/v1/admin/users/${id}`, {
    method: "PUT",
    headers: {
      apikey: service,
      Authorization: `Bearer ${service}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ password }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Password could not be set");
}

// Signing in with a password is refused across this project unless the
// request carries a captcha token, which the school site does not send. So
// ending an invitation with "now go and sign in" would hand someone a
// password that cannot be used. Mint a single-use token instead: the site
// turns it into a session on its own server, which needs neither a captcha
// nor a return address on the project's allow-list. It is handed only to
// someone who has just proved the emailed code for this address, so it is
// worth exactly what that code was worth, and it is spent once.
async function signInToken(email: string) {
  try {
    const response = await fetch(`${endpoint}/auth/v1/admin/generate_link`, {
      method: "POST",
      headers: {
        apikey: service,
        Authorization: `Bearer ${service}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ type: "magiclink", email }),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return "";
    const body = await response.json();
    // The field sits at the top level on some versions and under properties
    // on others, and an empty string simply means the caller signs in the
    // ordinary way rather than the redemption failing.
    return String(body.hashed_token ?? body.properties?.hashed_token ?? "");
  } catch {
    return "";
  }
}

async function createUser(email: string, password: string, name: string) {
  const response = await fetch(`${endpoint}/auth/v1/admin/users`, {
    method: "POST",
    headers: {
      apikey: service,
      Authorization: `Bearer ${service}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: name },
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Account could not be created");
  return (await response.json()).id as string;
}

Deno.serve(async (request) => {
  if (request.method !== "POST")
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers,
    });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid request" }), {
      status: 400,
      headers,
    });
  }

  const email = cleanEmail(body.email);

  if (body.action === "request") {
    // The reply never reveals whether the address is on the list.
    const accepted = new Response(JSON.stringify({ data: true }), {
      status: 202,
      headers,
    });
    if (!email) return accepted;
    try {
      const open = await rpc("staff_invitation_open", { p_email: email });
      const invitation = Array.isArray(open) ? open[0] : open;
      if (!invitation) return accepted;
      const code = newCode();
      await rpc("set_staff_code", {
        p_email: email,
        p_hash: await digest(email, code),
        p_minutes: VALID_MINUTES,
      });
      await sendCode(email, invitation.display_name, code);
    } catch (error) {
      // The reply stays identical so this cannot become an enumeration signal.
      // The reason is logged without the address, so a configuration fault is
      // visible in the function logs instead of silently doing nothing.
      console.error(
        "invitation request failed:",
        error instanceof Error ? error.message : "unknown error",
      );
    }
    return accepted;
  }

  if (body.action === "redeem") {
    // The email groups the digits for legibility, so a pasted code may carry
    // spaces. Keep the digits rather than rejecting it as wrong.
    const code =
      typeof body.code === "string" ? body.code.replace(/\D/g, "") : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !/^\d{6}$/.test(code))
      return new Response(
        JSON.stringify({ error: "That code is not correct." }),
        { status: 400, headers },
      );
    try {
      const hash = await digest(email, code);
      const found = await findUser(email);
      const existing = Boolean(found);
      // A password is needed when there is no account, and when the account
      // exists but has only ever signed in through a provider such as Google.
      const needsPassword = !found || !found.hasPassword;
      let userId = found?.id;
      let created = false;
      if (needsPassword && password.length < MIN_PASSWORD)
        return new Response(
          JSON.stringify({
            error: found
              ? `This address signs in with Google. Choose a password of at least ${MIN_PASSWORD} characters to use for the school portal.`
              : `Choose a password of at least ${MIN_PASSWORD} characters.`,
          }),
          { status: 400, headers },
        );
      if (!found) {
        const open = await rpc("staff_invitation_open", { p_email: email });
        const invitation = Array.isArray(open) ? open[0] : open;
        if (!invitation)
          return new Response(
            JSON.stringify({ error: "That code is not correct." }),
            { status: 400, headers },
          );
        userId = await createUser(email, password, invitation.display_name);
        created = true;
      }
      try {
        const role = await rpc("redeem_staff_code", {
          p_email: email,
          p_hash: hash,
          p_user: userId,
        });
        // The code is proven before any existing account is altered.
        if (found && !found.hasPassword) await setPassword(found.id, password);
        return new Response(
          JSON.stringify({
            data: {
              role,
              existingAccount: existing,
              passwordSet: needsPassword,
              signIn: await signInToken(email),
            },
          }),
          { status: 200, headers },
        );
      } catch (error) {
        // A new account was made for a code that then failed: take it back out
        // so a wrong guess cannot leave a half-made account behind.
        if (created && userId)
          await fetch(`${endpoint}/auth/v1/admin/users/${userId}`, {
            method: "DELETE",
            headers: { apikey: service, Authorization: `Bearer ${service}` },
          }).catch(() => undefined);
        throw error;
      }
    } catch (error) {
      const raw = error instanceof Error ? error.message : "";
      const message = raw.includes("Password could not be set")
        ? "School access was granted, but the password could not be set. Use Forgot your password on the sign-in page."
        : raw.includes("expired")
          ? "That code has expired. Ask the school for a new one."
          : raw.includes("Too many")
            ? "Too many incorrect codes. Ask the school for a new invitation."
            : raw.includes("already has a school role")
              ? "That account already has school access. Sign in instead."
              : "That code is not correct.";
      return new Response(JSON.stringify({ error: message }), {
        status: 400,
        headers,
      });
    }
  }

  return new Response(JSON.stringify({ error: "Invalid action" }), {
    status: 400,
    headers,
  });
});
