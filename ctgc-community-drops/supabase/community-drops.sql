-- CTGC Community Drops
-- Run once in Supabase SQL Editor. This is additive and does not alter existing CTGC tables.

create extension if not exists pgcrypto;

create table if not exists public.store_products (
  id uuid primary key default gen_random_uuid(),
  title_fr text not null,
  title_en text not null,
  description_fr text,
  description_en text,
  image_url text,
  category text not null default 'merchandise',
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.store_campaigns (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.store_products(id) on delete restrict,
  status text not null default 'draft' check (status in (
    'draft','collecting_interest','interest_target_reached','preorder_open',
    'payment_target_reached','order_confirmed','in_production',
    'ready_for_delivery','completed','expired'
  )),
  price_tnd numeric(12,3) not null check (price_tnd >= 0),
  interest_target integer not null default 20 check (interest_target > 0),
  paid_order_target integer not null default 10 check (paid_order_target > 0),
  member_priority_hours integer not null default 24 check (member_priority_hours between 0 and 720),
  preorder_deadline timestamptz,
  interest_count integer not null default 0 check (interest_count >= 0),
  paid_quantity integer not null default 0 check (paid_quantity >= 0),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  priority_until timestamptz
);

create table if not exists public.store_wishlists (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.store_campaigns(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  full_name text not null,
  email text not null,
  created_at timestamptz not null default now(),
  constraint store_wishlists_campaign_email_unique unique (campaign_id, email)
);

create table if not exists public.store_suggestions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 160),
  description text,
  suggested_by text not null,
  email text not null,
  user_id uuid references auth.users(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','reviewing','accepted','declined')),
  admin_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null
);

create table if not exists public.store_preorders (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.store_campaigns(id) on delete restrict,
  user_id uuid references auth.users(id) on delete set null,
  full_name text not null,
  email text not null,
  quantity integer not null check (quantity between 1 and 50),
  unit_price_tnd numeric(12,3) not null check (unit_price_tnd >= 0),
  status text not null default 'pending_payment' check (status in ('pending_payment','paid','cancelled','refunded')),
  payment_method text,
  payment_reference text,
  payment_note text,
  paid_at timestamptz,
  verified_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists store_campaigns_status_idx on public.store_campaigns(status);
create index if not exists store_wishlists_campaign_idx on public.store_wishlists(campaign_id);
create index if not exists store_preorders_campaign_idx on public.store_preorders(campaign_id, status);
create index if not exists store_suggestions_status_idx on public.store_suggestions(status, created_at desc);

alter table public.store_products enable row level security;
alter table public.store_campaigns enable row level security;
alter table public.store_wishlists enable row level security;
alter table public.store_suggestions enable row level security;
alter table public.store_preorders enable row level security;

-- All reads/writes are performed through the narrowly-scoped RPCs below.
drop policy if exists store_products_admin_only on public.store_products;
create policy store_products_admin_only on public.store_products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists store_campaigns_admin_only on public.store_campaigns;
create policy store_campaigns_admin_only on public.store_campaigns for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists store_wishlists_admin_only on public.store_wishlists;
create policy store_wishlists_admin_only on public.store_wishlists for select to authenticated
  using (public.is_admin());
drop policy if exists store_suggestions_admin_only on public.store_suggestions;
create policy store_suggestions_admin_only on public.store_suggestions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists store_preorders_admin_only on public.store_preorders;
create policy store_preorders_admin_only on public.store_preorders for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create or replace function public.get_public_drop_campaigns()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'campaigns', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'status', case when c.status='interest_target_reached' and c.priority_until <= now() then 'preorder_open' else c.status end, 'price_tnd', c.price_tnd,
        'interest_target', c.interest_target, 'paid_order_target', c.paid_order_target,
        'member_priority_hours', c.member_priority_hours, 'priority_until', c.priority_until,
        'preorder_deadline', c.preorder_deadline, 'interest_count', c.interest_count,
        'paid_quantity', c.paid_quantity, 'created_at', c.created_at,
        'title_fr', p.title_fr, 'title_en', p.title_en,
        'description_fr', p.description_fr, 'description_en', p.description_en,
        'image_url', p.image_url, 'category', p.category,
        'pending_preorders', (select count(*) from public.store_preorders o where o.campaign_id=c.id and o.status='pending_payment')
      ) order by c.created_at desc)
      from public.store_campaigns c join public.store_products p on p.id=c.product_id
      where c.status <> 'draft' and c.status <> 'expired' and p.is_active = true
    ), '[]'::jsonb)
  );
