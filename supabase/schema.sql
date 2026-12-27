-- ============================================================================
-- Ular Tangga Ceria — Skema Supabase untuk Mode Online 2 Pemain (Real-time)
-- Jalankan seluruh file ini di: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

create extension if not exists pgcrypto;

-- Tabel ruangan permainan
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'finished')),
  preset text not null default 'klasik' check (preset in ('klasik', 'cepat')),
  bonus_on_six boolean not null default true,
  exact_finish boolean not null default true,
  active_player_index integer not null default 0 check (active_player_index in (0, 1)),
  last_dice integer not null default 1 check (last_dice between 1 and 6),
  turn_seq integer not null default 0,
  last_move jsonb,
  players jsonb not null default '[]'::jsonb,
  winner_index integer check (winner_index in (0, 1)),
  host_client_id text not null,
  guest_client_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists rooms_code_idx on public.rooms (code);

-- Aktifkan RLS: hanya SELECT diizinkan langsung (untuk Realtime),
-- semua perubahan state wajib melalui fungsi RPC yang tervalidasi.
alter table public.rooms enable row level security;

drop policy if exists "rooms_select_public" on public.rooms;
create policy "rooms_select_public"
  on public.rooms
  for select
  to anon, authenticated
  using (true);

-- Pastikan Realtime aktif untuk tabel rooms
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'rooms'
  ) then
    alter publication supabase_realtime add table public.rooms;
  end if;
end $$;

-- Helper internal: daftar tangga & ular per preset (sinkron dengan src/game/boardConfig.ts)
create or replace function public._ular_tangga_links(p_preset text)
returns jsonb
language sql
immutable
as $$
  select case
    when p_preset = 'cepat' then '{
      "2":  {"id":"CL1","to":23,"kind":"ladder"},
      "7":  {"id":"CL2","to":34,"kind":"ladder"},
      "15": {"id":"CL3","to":37,"kind":"ladder"},
      "25": {"id":"CL4","to":65,"kind":"ladder"},
      "39": {"id":"CL5","to":60,"kind":"ladder"},
      "46": {"id":"CL6","to":85,"kind":"ladder"},
      "54": {"id":"CL7","to":74,"kind":"ladder"},
      "68": {"id":"CL8","to":90,"kind":"ladder"},
      "78": {"id":"CL9","to":98,"kind":"ladder"},
      "31": {"id":"CS1","to":11,"kind":"snake"},
      "49": {"id":"CS2","to":29,"kind":"snake"},
      "73": {"id":"CS3","to":42,"kind":"snake"},
      "88": {"id":"CS4","to":57,"kind":"snake"},
      "97": {"id":"CS5","to":76,"kind":"snake"}
    }'::jsonb
    else '{
      "3":  {"id":"L1","to":22,"kind":"ladder"},
      "8":  {"id":"L2","to":30,"kind":"ladder"},
      "20": {"id":"L3","to":41,"kind":"ladder"},
      "28": {"id":"L4","to":84,"kind":"ladder"},
      "36": {"id":"L5","to":57,"kind":"ladder"},
      "51": {"id":"L6","to":67,"kind":"ladder"},
      "71": {"id":"L7","to":92,"kind":"ladder"},
      "79": {"id":"L8","to":99,"kind":"ladder"},
      "32": {"id":"S1","to":10,"kind":"snake"},
      "38": {"id":"S2","to":18,"kind":"snake"},
      "48": {"id":"S3","to":26,"kind":"snake"},
      "62": {"id":"S4","to":19,"kind":"snake"},
      "64": {"id":"S5","to":44,"kind":"snake"},
      "87": {"id":"S6","to":53,"kind":"snake"},
      "95": {"id":"S7","to":75,"kind":"snake"},
      "98": {"id":"S8","to":77,"kind":"snake"}
    }'::jsonb
  end;
$$;

-- Helper internal: generate kode ruang 6 karakter yang mudah dibaca (tanpa 0/O/1/I)
create or replace function public._generate_room_code()
returns text
language plpgsql
as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result text := '';
  i int;
begin
  for i in 1..6 loop
    result := result || substr(alphabet, floor(random() * length(alphabet))::int + 1, 1);
  end loop;
  return result;
end;
$$;

-- 1. Buat ruang baru (host = seat 0)
create or replace function public.create_room(
  p_host_name text,
  p_client_id text,
  p_preset text default 'klasik',
  p_bonus_on_six boolean default true,
  p_exact_finish boolean default true
)
returns public.rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_attempts int := 0;
  v_name text := coalesce(nullif(left(trim(p_host_name), 18), ''), 'Pemain 1');
  v_preset text := case when p_preset = 'cepat' then 'cepat' else 'klasik' end;
  v_room public.rooms;
