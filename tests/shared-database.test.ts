import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

test("shared Braintiq installation preserves existing applications and isolates school access", async (t) => {
  const db = new PGlite();
  const admin = "11111111-1111-4111-8111-111111111111",
    learner = "22222222-2222-4222-8222-222222222222",
    outsider = "33333333-3333-4333-8333-333333333333";
  try {
    await db.exec(`
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,is_anonymous boolean default false,raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid;$$;
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb;$$;
grant usage on schema auth to anon,authenticated,service_role;grant execute on all functions in schema auth to anon,authenticated,service_role;
create table public.profiles(id uuid primary key,full_name text,is_admin boolean default false);
create table public.events(id uuid primary key,title text);alter table public.profiles enable row level security;alter table public.events enable row level security;
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$begin insert into public.profiles(id) values(new.id);return new;end;$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text references storage.buckets(id),name text);
alter table storage.objects enable row level security;grant usage on schema storage to anon,authenticated,service_role;grant select,insert,update,delete on storage.objects to authenticated;
create function storage.foldername(text) returns text[] language sql immutable as $$select string_to_array($1,'/');$$;grant execute on function storage.foldername(text) to authenticated;
insert into storage.buckets(id,name,public) values('curriculum-docs','curriculum-docs',false);
create policy curriculum_owner on storage.objects for all to authenticated using(bucket_id='curriculum-docs' and (storage.foldername(name))[1]=auth.uid()::text) with check(bucket_id='curriculum-docs' and (storage.foldername(name))[1]=auth.uid()::text);
`);
    const original = (
      await db.query(
        "select pg_get_functiondef('public.handle_new_user()'::regprocedure) def",
      )
    ).rows;
    for (const file of (await readdir("supabase/shared/migrations")).sort())
      await db.exec(
        await readFile(`supabase/shared/migrations/${file}`, "utf8"),
      );
    async function as(role: string, id = "", aal = "aal1") {
      await db.exec("reset role");
      await db.query(
        "select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",
        [id, JSON.stringify({ sub: id, aal })],
      );
      await db.exec(`set role ${role}`);
    }
    const rows = async (sql: string) =>
      (await db.query<Record<string, unknown>>(sql)).rows;
    await t.test(
      "all school tables enforce RLS, including private operational tables",
      async () => {
        assert.equal(
          (
            await rows(
              "select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('tebogwana','tebogwana_private') and c.relkind='r' and not c.relrowsecurity",
            )
          ).length,
          0,
        );
      },
    );
    await t.test(
      "existing trigger, tables and storage policy survive unchanged",
      async () => {
        assert.deepEqual(
          (
            await db.query(
              "select pg_get_functiondef('public.handle_new_user()'::regprocedure) def",
            )
          ).rows,
          original,
        );
        await db.exec(
          `insert into auth.users(id,email,email_confirmed_at) values('${admin}','admin@example.invalid',now()),('${learner}','learner@example.invalid',now()),('${outsider}','outsider@example.invalid',now());`,
        );
        assert.equal((await rows("select * from public.profiles")).length, 3);
        assert.equal(
          (await rows("select * from tebogwana.profiles")).length,
          0,
        );
        assert.equal(
          (
            await rows(
              "select * from pg_policies where policyname='curriculum_owner'",
            )
          ).length,
          1,
        );
        assert.equal(
          (
            await rows(
              "select column_name from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='display_name'",
            )
          ).length,
          0,
        );
      },
    );
    await db.exec(`insert into tebogwana.profiles(id) values('${admin}');insert into tebogwana.user_roles(user_id,role) values('${admin}','super_admin');
insert into tebogwana.announcements(title,status,visibility) values('Approved school notice','published','public'),('Confidential draft','draft','public');
insert into tebogwana.school_access_codes(code_hash,role,grade) values(repeat('a',64),'learner',10);`);
    await t.test(
      "anonymous bridge exposes publication projections, never drafts or school accounts",
      async () => {
        await as("anon");
        assert.equal(
          (await rows("select * from public.tebogwana_public_announcements"))
            .length,
          1,
        );
        await assert.rejects(() =>
          rows("select * from public.tebogwana_announcements"),
        );
        await assert.rejects(() =>
          rows("select * from public.tebogwana_profiles"),
        );
        const result = await rows(
          "select public.tebogwana_browse_content('announcements') result",
        );
        assert.equal((result[0].result as { total: number }).total, 1);
      },
    );
    let requestId = "";
    await t.test(
      "existing authenticated user needs a valid code and administrator approval",
      async () => {
        await as("authenticated", learner);
        assert.equal(
          (await rows("select public.tebogwana_my_role() role"))[0].role,
          null,
        );
        await assert.rejects(() =>
          db.exec(
            "select public.tebogwana_request_shared_school_access(repeat('z',64))",
          ),
        );
        await db.exec(
          "select public.tebogwana_request_shared_school_access(repeat('a',64))",
        );
        assert.equal(
          (await rows("select public.tebogwana_my_role() role"))[0].role,
          null,
        );
        assert.equal(
          (await rows("select * from public.tebogwana_registration_requests"))
            .length,
          0,
        );
        await as("authenticated", admin, "aal2");
        requestId = String(
          (
            await rows("select id from public.tebogwana_registration_requests")
          )[0].id,
        );
        await assert.rejects(() =>
          db.exec(
            `select public.tebogwana_approve_school_access('${requestId}','${outsider}')`,
          ),
        );
        await db.exec(
          `select public.tebogwana_approve_school_access('${requestId}','${learner}')`,
        );
        await as("authenticated", learner);
        assert.equal(
          (await rows("select public.tebogwana_my_role() role"))[0].role,
          "learner",
        );
      },
    );
    await t.test(
      "school library is read-only, grade restricted and unrelated accounts have no access",
      async () => {
        await as("postgres");
        await db.exec(
          `insert into tebogwana.teaching_materials(title,grade,subject,term,kind,path,owner_id) values('Grade ten',10,'Engineering',1,'Notes','${admin}/11111111-1111-4111-8111-111111111111.pdf','${admin}'),('Grade eleven',11,'Engineering',1,'Notes','${admin}/22222222-2222-4222-8222-222222222222.pdf','${admin}');`,
        );
        await as("authenticated", learner);
        assert.equal(
          (await rows("select * from public.tebogwana_teaching_materials"))
            .length,
          1,
        );
        await db.exec("delete from public.tebogwana_teaching_materials");
        assert.equal(
          (await rows("select * from public.tebogwana_teaching_materials"))
            .length,
          1,
        );
        await as("authenticated", outsider);
        assert.equal(
          (await rows("select * from public.tebogwana_teaching_materials"))
            .length,
          0,
        );
        await assert.rejects(() =>
          rows("select public.tebogwana_safety_inbox()"),
        );
        // Existing app storage remains governed by its original policy.
        await db.exec(
          `insert into storage.objects(bucket_id,name) values('curriculum-docs','${outsider}/own.pdf')`,
        );
        await assert.rejects(() =>
          db.exec(
            `insert into storage.objects(bucket_id,name) values('tebogwana-teaching-materials','${outsider}/denied.pdf')`,
          ),
        );
      },
    );
    await t.test(
      "only explicitly appointed MFA staff can read safety reports",
      async () => {
        await as("service_role");
        await assert.rejects(() =>
          db.exec(
            "select public.tebogwana_submit_safety_report(repeat('b',64),'other','Workshop','Monday','','Test confidential concern',null)",
          ),
        );
        await as("authenticated", admin, "aal2");
        await assert.rejects(() =>
          rows("select public.tebogwana_safety_inbox()"),
        );
        await db.exec(
          `insert into public.tebogwana_safety_members(user_id) values('${admin}')`,
        );
        await as("postgres");
        await db.exec(
          "update tebogwana_private.safety_config set enabled=true,policy_url='https://school.example/policies',retention_days=365",
        );
        await as("service_role");
        await db.exec(
          "select public.tebogwana_submit_safety_report(repeat('b',64),'other','Workshop','Monday','','Test confidential concern',null)",
        );
        await as("authenticated", admin, "aal2");
        assert.equal(
          (await rows("select public.tebogwana_safety_inbox() result"))[0]
            .result instanceof Array,
          true,
        );
        await as("authenticated", admin);
        await assert.rejects(() =>
          rows("select public.tebogwana_safety_inbox()"),
        );
      },
    );
    await t.test(
      "staff rooms, files and tasks: staff only, and nobody changes another person's words",
      async () => {
        const one = "44444444-4444-4444-8444-444444444444",
          two = "55555555-5555-4555-8555-555555555555",
          general = "00000000-0000-4000-8000-000000000001",
          file = `${one}/33333333-3333-4333-8333-333333333333.docx`;
        await as("postgres");
        await db.exec(`insert into auth.users(id,email,email_confirmed_at) values('${one}','one@example.invalid',now()),('${two}','two@example.invalid',now());
insert into tebogwana.profiles(id,display_name) values('${one}','Teacher One'),('${two}','Teacher Two');
insert into tebogwana.user_roles(user_id,role) values('${one}','educator'),('${two}','educator');`);
        await as("authenticated", one);
        await db.exec(
          `insert into storage.objects(bucket_id,name) values('tebogwana-staff-files','${file}')`,
        );
        await assert.rejects(() =>
          db.exec(
            `insert into storage.objects(bucket_id,name) values('tebogwana-staff-files','${two}/x.docx')`,
          ),
        );
        await db.exec(
          `insert into public.tebogwana_staff_posts(author_id,body) values('${one}','Hello')`,
        );
        await assert.rejects(() =>
          db.exec(
            `insert into public.tebogwana_staff_posts(author_id,body) values('${two}','Pretending')`,
          ),
        );
        // Your own words can be put right, but nobody but an administrator can
        // pin, not even their own message.
        await db.exec("update public.tebogwana_staff_posts set body='Hello'");
        await db.exec(
          "update public.tebogwana_staff_posts set body='Hello all'",
        );
        assert.equal(
          (
            await rows(
              "select edited_at from public.tebogwana_staff_posts where body='Hello all'",
            )
          )[0].edited_at instanceof Date,
          true,
        );
        await assert.rejects(() =>
          db.exec("update public.tebogwana_staff_posts set pinned=true"),
        );
        await assert.rejects(() =>
          db.exec(
            `insert into public.tebogwana_staff_posts(author_id,body,pinned) values('${one}','Look at me',true)`,
          ),
        );
        await assert.rejects(() =>
          db.exec(
            "insert into public.tebogwana_staff_channels(name) values('Mine')",
          ),
        );
        await db.exec(
          `insert into public.tebogwana_staff_tasks(title,author_id,assignee_id) values('Print it','${one}','${two}')`,
        );
        const unread = async () =>
          ((await rows("select public.tebogwana_staff_unread() n"))[0].n ||
            {}) as Record<string, number>;
        await as("authenticated", two);
        assert.equal((await unread())[general], 1);
        await db.exec(
          `select public.tebogwana_mark_channel_read('${general}')`,
        );
        assert.equal((await unread())[general] || 0, 0);
        // A colleague may move a task along but not delete it, and may not
        // rewrite, delete or react in somebody else's name.
        await db.exec("update public.tebogwana_staff_tasks set status='done'");
        await db.exec("delete from public.tebogwana_staff_tasks");
        assert.deepEqual(
          await rows("select status from public.tebogwana_staff_tasks"),
          [{ status: "done" }],
        );
        await db
          .exec("update public.tebogwana_staff_posts set body='Changed'")
          .catch(() => {});
        await db.exec("delete from public.tebogwana_staff_posts");
        assert.deepEqual(
          await rows("select body from public.tebogwana_staff_posts"),
          [{ body: "Hello all" }],
        );
        await assert.rejects(() =>
          db.exec(
            `insert into public.tebogwana_staff_reactions(post_id,user_id,kind) select id,'${one}','like' from public.tebogwana_staff_posts`,
          ),
        );
        // Not even an administrator can put words in somebody's mouth.
        await as("authenticated", admin, "aal2");
        await assert.rejects(() =>
          db.exec("update public.tebogwana_staff_posts set body='Changed'"),
        );
        await db.exec("update public.tebogwana_staff_posts set pinned=true");
        assert.deepEqual(
          await rows("select body,pinned from public.tebogwana_staff_posts"),
          [{ body: "Hello all", pinned: true }],
        );
        for (const who of [learner, outsider]) {
          await as("authenticated", who);
          for (const table of [
            "staff_channels",
            "staff_posts",
            "staff_reactions",
            "staff_tasks",
          ])
            assert.equal(
              (await rows(`select * from public.tebogwana_${table}`)).length,
              0,
              table,
            );
          assert.equal(
            (
              await rows(
                "select * from storage.objects where bucket_id='tebogwana-staff-files'",
              )
            ).length,
            0,
          );
          await assert.rejects(() =>
            db.exec(
              `insert into public.tebogwana_staff_tasks(title,author_id) values('No','${who}')`,
            ),
          );
        }
        await as("anon");
        for (const table of ["staff_tasks", "staff_channels", "opportunities"])
          await assert.rejects(() =>
            rows(`select * from public.tebogwana_${table}`),
          );
      },
    );
    await t.test(
      "a teacher's opportunity stays a draft until an administrator publishes it",
      async () => {
        const one = "44444444-4444-4444-8444-444444444444";
        await as("authenticated", one);
        await assert.rejects(() =>
          db.exec(
            `insert into public.tebogwana_opportunities(title,category,author_id,status) values('Mine','Bursary','${one}','published')`,
          ),
        );
        await db.exec(
          `insert into public.tebogwana_opportunities(title,category,author_id,link_url) values('Mine','Bursary','${one}','https://a.co.za/')`,
        );
        await assert.rejects(() =>
          db.exec(
            `insert into public.tebogwana_opportunities(title,category,author_id,link_url) values('Bad','Bursary','${one}','javascript:alert(1)')`,
          ),
        );
        const listed =
          "select title from public.tebogwana_public_opportunities";
        await as("anon");
        assert.equal((await rows(listed)).length, 0);
        await as("authenticated", admin, "aal2");
        await db.exec(
          "update public.tebogwana_opportunities set status='published'",
        );
        await as("anon");
        assert.deepEqual(await rows(listed), [{ title: "Mine" }]);
      },
    );
  } finally {
    await db.close();
  }
});
