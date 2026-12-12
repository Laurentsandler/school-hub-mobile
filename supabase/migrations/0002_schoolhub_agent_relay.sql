-- Remote AI Agent session & message relay tables for mobile dashboard <-> Linux hub
CREATE TABLE IF NOT EXISTS public.schoolhub_agent_sessions (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    session_key text NOT NULL,
    local_session_id bigint NOT NULL DEFAULT 0,
    title text NOT NULL DEFAULT 'New Chat',
    created_at bigint NOT NULL DEFAULT 0,
    updated_at bigint NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, session_key)
);

CREATE TABLE IF NOT EXISTS public.schoolhub_agent_messages (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    message_key text NOT NULL,
    session_key text NOT NULL,
    role text NOT NULL CHECK (role IN ('user', 'assistant')),
    content_md text NOT NULL DEFAULT '',
    tool_calls_json jsonb NOT NULL DEFAULT '[]'::jsonb,
    model_used text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'done' CHECK (status IN ('pending', 'processing', 'done', 'error')),
    error_text text NOT NULL DEFAULT '',
    created_at bigint NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, message_key)
);

CREATE INDEX IF NOT EXISTS idx_schoolhub_agent_sessions_updated ON public.schoolhub_agent_sessions (user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_schoolhub_agent_msgs_session_time ON public.schoolhub_agent_messages (user_id, session_key, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_schoolhub_agent_msgs_pending ON public.schoolhub_agent_messages (user_id, status) WHERE status IN ('pending', 'processing');

ALTER TABLE public.schoolhub_agent_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schoolhub_agent_messages ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.schoolhub_agent_sessions, public.schoolhub_agent_messages FROM anon, public;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.schoolhub_agent_sessions, public.schoolhub_agent_messages TO authenticated;

CREATE POLICY "owner_all_agent_sessions" ON public.schoolhub_agent_sessions
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "owner_all_agent_messages" ON public.schoolhub_agent_messages
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);
