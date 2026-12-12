-- Spaced Repetition Decks, Flashcards, and Review Logs for School Hub
CREATE TABLE IF NOT EXISTS public.schoolhub_srs_decks (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    deck_key text NOT NULL,
    subject text NOT NULL,
    title text NOT NULL,
    description text NOT NULL DEFAULT '',
    source_summary text NOT NULL DEFAULT '',
    exam_date text NOT NULL DEFAULT '',
    created_at bigint NOT NULL DEFAULT 0,
    updated_at bigint NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, deck_key)
);

CREATE TABLE IF NOT EXISTS public.schoolhub_srs_cards (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    card_key text NOT NULL,
    deck_key text NOT NULL,
    subject text NOT NULL,
    card_type text NOT NULL DEFAULT 'basic' CHECK (card_type IN ('basic', 'cloze', 'formula', 'mcq_drill')),
    front_md text NOT NULL,
    back_md text NOT NULL,
    hint_md text NOT NULL DEFAULT '',
    tags_json jsonb NOT NULL DEFAULT '[]'::jsonb,
    state text NOT NULL DEFAULT 'new' CHECK (state IN ('new', 'learning', 'review', 'relearning')),
    reps integer NOT NULL DEFAULT 0,
    lapses integer NOT NULL DEFAULT 0,
    ease_factor double precision NOT NULL DEFAULT 2.5,
    interval_days double precision NOT NULL DEFAULT 0.0,
    due_at bigint NOT NULL DEFAULT 0,
    last_reviewed_at bigint NOT NULL DEFAULT 0,
    last_rating integer NOT NULL DEFAULT 0,
    suspended boolean NOT NULL DEFAULT false,
    created_at bigint NOT NULL DEFAULT 0,
    updated_at bigint NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, card_key)
);

CREATE TABLE IF NOT EXISTS public.schoolhub_srs_reviews (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    review_key text NOT NULL,
    card_key text NOT NULL,
    deck_key text NOT NULL,
    subject text NOT NULL DEFAULT '',
    rating integer NOT NULL CHECK (rating BETWEEN 1 AND 4),
    duration_ms integer NOT NULL DEFAULT 0,
    prev_interval_days double precision NOT NULL DEFAULT 0.0,
    new_interval_days double precision NOT NULL DEFAULT 0.0,
    reviewed_at bigint NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, review_key)
);

CREATE INDEX IF NOT EXISTS idx_schoolhub_srs_decks_user_upd ON public.schoolhub_srs_decks (user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_schoolhub_srs_cards_user_due ON public.schoolhub_srs_cards (user_id, due_at ASC);
CREATE INDEX IF NOT EXISTS idx_schoolhub_srs_cards_user_deck ON public.schoolhub_srs_cards (user_id, deck_key);
CREATE INDEX IF NOT EXISTS idx_schoolhub_srs_reviews_user_time ON public.schoolhub_srs_reviews (user_id, reviewed_at DESC);

ALTER TABLE public.schoolhub_srs_decks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schoolhub_srs_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schoolhub_srs_reviews ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.schoolhub_srs_decks, public.schoolhub_srs_cards, public.schoolhub_srs_reviews FROM anon, public;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.schoolhub_srs_decks, public.schoolhub_srs_cards, public.schoolhub_srs_reviews TO authenticated;

CREATE POLICY "owner_all_srs_decks" ON public.schoolhub_srs_decks
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "owner_all_srs_cards" ON public.schoolhub_srs_cards
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "owner_all_srs_reviews" ON public.schoolhub_srs_reviews
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);