$$;

create or replace function public.submit_drop_interest(
  p_campaign_id uuid, p_full_name text, p_email text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_campaign public.store_campaigns%rowtype; v_email text := lower(trim(coalesce(p_email,'')));
begin
  if char_length(trim(coalesce(p_full_name,''))) < 2 or char_length(v_email) < 5 or position('@' in v_email)=0 then
    return jsonb_build_object('success',false,'message','Please provide a valid name and email address.');
  end if;
  select * into v_campaign from public.store_campaigns where id=p_campaign_id for update;
  if not found or v_campaign.status <> 'collecting_interest' then
    return jsonb_build_object('success',false,'message','This interest campaign is not accepting responses.');
  end if;
  insert into public.store_wishlists(campaign_id,user_id,full_name,email)
  values(p_campaign_id,auth.uid(),trim(p_full_name),v_email)
  on conflict (campaign_id,email) do nothing;
  update public.store_campaigns set
    interest_count=(select count(*) from public.store_wishlists where campaign_id=p_campaign_id),
    updated_at=now()
  where id=p_campaign_id returning * into v_campaign;
  if v_campaign.interest_count >= v_campaign.interest_target then
    update public.store_campaigns set
      status=case when member_priority_hours=0 then 'preorder_open' else 'interest_target_reached' end,
      priority_until=case when member_priority_hours=0 then now() else now() + make_interval(hours=>member_priority_hours) end,
      updated_at=now()
    where id=p_campaign_id and status='collecting_interest';
  end if;
  return jsonb_build_object('success',true,'interest_count',v_campaign.interest_count,'already_registered',exists(
    select 1 from public.store_wishlists where campaign_id=p_campaign_id and email=v_email
  ));
end;
$$;

create or replace function public.submit_drop_suggestion(
  p_title text, p_description text, p_suggested_by text, p_email text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if char_length(trim(coalesce(p_title,''))) not between 3 and 160
     or char_length(trim(coalesce(p_suggested_by,''))) < 2
     or position('@' in lower(trim(coalesce(p_email,''))))=0 then
    return jsonb_build_object('success',false,'message','Please complete the title, name and valid email.');
  end if;
  insert into public.store_suggestions(title,description,suggested_by,email,user_id)
  values(trim(p_title),nullif(trim(p_description),''),trim(p_suggested_by),lower(trim(p_email)),auth.uid())
  returning id into v_id;
  return jsonb_build_object('success',true,'id',v_id);
end;
$$;

create or replace function public.submit_drop_preorder(
  p_campaign_id uuid, p_full_name text, p_email text, p_quantity integer,
  p_payment_method text default 'manual', p_payment_reference text default null, p_payment_note text default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_campaign public.store_campaigns%rowtype; v_is_member boolean := false; v_id uuid; v_email text := lower(trim(coalesce(p_email,'')));
begin
  if p_quantity not between 1 and 50 or char_length(trim(coalesce(p_full_name,''))) < 2
     or position('@' in v_email)=0 then
    return jsonb_build_object('success',false,'message','Please provide valid order details.');
  end if;
  select * into v_campaign from public.store_campaigns where id=p_campaign_id for update;
  if not found then return jsonb_build_object('success',false,'message','Campaign not found.'); end if;
  if v_campaign.status='interest_target_reached' and v_campaign.priority_until <= now() then
    update public.store_campaigns set status='preorder_open',updated_at=now() where id=p_campaign_id returning * into v_campaign;
  end if;
  if v_campaign.status not in ('interest_target_reached','preorder_open') then
    return jsonb_build_object('success',false,'message','Preorders are not open for this campaign.');
  end if;
  if v_campaign.preorder_deadline is not null and now() > v_campaign.preorder_deadline then
    return jsonb_build_object('success',false,'message','The preorder deadline has passed.');
  end if;
  if v_campaign.status='interest_target_reached' and v_campaign.priority_until > now() then
    select exists(select 1 from public.members m where m.user_id=auth.uid() and m.status='active'
      and (m.expires_at is null or m.expires_at::date >= current_date)) into v_is_member;
    if not v_is_member then
      return jsonb_build_object('success',false,'message','Early access is currently reserved for active CTGC members. Public preorders open after the priority period.');
    end if;
  end if;
  insert into public.store_preorders(campaign_id,user_id,full_name,email,quantity,unit_price_tnd,payment_method,payment_reference,payment_note)
  values(p_campaign_id,auth.uid(),trim(p_full_name),v_email,p_quantity,v_campaign.price_tnd,
    nullif(trim(coalesce(p_payment_method,'')),''),nullif(trim(coalesce(p_payment_reference,'')),''),nullif(trim(coalesce(p_payment_note,'')),''))
  returning id into v_id;
  return jsonb_build_object('success',true,'preorder_id',v_id,'total_tnd',v_campaign.price_tnd*p_quantity,
    'message','Preorder registered. CTGC will contact you with payment instructions.');
end;
$$;

create or replace function public.admin_get_drop_dashboard()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_campaigns jsonb; v_suggestions jsonb; v_orders jsonb;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',c.id,'product_id',p.id,'title_fr',p.title_fr,'title_en',p.title_en,
    'description_fr',p.description_fr,'description_en',p.description_en,'image_url',p.image_url,
    'status',case when c.status='interest_target_reached' and c.priority_until<=now() then 'preorder_open' else c.status end,'price_tnd',c.price_tnd,'interest_target',c.interest_target,
    'paid_order_target',c.paid_order_target,'member_priority_hours',c.member_priority_hours,
    'preorder_deadline',c.preorder_deadline,'priority_until',c.priority_until,
    'interest_count',c.interest_count,'paid_quantity',c.paid_quantity,
    'pending_quantity',coalesce((select sum(o.quantity) from public.store_preorders o where o.campaign_id=c.id and o.status='pending_payment'),0),
    'created_at',c.created_at
  ) order by c.created_at desc),'[]'::jsonb) into v_campaigns
  from public.store_campaigns c join public.store_products p on p.id=c.product_id;
  select coalesce(jsonb_agg(to_jsonb(s) order by s.created_at desc),'[]'::jsonb) into v_suggestions
  from (select id,title,description,suggested_by,email,status,admin_note,created_at from public.store_suggestions order by created_at desc limit 100) s;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',o.id,'campaign_id',o.campaign_id,'product_title',p.title_fr,
    'full_name',o.full_name,'email',o.email,'quantity',o.quantity,
    'unit_price_tnd',o.unit_price_tnd,'status',o.status,'payment_method',o.payment_method,
    'payment_reference',o.payment_reference,'payment_note',o.payment_note,'created_at',o.created_at
  ) order by o.created_at desc),'[]'::jsonb) into v_orders
  from public.store_preorders o join public.store_campaigns c on c.id=o.campaign_id
  join public.store_products p on p.id=c.product_id;
  return jsonb_build_object('success',true,'campaigns',v_campaigns,'suggestions',v_suggestions,'orders',v_orders);
