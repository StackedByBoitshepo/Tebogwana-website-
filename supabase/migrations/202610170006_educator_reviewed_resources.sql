begin;
-- Authors may follow their own reviewed submissions; publication remains an administrator action.
create policy educator_own_submissions_read on public.announcements for select to authenticated
 using(private.is_educator() and author_id=auth.uid());
create policy educator_own_resources_read on public.documents for select to authenticated
 using(private.is_educator() and author_id=auth.uid());
-- Drafts cannot grant access to another owner's file. A school administrator must publish the reference first.
create policy educator_approved_media_read on public.media_assets for select to authenticated using(
 private.is_educator() and (
  exists(select 1 from public.documents d where d.media_id=media_assets.id and d.author_id=auth.uid() and d.status='published') or
  exists(select 1 from public.announcements a where a.media_id=media_assets.id and a.author_id=auth.uid() and a.status='published')
 )
);
create policy educator_approved_storage_read on storage.objects for select to authenticated using(
 bucket_id='restricted-media' and private.is_educator() and exists(
  select 1 from public.media_assets m where m.bucket=objects.bucket_id and m.path=objects.name and (
   exists(select 1 from public.documents d where d.media_id=m.id and d.author_id=auth.uid() and d.status='published') or
   exists(select 1 from public.announcements a where a.media_id=m.id and a.author_id=auth.uid() and a.status='published')
  )
 )
);
commit;
