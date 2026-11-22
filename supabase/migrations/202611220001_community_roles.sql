-- Enum changes must commit before the new values are used by later migrations.
alter type public.platform_role add value if not exists 'learner';
alter type public.platform_role add value if not exists 'parent';