begin
  if p_client_id is null or length(trim(p_client_id)) < 4 then
    raise exception 'Client ID tidak valid';
  end if;

  loop
    v_attempts := v_attempts + 1;
    v_code := public._generate_room_code();
    exit when not exists (select 1 from public.rooms where code = v_code) or v_attempts > 15;
  end loop;

  insert into public.rooms (
    code, status, preset, bonus_on_six, exact_finish,
    active_player_index, last_dice, turn_seq, last_move,
    players, host_client_id
  )
  values (
    v_code,
    'waiting',
    v_preset,
    coalesce(p_bonus_on_six, true),
    coalesce(p_exact_finish, true),
    0,
    1,
    0,
    null,
    jsonb_build_array(
      jsonb_build_object(
        'id', 0,
        'name', v_name,
        'isBot', false,
        'color', '#c83e2b',
        'accentColor', '#f6d4cc',
        'darkColor', '#7a2015',
        'shape', 'diamond',
        'position', 1,
        'rolls', 0,
        'laddersClimbed', 0,
        'snakesHit', 0,
        'sixesRolled', 0
      )
    ),
    trim(p_client_id)
  )
  returning * into v_room;

  return v_room;
end;
$$;

-- 2. Gabung ke ruang yang sudah ada (guest = seat 1, atau reconnect jika sudah ada)
create or replace function public.join_room(
  p_code text,
  p_guest_name text,
  p_client_id text
)
returns public.rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
  v_code text := upper(trim(coalesce(p_code, '')));
  v_name text := coalesce(nullif(left(trim(p_guest_name), 18), ''), 'Pemain 2');
  v_players jsonb;
begin
  if p_client_id is null or length(trim(p_client_id)) < 4 then
    raise exception 'Client ID tidak valid';
  end if;

  select * into v_room
  from public.rooms
  where code = v_code
  for update;

  if not found then
    raise exception 'Ruang tidak ditemukan';
  end if;

  -- Jika client ini sudah terdaftar sebagai host atau guest, langsung kembalikan (reconnect)
  if v_room.host_client_id = trim(p_client_id) or v_room.guest_client_id = trim(p_client_id) then
    return v_room;
  end if;

  if v_room.guest_client_id is not null or v_room.status <> 'waiting' then
    raise exception 'Ruang sudah penuh';
  end if;

  v_players := v_room.players || jsonb_build_array(
    jsonb_build_object(
      'id', 1,
      'name', v_name,
      'isBot', false,
      'color', '#1d6fa5',
      'accentColor', '#cfe6f7',
      'darkColor', '#0e3f61',
      'shape', 'triangle',
      'position', 1,
      'rolls', 0,
      'laddersClimbed', 0,
      'snakesHit', 0,
      'sixesRolled', 0
    )
  );

  update public.rooms
  set
    guest_client_id = trim(p_client_id),
    players = v_players,
    status = 'playing',
    active_player_index = 0,
    updated_at = now()
  where id = v_room.id
  returning * into v_room;

  return v_room;
end;
$$;

-- 3. Lempar dadu otoritatif di server (anti-cheat & sinkron otomatis)
create or replace function public.roll_online_dice(
  p_room_id uuid,
  p_client_id text,
  p_expected_seq integer
)
returns public.rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
  v_seat int;
  v_dice int;
  v_player jsonb;
  v_start_pos int;
  v_land_pos int;
  v_final_pos int;
  v_bounced boolean := false;
  v_links jsonb;
  v_link jsonb;
  v_ladders int;
  v_snakes int;
  v_rolls int;
  v_sixes int;
  v_is_win boolean := false;
  v_is_bonus_six boolean := false;
  v_next_active int;
  v_new_seq int;
  v_new_status text;
  v_winner int := null;
  v_move jsonb;
  v_players jsonb;
