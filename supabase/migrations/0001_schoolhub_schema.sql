-- School Hub cloud sync schema & private scan PDF storage
CREATE TABLE IF NOT EXISTS public.schoolhub_meta (
    user_id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    student_name text NOT NULL DEFAULT '',
    student_class text NOT NULL DEFAULT '',
    last_ed_sync_at bigint NOT NULL DEFAULT 0,
    last_hub_sync_at bigint NOT NULL DEFAULT 0,
    timeline_json jsonb NOT NULL DEFAULT '{}'::jsonb,
    workload_json jsonb NOT NULL DEFAULT '{}'::jsonb,
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.schoolhub_classes (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    name text NOT NULL,
    code_matiere text NOT NULL DEFAULT '',
    teacher text NOT NULL DEFAULT '',
    book_url text NOT NULL DEFAULT '',
    notebook_name text NOT NULL DEFAULT '',
    notebook_title text NOT NULL DEFAULT '',
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, name)
);

CREATE TABLE IF NOT EXISTS public.schoolhub_schedule (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    event_key text NOT NULL,
    date_str text NOT NULL,
    start_dt text NOT NULL,
    end_dt text NOT NULL,
    subject text NOT NULL,
    teacher text NOT NULL DEFAULT '',
    room text NOT NULL DEFAULT '',
    is_cancelled boolean NOT NULL DEFAULT false,
    is_dispense boolean NOT NULL DEFAULT false,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, event_key)
);

CREATE TABLE IF NOT EXISTS public.schoolhub_homework (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    ed_devoir_id text NOT NULL,
    local_id bigint NOT NULL DEFAULT 0,
    due_date text NOT NULL,
    given_date text NOT NULL DEFAULT '',
    subject text NOT NULL,
    teacher text NOT NULL DEFAULT '',
    title text NOT NULL DEFAULT '',
    content_text text NOT NULL DEFAULT '',
    lesson_content_text text NOT NULL DEFAULT '',
    fetched_context_text text NOT NULL DEFAULT '',
    is_test boolean NOT NULL DEFAULT false,
    ed_done boolean NOT NULL DEFAULT false,
    written_on_paper boolean NOT NULL DEFAULT false,
    ai_status text NOT NULL DEFAULT 'pending',
    ai_solution_md text NOT NULL DEFAULT '',
    study_guide_md text NOT NULL DEFAULT '',
    ai_model text NOT NULL DEFAULT '',
    ai_generated_at bigint NOT NULL DEFAULT 0,
    chapter_notebook_exported_at bigint NOT NULL DEFAULT 0,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, ed_devoir_id)
);

CREATE TABLE IF NOT EXISTS public.schoolhub_scans (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    scan_id text NOT NULL,
    title text NOT NULL,
    subject text NOT NULL DEFAULT '',
    scan_mode text NOT NULL DEFAULT 'upload',
    page_count integer NOT NULL DEFAULT 0,
    pdf_filename text NOT NULL DEFAULT '',
    storage_path text NOT NULL DEFAULT '',
    ocr_text text NOT NULL DEFAULT '',
    ai_analysis_mode text NOT NULL DEFAULT '',
    ai_analysis_md text NOT NULL DEFAULT '',
    drive_status text NOT NULL DEFAULT 'pending',
    notebook_status text NOT NULL DEFAULT 'pending',
    created_at bigint NOT NULL DEFAULT 0,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, scan_id)
);

CREATE TABLE IF NOT EXISTS public.schoolhub_quizzes (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    local_quiz_id bigint NOT NULL,
    subject text NOT NULL,
    title text NOT NULL,
    difficulty text NOT NULL DEFAULT 'medium',
    quiz_mode text NOT NULL DEFAULT 'mixed',
    question_count integer NOT NULL DEFAULT 0,
    questions_json jsonb NOT NULL DEFAULT '[]'::jsonb,
    answers_json jsonb NOT NULL DEFAULT '{}'::jsonb,
    score_correct integer NOT NULL DEFAULT 0,
    score_total integer NOT NULL DEFAULT 0,
    source_summary text NOT NULL DEFAULT '',
    created_at bigint NOT NULL DEFAULT 0,
    updated_at bigint NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, local_quiz_id)
);

-- Indexes for common mobile queries & RLS performance
CREATE INDEX IF NOT EXISTS idx_schoolhub_schedule_user_date ON public.schoolhub_schedule (user_id, date_str, start_dt);
CREATE INDEX IF NOT EXISTS idx_schoolhub_homework_user_due ON public.schoolhub_homework (user_id, due_date);
CREATE INDEX IF NOT EXISTS idx_schoolhub_scans_user_created ON public.schoolhub_scans (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_schoolhub_quizzes_user_updated ON public.schoolhub_quizzes (user_id, updated_at DESC);

-- Enable Row Level Security on every exposed table
ALTER TABLE public.schoolhub_meta ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schoolhub_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schoolhub_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schoolhub_homework ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schoolhub_scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schoolhub_quizzes ENABLE ROW LEVEL SECURITY;

-- Restrict privileges to authenticated users only
REVOKE ALL ON TABLE public.schoolhub_meta, public.schoolhub_classes, public.schoolhub_schedule, public.schoolhub_homework, public.schoolhub_scans, public.schoolhub_quizzes FROM anon, public;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.schoolhub_meta, public.schoolhub_classes, public.schoolhub_schedule, public.schoolhub_homework, public.schoolhub_scans, public.schoolhub_quizzes TO authenticated;

-- Strict single-owner RLS policies using scalar subquery caching
CREATE POLICY "owner_all_meta" ON public.schoolhub_meta
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "owner_all_classes" ON public.schoolhub_classes
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "owner_all_schedule" ON public.schoolhub_schedule
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "owner_all_homework" ON public.schoolhub_homework
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "owner_all_scans" ON public.schoolhub_scans
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "owner_all_quizzes" ON public.schoolhub_quizzes
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

-- Private storage bucket for scanned PDFs (<user_id>/<scan_id>/<filename>)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('schoolhub-scans', 'schoolhub-scans', false, 26214400, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "owner_select_scan_pdfs" ON storage.objects
    FOR SELECT TO authenticated
    USING (bucket_id = 'schoolhub-scans' AND (storage.foldername(name))[1] = (select auth.uid()::text));

CREATE POLICY "owner_insert_scan_pdfs" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'schoolhub-scans' AND (storage.foldername(name))[1] = (select auth.uid()::text));

CREATE POLICY "owner_update_scan_pdfs" ON storage.objects
    FOR UPDATE TO authenticated
    USING (bucket_id = 'schoolhub-scans' AND (storage.foldername(name))[1] = (select auth.uid()::text))
    WITH CHECK (bucket_id = 'schoolhub-scans' AND (storage.foldername(name))[1] = (select auth.uid()::text));

CREATE POLICY "owner_delete_scan_pdfs" ON storage.objects
    FOR DELETE TO authenticated
    USING (bucket_id = 'schoolhub-scans' AND (storage.foldername(name))[1] = (select auth.uid()::text));
