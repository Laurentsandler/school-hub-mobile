-- WhatsApp Voice Calls live sync & mobile/iOS/Watch interactive control actions

CREATE TABLE IF NOT EXISTS public.schoolhub_wa_calls (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    call_id text NOT NULL,
    target_raw text NOT NULL DEFAULT '',
    phone_e164 text NOT NULL DEFAULT '',
    contact_name text NOT NULL DEFAULT '',
    goal text NOT NULL DEFAULT '',
    voice_name text NOT NULL DEFAULT 'Aoede',
    model text NOT NULL DEFAULT 'gemini-live-1',
    status text NOT NULL DEFAULT 'queued',
    outcome text NOT NULL DEFAULT '',
    summary_md text NOT NULL DEFAULT '',
    error_text text NOT NULL DEFAULT '',
    transcript_json jsonb NOT NULL DEFAULT '[]'::jsonb,
    notes_json jsonb NOT NULL DEFAULT '[]'::jsonb,
    tools_used_json jsonb NOT NULL DEFAULT '[]'::jsonb,
    pending_question_json jsonb NOT NULL DEFAULT '{}'::jsonb,
    session_key text NOT NULL DEFAULT '',
    started_at bigint NOT NULL DEFAULT 0,
    connected_at bigint NOT NULL DEFAULT 0,
    ended_at bigint NOT NULL DEFAULT 0,
    updated_at bigint NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, call_id)
);

CREATE INDEX IF NOT EXISTS idx_schoolhub_wa_calls_user_started
    ON public.schoolhub_wa_calls (user_id, started_at DESC);

ALTER TABLE public.schoolhub_wa_calls ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.schoolhub_wa_calls FROM anon, public;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.schoolhub_wa_calls TO authenticated;

CREATE POLICY "owner_all_wa_calls" ON public.schoolhub_wa_calls
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

CREATE TABLE IF NOT EXISTS public.schoolhub_wa_call_actions (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    action_key text NOT NULL,
    call_id text NOT NULL DEFAULT '',
    action_type text NOT NULL CHECK (action_type IN ('start', 'nudge', 'answer', 'hangup')),
    payload_json jsonb NOT NULL DEFAULT '{}'::jsonb,
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'done', 'error')),
    result_json jsonb NOT NULL DEFAULT '{}'::jsonb,
    error_text text NOT NULL DEFAULT '',
    created_at bigint NOT NULL DEFAULT 0,
    updated_at bigint NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, action_key)
);

CREATE INDEX IF NOT EXISTS idx_schoolhub_wa_call_actions_pending
    ON public.schoolhub_wa_call_actions (user_id, status, created_at ASC)
    WHERE status IN ('pending', 'processing');

ALTER TABLE public.schoolhub_wa_call_actions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.schoolhub_wa_call_actions FROM anon, public;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.schoolhub_wa_call_actions TO authenticated;

CREATE POLICY "owner_all_wa_call_actions" ON public.schoolhub_wa_call_actions
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);
