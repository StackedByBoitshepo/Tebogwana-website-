import { readFile, writeFile, mkdir } from "node:fs/promises";
import { parseEnv } from "node:util";
import { spawn } from "node:child_process";
import { join } from "node:path";
const project = JSON.parse(await readFile(".vercel/project.json", "utf8"));
if (project.projectId !== "prj_MwGWuUesMFCdceY4rnzq3Lc4hzJN")
  throw new Error("Wrong Vercel project");
const env = parseEnv(await readFile(".env.local", "utf8"));
if (
  env.NEXT_PUBLIC_SHARED_AUTH !== "true" ||
  env.NEXT_PUBLIC_SCHOOL_SCHEMA !== "tebogwana" ||
  env.NEXT_PUBLIC_SUPABASE_URL !== "https://iftajzohlrjmspuyuyah.supabase.co" ||
  env.SPEAK_UP_ENABLED !== "false"
)
  throw new Error("Unexpected school connection or reporting state");
const names = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_SCHOOL_SCHEMA",
  "NEXT_PUBLIC_SHARED_AUTH",
  "SCHOOL_EDGE_ANON_TOKEN",
  "SPEAK_UP_ENABLED",
];
const overrides = names.flatMap((name) => {
  if (!env[name]) throw new Error(name + " missing");
  return [
    "--env",
    name + "=" + env[name],
    "--build-env",
    name + "=" + env[name],
  ];
});
// Deployment-specific Preview values avoid altering Production or Git integration.
const cli = join(process.env.APPDATA, "npm/node_modules/vercel/dist/vc.js");
const result = await new Promise((resolve, reject) => {
  const child = spawn(
    process.execPath,
    [
      "--use-system-ca",
      cli,
      "deploy",
      "--target",
      "preview",
      "--yes",
      "--no-wait",
      "--format",
      "json",
      ...overrides,
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  );
  let out = "",
    err = "";
  child.stdout.on("data", (chunk) => (out += chunk));
  child.stderr.on("data", (chunk) => (err += chunk));
  child.on("error", reject);
  child.on("close", (code) => {
    if (code === 0) return resolve(out);
    const redacted = Object.values(env)
      .filter(Boolean)
      .reduce((text, value) => text.replaceAll(value, "[redacted]"), err);
    reject(new Error("Preview deployment failed: " + redacted.slice(-1600)));
  });
});
const parsed = JSON.parse(result);
const values = [];
function visit(value) {
  if (typeof value === "string") values.push(value);
  else if (value && typeof value === "object")
    Object.values(value).forEach(visit);
}
visit(parsed);
const host = values.find((value) =>
  /^(https:\/\/)?tebogwana-engineering-school-[a-z0-9]+\.vercel\.app\/?$/.test(
    value,
  ),
);
const url = host
  ? host.startsWith("https://")
    ? host
    : "https://" + host
  : null;
const id = values.find((value) => /^dpl_[A-Za-z0-9]+$/.test(value));
if (!url) throw new Error("Inspect deployment output: no URL returned");
await mkdir("artifacts", { recursive: true });
await writeFile(
  "artifacts/community-preview.json",
  JSON.stringify({ url, id }, null, 2),
);
console.log(JSON.stringify({ url, id }));