end;
$$;

create or replace function public.admin_create_drop_campaign(
  p_title_fr text,p_title_en text,p_description_fr text,p_description_en text,
  p_image_url text,p_price_tnd numeric,p_interest_target integer,p_paid_order_target integer,
  p_member_priority_hours integer,p_preorder_deadline timestamptz,p_publish boolean default false
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_product uuid; v_campaign uuid;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if char_length(trim(coalesce(p_title_fr,'')))<3 or char_length(trim(coalesce(p_title_en,'')))<3
    or p_price_tnd<0 or p_interest_target<1 or p_paid_order_target<1
    or p_member_priority_hours not between 0 and 720 then
    return jsonb_build_object('success',false,'message','Invalid campaign details.');
  end if;
  insert into public.store_products(title_fr,title_en,description_fr,description_en,image_url,created_by)
  values(trim(p_title_fr),trim(p_title_en),nullif(trim(p_description_fr),''),nullif(trim(p_description_en),''),nullif(trim(p_image_url),''),auth.uid())
  returning id into v_product;
  insert into public.store_campaigns(product_id,status,price_tnd,interest_target,paid_order_target,member_priority_hours,preorder_deadline,created_by)
  values(v_product,case when p_publish then 'collecting_interest' else 'draft' end,p_price_tnd,p_interest_target,p_paid_order_target,p_member_priority_hours,p_preorder_deadline,auth.uid())
  returning id into v_campaign;
  return jsonb_build_object('success',true,'campaign_id',v_campaign);
end;
$$;

create or replace function public.admin_update_drop_campaign(
  p_campaign_id uuid,p_title_fr text,p_title_en text,p_description_fr text,p_description_en text,
  p_image_url text,p_price_tnd numeric,p_interest_target integer,p_paid_order_target integer,
  p_member_priority_hours integer,p_preorder_deadline timestamptz
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_product_id uuid; v_status text; v_priority integer; v_count integer; v_paid integer;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if char_length(trim(coalesce(p_title_fr,'')))<3 or char_length(trim(coalesce(p_title_en,'')))<3
    or p_price_tnd<0 or p_interest_target<1 or p_paid_order_target<1
    or p_member_priority_hours not between 0 and 720 then
    return jsonb_build_object('success',false,'message','Invalid campaign details.');
  end if;
  select product_id,status,interest_count,paid_quantity into v_product_id,v_status,v_count,v_paid
  from public.store_campaigns where id=p_campaign_id for update;
  if not found then return jsonb_build_object('success',false,'message','Campaign not found.'); end if;
  if p_paid_order_target < v_paid then return jsonb_build_object('success',false,'message','The paid target cannot be lower than the quantity already paid.'); end if;
  update public.store_products set title_fr=trim(p_title_fr),title_en=trim(p_title_en),
    description_fr=nullif(trim(p_description_fr),''),description_en=nullif(trim(p_description_en),''),
    image_url=nullif(trim(p_image_url),''),updated_at=now() where id=v_product_id;
  update public.store_campaigns set price_tnd=p_price_tnd,interest_target=p_interest_target,
    paid_order_target=p_paid_order_target,member_priority_hours=p_member_priority_hours,
    preorder_deadline=p_preorder_deadline,updated_at=now()
  where id=p_campaign_id;
  if v_status='collecting_interest' and v_count>=p_interest_target then
    update public.store_campaigns set
      status=case when p_member_priority_hours=0 then 'preorder_open' else 'interest_target_reached' end,
      priority_until=case when p_member_priority_hours=0 then now() else now()+make_interval(hours=>p_member_priority_hours) end,
      updated_at=now() where id=p_campaign_id;
  end if;
  return jsonb_build_object('success',true);
end;
$$;

create or replace function public.admin_set_drop_campaign_status(p_campaign_id uuid,p_status text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_paid integer; v_target integer;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if p_status not in ('collecting_interest','preorder_open','in_production','ready_for_delivery','completed','expired') then
    return jsonb_build_object('success',false,'message','Unsupported status transition.');
  end if;
  select paid_quantity,paid_order_target into v_paid,v_target from public.store_campaigns where id=p_campaign_id for update;
  if not found then return jsonb_build_object('success',false,'message','Campaign not found.'); end if;
  if p_status='in_production' and v_paid<v_target then
    return jsonb_build_object('success',false,'message','The paid-order target has not been reached.');
  end if;
  if p_status='preorder_open' and exists(select 1 from public.store_campaigns where id=p_campaign_id and status='interest_target_reached' and priority_until>now()) then
    return jsonb_build_object('success',false,'message','The active-member priority window is still open.');
  end if;
  update public.store_campaigns set status=p_status,updated_at=now() where id=p_campaign_id;
  return jsonb_build_object('success',true);
end;
$$;

create or replace function public.admin_verify_drop_payment(p_preorder_id uuid,p_paid boolean,p_payment_reference text default null,p_payment_note text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_campaign_id uuid; v_paid integer; v_target integer;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  update public.store_preorders set
    status=case when p_paid then 'paid' else 'cancelled' end,
    payment_reference=coalesce(nullif(trim(p_payment_reference),''),payment_reference),
    payment_note=coalesce(nullif(trim(p_payment_note),''),payment_note),
    paid_at=case when p_paid then now() else null end,
    verified_by=auth.uid(),updated_at=now()
  where id=p_preorder_id and status in ('pending_payment','paid') returning campaign_id into v_campaign_id;
  if v_campaign_id is null then return jsonb_build_object('success',false,'message','Preorder not found or already closed.'); end if;
  update public.store_campaigns c set
    paid_quantity=coalesce((select sum(o.quantity) from public.store_preorders o where o.campaign_id=v_campaign_id and o.status='paid'),0),
    updated_at=now()
  where c.id=v_campaign_id returning paid_quantity,paid_order_target into v_paid,v_target;
  if v_paid>=v_target then
    update public.store_campaigns set status='order_confirmed',updated_at=now() where id=v_campaign_id and status in ('interest_target_reached','preorder_open');
  end if;
  return jsonb_build_object('success',true,'paid_quantity',v_paid,'paid_order_target',v_target,'target_reached',v_paid>=v_target);
end;
$$;

create or replace function public.admin_review_drop_suggestion(p_suggestion_id uuid,p_status text,p_admin_note text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if p_status not in ('reviewing','accepted','declined') then return jsonb_build_object('success',false,'message','Invalid suggestion status.'); end if;
  update public.store_suggestions set status=p_status,admin_note=nullif(trim(p_admin_note),''),reviewed_at=now(),reviewed_by=auth.uid()
  where id=p_suggestion_id;
  if not found then return jsonb_build_object('success',false,'message','Suggestion not found.'); end if;
  return jsonb_build_object('success',true);
end;
$$;

revoke all on function public.get_public_drop_campaigns() from public;
grant execute on function public.get_public_drop_campaigns() to anon,authenticated;
revoke all on function public.submit_drop_interest(uuid,text,text) from public;
grant execute on function public.submit_drop_interest(uuid,text,text) to anon,authenticated;
revoke all on function public.submit_drop_suggestion(text,text,text,text) from public;
grant execute on function public.submit_drop_suggestion(text,text,text,text) to anon,authenticated;
revoke all on function public.submit_drop_preorder(uuid,text,text,integer,text,text,text) from public;
grant execute on function public.submit_drop_preorder(uuid,text,text,integer,text,text,text) to anon,authenticated;
revoke all on function public.admin_get_drop_dashboard() from public;
grant execute on function public.admin_get_drop_dashboard() to authenticated;
revoke all on function public.admin_create_drop_campaign(text,text,text,text,text,numeric,integer,integer,integer,timestamptz,boolean) from public;
grant execute on function public.admin_create_drop_campaign(text,text,text,text,text,numeric,integer,integer,integer,timestamptz,boolean) to authenticated;
revoke all on function public.admin_update_drop_campaign(uuid,text,text,text,text,text,numeric,integer,integer,integer,timestamptz) from public;
grant execute on function public.admin_update_drop_campaign(uuid,text,text,text,text,text,numeric,integer,integer,integer,timestamptz) to authenticated;
revoke all on function public.admin_set_drop_campaign_status(uuid,text) from public;
grant execute on function public.admin_set_drop_campaign_status(uuid,text) to authenticated;
revoke all on function public.admin_verify_drop_payment(uuid,boolean,text,text) from public;
grant execute on function public.admin_verify_drop_payment(uuid,boolean,text,text) to authenticated;
revoke all on function public.admin_review_drop_suggestion(uuid,text,text) from public;
grant execute on function public.admin_review_drop_suggestion(uuid,text,text) to authenticated;

-- Ensure the RPC owner can access the underlying tables; clients still have no direct table grants.
revoke all on public.store_products, public.store_campaigns, public.store_wishlists, public.store_suggestions, public.store_preorders from anon, authenticated;
