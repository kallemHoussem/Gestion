-- Enforce image path ownership at the database boundary, not only in the UI.
create or replace function private.product_image_paths_valid(
  p_store_id uuid,
  p_product_id uuid,
  p_paths text[]
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    p_store_id is not null
    and p_product_id is not null
    and p_paths is not null
    and cardinality(p_paths) <= 10
    and coalesce(
      (
        select bool_and(
          path ~ (
            '^' || p_store_id::text || '/' || p_product_id::text ||
            '/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp|avif)$'
          )
        )
        from unnest(p_paths) as path
      ),
      true
    );
$$;

revoke all on function private.product_image_paths_valid(uuid, uuid, text[]) from public, anon, authenticated;
grant execute on function private.product_image_paths_valid(uuid, uuid, text[]) to authenticated;

alter table public.products
  add constraint products_image_paths_scope_check
  check (private.product_image_paths_valid(store_id, id, image_paths));