begin
  select * into v_room
  from public.rooms
  where id = p_room_id
  for update;

  if not found then
    raise exception 'Ruang tidak ditemukan';
  end if;

  if v_room.status <> 'playing' then
    raise exception 'Permainan belum dimulai atau sudah selesai';
  end if;

  if v_room.turn_seq <> p_expected_seq then
    -- Idempotent: kembalikan state terbaru jika request duplikat
    return v_room;
  end if;

  if v_room.host_client_id = trim(p_client_id) then
    v_seat := 0;
  elsif v_room.guest_client_id = trim(p_client_id) then
    v_seat := 1;
  else
    raise exception 'Kamu bukan pemain di ruang ini';
  end if;

  if v_room.active_player_index <> v_seat then
    raise exception 'Bukan giliranmu';
  end if;

  v_player := v_room.players -> v_seat;
  v_start_pos := (v_player ->> 'position')::int;
  v_rolls := (v_player ->> 'rolls')::int + 1;
  v_ladders := (v_player ->> 'laddersClimbed')::int;
  v_snakes := (v_player ->> 'snakesHit')::int;
  v_sixes := (v_player ->> 'sixesRolled')::int;

  v_dice := floor(random() * 6)::int + 1;
  if v_dice = 6 then
    v_sixes := v_sixes + 1;
  end if;

  v_land_pos := v_start_pos + v_dice;
  if v_land_pos > 100 then
    if v_room.exact_finish then
      v_bounced := true;
      v_land_pos := 100 - (v_land_pos - 100);
    else
      v_land_pos := 100;
    end if;
  end if;

  v_final_pos := v_land_pos;
  v_links := public._ular_tangga_links(v_room.preset);
  v_link := v_links -> (v_land_pos::text);

  if v_land_pos < 100 and v_link is not null then
    v_final_pos := (v_link ->> 'to')::int;
    if (v_link ->> 'kind') = 'ladder' then
      v_ladders := v_ladders + 1;
    else
      v_snakes := v_snakes + 1;
    end if;
  end if;

  v_player := jsonb_set(v_player, '{position}', to_jsonb(v_final_pos));
  v_player := jsonb_set(v_player, '{rolls}', to_jsonb(v_rolls));
  v_player := jsonb_set(v_player, '{laddersClimbed}', to_jsonb(v_ladders));
  v_player := jsonb_set(v_player, '{snakesHit}', to_jsonb(v_snakes));
  v_player := jsonb_set(v_player, '{sixesRolled}', to_jsonb(v_sixes));
  v_players := jsonb_set(v_room.players, array[v_seat::text], v_player);

  v_new_seq := v_room.turn_seq + 1;
  if v_final_pos = 100 then
    v_is_win := true;
    v_new_status := 'finished';
    v_winner := v_seat;
    v_next_active := v_seat;
  else
    v_new_status := 'playing';
    if v_room.bonus_on_six and v_dice = 6 then
      v_is_bonus_six := true;
      v_next_active := v_seat;
    else
      v_next_active := case when v_seat = 0 then 1 else 0 end;
    end if;
  end if;

  v_move := jsonb_build_object(
    'seq', v_new_seq,
    'playerIndex', v_seat,
    'dice', v_dice,
    'startPos', v_start_pos,
    'landPos', v_land_pos,
    'finalPos', v_final_pos,
    'bounced', v_bounced,
    'linkId', case when v_link is not null and v_land_pos < 100 then v_link ->> 'id' else null end,
    'linkFrom', case when v_link is not null and v_land_pos < 100 then v_land_pos else null end,
    'linkTo', case when v_link is not null and v_land_pos < 100 then (v_link ->> 'to')::int else null end,
    'linkKind', case when v_link is not null and v_land_pos < 100 then v_link ->> 'kind' else null end,
    'isBonusSix', v_is_bonus_six,
    'isWin', v_is_win
  );

  update public.rooms
  set
    players = v_players,
    active_player_index = v_next_active,
    last_dice = v_dice,
    turn_seq = v_new_seq,
    last_move = v_move,
    status = v_new_status,
    winner_index = v_winner,
    updated_at = now()
  where id = v_room.id
  returning * into v_room;

  return v_room;
end;
$$;

-- 4. Main ulang (reset posisi ke 1 untuk kedua pemain)
create or replace function public.rematch_room(
  p_room_id uuid,
  p_client_id text
)
returns public.rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
  v_reset_players jsonb;
begin
  select * into v_room
  from public.rooms
  where id = p_room_id
  for update;

  if not found then
    raise exception 'Ruang tidak ditemukan';
  end if;

  if v_room.host_client_id <> trim(p_client_id) and v_room.guest_client_id <> trim(p_client_id) then
    raise exception 'Kamu bukan pemain di ruang ini';
  end if;

  if jsonb_array_length(v_room.players) < 2 then
    raise exception 'Menunggu pemain kedua';
  end if;

  select jsonb_agg(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          jsonb_set(
            jsonb_set(elem, '{position}', '1'::jsonb),
            '{rolls}', '0'::jsonb
          ),
          '{laddersClimbed}', '0'::jsonb
        ),
        '{snakesHit}', '0'::jsonb
      ),
      '{sixesRolled}', '0'::jsonb
    )
    order by idx
  )
  into v_reset_players
  from jsonb_array_elements(v_room.players) with ordinality as t(elem, idx);

  update public.rooms
  set
    players = v_reset_players,
    status = 'playing',
    active_player_index = case when v_room.winner_index = 0 then 1 else 0 end,
    last_dice = 1,
    turn_seq = v_room.turn_seq + 1,
    last_move = null,
    winner_index = null,
    updated_at = now()
  where id = v_room.id
  returning * into v_room;

  return v_room;
end;
$$;

-- Izinkan eksekusi RPC untuk role anon dan authenticated
grant execute on function public.create_room(text, text, text, boolean, boolean) to anon, authenticated;
grant execute on function public.join_room(text, text, text) to anon, authenticated;
grant execute on function public.roll_online_dice(uuid, text, integer) to anon, authenticated;
grant execute on function public.rematch_room(uuid, text) to anon, authenticated;
