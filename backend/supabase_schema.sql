-- ============================================================
-- Synapse — Supabase Schema
-- Run this in the Supabase SQL Editor to create all tables.
-- ============================================================

-- 1) Events
CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    event_type TEXT NOT NULL,       -- approval, recall, launch, …
    source TEXT NOT NULL,           -- fda, news, clinical_trials, …
    sentiment TEXT NOT NULL DEFAULT 'neutral',
    entities JSONB NOT NULL DEFAULT '[]',
    relevance_score FLOAT NOT NULL DEFAULT 0.5,
    url TEXT NOT NULL DEFAULT '',
    raw_data JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_type ON events(event_type);
CREATE INDEX IF NOT EXISTS idx_events_source ON events(source);
CREATE INDEX IF NOT EXISTS idx_events_created ON events(created_at DESC);

-- 2) Alerts
CREATE TABLE IF NOT EXISTS alerts (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'medium',
    event_id TEXT REFERENCES events(id) ON DELETE SET NULL,
    dismissed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_alerts_dismissed ON alerts(dismissed);

-- 3) Alert Rules
CREATE TABLE IF NOT EXISTS alert_rules (
    id TEXT PRIMARY KEY,
    keyword TEXT NOT NULL,
    event_types JSONB NOT NULL DEFAULT '[]',
    severity_threshold TEXT NOT NULL DEFAULT 'medium',
    notify_email BOOLEAN NOT NULL DEFAULT FALSE,
    notify_inapp BOOLEAN NOT NULL DEFAULT TRUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4) Tracked Entities
CREATE TABLE IF NOT EXISTS tracked_entities (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,             -- company, drug, disease
    event_count INT NOT NULL DEFAULT 0,
    sentiment TEXT NOT NULL DEFAULT 'neutral',
    last_mentioned TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5) Source Status
CREATE TABLE IF NOT EXISTS source_status (
    source_type TEXT PRIMARY KEY,   -- fda, news, clinical_trials, …
    name TEXT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    last_fetch TIMESTAMPTZ,
    events_fetched INT NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'connected'
);

-- Seed default sources
INSERT INTO source_status (source_type, name, active, status) VALUES
    ('fda',             'openFDA',             TRUE,  'connected'),
    ('news',            'NewsAPI',             TRUE,  'connected'),
    ('clinical_trials', 'ClinicalTrials.gov',  TRUE,  'connected'),
    ('sec',             'SEC EDGAR',           FALSE, 'disabled'),
    ('press_release',   'PR Newswire',         FALSE, 'disabled')
ON CONFLICT (source_type) DO NOTHING;

-- 6) Signal Clusters
CREATE TABLE IF NOT EXISTS signal_clusters (
    id TEXT PRIMARY KEY,
    theme TEXT NOT NULL,
    event_ids JSONB NOT NULL DEFAULT '[]',
    entity_names JSONB NOT NULL DEFAULT '[]',
    signal_count INT NOT NULL DEFAULT 0,
    severity TEXT NOT NULL DEFAULT 'medium',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7) Marketing Briefs
CREATE TABLE IF NOT EXISTS marketing_briefs (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ready',
    trigger TEXT NOT NULL DEFAULT '',
    cluster_id TEXT REFERENCES signal_clusters(id) ON DELETE SET NULL,
    source_event_ids JSONB NOT NULL DEFAULT '[]',
    entity_names JSONB NOT NULL DEFAULT '[]',
    executive_summary TEXT NOT NULL DEFAULT '',
    competitive_landscape TEXT NOT NULL DEFAULT '',
    messaging_recommendations TEXT NOT NULL DEFAULT '',
    gtm_implications TEXT NOT NULL DEFAULT '',
    action_items JSONB NOT NULL DEFAULT '[]',
    risk_assessment TEXT NOT NULL DEFAULT '',
    therapeutic_area TEXT NOT NULL DEFAULT '',
    time_horizon TEXT NOT NULL DEFAULT 'immediate',
    confidence_score FLOAT NOT NULL DEFAULT 0.0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8) Enable Row-Level Security (optional — disabled by default for service key)
-- ALTER TABLE events ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
-- …
