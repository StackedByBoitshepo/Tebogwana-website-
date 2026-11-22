-- Deny direct reads even inside the unexposed school schema.
alter table tebogwana_private.rate_limits enable row level security;
