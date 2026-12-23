-- EchoShala Teacher Portal. Runs on Supabase, and on PGlite for development and tests.
-- The browser never connects to the database: the server does. It reads and changes
-- student records as the restricted role portal_teacher, so Row Level Security decides
-- which students a teacher reaches.
-- docs/DATABASE.md describes the tables.

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create function public.never_change() returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'Records in % cannot be changed', tg_table_name;
end $$;

-- ---- People ----
create table public.profiles (
  id uuid primary key,
  email text not null,
  name text not null,
  access text not null default 'teacher' check (access in ('teacher', 'admin')),
  status text not null default 'Active' check (status in ('Active', 'Suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index profiles_email on public.profiles (lower(email));

-- On Supabase an account is always a Supabase Auth user. PGlite has no auth schema.
do $$ begin
  if to_regclass('auth.users') is not null then
    alter table public.profiles add constraint profiles_auth_user foreign key (id) references auth.users (id);
  end if;
end $$;

create table public.teacher_profiles (
  id uuid primary key references public.profiles (id),
  role text not null,
  subjects text not null default '',
  grades text[] not null default '{}',
  experience_years int check (experience_years between 0 and 60),
  school text not null default '',
  settings jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create view public.teachers with (security_invoker = true) as
select p.id, p.email, p.name, t.role, t.subjects, t.grades, t.experience_years, t.school, p.access, p.status, t.settings, p.created_at
from public.profiles p join public.teacher_profiles t on t.id = p.id;

create table public.portal_sessions (
  id uuid primary key,
  token_hash text not null unique,
  teacher_id uuid not null references public.teacher_profiles (id) on delete cascade,
  device text not null,
  created_at timestamptz not null,
  last_seen_at timestamptz not null,
  expires_at timestamptz not null
);
create index portal_sessions_teacher on public.portal_sessions (teacher_id);

-- ---- Catalogue ----
-- "number" stays empty until someone has checked it against the textbook.
create table public.chapters (
  id uuid primary key,
  subject text not null,
  number int,
  name text not null,
  position int not null,
  demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (subject, name)
);
create table public.topics (
  id uuid primary key,
  chapter_id uuid not null references public.chapters (id),
  position int not null,
  title text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (chapter_id, position)
);

-- ---- EchoMaps ----
create table public.echomaps (
  id uuid primary key,
  topic_id uuid references public.topics (id),
  synthetic boolean not null,
  created_by uuid references public.teacher_profiles (id),
  created_at timestamptz not null default now()
);
create index echomaps_topic on public.echomaps (topic_id);
create index echomaps_creator on public.echomaps (created_by);

create table public.echomap_versions (
  map_id uuid not null references public.echomaps (id),
  version int not null check (version > 0),
  schema_version int not null,
  status text not null check (status in ('Pending', 'In Review', 'Needs Revision', 'Approved', 'Rejected')),
  subject text not null,
  chapter_number int not null,
  chapter_name text not null,
  topic text not null,
  textbook text not null,
  page text not null,
  passage text not null,
  languages text[] not null check (languages <@ array['en', 'mr', 'hi'] and 'en' = any (languages)),
  content jsonb not null,
  flags jsonb not null,
  reviews jsonb not null,
  generator jsonb not null,
  generated_at timestamptz not null,
  updated_at timestamptz not null,
  submitted_by text,
  submitted_at timestamptz,
  verified_by text,
  approved_at timestamptz,
  rejection_reason text,
  primary key (map_id, version),
  constraint approved_by_someone check (status <> 'Approved' or (verified_by is not null and approved_at is not null)),
  constraint rejected_for_a_reason check (status <> 'Rejected' or coalesce(trim(rejection_reason), '') <> '')
);
-- A map has at most one version that is still being worked on.
create unique index one_open_version on public.echomap_versions (map_id) where status not in ('Approved', 'Rejected');

create function public.protect_closed_version() returns trigger language plpgsql set search_path = '' as $$
begin
  if old.status in ('Approved', 'Rejected') then
    raise exception 'Version % of EchoMap % is closed and cannot change', old.version, old.map_id;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
create trigger protect_closed_version before update or delete on public.echomap_versions
  for each row execute function public.protect_closed_version();

-- One row per map: its latest version, and the version students have.
create view public.echomap_library with (security_invoker = true) as
select m.id, m.synthetic, v.version, v.status, v.subject, v.chapter_number, v.chapter_name, v.topic, v.textbook, v.page,
  v.generated_at, v.updated_at, v.generator ->> 'mode' as mode, live.version as published_version, live.approved_at as published_at,
  (select count(*)::int from jsonb_array_elements(v.flags) f where f -> 'dismissed' = 'null'::jsonb) as open_flags
from public.echomaps m
join lateral (select * from public.echomap_versions x where x.map_id = m.id order by x.version desc limit 1) v on true
left join lateral (select x.version, x.approved_at from public.echomap_versions x where x.map_id = m.id and x.status = 'Approved' order by x.version desc limit 1) live on true;

create table public.generation_jobs (
  id uuid primary key,
  teacher_id uuid not null references public.teacher_profiles (id),
  input_hash text not null,
  reference jsonb not null,
  passage text not null,
  languages text[] not null,
  status text not null default 'queued' check (status in ('queued', 'running', 'succeeded', 'failed')),
  attempts int not null default 0,
  error text,
  map_id uuid references public.echomaps (id),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
-- Pressing the button twice must not start the same draft twice.
create unique index one_active_job_per_input on public.generation_jobs (teacher_id, input_hash) where status in ('queued', 'running');
create index generation_jobs_waiting on public.generation_jobs (created_at) where status in ('queued', 'running');
create index generation_jobs_map on public.generation_jobs (map_id);

-- Every call to an AI model, including the ones that failed.
create table public.ai_attempts (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references public.generation_jobs (id),
  map_id uuid references public.echomaps (id),
  purpose text not null check (purpose in ('draft', 'redraft', 'check')),
  provider text not null,
  model text not null,
  attempt int not null,
  outcome text not null check (outcome in ('ok', 'invalid output', 'provider error')),
  detail text not null default '',
  milliseconds int not null,
  created_at timestamptz not null default now()
);
create index ai_attempts_job on public.ai_attempts (job_id);
create index ai_attempts_map on public.ai_attempts (map_id);

create table public.verification_reports (
  id uuid primary key default gen_random_uuid(),
  seq bigint generated always as identity,
  map_id uuid not null,
  version int not null,
  requested_by text not null,
  ai_status text not null check (ai_status in ('checked', 'not set up', 'failed')),
  checker text,
  checks jsonb not null,
  flags jsonb not null,
  created_at timestamptz not null default now(),
  foreign key (map_id, version) references public.echomap_versions (map_id, version)
);
create index verification_reports_version on public.verification_reports (map_id, version, seq desc);

create table public.echomap_edit_history (
  id uuid primary key default gen_random_uuid(),
  seq bigint generated always as identity,
  map_id uuid not null,
  version int not null,
  section text not null,
  item_id text not null,
  item_name text not null,
  change text not null check (change in ('added', 'changed', 'removed')),
  field text not null default '',
  before jsonb,
  after jsonb,
  editor_id uuid references public.teacher_profiles (id),
  editor_name text not null,
  origin text not null check (origin in ('teacher', 'ai')),
  created_at timestamptz not null default now(),
  foreign key (map_id, version) references public.echomap_versions (map_id, version)
);
create index echomap_edit_history_map on public.echomap_edit_history (map_id, seq desc);
create index echomap_edit_history_editor on public.echomap_edit_history (editor_id);

create table public.approval_logs (
  id uuid primary key default gen_random_uuid(),
  seq bigint generated always as identity,
  map_id uuid not null,
  version int not null,
  decision text not null check (decision in ('Submitted', 'Approved', 'Rejected', 'Changes requested')),
  -- For requested changes: [{ section, comment }].
  sections jsonb not null default '[]',
  reason text not null default '',
  teacher_id uuid references public.teacher_profiles (id),
  by_name text not null,
  created_at timestamptz not null default now(),
  foreign key (map_id, version) references public.echomap_versions (map_id, version),
  constraint reason_given check (decision not in ('Rejected', 'Changes requested') or trim(reason) <> '')
);
create unique index approved_once on public.approval_logs (map_id, version) where decision = 'Approved';
create index approval_logs_map on public.approval_logs (map_id, seq desc);
create index approval_logs_teacher on public.approval_logs (teacher_id);

do $$ declare t text; begin
  foreach t in array array['verification_reports', 'echomap_edit_history', 'approval_logs'] loop
    execute format('create trigger never_change before update or delete on public.%I for each row execute function public.never_change()', t);
  end loop;
end $$;

-- ---- Lessons and audio ----
-- The row is written in the same transaction as the approval, so an approval can never be
-- lost. "complete" means every recording is ready, or recorded as unavailable.
create table public.lesson_compilations (
  id uuid primary key,
  map_id uuid not null,
  version int not null,
  status text not null default 'queued' check (status in ('queued', 'running', 'complete', 'failed')),
  attempts int not null default 0,
  error text,
  scripts jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  unique (map_id, version),
  foreign key (map_id, version) references public.echomap_versions (map_id, version)
);
create index lesson_compilations_waiting on public.lesson_compilations (created_at) where status in ('queued', 'running');

create table public.audio_assets (
  id uuid primary key default gen_random_uuid(),
  map_id uuid not null,
  version int not null,
  lesson_language text not null check (lesson_language in ('en', 'mr', 'hi')),
  segment text not null,
  position int not null,
  -- The language actually spoken: parts without a translation are read in English.
  spoken_language text not null check (spoken_language in ('en', 'mr', 'hi')),
  voice text not null,
  status text not null default 'pending' check (status in ('pending', 'ready', 'failed', 'unavailable')),
  provider text,
  path text,
  mime text,
  bytes int,
  error text,
  attempts int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- One recording for each version, language, voice and part of the lesson.
  unique (map_id, version, lesson_language, voice, segment),
  foreign key (map_id, version) references public.echomap_versions (map_id, version),
  constraint ready_has_a_file check (status <> 'ready' or (path is not null and mime is not null and provider is not null))
);

create table public.practice_questions (
  id uuid primary key default gen_random_uuid(),
  map_id uuid not null,
  version int not null,
  question_key text not null,
  topic_id uuid references public.topics (id),
  kind text not null check (kind in ('diagnostic', 'practice')),
  question text not null,
  options text[] not null,
  answer int not null check (answer >= 0 and answer < cardinality(options)),
  explanation text not null,
  created_at timestamptz not null default now(),
  unique (map_id, version, question_key),
  foreign key (map_id, version) references public.echomap_versions (map_id, version)
);
create index practice_questions_topic on public.practice_questions (topic_id);

-- ---- Students ----
create table public.student_profiles (
  id uuid primary key default gen_random_uuid(),
  -- The pseudonymous ID the Student Portal uses, such as ES-01.
  code text not null unique,
  alias text not null,
  avatar_url text,
  language text not null check (language in ('en', 'mr', 'hi')),
  grade text check (grade in ('Class 8', 'Class 9', 'Class 10')),
  accessibility text check (accessibility in ('Blind', 'Non-blind')),
  synthetic boolean not null,
  registered_at timestamptz,
  chapter_id uuid references public.chapters (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on column public.student_profiles.accessibility is 'Null means nobody has recorded it. Never inferred.';
create index student_profiles_chapter on public.student_profiles (chapter_id);

create table public.student_teachers (
  student_id uuid not null references public.student_profiles (id) on delete cascade,
  teacher_id uuid not null references public.teacher_profiles (id),
  created_at timestamptz not null default now(),
  primary key (student_id, teacher_id)
);
create index student_teachers_teacher on public.student_teachers (teacher_id);

create table public.topic_completions (
  student_id uuid not null references public.student_profiles (id) on delete cascade,
  topic_id uuid not null references public.topics (id),
  completed_at timestamptz not null,
  primary key (student_id, topic_id)
);
create index topic_completions_topic on public.topic_completions (topic_id);

create table public.learning_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles (id) on delete cascade,
  topic_id uuid not null references public.topics (id),
  kind text not null check (kind in ('lesson', 'practice', 'rescue')),
  started_at timestamptz not null,
  ended_at timestamptz check (ended_at >= started_at),
  -- For Concept Rescue: the concept the student was stuck on, and the earlier idea that was missing.
  concept text,
  gap text,
  resolved boolean,
  constraint rescue_has_a_gap check (kind <> 'rescue' or (concept is not null and gap is not null and resolved is not null))
);
create index learning_sessions_student on public.learning_sessions (student_id, started_at desc);
create index learning_sessions_topic on public.learning_sessions (topic_id);

-- Answers, in the order they were given. New ones are added and none are changed.
create table public.progress_events (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles (id) on delete cascade,
  session_id uuid references public.learning_sessions (id) on delete cascade,
  topic_id uuid not null references public.topics (id),
  concept text not null,
  correct boolean not null,
  mistake text,
  answered_at timestamptz not null,
  constraint mistakes_are_wrong_answers check (mistake is null or not correct)
);
create index progress_events_student on public.progress_events (student_id, topic_id, answered_at desc);
create index progress_events_session on public.progress_events (session_id);
create index progress_events_topic on public.progress_events (topic_id);

create table public.student_concept_mastery (
  student_id uuid not null references public.student_profiles (id) on delete cascade,
  topic_id uuid not null references public.topics (id),
  concept text not null,
  score int not null check (score between 0 and 100),
  answers int not null check (answers > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (student_id, topic_id, concept)
);
create index student_concept_mastery_topic on public.student_concept_mastery (topic_id);

-- Each time a teacher agrees with or overrides a suggested learning status. The last one counts.
create table public.learning_status_decisions (
  id uuid primary key default gen_random_uuid(),
  seq bigint generated always as identity,
  student_id uuid not null references public.student_profiles (id) on delete cascade,
  topic_id uuid not null references public.topics (id),
  suggested text check (suggested in ('Needs basics', 'On track', 'Ready for challenge')),
  status text not null check (status in ('Needs basics', 'On track', 'Ready for challenge')),
  reason text not null default '',
  teacher_id uuid not null references public.teacher_profiles (id),
  by_name text not null,
  created_at timestamptz not null default now(),
  constraint override_has_a_reason check (status is not distinct from suggested or trim(reason) <> '')
);
create index learning_status_student on public.learning_status_decisions (student_id, topic_id, seq desc);
create index learning_status_topic on public.learning_status_decisions (topic_id);
create index learning_status_teacher on public.learning_status_decisions (teacher_id);

-- ---- Assignments ----
create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teacher_profiles (id),
  title text not null,
  instructions text not null,
  topic_id uuid not null references public.topics (id),
  -- An earlier topic to revise first.
  prerequisite_topic_id uuid references public.topics (id),
  due_on date,
  status text not null default 'Open' check (status in ('Open', 'Closed')),
  synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint prerequisite_is_another_topic check (prerequisite_topic_id <> topic_id)
);
create index assignments_teacher on public.assignments (teacher_id, created_at desc);
create index assignments_topic on public.assignments (topic_id);
create index assignments_prerequisite on public.assignments (prerequisite_topic_id);

create table public.assignment_students (
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  student_id uuid not null references public.student_profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (assignment_id, student_id)
);
create index assignment_students_student on public.assignment_students (student_id);

-- "voice" is ready for later. The portal handles text only.
create table public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null,
  student_id uuid not null,
  kind text not null default 'text' check (kind in ('text', 'voice')),
  body text,
  audio_path text,
  submitted_at timestamptz not null,
  created_at timestamptz not null default now(),
  foreign key (assignment_id, student_id) references public.assignment_students (assignment_id, student_id) on delete cascade,
  constraint submission_has_content check ((kind = 'text' and body is not null) or (kind = 'voice' and audio_path is not null))
);
create index assignment_submissions_work on public.assignment_submissions (assignment_id, student_id, submitted_at desc);

-- ---- Questions ----
create table public.student_questions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles (id) on delete cascade,
  question text not null,
  topic text,
  map_id uuid references public.echomaps (id),
  asked_at timestamptz not null,
  routing text not null check (routing in ('borderline', 'uncertain')),
  status text not null default 'Open' check (status in ('Open', 'Answered', 'Resolved')),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index student_questions_student on public.student_questions (student_id);
create index student_questions_map on public.student_questions (map_id);

create table public.teacher_replies (
  id uuid primary key default gen_random_uuid(),
  seq bigint generated always as identity,
  question_id uuid not null references public.student_questions (id) on delete cascade,
  teacher_id uuid not null references public.teacher_profiles (id),
  by_name text not null,
  body text not null,
  created_at timestamptz not null default now()
);
create index teacher_replies_question on public.teacher_replies (question_id, seq);
create index teacher_replies_teacher on public.teacher_replies (teacher_id);

-- ---- Notifications, requests, log ----
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  seq bigint generated always as identity,
  teacher_id uuid not null references public.teacher_profiles (id),
  category text not null check (category in ('students', 'questions', 'echomaps', 'ai', 'security')),
  title text not null,
  link text not null,
  created_at timestamptz not null default now(),
  read boolean not null default false
);
create index notifications_teacher on public.notifications (teacher_id, created_at desc, seq desc);

create table public.data_requests (
  id uuid primary key,
  seq bigint generated always as identity,
  teacher_id uuid not null references public.teacher_profiles (id),
  kind text not null check (kind in ('correction', 'deletion')),
  detail text not null,
  status text not null default 'Waiting for an administrator' check (status in ('Waiting for an administrator', 'Withdrawn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index one_deletion_request on public.data_requests (teacher_id) where kind = 'deletion' and status <> 'Withdrawn';
create index data_requests_teacher on public.data_requests (teacher_id);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  seq bigint generated always as identity,
  at timestamptz not null default now(),
  teacher_id uuid references public.teacher_profiles (id),
  by_name text not null,
  kind text not null check (kind in ('security', 'profile', 'settings', 'privacy', 'students', 'echomaps', 'questions', 'assignments')),
  action text not null,
  target text not null,
  detail text not null default ''
);
create index audit_log_teacher on public.audit_log (teacher_id, seq desc);
create index audit_log_target on public.audit_log (target, seq desc);

-- The log only grows. The one exception: repeated settings changes refresh the time of the last entry.
create function public.protect_audit_log() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.kind = 'settings' and to_jsonb(new) - 'at' = to_jsonb(old) - 'at' then return new; end if;
  raise exception 'The audit log cannot be changed';
end $$;
create trigger protect_audit_log before update or delete on public.audit_log
  for each row execute function public.protect_audit_log();

do $$ declare t text; begin
  foreach t in array array['profiles', 'teacher_profiles', 'chapters', 'topics', 'lesson_compilations', 'audio_assets', 'student_profiles', 'student_concept_mastery', 'assignments', 'student_questions', 'data_requests'] loop
    execute format('create trigger touch_updated_at before update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- ---- Access ----
do $$ declare t text; begin
  for t in select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'portal_teacher') then
    create role portal_teacher nologin;
  end if;
  execute format('grant portal_teacher to %I', current_user);
end $$;

-- Who is asking. Null unless the server has named an active teacher.
create function public.asking_teacher() returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.profiles where id = nullif(current_setting('app.teacher_id', true), '')::uuid and status = 'Active'
$$;
create function public.asking_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = public.asking_teacher() and access = 'admin')
$$;
create function public.can_see_student(student uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select public.asking_admin() or exists (select 1 from public.student_teachers s where s.student_id = student and s.teacher_id = public.asking_teacher())
$$;
create function public.can_see_assignment(assignment uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select public.asking_admin() or exists (select 1 from public.assignments a where a.id = assignment and a.teacher_id = public.asking_teacher())
$$;

grant usage on schema public to portal_teacher;
grant select on public.chapters, public.topics, public.student_profiles, public.student_teachers, public.topic_completions, public.learning_sessions, public.progress_events,
  public.student_concept_mastery, public.learning_status_decisions, public.assignments, public.assignment_students, public.assignment_submissions,
  public.student_questions, public.teacher_replies to portal_teacher;
grant update (alias, grade, language, accessibility) on public.student_profiles to portal_teacher;
grant update (status, resolved_at) on public.student_questions to portal_teacher;
grant update (title, instructions, topic_id, prerequisite_topic_id, due_on, status) on public.assignments to portal_teacher;
grant insert on public.learning_status_decisions, public.assignments, public.assignment_students, public.teacher_replies to portal_teacher;
grant delete on public.assignment_students to portal_teacher;

create policy catalogue on public.chapters for select to portal_teacher using (true);
create policy catalogue on public.topics for select to portal_teacher using (true);
create policy own_students on public.student_profiles for select to portal_teacher using (public.can_see_student(id));
create policy edit_own_students on public.student_profiles for update to portal_teacher using (public.can_see_student(id)) with check (public.can_see_student(id));
do $$ declare t text; begin
  foreach t in array array['student_teachers', 'topic_completions', 'learning_sessions', 'progress_events', 'student_concept_mastery', 'learning_status_decisions', 'student_questions'] loop
    execute format('create policy own_students on public.%I for select to portal_teacher using (public.can_see_student(student_id))', t);
  end loop;
end $$;
create policy decide_own_students on public.learning_status_decisions for insert to portal_teacher with check (teacher_id = public.asking_teacher() and public.can_see_student(student_id));
create policy answer_own_students on public.student_questions for update to portal_teacher using (public.can_see_student(student_id)) with check (public.can_see_student(student_id));
-- The inner select obeys the policy on student_questions, so only visible questions count.
create policy own_students on public.teacher_replies for select to portal_teacher using (exists (select 1 from public.student_questions q where q.id = question_id));
create policy reply_own_students on public.teacher_replies for insert to portal_teacher with check (teacher_id = public.asking_teacher() and exists (select 1 from public.student_questions q where q.id = question_id));

create policy own_assignments on public.assignments for select to portal_teacher using (teacher_id = public.asking_teacher() or public.asking_admin());
create policy add_assignments on public.assignments for insert to portal_teacher with check (teacher_id = public.asking_teacher());
create policy edit_own_assignments on public.assignments for update to portal_teacher using (teacher_id = public.asking_teacher() or public.asking_admin());
create policy own_assignments on public.assignment_students for select to portal_teacher using (public.can_see_assignment(assignment_id) and public.can_see_student(student_id));
create policy assign_own_students on public.assignment_students for insert to portal_teacher with check (public.can_see_assignment(assignment_id) and public.can_see_student(student_id));
create policy unassign_own_students on public.assignment_students for delete to portal_teacher using (public.can_see_assignment(assignment_id) and public.can_see_student(student_id));
create policy own_assignments on public.assignment_submissions for select to portal_teacher using (public.can_see_assignment(assignment_id) and public.can_see_student(student_id));

-- Supabase opens new tables, functions and sequences to its browser roles. Nothing here is meant
-- for them. This comes last, so it covers everything above. A later migration that adds a function
-- must revoke it from public itself.
revoke execute on all functions in schema public from public;
do $$ declare r text; begin
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on all tables in schema public from %I', r);
      execute format('revoke all on all functions in schema public from %I', r);
      execute format('revoke all on all sequences in schema public from %I', r);
      execute format('alter default privileges in schema public revoke all on tables from %I', r);
      execute format('alter default privileges in schema public revoke all on functions from %I', r);
      execute format('alter default privileges in schema public revoke all on sequences from %I', r);
    end if;
  end loop;
end $$;
grant execute on function public.asking_teacher(), public.asking_admin(), public.can_see_student(uuid), public.can_see_assignment(uuid) to portal_teacher;

-- Private storage for lesson recordings. Only the server's secret key can read or write it.
do $$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public) values ('lesson-audio', 'lesson-audio', false) on conflict (id) do nothing;
  end if;
end $$;
