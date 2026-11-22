import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
const superId = "11111111-1111-4111-8111-111111111111",
  adminId = "22222222-2222-4222-8222-222222222222",
  educatorId = "33333333-3333-4333-8333-333333333333";
test("PostgreSQL migration and access boundaries", async (t) => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon nologin;create role authenticated nologin;create role service_role nologin bypassrls;
 create schema auth;create table auth.users(id uuid primary key,raw_user_meta_data jsonb default '{}');
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid;$$;
 create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb;$$;
 grant usage on schema auth to anon,authenticated,service_role;grant execute on all functions in schema auth to anon,authenticated,service_role;
 create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text references storage.buckets(id),name text);
 alter table storage.objects enable row level security;
 grant usage on schema storage to anon,authenticated,service_role;grant select,insert,update,delete on storage.objects to authenticated;
 create function storage.foldername(text) returns text[] language sql immutable as $$select string_to_array($1,'/');$$;
 grant execute on function storage.foldername(text) to authenticated;`);
    for (const file of (await readdir("supabase/migrations")).sort()) {
      await db.exec(await readFile(`supabase/migrations/${file}`, "utf8"));
    }
    await db.exec(`grant all on all tables in schema public to service_role;
 insert into auth.users(id) values('${superId}'),('${adminId}'),('${educatorId}');
 insert into public.user_roles(user_id,role) values('${superId}','super_admin'),('${adminId}','school_admin'),('${educatorId}','educator');
 insert into public.announcements(title,status,visibility,author_id) values('Public notice','published','public','${adminId}'),('Private draft','draft','public','${adminId}'),('Restricted notice','published','restricted','${adminId}');
 insert into public.announcements(title,status,visibility,publication_date) values('Future notice','published','public',now()+interval '1 day');
 insert into public.educators(title,user_id,status) values('Educator test fixture','${educatorId}','draft');`);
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
    await t.test("all application tables enforce RLS", async () => {
      await as("postgres");
      const list = await rows(
        "select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and relkind='r' and not relrowsecurity",
      );
      assert.equal(list.length, 0);
    });
    await t.test(
      "anonymous reads expose only published public announcements, excluding scheduled notices",
      async () => {
        await as("anon");
        const found = await rows("select * from public.public_announcements");
        assert.equal(found.length, 1);
        assert.equal(found[0].title, "Public notice");
        assert.ok(!("author_id" in found[0]));
        await assert.rejects(() => rows("select * from public.announcements"));
      },
    );
    await t.test(
      "anonymous users cannot read enquiries or invoke the submission RPC directly",
      async () => {
        await as("anon");
        await assert.rejects(() =>
          rows("select * from public.contact_enquiries"),
        );
        await assert.rejects(() =>
          rows(
            "select public.submit_enquiry('Test','test@example.invalid','Subject','Long test message',repeat('a',64))",
          ),
        );
      },
    );
    await t.test(
      "auth account creation grants no automatic platform role",
      async () => {
        await as("postgres");
        await db.exec(
          "insert into auth.users(id,raw_user_meta_data) values('44444444-4444-4444-8444-444444444444','{\"role\":\"super_admin\"}')",
        );
        await as("authenticated", "44444444-4444-4444-8444-444444444444");
        assert.equal(
          (await rows("select public.my_role() role"))[0].role,
          null,
        );
      },
    );
    await t.test(
      "administrators at AAL1 cannot access private school data",
      async () => {
        await as("authenticated", adminId);
        assert.equal(
          (await rows("select * from public.contact_enquiries")).length,
          0,
        );
        await assert.rejects(() =>
          db.exec("insert into public.announcements(title) values('Denied')"),
        );
      },
    );
    await t.test(
      "educators can submit own drafts but cannot publish or impersonate another author",
      async () => {
        await as("authenticated", educatorId);
        await db.exec(
          `insert into public.announcements(title,author_id) values('Educator submission','${educatorId}')`,
        );
        await assert.rejects(() =>
          db.exec(
            `insert into public.announcements(title,author_id,status) values('Forbidden','${educatorId}','published')`,
          ),
        );
        await assert.rejects(() =>
          db.exec(
            `insert into public.announcements(title,author_id) values('Forbidden','${adminId}')`,
          ),
        );
      },
    );
    await t.test(
      "educators cannot grant themselves roles or view private enquiries",
      async () => {
        await as("authenticated", educatorId);
        await assert.rejects(() =>
          db.exec(
            `insert into public.user_roles(user_id,role) values('${educatorId}','super_admin')`,
          ),
        );
        assert.equal(
          (await rows("select * from public.contact_enquiries")).length,
          0,
        );
      },
    );
    await t.test(
      "educator self-service is limited to biography and subjects",
      async () => {
        await as("authenticated", educatorId);
        await db.exec(
          `update public.educators set body='Updated biography',subjects='Engineering' where user_id='${educatorId}'`,
        );
        await assert.rejects(() =>
          db.exec(
            `update public.educators set position='Principal' where user_id='${educatorId}'`,
          ),
        );
      },
    );
    await t.test("educator uploads cannot target public storage", async () => {
      await as("authenticated", educatorId);
      await assert.rejects(() =>
        db.exec(
          `insert into storage.objects(bucket_id,name) values('public-media','${educatorId}/image.jpg')`,
        ),
      );
      await db.exec(
        `insert into storage.objects(bucket_id,name) values('restricted-media','${educatorId}/worksheet.pdf')`,
      );
    });
    await t.test(
      "verified administrators can publish and changes are audited",
      async () => {
        await as("authenticated", adminId, "aal2");
        await db.exec(
          "update public.announcements set status='published' where title='Educator submission'",
        );
        const audit = await rows(
          "select * from public.audit_logs where table_name='announcements' and action='UPDATE'",
        );
        assert.ok(audit.length > 0);
        assert.ok(!("body" in audit[0]));
      },
    );
    await t.test(
      "school administrators cannot change roles or website security settings",
      async () => {
        await as("authenticated", adminId, "aal2");
        assert.equal(
          (
            await rows(
              `update public.user_roles set role='super_admin' where user_id='${educatorId}' returning *`,
            )
          ).length,
          0,
        );
        await assert.rejects(() =>
          db.exec(
            "insert into public.website_settings(key,value) values('email','{}')",
          ),
        );
      },
    );
    await t.test(
      "gallery publication requires consent and public media references cannot be restricted",
      async () => {
        await as("authenticated", adminId, "aal2");
        const inserted = await rows(
          `insert into public.media_assets(title,bucket,path,mime_type,size_bytes,owner_id) values('Restricted','restricted-media','${adminId}/fixture.pdf','application/pdf',100,'${adminId}') returning id`,
        );
        await assert.rejects(() =>
          db.exec(
            `insert into public.documents(title,status,visibility,media_id) values('Leak','published','public','${inserted[0].id}')`,
          ),
        );
        await assert.rejects(() =>
          db.exec(
            `insert into public.gallery_items(title,status,media_id,consent_confirmed) values('Unapproved','published','${inserted[0].id}',false)`,
          ),
        );
      },
    );
    await t.test("event time constraints reject backwards ranges", async () => {
      await as("authenticated", adminId, "aal2");
      await assert.rejects(() =>
        db.exec(
          "insert into public.events(title,starts_at,ends_at,location) values('Invalid',now(),now()-interval '1 hour','Test')",
        ),
      );
    });
    await t.test(
      "contact submission persists privately, queues notifications and limits abuse",
      async () => {
        await as("service_role");
        for (let i = 0; i < 5; i++)
          await rows(
            "select public.submit_enquiry('Test fixture','test@example.invalid','Test enquiry','Private test message',repeat('b',64))",
          );
        await assert.rejects(
          () =>
            rows(
              "select public.submit_enquiry('Test fixture','test@example.invalid','Test enquiry','Private test message',repeat('b',64))",
            ),
          /RATE_LIMIT/,
        );
        assert.equal(
          (await rows("select * from public.contact_enquiries")).length,
          5,
        );
        assert.equal(
          (await rows("select * from public.notification_outbox")).length,
          5,
        );
        await as("anon");
        await assert.rejects(() =>
          rows("select * from public.notification_outbox"),
        );
      },
    );
    await t.test(
      "disabled accounts lose database privileges even with an existing token",
      async () => {
        await as("authenticated", superId, "aal2");
        await db.exec(
          `update public.profiles set active=false where id='${educatorId}'`,
        );
        await as("authenticated", educatorId);
        assert.equal(
          (await rows("select public.my_role() role"))[0].role,
          null,
        );
        assert.equal((await rows("select * from public.educators")).length, 0);
        await as("authenticated", superId, "aal2");
        await db.exec(
          `update public.profiles set active=true where id='${educatorId}'`,
        );
      },
    );
    await t.test(
      "the last active super administrator cannot be removed or disabled",
      async () => {
        await as("authenticated", superId, "aal2");
        await assert.rejects(
          () =>
            db.exec(`delete from public.user_roles where user_id='${superId}'`),
          /Keep at least/,
        );
        await assert.rejects(
          () =>
            db.exec(
              `update public.profiles set active=false where id='${superId}'`,
            ),
          /Keep at least/,
        );
      },
    );
    await t.test(
      "overview counts active educator accounts from the database",
      async () => {
        await as("authenticated", adminId, "aal2");
        assert.equal(
          Number(
            (await rows("select public.active_educator_count() count"))[0]
              .count,
          ),
          1,
        );
        await as("authenticated", educatorId);
        await assert.rejects(() =>
          rows("select public.active_educator_count()"),
        );
      },
    );
    await t.test(
      "public browsing searches beyond the initial page and filters before pagination",
      async () => {
        await as("postgres");
        await db.exec(`insert into public.announcements(title,body,status,category,created_at) select 'Archive record '||n,case when n=145 then 'Searchable tailneedle detail' else 'Archived school fixture' end,'published',case when n%2=0 then 'General' else 'Notice' end,now()-n*interval '1 minute' from generate_series(1,145) n;
       insert into public.documents(title,media_id,status,category) select 'Policy fixture',id,'draft','Policy' from public.media_assets limit 1;`);
        await as("anon");
        const result = (
          await db.query<{
            result: {
              total: number;
              records: { title: string }[];
              page: number;
              pageSize: number;
              categories: string[];
            };
          }>(
            "select public.browse_content('announcements','tailneedle','','1',null) result",
          )
        ).rows[0].result;
        assert.equal(result.total, 1);
        assert.equal(result.records[0].title, "Archive record 145");
        const hidden = (
          await db.query<{ result: { total: number } }>(
            "select public.browse_content('announcements','Private','','1',null) result",
          )
        ).rows[0].result;
        assert.equal(hidden.total, 0);
        const paged = (
          await db.query<{
            result: {
              total: number;
              records: unknown[];
              page: number;
              pageSize: number;
            };
          }>(
            "select public.browse_content('announcements','Archive','Notice',2,null) result",
          )
        ).rows[0].result;
        assert.equal(paged.total, 73);
        assert.equal(paged.records.length, 12);
        assert.equal(paged.page, 2);
        const last = (
          await db.query<{ result: { page: number; records: unknown[] } }>(
            "select public.browse_content('announcements','Archive','Notice',999,null) result",
          )
        ).rows[0].result;
        assert.equal(last.page, 7);
        assert.equal(last.records.length, 1);
        await assert.rejects(
          () => rows("select public.browse_content('contact_enquiries')"),
          /Unsupported collection/,
        );
        await assert.rejects(
          () =>
            rows("select public.browse_content('events','','',1,'2026-13')"),
          /Invalid calendar month/,
        );
        await rows(
          "select public.browse_content('announcements',$$'); drop table public.profiles; --$$)",
        );
      },
    );
    await t.test(
      "month queries include ongoing multi-day events and exclude unpublished events",
      async () => {
        await as("postgres");
        await db.exec(`insert into public.events(title,status,starts_at,ends_at,location) values
      ('Cross-month event','published','2026-10-31T23:30:00+02:00','2026-11-02T10:00:00+02:00','Test fixture'),
      ('Private event','draft','2026-11-01T09:00:00+02:00',null,'Test fixture'),
      ('Outside month','published','2026-12-01T09:00:00+02:00',null,'Test fixture');`);
        await as("anon");
        const result = (
          await db.query<{
            result: { total: number; records: { title: string }[] };
          }>("select public.browse_content('events','','',1,'2026-11') result")
        ).rows[0].result;
        assert.equal(result.total, 1);
        assert.equal(result.records[0].title, "Cross-month event");
      },
    );
    await t.test(
      "policy categorisation is applied before paging and ignores category capitalisation",
      async () => {
        await as("postgres");
        await db.exec(`with asset as (insert into public.media_assets(title,bucket,path,mime_type,size_bytes,consent_confirmed) values('TEST policy file','public-media','test-fixtures/policy.pdf','application/pdf',100,true) returning id)
       insert into public.documents(title,body,media_id,status,category,created_at) select 'Approved policy fixture','Test-only public policy',id,'published','policy','2000-01-01T00:00:00Z' from asset;
       insert into public.documents(title,media_id,status,category) select 'General resource '||n,m.id,'published','Booklet' from generate_series(1,30) n cross join public.media_assets m where m.path='test-fixtures/policy.pdf';`);
        await as("anon");
        const data = (
          await db.query<{
            result: { total: number; records: { title: string }[] };
          }>(
            "select public.browse_content('documents','','Policy',1,null) result",
          )
        ).rows[0].result;
        assert.equal(data.total, 1);
        assert.equal(data.records[0].title, "Approved policy fixture");
      },
    );
    await t.test(
      "notification claims cannot overlap and stale leases cannot complete another worker’s delivery",
      async () => {
        await as("authenticated", adminId, "aal2");
        await assert.rejects(() =>
          rows("select * from public.claim_notifications(2)"),
        );
        await as("service_role");
        const first = await rows("select * from public.claim_notifications(2)");
        const second = await rows(
          "select * from public.claim_notifications(20)",
        );
        assert.equal(first.length, 2);
        assert.equal(second.length, 3);
        assert.ok(
          second.every((row) => !first.some((item) => item.id === row.id)),
        );
        assert.equal(
          (await rows("select * from public.claim_notifications(20)")).length,
          0,
        );
        const item = first[0];
        await db.query(
          "update public.notification_outbox set claimed_until=now()-interval '1 minute' where id=$1",
          [item.id],
        );
        const reclaimed = (
          await rows("select * from public.claim_notifications(1)")
        )[0];
        assert.equal(reclaimed.id, item.id);
        assert.notEqual(reclaimed.claim_token, item.claim_token);
        assert.equal(reclaimed.attempts, 2);
        const finish = async (token: unknown, success: boolean) =>
          (
            await db.query<{ done: boolean }>(
              "select public.finish_notification($1,$2,$3) done",
              [item.id, token, success],
            )
          ).rows[0].done;
        assert.equal(await finish(item.claim_token, true), false);
        assert.equal(await finish(reclaimed.claim_token, false), true);
        assert.equal(
          (await rows("select * from public.claim_notifications(20)")).length,
          0,
        );
        await db.query(
          "update public.notification_outbox set next_attempt_at=now()-interval '1 minute' where id=$1",
          [item.id],
        );
        const retry = (
          await rows("select * from public.claim_notifications(1)")
        )[0];
        assert.equal(await finish(retry.claim_token, true), true);
        assert.equal(await finish(retry.claim_token, true), false);
        await assert.rejects(
          () => rows("select * from public.claim_notifications(100)"),
          /Invalid batch size/,
        );
      },
    );
    await t.test(
      "reviewed educator resources remain readable without allowing draft references to expose private files",
      async () => {
        await as("authenticated", adminId, "aal2");
        const file = (
          await rows(
            `insert into public.media_assets(title,bucket,path,mime_type,size_bytes,owner_id) values('Reviewed teaching resource','restricted-media','${adminId}/reviewed.pdf','application/pdf',100,'${adminId}') returning id`,
          )
        )[0];
        await db.exec(
          `insert into storage.objects(bucket_id,name) values('restricted-media','${adminId}/reviewed.pdf')`,
        );
        await as("authenticated", educatorId);
        const resource = (
          await rows(
            `insert into public.documents(title,media_id,author_id,status,visibility) values('Teaching draft','${file.id}','${educatorId}','draft','restricted') returning id`,
          )
        )[0];
        assert.equal(
          (
            await rows(
              `select id from public.media_assets where id='${file.id}'`,
            )
          ).length,
          0,
        );
        assert.equal(
          (
            await rows(
              `select id from storage.objects where name='${adminId}/reviewed.pdf'`,
            )
          ).length,
          0,
        );
        await as("authenticated", adminId, "aal2");
        await db.exec(
          `update public.documents set status='published' where id='${resource.id}'`,
        );
        await as("authenticated", educatorId);
        assert.equal(
          (
            await rows(
              `select id from public.documents where id='${resource.id}'`,
            )
          ).length,
          1,
        );
        assert.equal(
          (
            await rows(
              `select id from public.media_assets where id='${file.id}'`,
            )
          ).length,
          1,
        );
        assert.equal(
          (
            await rows(
              `select id from storage.objects where name='${adminId}/reviewed.pdf'`,
            )
          ).length,
          1,
        );
        assert.equal(
          (
            await rows(
              `update public.documents set title='Unauthorised change' where id='${resource.id}' returning id`,
            )
          ).length,
          0,
        );
        assert.equal(
          (
            await rows(
              `delete from public.documents where id='${resource.id}' returning id`,
            )
          ).length,
          0,
        );
        await as("anon");
        await assert.rejects(() =>
          rows(`select id from public.media_assets where id='${file.id}'`),
        );
      },
    );
    await t.test(
      "safety reports are service-submitted and only designated MFA responders can read them",
      async () => {
        await as("anon");
        await assert.rejects(() =>
          rows(
            "select public.submit_safety_report(repeat('c',64),'verbal','TEST room','TEST time','','TEST incident description',null)",
          ),
        );
        await assert.rejects(() =>
          rows("select * from private.safety_reports"),
        );
        await as("service_role");
        const report = (
          await rows(
            "select public.submit_safety_report(repeat('c',64),'verbal','TEST room','TEST time','','TEST incident description',null) id",
          )
        )[0];
        await as("authenticated", adminId, "aal2");
        await assert.rejects(() => rows("select public.safety_inbox()"));
        await assert.rejects(() =>
          rows("select * from private.safety_reports"),
        );
        await as("authenticated", superId, "aal2");
        await db.exec(
          `insert into public.safety_members(user_id) values('${educatorId}')`,
        );
        await as("authenticated", educatorId);
        await assert.rejects(() => rows("select public.safety_inbox()"));
        await as("authenticated", educatorId, "aal2");
        const inbox = (await rows("select public.safety_inbox() inbox"))[0]
          .inbox as { id: string; reference_hash?: string; version: number }[];
        assert.equal(inbox.length, 1);
        assert.equal(inbox[0].id, report.id);
        assert.ok(!("reference_hash" in inbox[0]));
        await db.query(
          "select public.safety_update($1,1,'In progress','TEST safe reply')",
          [report.id],
        );
        await assert.rejects(() =>
          db.query("select public.safety_update($1,1,'Closed','Stale reply')", [
            report.id,
          ]),
        );
        await as("service_role");
        const reply = (
          await rows("select public.check_safety_reply(repeat('c',64)) reply")
        )[0].reply as Record<string, unknown>;
        assert.equal(reply.status, "In progress");
        assert.equal(reply.reply, "TEST safe reply");
        assert.ok(!("description" in reply));
        assert.ok(!("involved" in reply));
        assert.equal(
          (
            await rows("select public.check_safety_reply(repeat('d',64)) reply")
          )[0].reply,
          null,
        );
        await as("authenticated", superId, "aal2");
        await db.exec(
          `delete from public.safety_members where user_id='${educatorId}'`,
        );
        await as("authenticated", educatorId, "aal2");
        await assert.rejects(() => rows("select public.safety_inbox()"));
      },
    );
    await t.test(
      "school codes are single-use and grant no role until administrator approval",
      async () => {
        await as("authenticated", superId, "aal2");
        await db.exec(
          "insert into public.school_access_codes(code_hash,role,grade) values(repeat('e',64),'learner',10)",
        );
        await as("service_role");
        await db.exec(
          "select public.request_school_access(repeat('e',64),'test-learner@example.invalid')",
        );
        await assert.rejects(() =>
          db.exec(
            "select public.request_school_access(repeat('e',64),'test-outsider@example.invalid')",
          ),
        );
        await as("postgres");
        await db.exec(
          "insert into auth.users(id) values('55555555-5555-4555-8555-555555555555')",
        );
        const request = (
          await rows(
            "select id from public.registration_requests where email='test-learner@example.invalid'",
          )
        )[0];
        await as("authenticated", "55555555-5555-4555-8555-555555555555");
        assert.equal(
          (await rows("select public.my_role() role"))[0].role,
          null,
        );
        await assert.rejects(() =>
          db.query(
            "select public.approve_school_access($1,'55555555-5555-4555-8555-555555555555')",
            [request.id],
          ),
        );
        await as("authenticated", superId, "aal2");
        await db.query(
          "select public.approve_school_access($1,'55555555-5555-4555-8555-555555555555')",
          [request.id],
        );
        await as("authenticated", "55555555-5555-4555-8555-555555555555");
        assert.equal(
          (await rows("select public.my_role() role"))[0].role,
          "learner",
        );
        assert.equal(
          (await rows("select * from public.school_access_codes")).length,
          0,
        );
        await assert.rejects(() => rows("select public.safety_inbox()"));
      },
    );
    await t.test(
      "learner library and storage are read-only, private and restricted to the approved grade",
      async () => {
        await as("authenticated", educatorId);
        for (const grade of [10, 11])
          await db.exec(
            `insert into public.teaching_materials(title,grade,subject,term,kind,path,owner_id) values('TEST grade ${grade}',${grade},'TEST subject',1,'Notes','${educatorId}/${grade === 10 ? "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" : "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"}.pdf','${educatorId}')`,
          );
        await as("postgres");
        await db.exec(
          `insert into storage.objects(bucket_id,name) select 'teaching-materials',path from public.teaching_materials`,
        );
        await as("anon");
        await assert.rejects(() =>
          rows("select * from public.teaching_materials"),
        );
        await as("authenticated", "55555555-5555-4555-8555-555555555555");
        assert.equal(
          (await rows("select * from public.teaching_materials")).length,
          1,
        );
        assert.equal(
          (await rows("select * from public.teaching_materials where grade=11"))
            .length,
          0,
        );
        assert.equal(
          (
            await rows(
              "select * from storage.objects where bucket_id='teaching-materials'",
            )
          ).length,
          1,
        );
        await assert.rejects(() =>
          db.exec(
            "insert into public.teaching_materials(title,grade,subject,term,kind,path,owner_id) values('No',10,'TEST',1,'Notes','x','55555555-5555-4555-8555-555555555555')",
          ),
        );
        assert.equal(
          (
            await rows(
              "update public.profiles set grade=11 where id='55555555-5555-4555-8555-555555555555' returning id",
            )
          ).length,
          0,
        );
        await as("authenticated", superId, "aal2");
        await db.exec(
          "update public.profiles set active=false where id='55555555-5555-4555-8555-555555555555'",
        );
        await as("authenticated", "55555555-5555-4555-8555-555555555555");
        assert.equal(
          (await rows("select * from public.teaching_materials")).length,
          0,
        );
      },
    );
    await t.test(
      "parents share only their assigned grade and cannot alter or delete materials",
      async () => {
        await as("postgres");
        await db.exec(
          "insert into auth.users(id) values('66666666-6666-4666-8666-666666666666');update public.profiles set grade=10 where id='66666666-6666-4666-8666-666666666666';insert into public.user_roles(user_id,role) values('66666666-6666-4666-8666-666666666666','parent')",
        );
        await as("authenticated", "66666666-6666-4666-8666-666666666666");
        assert.equal(
          (await rows("select public.my_role() role"))[0].role,
          "parent",
        );
        assert.equal(
          (await rows("select * from public.teaching_materials")).length,
          1,
        );
        assert.equal(
          (
            await rows(
              "select * from storage.objects where bucket_id='teaching-materials'",
            )
          ).length,
          1,
        );
        assert.equal(
          (await rows("delete from public.teaching_materials returning id"))
            .length,
          0,
        );
        assert.equal(
          (
            await rows(
              "delete from storage.objects where bucket_id='teaching-materials' returning id",
            )
          ).length,
          0,
        );
        await assert.rejects(() => rows("select public.safety_inbox()"));
      },
    );
  } finally {
    await db.close();
  }
});
