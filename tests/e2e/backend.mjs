// A private stand-in for Supabase, for testing the signed-in site end to end.
// It runs the project's real migrations, row security and Edge Functions
// against an in-memory Postgres, so nothing here can reach a live account.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { testTotp as totp } from "../helpers/totp.mjs";

export const SERVICE = "test-service-key";
const b64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");

export async function startBackend(port = 54400) {
  const db = new PGlite();
  const base = `http://127.0.0.1:${port}`;
  const mail = [];
  const files = new Map();
  const factors = new Map();
  const links = new Map();
  await db.exec(`
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create table auth.users(id uuid primary key default gen_random_uuid(),email text,email_confirmed_at timestamptz,is_anonymous boolean default false,raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid;$$;
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb;$$;
grant usage on schema auth to anon,authenticated,service_role;grant execute on all functions in schema auth to anon,authenticated,service_role;
create table public.profiles(id uuid primary key);create table public.events(id uuid primary key);
create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text references storage.buckets(id),name text);
alter table storage.objects enable row level security;grant usage on schema storage to anon,authenticated,service_role;grant select,insert,update,delete on storage.objects to authenticated,service_role;
create function storage.foldername(text) returns text[] language sql immutable as $$select string_to_array($1,'/');$$;grant execute on function storage.foldername(text) to authenticated;`);
  for (const file of (await readdir("supabase/shared/migrations")).sort())
    await db.exec(await readFile(`supabase/shared/migrations/${file}`, "utf8"));

  // Email never leaves this process.
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    if (String(input).startsWith("https://api.resend.com")) {
      mail.push(JSON.parse(init.body));
      return Response.json({ id: randomUUID() });
    }
    return realFetch(input, init);
  };
  const functions = {};
  let loading = "";
  Object.assign(process.env, {
    SUPABASE_URL: base,
    SUPABASE_SERVICE_ROLE_KEY: SERVICE,
    RESEND_API_KEY: "test",
    INVITE_CODE_PEPPER: "test-pepper",
  });
  globalThis.Deno = {
    env: { get: (name) => process.env[name] },
    serve: (handler) => (functions[loading] = handler),
  };
  globalThis.EdgeRuntime = { waitUntil: (work) => void work };
  for (const name of ["tebogwana-staff-invite", "tebogwana-community"]) {
    loading = name;
    await import(
      pathToFileURL(resolve(`supabase/functions/${name}/index.ts`)).href
    );
  }

  const token = (user, aal = "aal1") =>
    `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: user.id, email: user.email, aal, role: "authenticated", aud: "authenticated", session_id: randomUUID(), exp: Math.floor(Date.now() / 1000) + 3600, iat: Math.floor(Date.now() / 1000), amr: [{ method: "otp", timestamp: 1 }] })}.c2ln`;
  const claims = (header) => {
    const value = (header || "").replace(/^Bearer /, "");
    if (value === SERVICE) return { role: "service_role" };
    try {
      const body = JSON.parse(Buffer.from(value.split(".")[1], "base64url"));
      return body.sub ? body : { role: "anon" };
    } catch {
      return { role: "anon" };
    }
  };
  const account = async (id) => {
    const row = (await db.query("select * from auth.users where id=$1", [id]))
      .rows[0];
    return row
      ? {
          id: row.id,
          aud: "authenticated",
          role: "authenticated",
          email: row.email,
          email_confirmed_at: row.email_confirmed_at,
          is_anonymous: false,
          app_metadata: { providers: ["email"] },
          user_metadata: row.raw_user_meta_data,
          identities: [],
          factors: factors.get(row.id) || [],
          created_at: new Date().toISOString(),
        }
      : null;
  };
  const session = async (id, aal) => {
    const user = await account(id);
    return {
      access_token: token(user, aal),
      refresh_token: `${id}:${aal || "aal1"}`,
      token_type: "bearer",
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      user,
    };
  };
  const as = (who, work) =>
    db.transaction(async (tx) => {
      await tx.query(
        "select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claims',$2,true)",
        [who.sub || "", JSON.stringify(who)],
      );
      await tx.exec(`set local role ${who.role || "anon"}`);
      return work(tx);
    });

  const name = (value) => {
    if (!/^[a-z_][a-z0-9_]*$/.test(value)) throw new Error(`Bad name ${value}`);
    return `"${value}"`;
  };
  function condition(column, raw, params) {
    let rest = raw,
      not = false;
    if (rest.startsWith("not.")) ((not = true), (rest = rest.slice(4)));
    const dot = rest.indexOf("."),
      op = rest.slice(0, dot),
      value = rest.slice(dot + 1);
    const bind = (v) => `$${params.push(v)}`;
    const ops = { eq: "=", neq: "<>", gte: ">=", lte: "<=", gt: ">", lt: "<" };
    let sql;
    if (op === "is")
      sql = `${name(column)} is ${value === "null" ? "null" : value}`;
    else if (op === "in")
      sql = `${name(column)}::text = any(string_to_array(${bind(value.slice(1, -1).replaceAll('"', ""))},','))`;
    else if (op === "ilike")
      sql = `${name(column)} ilike ${bind(value.replaceAll("*", "%"))}`;
    else if (ops[op])
      sql =
        op === "eq" || op === "neq"
          ? `${name(column)}::text ${ops[op]} ${bind(value)}`
          : `${name(column)} ${ops[op]} ${bind(value)}::timestamptz`;
    else throw new Error(`Unsupported filter ${op}`);
    return not ? `not (${sql})` : sql;
  }
  function where(search, params) {
    const parts = [];
    for (const [key, value] of search) {
      if (
        [
          "select",
          "order",
          "limit",
          "offset",
          "columns",
          "on_conflict",
        ].includes(key)
      )
        continue;
      if (key === "or")
        parts.push(
          `(${value
            .slice(1, -1)
            .split(",")
            .map((item) => {
              const i = item.indexOf(".");
              return condition(item.slice(0, i), item.slice(i + 1), params);
            })
            .join(" or ")})`,
        );
      else parts.push(condition(key, value, params));
    }
    return parts.length ? ` where ${parts.join(" and ")}` : "";
  }

  async function rest(request, url, body) {
    const who = claims(request.headers.authorization);
    const path = url.pathname.replace("/rest/v1/", "");
    const prefer = request.headers.prefer || "";
    const single = (request.headers.accept || "").includes("pgrst.object");
    try {
      return await as(who, async (tx) => {
        if (path.startsWith("rpc/")) {
          const args = JSON.parse(body.toString() || "{}");
          const keys = Object.keys(args);
          const result = await tx.query(
            `select to_json(public.${name(path.slice(4))}(${keys.map((k, i) => `${name(k)} => $${i + 1}`).join(",")})) as v`,
            keys.map((k) => args[k]),
          );
          return [200, result.rows[0].v ?? null];
        }
        const table = `public.${name(path)}`,
          params = [],
          columns = (url.searchParams.get("select") || "*")
            .split(",")
            .map((c) => (c === "*" ? c : name(c)))
            .join(",");
        let rows,
          headers = {};
        if (["GET", "HEAD"].includes(request.method)) {
          const filter = where(url.searchParams, params);
          const order = (url.searchParams.get("order") || "")
            .split(",")
            .filter(Boolean)
            .map((item) => {
              const [column, direction] = item.split(".");
              return `${name(column)} ${direction === "desc" ? "desc" : "asc"}`;
            });
          if (prefer.includes("count=exact")) {
            const total = await tx.query(
              `select count(*)::int n from ${table}${filter}`,
              params,
            );
            headers["Content-Range"] = `0-0/${total.rows[0].n}`;
          }
          const limit = url.searchParams.get("limit"),
            offset = url.searchParams.get("offset");
          rows = (
            await tx.query(
              `select coalesce(json_agg(t),'[]') v from (select ${columns} from ${table}${filter}${order.length ? ` order by ${order}` : ""}${limit ? ` limit ${Number(limit)}` : ""}${offset ? ` offset ${Number(offset)}` : ""}) t`,
              params,
            )
          ).rows[0].v;
        } else {
          let sql;
          if (request.method === "DELETE")
            sql = `delete from ${table}${where(url.searchParams, params)}`;
          else {
            const value = JSON.parse(body.toString());
            const list = Array.isArray(value) ? value : [value];
            const keys = Object.keys(list[0]).map(name);
            params.push(
              JSON.stringify(request.method === "POST" ? list : value),
            );
            sql =
              request.method === "POST"
                ? `insert into ${table}(${keys}) select ${keys} from json_populate_recordset(null::${table},$1::json)`
                : `update ${table} set (${keys}) = (select ${keys.map((k) => `r.${k}`)} from json_populate_record(null::${table},$1::json) r)${where(url.searchParams, params)}`;
            if (request.method === "PATCH" && keys.length === 1)
              sql = sql.replace(`set (${keys})`, `set ${keys}`);
          }
          const wants = prefer.includes("return=representation");
          const done = await tx.query(
            `${sql}${wants ? ` returning ${columns}` : ""}`,
            params,
          );
          if (!wants) return [request.method === "POST" ? 201 : 204, null];
          rows = JSON.parse(JSON.stringify(done.rows));
        }
        if (single) {
          if (rows.length !== 1)
            return [
              406,
              {
                code: "PGRST116",
                message: "No single row",
                details: "",
                hint: null,
              },
            ];
          return [200, rows[0], headers];
        }
        return [200, rows, headers];
      });
    } catch (error) {
      return [
        error.code === "42501" ? 403 : 400,
        {
          code: error.code || "P0001",
          message: error.message,
          details: null,
          hint: null,
        },
      ];
    }
  }

  async function auth(request, url, body) {
    const path = url.pathname.replace("/auth/v1/", "");
    const who = claims(request.headers.authorization);
    const value = body.length ? JSON.parse(body.toString()) : {};
    if (path === "user" && who.sub) {
      const user = await account(who.sub);
      return user ? [200, user] : [401, { msg: "gone" }];
    }
    if (path === "verify") {
      const id = links.get(value.token_hash);
      links.delete(value.token_hash);
      return id
        ? [200, await session(id)]
        : [403, { error_code: "otp_expired", msg: "expired" }];
    }
    if (path === "token" && value.refresh_token) {
      const [id, aal] = value.refresh_token.split(":");
      return [200, await session(id, aal)];
    }
    if (path === "token")
      return [400, { error_code: "captcha_failed", msg: "captcha" }];
    if (path === "logout") return [204, null];
    if (path === "factors" && who.sub) {
      const factor = {
        id: randomUUID(),
        factor_type: "totp",
        friendly_name: value.friendly_name,
        status: "unverified",
        secret: "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP",
      };
      factors.set(who.sub, [...(factors.get(who.sub) || []), factor]);
      return [
        200,
        {
          id: factor.id,
          type: "totp",
          friendly_name: value.friendly_name,
          totp: {
            qr_code:
              '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>',
            secret: factor.secret,
            uri: `otpauth://totp/Tebogwana?secret=${factor.secret}`,
          },
        },
      ];
    }
    const step = path.match(/^factors\/([^/]+)(?:\/(challenge|verify))?$/);
    if (step && who.sub) {
      const mine = factors.get(who.sub) || [];
      const factor = mine.find((f) => f.id === step[1]);
      if (!factor) return [404, { msg: "no factor" }];
      if (request.method === "DELETE") {
        factors.set(
          who.sub,
          mine.filter((f) => f !== factor),
        );
        return [200, { id: factor.id }];
      }
      if (step[2] === "challenge")
        return [
          200,
          {
            id: randomUUID(),
            type: "totp",
            expires_at: Date.now() / 1000 + 300,
          },
        ];
      // Like the real service, a code still counts just after it has changed.
      const now = Date.now();
      if (
        ![now, now - 30000].some((t) => value.code === totp(factor.secret, t))
      )
        return [422, { error_code: "mfa_verification_failed", msg: "wrong" }];
      factor.status = "verified";
      return [200, await session(who.sub, "aal2")];
    }
    if (who.role !== "service_role") return [401, { msg: "no" }];
    if (path === "admin/users" && request.method === "POST") {
      const { rows } = await db.query(
        "insert into auth.users(email,email_confirmed_at,raw_user_meta_data) values($1,now(),$2) returning id",
        [value.email, value.user_metadata || {}],
      );
      return [200, await account(rows[0].id)];
    }
    if (path === "admin/generate_link") {
      const { rows } = await db.query(
        "select id from auth.users where lower(email)=lower($1)",
        [value.email],
      );
      if (!rows[0]) return [404, { msg: "no user" }];
      const hash = randomUUID();
      links.set(hash, rows[0].id);
      return [200, { hashed_token: hash, verification_type: "magiclink" }];
    }
    return [404, { msg: "not here" }];
  }

  async function storage(request, url, body) {
    const who = claims(request.headers.authorization);
    let path = decodeURIComponent(
      url.pathname.replace("/storage/v1/object/", ""),
    );
    const split = (value) => [
      value.slice(0, value.indexOf("/")),
      value.slice(value.indexOf("/") + 1),
    ];
    const may = async (bucket, key) =>
      (
        await as(who, (tx) =>
          tx.query(
            "select 1 from storage.objects where bucket_id=$1 and name=$2",
            [bucket, key],
          ),
        )
      ).rows.length;
    const put = (bucket, key) =>
      as(who, (tx) =>
        tx.query("insert into storage.objects(bucket_id,name) values($1,$2)", [
          bucket,
          key,
        ]),
      );
    const content = () => {
      const type = request.headers["content-type"] || "";
      if (!type.startsWith("multipart/")) return { data: body, type };
      return new Response(body, { headers: { "content-type": type } })
        .formData()
        .then(async (form) => {
          const file = [...form.values()].find((v) => typeof v !== "string");
          return {
            data: Buffer.from(await file.arrayBuffer()),
            type: file.type,
          };
        });
    };
    try {
      if (path.startsWith("upload/sign/")) {
        const [bucket, key] = split(path.slice(12));
        if (request.method === "POST") {
          await put(bucket, key);
          return [200, { url: `/object/upload/sign/${bucket}/${key}?token=t` }];
        }
        files.set(`${bucket}/${key}`, await content());
        return [200, { Key: `${bucket}/${key}` }];
      }
      if (path.startsWith("sign/")) {
        const [bucket, key] = split(path.slice(5));
        if (request.method === "GET")
          return [
            200,
            files.get(`${bucket}/${key}`),
            url.searchParams.has("download")
              ? {
                  "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(url.searchParams.get("download"))}`,
                }
              : {},
          ];
        if (!(await may(bucket, key)))
          return [404, { message: "Object not found" }];
        return [200, { signedURL: `/object/sign/${bucket}/${key}?token=t` }];
      }
      if (request.method === "DELETE") {
        const { prefixes } = JSON.parse(body.toString());
        const gone = await as(who, (tx) =>
          tx.query(
            "delete from storage.objects where bucket_id=$1 and name=any($2) returning name",
            [path, prefixes],
          ),
        );
        for (const row of gone.rows) files.delete(`${path}/${row.name}`);
        return [200, gone.rows];
      }
      path = path.replace(/^(authenticated|public)\//, "");
      const [bucket, key] = split(path);
      if (request.method === "POST") {
        await put(bucket, key);
        files.set(path, await content());
        return [200, { Key: path, Id: randomUUID() }];
      }
      if (!url.pathname.includes("/public/") && !(await may(bucket, key)))
        return [404, { message: "Object not found" }];
      return [200, files.get(path)];
    } catch (error) {
      return [403, { statusCode: "403", message: error.message }];
    }
  }

  const server = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const body = Buffer.concat(chunks);
    const url = new URL(request.url, base);
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "*",
      "Access-Control-Allow-Methods": "*",
      "Access-Control-Expose-Headers": "*",
    };
    if (request.method === "OPTIONS")
      return response
        .writeHead(204, {
          ...cors,
          "Access-Control-Allow-Headers":
            request.headers["access-control-request-headers"] || "*",
        })
        .end();
    let result;
    try {
      if (url.pathname.startsWith("/functions/v1/")) {
        const reply = await functions[url.pathname.split("/").pop()](
          new Request(url, {
            method: request.method,
            body: body.length ? body : undefined,
          }),
        );
        result = [reply.status, await reply.json()];
      } else if (url.pathname.startsWith("/rest/v1/"))
        result = await rest(request, url, body);
      else if (url.pathname.startsWith("/auth/v1/"))
        result = await auth(request, url, body);
      else if (url.pathname.startsWith("/storage/v1/"))
        result = await storage(request, url, body);
      else result = [404, {}];
    } catch (error) {
      console.error("backend fault", request.method, request.url, error);
      result = [500, { message: error.message }];
    }
    const [status, value, headers = {}] = result;
    if (value?.data instanceof Buffer)
      return response
        .writeHead(status, { ...cors, "Content-Type": value.type, ...headers })
        .end(value.data);
    response.writeHead(status, {
      ...cors,
      "Content-Type": "application/json",
      ...headers,
    });
    response.end(
      value === null && status === 204 ? undefined : JSON.stringify(value),
    );
  });
  await new Promise((done) => server.listen(port, "127.0.0.1", done));

  return {
    db,
    base,
    mail,
    // Step past the pause between codes, as a minute of waiting would.
    skipWait: () =>
      db.exec(
        "update tebogwana_private.sign_in_codes set last_issued_at=now()-interval '2 minutes'",
      ),
    async addUser(email, name, role, grade) {
      const { rows } = await db.query(
        "insert into auth.users(email,email_confirmed_at) values($1,now()) returning id",
        [email],
      );
      if (role) {
        await db.query(
          "insert into tebogwana.profiles(id,display_name,grade) values($1,$2,$3)",
          [rows[0].id, name, grade ?? null],
        );
        await db.query(
          "insert into tebogwana.user_roles(user_id,role) values($1,$2)",
          [rows[0].id, role],
        );
      }
      return rows[0].id;
    },
    close: async () => {
      server.close();
      await db.close();
    },
  };
}
