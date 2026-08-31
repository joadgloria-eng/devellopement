-- =========================================================
-- CampusGo — Module 1 : Gestion des rendez-vous
-- Schéma Supabase (PostgreSQL) + RLS + règles de gestion
-- À exécuter dans Supabase : Dashboard > SQL Editor > New query
-- =========================================================

-- ---------- TABLE : bureaux ----------
create table if not exists public.bureaux (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  quota_jour int not null default 10,
  created_at timestamptz not null default now()
);

-- ---------- TABLE : profiles ----------
-- Un profil par utilisateur Supabase Auth (1-1 avec auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('etudiant', 'personnel', 'admin')),
  matricule text,
  bureau_id uuid references public.bureaux(id),
  created_at timestamptz not null default now()
);

-- ---------- TABLE : appointments ----------
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  bureau_id uuid not null references public.bureaux(id),
  appt_date date not null,
  appt_time time not null,
  motif text not null,
  status text not null default 'confirme' check (status in ('confirme', 'annule', 'termine')),
  retard boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_appointments_bureau_date on public.appointments(bureau_id, appt_date);
create index if not exists idx_appointments_student on public.appointments(student_id);

-- =========================================================
-- TRIGGER 1 : création automatique du profil à l'inscription
-- =========================================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, role, matricule, bureau_id)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', 'Utilisateur'),
    coalesce(new.raw_user_meta_data->>'role', 'etudiant'),
    new.raw_user_meta_data->>'matricule',
    nullif(new.raw_user_meta_data->>'bureau_id', '')::uuid
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- =========================================================
-- TRIGGER 2 : règles de gestion des rendez-vous
--  - un seul rendez-vous actif par étudiant et par bureau
--  - quota journalier par bureau
-- =========================================================
create or replace function public.check_appointment_rules()
returns trigger as $$
declare
  quota int;
  nb_du_jour int;
  nb_actifs int;
begin
  -- Règle 1 : un seul rendez-vous "confirme" actif par étudiant et par bureau
  select count(*) into nb_actifs
  from public.appointments
  where student_id = new.student_id
    and bureau_id = new.bureau_id
    and status = 'confirme'
    and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000');

  if nb_actifs > 0 then
    raise exception 'Vous avez déjà un rendez-vous actif pour ce bureau.';
  end if;

  -- Règle 2 : quota journalier par bureau
  select b.quota_jour into quota from public.bureaux b where b.id = new.bureau_id;

  select count(*) into nb_du_jour
  from public.appointments
  where bureau_id = new.bureau_id
    and appt_date = new.appt_date
    and status = 'confirme'
    and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000');

  if nb_du_jour >= quota then
    raise exception 'Quota de rendez-vous atteint pour ce bureau à cette date.';
  end if;

  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_check_appointment_rules on public.appointments;
create trigger trg_check_appointment_rules
  before insert or update on public.appointments
  for each row
  when (new.status = 'confirme')
  execute procedure public.check_appointment_rules();

-- =========================================================
-- ROW LEVEL SECURITY
-- =========================================================
alter table public.profiles enable row level security;
alter table public.bureaux enable row level security;
alter table public.appointments enable row level security;

-- ---- profiles ----
create policy "Un utilisateur voit son propre profil"
  on public.profiles for select
  using (auth.uid() = id);

-- Le personnel doit pouvoir lire le nom/matricule des étudiants qui ont
-- rendez-vous dans SON bureau (jointure utilisée dans le tableau de bord staff)
create policy "Le personnel voit les profils des étudiants de son bureau"
  on public.profiles for select
  using (
    exists (
      select 1 from public.appointments a
      join public.profiles staff on staff.id = auth.uid()
      where a.student_id = profiles.id
        and a.bureau_id = staff.bureau_id
        and staff.role = 'personnel'
    )
  );

create policy "Un utilisateur modifie son propre profil"
  on public.profiles for update
  using (auth.uid() = id);

-- ---- bureaux ----
create policy "Tout utilisateur authentifié peut lire les bureaux"
  on public.bureaux for select
  to authenticated
  using (true);

create policy "Lecture publique des bureaux (formulaire d'inscription)"
  on public.bureaux for select
  to anon
  using (true);

-- ---- appointments ----
create policy "L'étudiant voit ses propres rendez-vous"
  on public.appointments for select
  using (auth.uid() = student_id);

create policy "Le personnel voit les rendez-vous de son bureau"
  on public.appointments for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role = 'personnel'
        and p.bureau_id = appointments.bureau_id
    )
  );

create policy "L'étudiant crée ses propres rendez-vous"
  on public.appointments for insert
  with check (auth.uid() = student_id);

create policy "L'étudiant modifie (annule) son propre rendez-vous"
  on public.appointments for update
  using (auth.uid() = student_id);

create policy "Le personnel met à jour les rendez-vous de son bureau"
  on public.appointments for update
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role = 'personnel'
        and p.bureau_id = appointments.bureau_id
    )
  );

-- =========================================================
-- DONNÉES DE DÉPART (à adapter à votre campus)
-- =========================================================
insert into public.bureaux (nom, quota_jour) values
  ('Scolarité', 15),
  ('Finance', 10),
  ('Bibliothèque', 20)
on conflict do nothing;
