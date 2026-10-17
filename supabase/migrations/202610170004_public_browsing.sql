begin;
-- Public browsing operates only on projections that already enforce publication.
create function public.browse_content(p_collection text,p_query text default '',p_category text default '',p_page integer default 1,p_month text default null)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare
 view_name text; category_expr text; predicate text; sort_expr text;
 total_count bigint; actual_page integer; per_page integer; records jsonb; categories jsonb;
 month_start timestamptz; month_end timestamptz;
begin
 if p_collection not in ('announcements','events','educators','departments','school_projects','gallery_items','documents') then raise exception 'Unsupported collection' using errcode='22023'; end if;
 if p_page is null or p_page<1 or p_page>100000 or length(coalesce(p_query,''))>200 or length(coalesce(p_category,''))>100 then raise exception 'Invalid browsing filters' using errcode='22023'; end if;
 if p_month is not null then
  if p_collection<>'events' or p_month!~'^(19|20|21)[0-9]{2}-(0[1-9]|1[0-2])$' then raise exception 'Invalid calendar month' using errcode='22023'; end if;
  month_start=(p_month||'-01T00:00:00+02:00')::timestamptz;
  month_end=((month_start at time zone 'Africa/Johannesburg')+interval '1 month') at time zone 'Africa/Johannesburg';
 end if;
 view_name='public_'||p_collection;
 category_expr=case when p_collection in ('announcements','events','school_projects','documents') then 'v.category' else '''''::text' end;
 predicate=format('($1='''' or to_tsvector(''simple'',coalesce(v.title,'''')||'' ''||coalesce(v.body,'''')) @@ websearch_to_tsquery(''simple'',$1)) and ($2='''' or lower(btrim(%s))=lower(btrim($2)))',category_expr);
 if p_collection='events' then predicate=predicate||' and ($3::timestamptz is null or (v.starts_at<$4 and coalesce(v.ends_at,v.starts_at)>=$3))'; end if;
 execute format('select count(*) from public.%I v where %s',view_name,predicate) into total_count using coalesce(p_query,''),coalesce(p_category,''),month_start,month_end;
 per_page=case when p_month is not null then 100 else 12 end;
 actual_page=least(p_page,greatest(1,ceil(total_count::numeric/per_page)::integer));
 sort_expr=case when p_collection='events' then 'v.starts_at asc,v.id asc' else 'v.created_at desc,v.id desc' end;
 execute format('select coalesce(jsonb_agg(t.record),''[]''::jsonb) from (select to_jsonb(v) record from public.%I v where %s order by %s limit $5 offset $6) t',view_name,predicate,sort_expr)
 into records using coalesce(p_query,''),coalesce(p_category,''),month_start,month_end,per_page,(actual_page-1)*per_page;
 execute format('select coalesce(jsonb_agg(c.category order by c.category),''[]''::jsonb) from (select distinct %s category from public.%I v where coalesce(%s,'''')<>'''' limit 100) c',category_expr,view_name,category_expr) into categories;
 return jsonb_build_object('records',records,'total',total_count,'page',actual_page,'pageSize',per_page,'categories',categories);
end; $$;
revoke all on function public.browse_content(text,text,text,integer,text) from public;
grant execute on function public.browse_content(text,text,text,integer,text) to anon,authenticated;
create index announcements_search_idx on public.announcements using gin(to_tsvector('simple',coalesce(title,'')||' '||coalesce(body,'')));
create index projects_search_idx on public.school_projects using gin(to_tsvector('simple',coalesce(title,'')||' '||coalesce(body,'')));
create index documents_search_idx on public.documents using gin(to_tsvector('simple',coalesce(title,'')||' '||coalesce(body,'')));
create index events_range_idx on public.events(starts_at,ends_at);
commit;
