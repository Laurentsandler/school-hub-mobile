-- Add pre-call language support on wa_calls and iMessage Tapback reactions on agent_messages

ALTER TABLE public.schoolhub_wa_calls
    ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'auto';

ALTER TABLE public.schoolhub_agent_messages
    ADD COLUMN IF NOT EXISTS reactions_json jsonb NOT NULL DEFAULT '[]'::jsonb;
