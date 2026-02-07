-- ============================================================
-- Migration: marketing_briefs — old flat schema → new strategic framework schema
-- Run this in the Supabase SQL Editor.
-- ============================================================

-- 1) Add new columns
ALTER TABLE marketing_briefs ADD COLUMN IF NOT EXISTS situation_analysis JSONB NOT NULL DEFAULT '{}';
ALTER TABLE marketing_briefs ADD COLUMN IF NOT EXISTS strategic_objective JSONB NOT NULL DEFAULT '{}';
ALTER TABLE marketing_briefs ADD COLUMN IF NOT EXISTS strategic_frameworks JSONB NOT NULL DEFAULT '{}';
ALTER TABLE marketing_briefs ADD COLUMN IF NOT EXISTS target_audiences JSONB NOT NULL DEFAULT '[]';
ALTER TABLE marketing_briefs ADD COLUMN IF NOT EXISTS messaging_strategy TEXT NOT NULL DEFAULT '';
ALTER TABLE marketing_briefs ADD COLUMN IF NOT EXISTS action_priorities JSONB NOT NULL DEFAULT '[]';
ALTER TABLE marketing_briefs ADD COLUMN IF NOT EXISTS risk_and_uncertainty_assessment TEXT NOT NULL DEFAULT '';

-- 2) Migrate existing data into new columns
UPDATE marketing_briefs SET
    situation_analysis = jsonb_build_object(
        'what_happened', COALESCE(executive_summary, ''),
        'why_it_matters', '',
        'window_of_action', time_horizon
    ),
    messaging_strategy = COALESCE(messaging_recommendations, ''),
    risk_and_uncertainty_assessment = COALESCE(risk_assessment, ''),
    action_priorities = (
        SELECT COALESCE(jsonb_agg(jsonb_build_object('owner', '', 'action', item, 'timeframe', '')), '[]'::jsonb)
        FROM jsonb_array_elements_text(COALESCE(action_items, '[]'::jsonb)) AS item
    )
WHERE executive_summary IS NOT NULL AND executive_summary != '';

-- 3) Drop old columns
ALTER TABLE marketing_briefs DROP COLUMN IF EXISTS executive_summary;
ALTER TABLE marketing_briefs DROP COLUMN IF EXISTS competitive_landscape;
ALTER TABLE marketing_briefs DROP COLUMN IF EXISTS messaging_recommendations;
ALTER TABLE marketing_briefs DROP COLUMN IF EXISTS action_items;
ALTER TABLE marketing_briefs DROP COLUMN IF EXISTS risk_assessment;

-- 4) Convert gtm_implications from TEXT to JSONB (phase-wise GTM)
-- If column is currently TEXT, migrate it
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'marketing_briefs' AND column_name = 'gtm_implications' AND data_type = 'text'
    ) THEN
        ALTER TABLE marketing_briefs ADD COLUMN gtm_implications_new JSONB NOT NULL DEFAULT '{}';
        UPDATE marketing_briefs SET gtm_implications_new = jsonb_build_object(
            'immediate_actions', '{}'::jsonb,
            'short_term_plan', '{}'::jsonb,
            'long_term_plan', '{}'::jsonb,
            'overall_gtm_assessment', COALESCE(gtm_implications, '')
        ) WHERE gtm_implications IS NOT NULL AND gtm_implications != '';
        ALTER TABLE marketing_briefs DROP COLUMN gtm_implications;
        ALTER TABLE marketing_briefs RENAME COLUMN gtm_implications_new TO gtm_implications;
    ELSIF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'marketing_briefs' AND column_name = 'gtm_implications'
    ) THEN
        ALTER TABLE marketing_briefs ADD COLUMN gtm_implications JSONB NOT NULL DEFAULT '{}';
    END IF;
END $$;
