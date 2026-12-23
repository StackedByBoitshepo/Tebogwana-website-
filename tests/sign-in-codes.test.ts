import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const right = "a".repeat(64),
  wrong = "b".repeat(64);
const admin = "11111111-1111-4111-8111-111111111111",
  teacher = "22222222-2222-4222-8222-222222222222",
  stranger = "33333333-3333-4333-8333-333333333333";

test("emailed sign-in codes", async (t) => {
  const db = new PGlite();
  const one = async (sql: string) =>
    (await db.query<{ v: any }>(`select ${sql} v`)).rows[0].v;
  const as = async (role: string, id = "", aal = "aal1") => {
    await db.exec("reset role");
    await db.query(
      "select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",
      [id, JSON.stringify({ sub: id, aal })],
    );
    await db.exec(`set role ${role}`);
  };
  const issue = (mail: string) =>
    one(`public.tebogwana_issue_school_code('${mail}','${right}',15)`);
  const check = (mail: string, hash: string) =>
    one(`public.tebogwana_check_school_code('${mail}','${hash}')`);
  const invite = (mail: string) =>
    one(`public.tebogwana_issue_staff_invitation('${mail}')`);
  // Step past the 45 second pause without waiting for it.
  const later = async () => {
    await as("postgres");
    await db.exec(
      "update tebogwana_private.sign_in_codes set last_issued_at=now()-interval '1 minute'",
    );
    await as("service_role");
  };
  try {
    await db.exec(`
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,is_anonymous boolean default false,raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid;$$;
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb;$$;
grant usage on schema auth to anon,authenticated,service_role;grant execute on all functions in schema auth to anon,authenticated,service_role;
create table public.profiles(id uuid primary key);create table public.events(id uuid primary key);
create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text references storage.buckets(id),name text);
alter table storage.objects enable row level security;grant usage on schema storage to anon,authenticated,service_role;grant select,insert,update,delete on storage.objects to authenticated;
create function storage.foldername(text) returns text[] language sql immutable as $$select string_to_array($1,'/');$$;grant execute on function storage.foldername(text) to authenticated;
`);
    for (const file of (await readdir("supabase/shared/migrations")).sort())
      await db.exec(
        await readFile(`supabase/shared/migrations/${file}`, "utf8"),
      );
    await db.exec(`
insert into auth.users(id,email,email_confirmed_at) values('${admin}','admin@example.invalid',now()),('${teacher}','Teacher@example.invalid',now()),('${stranger}','stranger@example.invalid',now());
insert into tebogwana.profiles(id,display_name) values('${admin}','Admin');
insert into tebogwana.user_roles(user_id,role) values('${admin}','super_admin');`);

    await t.test("browsers can never call the code functions", async () => {
      for (const role of ["anon", "authenticated"]) {
        await as(role, stranger);
        await assert.rejects(() => issue("admin@example.invalid"));
        await assert.rejects(() => check("admin@example.invalid", right));
        await assert.rejects(() =>
          one(
            `public.tebogwana_accept_staff_invitation('stranger@example.invalid','${stranger}')`,
          ),
        );
        await assert.rejects(() =>
          db.query("select * from tebogwana_private.sign_in_codes"),
        );
      }
    });

    await t.test("only the school's own people are issued a code", async () => {
      await as("service_role");
      assert.equal(await issue("stranger@example.invalid"), null);
      assert.equal(await issue("nobody@example.invalid"), null);
      assert.equal((await issue("admin@example.invalid")).kind, "sign_in");
    });

    await t.test("saying who is not listed is limited", async () => {
      const say = (source: string) =>
        one(`public.tebogwana_may_say_unlisted('${source.repeat(64)}')`);
      for (const role of ["anon", "authenticated"]) {
        await as(role, stranger);
        await assert.rejects(() => say("a"));
      }
      await as("service_role");
      await assert.rejects(() => one("public.tebogwana_may_say_unlisted('x')"));
      const answers = async (source: string, times: number) => {
        let plain = 0;
        for (let i = 0; i < times; i++) if (await say(source)) plain++;
        return plain;
      };
      // One place gets ten, and cannot use up what is left for the others.
      assert.equal(await answers("a", 60), 10);
      assert.equal(await answers("b", 12), 10);
      assert.equal(await answers("c", 12), 10);
      assert.equal(await answers("d", 12), 10);
      assert.equal(await answers("e", 12), 0);
      await as("postgres");
      await db.exec(
        "update tebogwana_private.rate_limits set window_start=now()-interval '61 minutes'",
      );
      await as("service_role");
      assert.equal(await say("a"), true);
      // Old rows go, rather than keeping a trail of who tried.
      await as("postgres");
      assert.equal(
        await one(
          "(select count(*)::int from tebogwana_private.rate_limits where key like 'unlisted:%')",
        ),
        2,
      );
    });

    await t.test("five wrong codes stop even the right one", async () => {
      for (let i = 0; i < 5; i++)
        assert.equal(
          (await check("admin@example.invalid", wrong)).status,
          "wrong",
        );
      assert.equal(
        (await check("admin@example.invalid", right)).status,
        "locked",
      );
    });

    await t.test("codes are spaced out and capped each day", async () => {
      assert.equal((await issue("admin@example.invalid")).status, "wait");
      for (let i = 0; i < 9; i++) {
        await later();
        assert.equal((await issue("admin@example.invalid")).status, "issued");
      }
      await later();
      assert.equal((await issue("admin@example.invalid")).status, "limit");
    });

    await t.test("a code works once", async () => {
      const first = await check("admin@example.invalid", right);
      assert.equal(first.status, "ok");
      assert.equal(first.user_id, admin);
      assert.equal(
        (await check("admin@example.invalid", right)).status,
        "expired",
      );
    });

    await t.test(
      "an invited teacher accepts, then signs in again",
      async () => {
        await as("authenticated", admin, "aal2");
        await one(
          "public.tebogwana_invite_staff('teacher@example.invalid','A Teacher','educator')",
        );
        // The invitation first. It is not a code, so one can follow at once.
        await assert.rejects(() => invite("teacher@example.invalid"));
        await as("service_role");
        assert.equal(await invite("stranger@example.invalid"), null);
        assert.equal(await invite("admin@example.invalid"), null);
        const invitation = await invite("TEACHER@example.invalid ");
        assert.equal(invitation.status, "issued");
        assert.equal(invitation.role, "educator");
        await db.query(
          "select public.tebogwana_mark_school_code_sent('teacher@example.invalid',0)",
        );
        assert.equal((await invite("teacher@example.invalid")).status, "wait");
        assert.equal(
          (await check("teacher@example.invalid", right)).status,
          "expired",
        );
        const sent = await issue("TEACHER@example.invalid ");
        assert.equal(sent.status, "issued");
        assert.equal(sent.kind, "invite");
        assert.equal(sent.user_id, teacher);
        assert.equal(
          (await check("teacher@example.invalid", right)).status,
          "ok",
        );
        await assert.rejects(() =>
          one(
            `public.tebogwana_accept_staff_invitation('teacher@example.invalid','${stranger}')`,
          ),
        );
        assert.equal(
          await one(
            `public.tebogwana_accept_staff_invitation('teacher@example.invalid','${teacher}')`,
          ),
          "educator",
        );
        await later();
        assert.equal((await issue("teacher@example.invalid")).kind, "sign_in");
        const again = await check("teacher@example.invalid", right);
        assert.equal(again.role, "educator");
      },
    );

    await t.test("invitations share the daily limit", async () => {
      await as("authenticated", admin, "aal2");
      await one(
        "public.tebogwana_invite_staff('new@example.invalid','New Person','educator')",
      );
      await as("service_role");
      for (let i = 0; i < 10; i++)
        assert.equal((await invite("new@example.invalid")).status, "issued");
      assert.equal((await invite("new@example.invalid")).status, "limit");
      assert.equal((await issue("new@example.invalid")).status, "limit");
    });

    await t.test("access removed after a code is sent blocks it", async () => {
      await later();
      await issue("teacher@example.invalid");
      await as("postgres");
      await db.exec(
        `update tebogwana.profiles set active=false where id='${teacher}'`,
      );
      await as("service_role");
      assert.equal(
        (await check("teacher@example.invalid", right)).status,
        "expired",
      );
      await later();
      assert.equal(await issue("teacher@example.invalid"), null);
    });

    await t.test(
      "someone whose role was removed can be invited back",
      async () => {
        await as("authenticated", admin, "aal2");
        const invite = () =>
          one(
            "public.tebogwana_invite_staff('teacher@example.invalid','A Teacher','educator')",
          );
        await assert.rejects(invite);
        await as("postgres");
        await db.exec(
          `delete from tebogwana.user_roles where user_id='${teacher}'`,
        );
        await as("authenticated", admin, "aal2");
        assert.ok(await invite());
      },
    );
  } finally {
    await db.close();
  }
});
