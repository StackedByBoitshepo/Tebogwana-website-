// The two messages the school portal sends. Kept apart from the sending so the
// wording and layout can be read, tested and previewed on their own.
//
// Mail clients are not browsers: layout is tables with inline styles, nothing
// depends on a web font or a script, and every message still reads properly
// with its pictures blocked.

export type Message = { subject: string; text: string; html: string };

const school = "Tebogwana Engineering School of Specialisation";
const contact = "hello@omnitechworks.com";
const site = "https://omnitechworks.com";

const blue = "#153dc4",
  yellow = "#ffd42a",
  ink = "#182238",
  quiet = "#57637a",
  line = "#dde3f0";
const sans =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const serif = "Georgia,'Times New Roman',serif";

const roles: Record<string, string> = {
  educator: "an educator",
  school_admin: "a school administrator",
  super_admin: "a super administrator",
};

// Names are typed by an administrator, so they are text, never markup.
export const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

const paragraph = (html: string, top = 16) =>
  `<p style="margin:${top}px 0 0;font:400 16px/1.6 ${sans};color:${ink}">${html}</p>`;

function page(options: {
  title: string;
  preview: string;
  body: string;
  portal: string;
}) {
  const image = (name: string) => new URL(`/email/${name}`, options.portal);
  const footLink = (path: string, label: string) =>
    `<a href="${site}/${path}" style="color:${quiet};text-decoration:underline">${label}</a>`;
  return `<!doctype html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no">
<title>${options.title}</title>
<!--[if mso]><style>p,h1,td,a,div,span{font-family:Arial,sans-serif !important}</style><![endif]-->
<style>@media (max-width:480px){.code{font-size:38px !important;letter-spacing:4px !important}.panel{padding:26px 20px 24px !important}}</style>
</head>
<body style="margin:0;padding:0;background:#ffffff;-webkit-text-size-adjust:100%">
<div lang="en" dir="ltr" style="background:#ffffff">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${options.preview}${"&#847;&zwnj;&nbsp;".repeat(60)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr><td align="center" style="padding:32px 20px 40px">
<!--[if mso]><table role="presentation" width="540" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:540px;text-align:left">

<tr><td style="padding:0 0 20px">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="48" style="vertical-align:middle"><img src="${image("crest.png")}" width="48" alt="" style="display:block;border:0;width:48px;height:auto"></td>
<td style="vertical-align:middle;padding-left:14px">
<div style="font:700 19px/1.2 ${sans};color:${blue};letter-spacing:1px">TEBOGWANA</div>
<div style="margin-top:3px;font:400 13px/1.35 ${sans};color:${quiet}">Engineering School of Specialisation</div>
</td>
</tr></table>
</td></tr>

<tr><td>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="29%" style="height:4px;background:${yellow};font-size:0;line-height:4px">&nbsp;</td>
<td style="height:4px;background:${blue};font-size:0;line-height:4px">&nbsp;</td>
</tr></table>
</td></tr>

<tr><td style="padding:36px 0 40px">
${options.body}
</td></tr>

<tr><td style="border-top:1px solid ${line};padding:22px 0 0">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="28" style="vertical-align:middle"><img src="${image("omnitechworks.png")}" width="28" height="28" alt="" style="display:block;border:0"></td>
<td style="vertical-align:middle;padding-left:9px;font:700 16px/1.2 ${sans};color:#183e3f">Omnitech<span style="font-weight:400">Works</span></td>
</tr></table>
<p style="margin:12px 0 0;font:400 13px/1.6 ${sans};color:${quiet}">OmnitechWorks (Pty) Ltd, Pretoria, runs this portal for ${school}.<br>Need help? Write to <a href="mailto:${contact}" style="color:${blue};text-decoration:underline">${contact}</a></p>
<p style="margin:10px 0 0;font:400 13px/1.6 ${sans};color:${quiet}">${footLink("terms-of-service.html", "Terms")}&nbsp;&nbsp;&nbsp;${footLink("privacy-policy.html", "Privacy")}&nbsp;&nbsp;&nbsp;${footLink("legal", "Policies")}</p>
</td></tr>

</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</div>
</body>
</html>`;
}

const heading = (text: string) =>
  `<h1 style="margin:0;font:400 32px/1.2 ${serif};color:${blue};letter-spacing:-0.3px">${text}</h1>`;

const foot = [
  "",
  "--",
  `OmnitechWorks (Pty) Ltd, Pretoria, runs this portal for ${school}.`,
  `Need help? Write to ${contact}`,
  `Terms: ${site}/terms-of-service.html`,
  `Privacy: ${site}/privacy-policy.html`,
  `Policies: ${site}/legal`,
];

