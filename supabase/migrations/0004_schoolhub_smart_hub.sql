-- Smart events (from ED emails & transcriptions), actionable reminders, messages, Web Push subscriptions, and No-Paper SRS card types

ALTER TABLE public.schoolhub_meta
    ADD COLUMN IF NOT EXISTS vapid_public_key text NOT NULL DEFAULT '';

ALTER TABLE public.schoolhub_homework
    ADD COLUMN IF NOT EXISTS source_type text NOT NULL DEFAULT 'ecoledirecte',
    ADD COLUMN IF NOT EXISTS source_ref text NOT NULL DEFAULT '';

ALTER TABLE public.schoolhub_srs_cards
    ADD COLUMN IF NOT EXISTS extra_json jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.schoolhub_srs_cards
    DROP CONSTRAINT IF EXISTS schoolhub_srs_cards_card_type_check;

ALTER TABLE public.schoolhub_srs_cards
    ADD CONSTRAINT schoolhub_srs_cards_card_type_check
    CHECK (card_type = ANY (ARRAY['basic'::text, 'cloze'::text, 'formula'::text, 'mcq_drill'::text, 'method_mcq'::text, 'step_check'::text]));

CREATE TABLE IF NOT EXISTS public.schoolhub_events (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    event_key text NOT NULL,
    title text NOT NULL,
    subject text NOT NULL DEFAULT '',
    date_str text NOT NULL,
    start_hm text NOT NULL DEFAULT '',
    end_hm text NOT NULL DEFAULT '',
    all_day boolean NOT NULL DEFAULT false,
    location text NOT NULL DEFAULT '',
    description text NOT NULL DEFAULT '',
    source_type text NOT NULL DEFAULT 'email',
    source_ref text NOT NULL DEFAULT '',
    dismissed boolean NOT NULL DEFAULT false,
    created_at bigint NOT NULL DEFAULT 0,
    updated_at bigint NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, event_key)
);

CREATE INDEX IF NOT EXISTS idx_schoolhub_events_user_date
    ON public.schoolhub_events (user_id, date_str ASC);

ALTER TABLE public.schoolhub_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.schoolhub_events FROM anon, public;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.schoolhub_events TO authenticated;

CREATE POLICY "owner_all_events" ON public.schoolhub_events
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

CREATE TABLE IF NOT EXISTS public.schoolhub_reminders (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    reminder_key text NOT NULL,
    title text NOT NULL,
    description text NOT NULL DEFAULT '',
    subject text NOT NULL DEFAULT '',
    category text NOT NULL DEFAULT 'bring' CHECK (category IN ('bring', 'due', 'prep', 'event', 'custom')),
    due_date text NOT NULL DEFAULT '',
    remind_at bigint NOT NULL DEFAULT 0,
    source_type text NOT NULL DEFAULT 'manual',
    source_ref text NOT NULL DEFAULT '',
    completed boolean NOT NULL DEFAULT false,
    notified_at bigint NOT NULL DEFAULT 0,
    created_at bigint NOT NULL DEFAULT 0,
    updated_at bigint NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, reminder_key)
);

CREATE INDEX IF NOT EXISTS idx_schoolhub_reminders_user_due
    ON public.schoolhub_reminders (user_id, completed, remind_at ASC);

ALTER TABLE public.schoolhub_reminders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.schoolhub_reminders FROM anon, public;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.schoolhub_reminders TO authenticated;

CREATE POLICY "owner_all_reminders" ON public.schoolhub_reminders
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

CREATE TABLE IF NOT EXISTS public.schoolhub_messages (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    msg_key text NOT NULL,
    subject text NOT NULL,
    sender text NOT NULL DEFAULT '',
    sent_date text NOT NULL DEFAULT '',
    content_text text NOT NULL DEFAULT '',
    extracted_summary text NOT NULL DEFAULT '',
    events_count integer NOT NULL DEFAULT 0,
    reminders_count integer NOT NULL DEFAULT 0,
    homework_count integer NOT NULL DEFAULT 0,
    created_at bigint NOT NULL DEFAULT 0,
    updated_at bigint NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, msg_key)
);

CREATE INDEX IF NOT EXISTS idx_schoolhub_messages_user_date
    ON public.schoolhub_messages (user_id, sent_date DESC);

ALTER TABLE public.schoolhub_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.schoolhub_messages FROM anon, public;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.schoolhub_messages TO authenticated;

CREATE POLICY "owner_all_messages" ON public.schoolhub_messages
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

CREATE TABLE IF NOT EXISTS public.schoolhub_push_subscriptions (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    sub_key text NOT NULL,
    endpoint text NOT NULL,
    p256dh text NOT NULL,
    auth_secret text NOT NULL,
    device_label text NOT NULL DEFAULT 'iPhone',
    prefs_json jsonb NOT NULL DEFAULT '{"due_soon":true,"new_homework":true,"reminders":true,"events":true}'::jsonb,
    enabled boolean NOT NULL DEFAULT true,
    created_at bigint NOT NULL DEFAULT 0,
    updated_at bigint NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, sub_key)
);

CREATE INDEX IF NOT EXISTS idx_schoolhub_push_subs_user_enabled
    ON public.schoolhub_push_subscriptions (user_id, enabled);

ALTER TABLE public.schoolhub_push_subscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.schoolhub_push_subscriptions FROM anon, public;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.schoolhub_push_subscriptions TO authenticated;

CREATE POLICY "owner_all_push_subs" ON public.schoolhub_push_subscriptions
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);
