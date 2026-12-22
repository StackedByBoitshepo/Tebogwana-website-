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
        `Your sign-in code is ${spaced}`,
        "",
        `The code lasts ${VALID_MINUTES} minutes and works once. Enter it on the portal, then choose your password.`,
        portalUrl ? `Portal: ${portalUrl}` : "",
        "",
        "If you were not expecting this, ignore this email and reply to let us know. Your address cannot be used without this code.",
        "",
        "---",
        "OmnitechWorks (Pty) Ltd, Pretoria, South Africa",
        "Sent on behalf of Tebogwana Engineering School of Specialisation.",
        "hello@omnitechworks.com",
        "Terms of Service: https://omnitechworks.com/terms-of-service.html",
        "Privacy Policy: https://omnitechworks.com/privacy-policy.html",
        "All policies: https://omnitechworks.com/legal",
      ]
        .filter(Boolean)
        .join("\n"),
      html: `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:#f4f6f0;-webkit-font-smoothing:antialiased">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">Your one-time sign-in code for the Tebogwana staff portal. It lasts ${VALID_MINUTES} minutes.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f6f0;padding:32px 16px">
<tr><td align="center">

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td style="padding:0 4px 18px">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td><img src="https://omnitechworks.com/favicon.png" width="34" height="34" alt="OmnitechWorks" style="display:block;border:0;border-radius:8px"></td>
<td style="padding-left:10px;font:700 18px/1 'Manrope',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#183e3f;letter-spacing:-0.3px">Omnitech<span style="font-weight:500;color:#5a7a6b">Works.</span></td>
</tr></table>
</td></tr>

<tr><td style="background:#ffffff;border:1px solid #e3e8de;border-radius:18px;padding:32px 38px 30px">
<p style="margin:0 0 14px;font:600 11px/1.5 'Manrope',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#6b7f72;letter-spacing:1.6px;text-transform:uppercase">Tebogwana Engineering School &middot; Staff portal</p>
<h1 style="margin:0 0 16px;font:700 29px/1.2 'Manrope',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#182c2d;letter-spacing:-0.7px">Your sign-in code</h1>
<p style="margin:0 0 26px;font:400 15px/1.65 'Manrope',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#4a5f56">Hello ${name}, you have been invited to the staff portal of Tebogwana Engineering School of Specialisation. Use the code below to set up your account.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#e7eee2;border-radius:14px">
<tr><td align="center" style="padding:26px 20px">
<p style="margin:0 0 10px;font:600 11px/1 'Manrope',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#5a7a6b;letter-spacing:1.6px;text-transform:uppercase">Sign-in code</p>
<p style="margin:0;font:700 36px/1 'Manrope',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#183e3f;letter-spacing:9px">${spaced}</p>
</td></tr></table>
<p style="margin:24px 0 ${portalUrl ? "26px" : "24px"};font:400 15px/1.65 'Manrope',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#4a5f56">It lasts ${VALID_MINUTES} minutes and works once. Enter it on the portal, then choose your password.</p>
${
  portalUrl
    ? `<p style="margin:0 0 26px"><a href="${portalUrl}" style="display:inline-block;background:#183e3f;color:#ffffff;text-decoration:none;border-radius:999px;padding:13px 26px;font:600 15px/1 'Manrope',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">Open the staff portal</a></p>`
    : ""
}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-top:1px solid #e3e8de;padding-top:20px">
<p style="margin:0;font:400 13px/1.7 'Manrope',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#6b7f72">If you were not expecting this, ignore this email and reply to let us know. Your address cannot be used without this code, and we will never ask you for it.</p>
</td></tr></table>
</td></tr>

<tr><td style="padding:22px 24px 8px" align="center">
<p style="margin:0 0 8px;font:400 12px/1.7 'Manrope',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#7d8f84">Sent by <strong style="color:#5a7a6b;font-weight:600">OmnitechWorks (Pty) Ltd</strong>, Pretoria, South Africa,<br>on behalf of Tebogwana Engineering School of Specialisation.</p>
<p style="margin:0 0 10px;font:400 12px/1.7 'Manrope',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#7d8f84"><a href="mailto:hello@omnitechworks.com" style="color:#5a7a6b;text-decoration:none">hello@omnitechworks.com</a></p>
<p style="margin:0;font:400 12px/1.7 'Manrope',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#7d8f84">
<a href="https://omnitechworks.com/terms-of-service.html" style="color:#5a7a6b;text-decoration:underline">Terms of Service</a>
&nbsp;&middot;&nbsp;
<a href="https://omnitechworks.com/privacy-policy.html" style="color:#5a7a6b;text-decoration:underline">Privacy Policy</a>
&nbsp;&middot;&nbsp;
<a href="https://omnitechworks.com/legal" style="color:#5a7a6b;text-decoration:underline">All policies</a>
</p>
<p style="margin:12px 0 0;font:400 11px/1.6 'Manrope',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#9aa89f">&copy; 2026 OmnitechWorks (Pty) Ltd. This is a one-time account message, not marketing.</p>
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
    const code = typeof body.code === "string" ? body.code.trim() : "";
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