/** The code somebody asked for, to sign in or to finish joining. */
export function codeEmail(options: {
  name: string;
  code: string;
  minutes: number;
  joining: boolean;
  portal: string;
  now?: Date;
}): Message {
  const { name, code, minutes, joining, portal, now = new Date() } = options;
  const spaced = `${code.slice(0, 3)} ${code.slice(3)}`;
  // A clock time tells two codes in one inbox apart. "15 minutes" does not.
  const until = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Johannesburg",
  }).format(new Date(now.getTime() + minutes * 60000));
  const intro = joining
    ? "Enter this code on the page where you asked for it, and your staff account is ready."
    : "Enter this code on the page where you asked for it.";
  const terms = `Works once, until ${until}`;
  const newest = "If you have more than one code, use the newest.";
  const warning =
    "Didn't ask for this? You can ignore it. Never share the code, even with someone who says they are from the school or OmnitechWorks.";
  return {
    subject: `${spaced} is your Tebogwana sign-in code`,
    text: [
      `Hello ${name},`,
      "",
      intro,
      "",
      `Your sign-in code: ${code}`,
      `${terms}.`,
      "",
      newest,
      "",
      warning,
      ...foot,
    ].join("\n"),
    html: page({
      title: "Your sign-in code",
      preview: `${terms}. ${newest}`,
      portal,
      body: `${heading("Your sign-in code")}
${paragraph(`Hello ${escape(name)},`, 20)}
${paragraph(intro, 8)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 0"><tr>
<td class="panel" align="center" style="background:${blue};padding:30px 32px 26px;text-align:center">
<div class="code" style="font:700 44px/1.1 ${sans};color:#ffffff;letter-spacing:6px;text-indent:6px;white-space:nowrap;-webkit-user-select:all;user-select:all">${code.slice(0, 3)}<span style="padding-left:14px">${code.slice(3)}</span></div>
<div style="margin-top:14px;font:400 15px/1.4 ${sans};color:#ffffff">${terms}</div>
</td></tr></table>
${paragraph(newest, 24)}
<p style="margin:20px 0 0;font:400 14px/1.6 ${sans};color:${quiet}">${warning}</p>`,
    }),
  };
}

/** The first message to somebody the school has added. It carries no code. */
export function invitationEmail(options: {
  name: string;
  email: string;
  role: string;
  portal: string;
}): Message {
  const { name, email, role, portal } = options;
  const link = new URL("/auth/invite", portal).href;
  const as = roles[role] ? ` as ${roles[role]}` : "";
  const intro = `${school} has added you to its staff portal${as}. It is where staff read announcements, talk in the Staffroom and share learning material.`;
  const steps = [
    ["Open your account", "Use the button above."],
    ["Enter this email address", email],
    ["Type in the code we send you", "It arrives by email in a few seconds."],
    ...(role === "educator"
      ? []
      : [
          [
            "Set up an authenticator app",
            "Your role can see private records, so it needs a second step. The page shows you how.",
          ],
        ]),
  ];
  const warning =
    "Not expecting this? You can ignore it, and no account is opened.";
  return {
    subject: "You are invited to the Tebogwana staff portal",
    text: [
      `Hello ${name},`,
      "",
      intro,
      "",
      `Open your account: ${link}`,
      "",
      "What happens next",
      ...steps.map(([title, detail], i) =>
        i
          ? `${i + 1}. ${title}: ${detail}`
          : `1. ${title}, using the link above.`,
      ),
      "",
      "There is no password to choose or remember.",
      "",
      warning,
      ...foot,
    ].join("\n"),
    html: page({
      title: "You are invited to the staff portal",
      preview: "Open your account in about a minute. There is no password.",
      portal,
      body: `${heading("You are invited to the staff&nbsp;portal")}
${paragraph(`Hello ${escape(name)},`, 20)}
${paragraph(intro, 8)}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 0"><tr>
<td style="background:${blue}"><a href="${link}" style="display:inline-block;padding:16px 28px;font:600 16px/1.2 ${sans};color:#ffffff;text-decoration:none">Open your account</a></td>
</tr></table>
<h2 style="margin:36px 0 0;font:600 16px/1.4 ${sans};color:${ink}">What happens next</h2>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 0">
${steps
  .map(
    ([title, detail], i) => `<tr>
<td width="30" style="vertical-align:top;padding:12px 0;font:600 16px/1.5 ${sans};color:${blue}">${i + 1}</td>
<td style="vertical-align:top;padding:12px 0;${i ? `border-top:1px solid ${line};` : ""}font:400 16px/1.5 ${sans};color:${ink}">${title}<br><span style="font-size:14px;color:${quiet};word-break:break-word">${escape(detail)}</span></td>
</tr>`,
  )
  .join("\n")}
</table>
${paragraph("There is no password to choose or remember.", 16)}
<p style="margin:20px 0 0;font:400 14px/1.6 ${sans};color:${quiet}">${warning}</p>`,
    }),
  };
}
