-- The student side: sign-in, events and preferences. Nothing existing is removed.
-- The server reads and writes a student's own records as the restricted role portal_student,
-- so Row Level Security keeps students apart and shows them approved lessons only.

alter table public.student_profiles add column preferences jsonb not null default '{}' check (jsonb_typeof(preferences) = 'object');

-- ---- Sign-in. Only the server itself reads these two tables ----
create table public.student_access (
  student_id uuid primary key references public.student_profiles (id) on delete cascade,
  account_id uuid not null unique,
  account_email text not null unique,
  -- Mixed with the PIN to make the account's real password. A PIN alone opens nothing.
  secret text not null,
  failures int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.student_sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  student_id uuid not null references public.student_profiles (id) on delete cascade,
  device text not null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index student_sessions_student on public.student_sessions (student_id);
create trigger touch_updated_at before update on public.student_access for each row execute function public.touch_updated_at();

-- ---- Events. The device makes the id, so sending one twice adds nothing ----
create table public.student_events (
  student_id uuid not null references public.student_profiles (id) on delete cascade,
  id uuid not null,
  seq bigint generated always as identity,
  type text not null,
  topic_id uuid references public.topics (id),
  map_id uuid,
  version int,
  concept text,
  payload jsonb not null,
  device_id uuid,
  -- What the device's clock said, and the time that is used: never later than the server's.
  client_at timestamptz not null,
  happened_at timestamptz not null,
  received_at timestamptz not null default now(),
  primary key (student_id, id),
  foreign key (map_id, version) references public.echomap_versions (map_id, version),
  check (happened_at <= received_at)
);
create index student_events_order on public.student_events (student_id, seq);
create index student_events_topic on public.student_events (topic_id);
create index student_events_version on public.student_events (map_id, version);
-- Removing a student removes their events, so only changes are blocked here.
create trigger never_change before update on public.student_events for each row execute function public.never_change();

-- ---- Questions ----
alter table public.student_questions drop constraint student_questions_routing_check;
alter table public.student_questions add constraint student_questions_routing_check check (routing in ('borderline', 'uncertain', 'approved', 'declined'));
alter table public.student_questions
  add column topic_id uuid references public.topics (id),
  add column answer jsonb,
  add column seen_at timestamptz,
  add constraint approved_has_an_answer check ((routing = 'approved') = (answer is not null));
create index student_questions_topic on public.student_questions (topic_id);
comment on column public.student_questions.answer is 'Approved passages, copied word for word from the version students had.';

alter table public.ai_attempts drop constraint ai_attempts_purpose_check;
alter table public.ai_attempts add constraint ai_attempts_purpose_check check (purpose in ('draft', 'redraft', 'check', 'question'));

-- ---- Access ----
do $$ declare t text; begin
  foreach t in array array['student_access', 'student_sessions', 'student_events'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'portal_student') then
    create role portal_student nologin;
  end if;
  execute format('grant portal_student to %I', current_user);
end $$;

create function public.asking_student() returns uuid language sql stable set search_path = '' as $$
  select nullif(current_setting('app.student_id', true), '')::uuid
$$;
revoke execute on function public.asking_student() from public;
do $$ declare r text; begin
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on public.student_access, public.student_sessions, public.student_events from %I', r);
      execute format('revoke all on all sequences in schema public from %I', r);
      execute format('revoke all on function public.asking_student() from %I', r);
    end if;
  end loop;
end $$;
grant execute on function public.asking_student() to portal_student;
grant usage on schema public to portal_student;

-- Lessons. The passage, flags, reviews and teachers' names are not granted at all.
grant select on public.chapters, public.topics to portal_student;
grant select (id, topic_id, synthetic) on public.echomaps to portal_student;
grant select (map_id, version, status, topic, languages, content, approved_at) on public.echomap_versions to portal_student;
grant select (id, map_id, version, lesson_language, segment, position, status, path, mime, bytes) on public.audio_assets to portal_student;
create policy student_catalogue on public.chapters for select to portal_student using (true);
create policy student_catalogue on public.topics for select to portal_student using (true);
create policy student_approved on public.echomap_versions for select to portal_student using (status = 'Approved');
-- The inner select obeys the policy above, so these follow approval too.
create policy student_approved on public.echomaps for select to portal_student using (exists (select 1 from public.echomap_versions v where v.map_id = echomaps.id));
create policy student_approved on public.audio_assets for select to portal_student using (status = 'ready' and exists (select 1 from public.echomap_versions v where v.map_id = audio_assets.map_id and v.version = audio_assets.version));

-- A student's own records.
grant select on public.student_profiles, public.student_events, public.topic_completions, public.learning_sessions, public.progress_events, public.student_concept_mastery, public.student_questions to portal_student;
grant update (language, preferences) on public.student_profiles to portal_student;
grant insert on public.student_events, public.topic_completions, public.learning_sessions, public.progress_events, public.student_concept_mastery, public.student_questions to portal_student;
grant update (ended_at, resolved) on public.learning_sessions to portal_student;
grant update (score, answers) on public.student_concept_mastery to portal_student;
grant update (routing, status, answer, seen_at) on public.student_questions to portal_student;
grant select (question_id, seq, by_name, body, created_at) on public.teacher_replies to portal_student;

create policy student_self on public.student_profiles for select to portal_student using (id = public.asking_student());
create policy student_self_edit on public.student_profiles for update to portal_student using (id = public.asking_student()) with check (id = public.asking_student());
do $$ declare t text; begin
  foreach t in array array['student_events', 'topic_completions', 'learning_sessions', 'progress_events', 'student_concept_mastery', 'student_questions'] loop
    execute format('create policy student_own on public.%I for select to portal_student using (student_id = public.asking_student())', t);
    execute format('create policy student_add on public.%I for insert to portal_student with check (student_id = public.asking_student())', t);
  end loop;
  foreach t in array array['learning_sessions', 'student_concept_mastery', 'student_questions'] loop
    execute format('create policy student_edit on public.%I for update to portal_student using (student_id = public.asking_student()) with check (student_id = public.asking_student())', t);
  end loop;
end $$;
create policy student_own on public.teacher_replies for select to portal_student using (exists (select 1 from public.student_questions q where q.id = question_id));
