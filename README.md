<table align="center">
  <tr>
    <td><img src="frontend/public/logo.png" width="180" alt="Synapse Logo" /></td>
    <td>
      <h1>⚡ SYNAPSE</h1>
      <h3>Always-On Market Intelligence Agentic System for Pharma</h3>
      <em>Listens. Processes. Generates. — Always on. Always ahead.</em>
    </td>
  </tr>
</table>

<p align="left">
  <img src="https://img.shields.io/badge/Track-3-cyan?style=for-the-badge" alt="Track 3" />&nbsp;&nbsp;
  <img src="https://img.shields.io/badge/MediThon-2025-purple?style=for-the-badge" alt="MediThon 2025" />&nbsp;&nbsp;
  <img src="https://img.shields.io/badge/FastAPI-backend-009688?style=for-the-badge&logo=fastapi" alt="FastAPI" />&nbsp;&nbsp;
  <img src="https://img.shields.io/badge/Next.js_16-frontend-1a1a2e?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js" />&nbsp;&nbsp;
  <img src="https://img.shields.io/badge/Groq-Llama_3.3_70B-orange?style=for-the-badge" alt="Groq" />&nbsp;&nbsp;
  <img src="https://img.shields.io/badge/Supabase-persistence-3ecf8e?style=for-the-badge&logo=supabase" alt="Supabase" />&nbsp;&nbsp;
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="License" />
</p>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Problem Statement](#-problem-statement)
- [Solution Architecture](#-solution-architecture)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Data Sources](#-data-sources)
- [Agentic Pipeline](#-agentic-pipeline)
- [Strategic Brief Framework](#-strategic-brief-framework)
- [API Reference](#-api-reference)
- [Frontend Pages](#-frontend-pages)
- [Getting Started](#-getting-started)
- [Configuration](#%EF%B8%8F-configuration)
- [Team](#-team)

---

## 🧠 Overview

**Synapse** is an AI-powered, always-on market intelligence agent built for pharmaceutical brand teams. It continuously monitors regulatory updates, news, clinical trials, and drug label changes across the pharma landscape — then autonomously clusters related signals and generates LLM-powered **strategic market briefs** (complete with SWOT analysis, Porter's Five Forces, and phased GTM strategies) that any pharma marketer can immediately act upon.

Unlike traditional dashboards that just display data, Synapse is **agentic** — it thinks, detects patterns, and proactively generates executive-grade strategic analysis without human prompting. All data is persisted to **Supabase** (with seamless in-memory fallback), enabling durable state across restarts.

---

## 🎯 Problem Statement

> **Track 3 — Always-On Market Intelligence Agentic System**
>
> Pharma brands are always trying to monitor new launches and updates in the existing brand messaging, communication style, and label updates. Based on this information, they update their engagement plan, Go-To-Market Strategy, and messaging to physicians. We intend to make an Ambient Agent/Agentic System that listens, processes signals, and generates marketing briefs for the marketers to act upon.

### The Challenge

Pharmaceutical marketers today face:

1. **Information overload** — FDA recalls, clinical trial updates, competitor launches, and label changes happen daily across dozens of sources
2. **Slow reaction times** — By the time a brand team manually spots a competitor's label change, they've lost days of strategic advantage
3. **Disconnected insights** — Individual signals (a recall here, a trial result there) are meaningless in isolation — the value is in connecting them
4. **Manual brief creation** — Marketing teams spend hours writing strategic briefs that an AI could generate in seconds

### Our Solution

Synapse solves all four problems with a single autonomous system that:

- **Listens always** — Polls 3 live data sources (openFDA, NewsAPI, ClinicalTrials.gov) every 5–10 minutes
- **Clusters signals** — Groups related events by entity overlap and assigns severity
- **Generates strategic briefs** — Uses Groq LLM (Llama 3.3 70B) to produce executive-grade briefs with SWOT, Porter's Five Forces, and phased GTM strategies
- **Persists everything** — Supabase-backed storage ensures no data loss across restarts
- **Acts autonomously** — The agentic scan runs every 20 minutes without human trigger

---

## 🏗 Solution Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                        SYNAPSE ARCHITECTURE                          │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌───────────────────── DATA SOURCES ──────────────────────┐         │
│  │  openFDA (Recalls + Adverse Events + Drug Labels/SPL)   │         │
│  │  NewsAPI (Real-time pharma news)                        │         │
│  │  ClinicalTrials.gov (Trial updates)                     │         │
│  └──────────────────────┬──────────────────────────────────┘         │
│                         │ Poll every 5-10 min                        │
│  ┌──────────────────────▼──────────────────────────────────┐         │
│  │              INGESTION LAYER (Services)                 │         │
│  │  fda_monitor.py │ news_crawler.py │ clinical_trials.py  │         │
│  │  label_monitor.py │ summarizer.py (LLM classification)  │         │
│  └──────────────────────┬──────────────────────────────────┘         │
│                         │ Normalized Events                          │
│  ┌──────────────────────▼──────────────────────────────────┐         │
│  │             INTELLIGENCE LAYER (Agentic Core)           │         │
│  │                                                         │         │
│  │  ┌─────────────┐  ┌──────────────┐  ┌────────────────┐  │         │
│  │  │  Signal     │  │  Strategic   │  │   Agentic      │  │         │
│  │  │  Clustering │─▶│   Brief     │─▶│  Scan Loop     │  │         │
│  │  │             │  │  Generator   │  │  (Autonomous)  │  │         │
│  │  └─────────────┘  │ SWOT+Porter │  └────────────────┘  │         │
│  │                    │ +Phased GTM │                       │         │
│  │                    └──────────────┘                       │         │
│  └──────────────────────┬──────────────────────────────────┘         │
│                         │                                            │
│  ┌──────────────────────▼──────────────────────────────────┐         │
│  │           PERSISTENCE (Supabase + In-Memory Fallback)   │         │
│  │  events │ alerts │ alert_rules │ tracked_entities       │         │
│  │  signal_clusters │ marketing_briefs │ source_status     │         │
│  └──────────────────────┬──────────────────────────────────┘         │
│                         │                                            │
│  ┌──────────────────────▼──────────────────────────────────┐         │
│  │           API LAYER (FastAPI + WebSocket)               │         │
│  │  /events │ /alerts │ /entities │ /briefs │ /clusters    │         │
│  │  /trends │ /search │ /sources │ /ws/feed │ /poll-now    │         │
│  └──────────────────────┬──────────────────────────────────┘         │
│                         │                                            │
│  ┌──────────────────────▼──────────────────────────────────┐         │
│  │           FRONTEND (Next.js 16 + React 19)              │         │
│  │  Dashboard │ Briefs │ Brief Detail │ Search │ Alerts    │         │
│  │  Entities │ Entity Analysis │ Event Detail               │         │
│  └─────────────────────────────────────────────────────────┘         │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

---

## ✨ Key Features

### 🔴 Always-On Monitoring

- **FDA Recall & Adverse Event Tracker** — Polls openFDA every 5 minutes for drug recalls, safety alerts, and adverse event reports
- **Drug Label Monitor** — Watches FDA Structured Product Labeling (SPL) API for label updates (indications, boxed warnings, dosage changes)
- **Pharma News Crawler** — Scans NewsAPI for breaking pharma news with LLM-powered event classification (approvals, launches, partnerships, lawsuits)
- **Clinical Trial Tracker** — Monitors ClinicalTrials.gov for new and updated trials across tracked therapeutic areas
- **WebSocket Live Feed** — Real-time push of new events to the frontend as they arrive

### 🤖 Agentic Intelligence

- **Signal Clustering** — Automatically groups related events by entity overlap (when Pfizer has a recall + a news mention + a trial update, they form one cluster)
- **Severity Assignment** — Clusters are scored as Critical / High / Medium / Low based on signal count and event types
- **Autonomous Brief Generation** — Every 20 minutes, the agentic loop scans for un-briefed clusters and generates strategic briefs without human intervention
- **Deduplication** — Smart skip logic prevents re-briefing the same entity cluster within 12 hours
- **On-Demand Polling** — `/poll-now` endpoint triggers all source polls immediately in parallel

### 📝 Strategic Brief Generator

- **LLM-Powered** — Uses Groq's Llama 3.3 70B Versatile model for executive-grade, structured brief generation
- **Neutral Analyst Perspective** — Briefs are written from the perspective of an independent market analyst, not any specific company — making them universally applicable
- **Full Strategic Framework** — Each brief includes:
  - **Situation Analysis** — What happened, why it matters, and the window of action
  - **Strategic Objective** — Primary/secondary objectives and definition of success
  - **SWOT Analysis** — Market-segment-level strengths, weaknesses, opportunities, threats with strategic responses
  - **Porter's Five Forces** — Industry attractiveness analysis (new entrants, buyer/supplier power, substitutes, rivalry)
  - **Target Audiences** — Stakeholder segments with strategic intent (defensive/opportunistic/wait-and-see)
  - **Messaging Strategy** — How the market narrative shifts, key themes, objections to anticipate
  - **Phased GTM Implications** — Three-phase go-to-market strategy:
    - *Immediate Actions (0–30 days)* — Market access, prescriber strategy, channel, competitive positioning, patient impact
    - *Short-Term Plan (1–6 months)* — Payer strategy, targeting shifts, channel rebalancing
    - *Long-Term Plan (6–18 months)* — Lifecycle management, KOL engagement, outcomes-based value
  - **Action Priorities** — Specific actions with owner and timeframe
  - **Risk & Uncertainty Assessment** — Key unknowns and triggers for reassessment
- **Confidence Scoring** — Each brief includes a 0–100% confidence score
- **Fallback Generation** — If the LLM is unavailable, a rule-based brief is generated from signal analysis

### 📊 Analytics Dashboard

- **KPI Cards** — Events today, active alerts, sources monitored, entity coverage
- **Event Volume Trends** — Area chart with time range selector (24h / 7d / 30d)
- **Sentiment Analysis** — Stacked bar chart of positive/negative/neutral sentiment over time
- **Category Breakdown** — Donut chart of event type distribution
- **Top Entities** — Most mentioned companies and drugs with event counts and sentiment
- **Live Intelligence Feed** — Scrollable, real-time feed of all incoming events with clickable event cards

### 🔍 Additional Features

- **Semantic Search** — LLM-powered search with keyword scoring and relevance reranking across all events
- **Smart Alerts** — Rule-based alerting system with keyword matching, event type filters, and severity thresholds
- **Entity Tracking & Analysis** — Track pharma companies and drugs with deep-dive analytics (sentiment breakdown, event type distribution, timeline, related entities, recent events)
- **Event Detail View** — Full event detail page with raw API data viewer, source links, and entity tags
- **Brief Detail View** — Expandable strategic brief with SWOT matrix, Porter's Five Forces cards, phased GTM timelines, and action priority tables
- **Source Monitoring** — Live status of all data source connections
- **Diagnostics** — `/api/v1/diagnostics` endpoint for API key status, source poll times, and scheduler jobs

---

## 🛠 Tech Stack

### Backend

| Technology                | Purpose                                         |
| ------------------------- | ----------------------------------------------- |
| **Python 3.12**     | Core backend language                           |
| **FastAPI 0.109**   | High-performance async API framework            |
| **Supabase**        | Persistent data store (PostgreSQL)              |
| **Groq SDK**        | LLM inference via Llama 3.3 70B Versatile       |
| **httpx**           | Async HTTP client for API polling               |
| **APScheduler**     | Background job scheduling for always-on polling |
| **Pydantic v2**     | Data validation and serialization               |
| **pydantic-settings** | Environment-based configuration              |
| **WebSockets**      | Real-time event broadcasting                    |
| **BeautifulSoup4**  | HTML parsing for web scraping                   |
| **feedparser**      | RSS/Atom feed parsing                           |
| **uvicorn**         | ASGI server                                     |

### Frontend

| Technology                 | Purpose                              |
| -------------------------- | ------------------------------------ |
| **Next.js 16.1.6**   | React framework (App Router)         |
| **React 19.2**       | UI rendering                         |
| **TypeScript 5**     | Type-safe frontend code              |
| **Tailwind CSS v4**  | Utility-first styling                |
| **Recharts 3.7**     | Data visualization (charts)          |
| **Framer Motion 12** | Smooth animations & transitions      |
| **Lucide React**     | Icon system                          |
| **date-fns 4**       | Date formatting                      |
| **clsx + tailwind-merge** | Conditional class utilities    |
| **class-variance-authority** | Component variant management |

### External APIs

| Source                       | API                                   | Data                          |
| ---------------------------- | ------------------------------------- | ----------------------------- |
| **openFDA**            | `api.fda.gov/drug/enforcement`      | Drug recalls, safety alerts   |
| **openFDA**            | `api.fda.gov/drug/event`            | Adverse event reports         |
| **openFDA**            | `api.fda.gov/drug/label`            | Drug labeling (SPL) changes   |
| **NewsAPI**            | `newsapi.org/v2/everything`         | Real-time pharma news         |
| **ClinicalTrials.gov** | `clinicaltrials.gov/api/v2/studies` | Clinical trial updates        |
| **Groq Cloud**         | `api.groq.com`                      | LLM inference (Llama 3.3 70B) |

### Persistence

| Component      | Purpose                                                              |
| -------------- | -------------------------------------------------------------------- |
| **Supabase** | Primary data store — 7 tables for events, alerts, entities, briefs, clusters, rules, source status |
| **In-Memory Fallback** | Seamless fallback when Supabase credentials are not configured |

---

## 📁 Project Structure

```
synapse/
├── backend/
│   ├── main.py                    # FastAPI app entry point + lifespan + WebSocket + diagnostics
│   ├── config.py                  # Pydantic settings (env vars — API keys, Supabase, intervals)
│   ├── models.py                  # All data models (Event, Alert, Brief, SWOT, Porter's, GTM...)
│   ├── store.py                   # Store facade — delegates to Supabase-backed implementation
│   ├── store_supabase.py          # Supabase-backed data store with in-memory fallback
│   ├── supabase_schema.sql        # SQL schema for all 7 Supabase tables
│   ├── migrate_briefs.sql         # Migration script for brief schema updates
│   ├── scheduler.py               # APScheduler — poll jobs + agentic scan (every 20 min)
│   ├── ws_manager.py              # WebSocket connection manager
│   ├── requirements.txt           # Python dependencies
│   │
│   ├── services/                  # Data ingestion & intelligence services
│   │   ├── fda_monitor.py         # Polls openFDA for recalls & adverse events
│   │   ├── news_crawler.py        # Polls NewsAPI with event classification
│   │   ├── clinical_trials.py     # Polls ClinicalTrials.gov
│   │   ├── label_monitor.py       # Polls openFDA Drug Labeling (SPL) API
│   │   ├── brief_generator.py     # Signal clustering + LLM strategic brief generation + agentic scan
│   │   └── summarizer.py          # Groq-powered event summarization + semantic search reranking
│   │
│   └── routes/                    # API route handlers
│       ├── events.py              # /events, /events/{id}, /events/stats, /search, /trends
│       ├── alerts.py              # /alerts, /alerts/rules, /alerts/{id}/dismiss
│       ├── entities.py            # /entities, /entities/{id}, /entities/{id}/analysis
│       ├── sources.py             # /sources/status
│       └── briefs.py              # /briefs, /briefs/{id}, /briefs/generate, /briefs/scan, /clusters
│
├── frontend/
│   ├── app/                       # Next.js App Router pages
│   │   ├── page.tsx               # Root → renders DashboardPage
│   │   ├── layout.tsx             # Root layout (Sidebar + Header + StatusBar)
│   │   ├── globals.css            # Tailwind v4 theme (dark mode, cyan accent)
│   │   ├── dashboard-page.tsx     # Main dashboard with KPIs, charts, trend analytics, feed
│   │   ├── briefs/
│   │   │   ├── page.tsx           # Marketing briefs list + agentic scan trigger + cluster filter
│   │   │   └── [id]/page.tsx      # Brief detail — SWOT matrix, Porter's, GTM phases, actions
│   │   ├── search/page.tsx        # Semantic search with instant results
│   │   ├── alerts/page.tsx        # Alert management + rule creation
│   │   ├── entities/
│   │   │   ├── page.tsx           # Tracked entity management
│   │   │   └── [id]/page.tsx      # Entity analysis — sentiment, timeline, co-entities, events
│   │   └── events/
│   │       └── [id]/page.tsx      # Event detail — raw data viewer, source links, entity tags
│   │
│   ├── components/
│   │   ├── layout/                # App shell components
│   │   │   ├── sidebar.tsx        # Navigation sidebar
│   │   │   ├── header.tsx         # Search bar + connection indicator
│   │   │   └── status-bar.tsx     # Bottom bar with live event count
│   │   │
│   │   ├── dashboard/             # Dashboard-specific widgets
│   │   │   ├── kpi-card.tsx       # Animated KPI stat cards
│   │   │   ├── trend-chart.tsx    # Event volume area chart
│   │   │   ├── sentiment-bar.tsx  # Sentiment stacked bar chart
│   │   │   ├── category-breakdown.tsx # Event type donut chart
│   │   │   ├── top-entities.tsx   # Most mentioned entities list
│   │   │   └── intelligence-feed.tsx  # Live event feed
│   │   │
│   │   └── shared/                # Reusable UI components
│   │       ├── event-card.tsx     # Event card with badges + entities
│   │       ├── event-type-badge.tsx # Colored event type pill
│   │       ├── sentiment-badge.tsx   # Sentiment indicator
│   │       ├── source-badge.tsx      # Data source indicator
│   │       ├── loading.tsx           # Skeleton loading states
│   │       └── empty-state.tsx       # Empty state placeholder
│   │
│   └── lib/                       # Shared frontend utilities
│       ├── types.ts               # TypeScript types matching backend models (incl. SWOT, Porter's, GTM)
│       ├── api.ts                 # API client functions (fetch wrappers)
│       ├── hooks.ts               # React hooks (useLiveEvents, useBriefs, useClusters, useApiData...)
│       ├── constants.ts           # Event type / sentiment / source config + API_BASE / WS_URL
│       ├── utils.ts               # Utility functions (cn, formatRelativeTime)
│       └── websocket.ts           # WebSocket manager (auto-reconnect)
│
├── README.md
└── LICENSE
```

---

## 📡 Data Sources

### 1. openFDA — Recalls & Adverse Events

Polls `api.fda.gov/drug/enforcement.json` for drug recalls and safety field alerts. Each recall is classified by severity and mapped to tracked entities (Pfizer, Merck, etc.).

### 2. openFDA — Drug Labeling (SPL)

Polls `api.fda.gov/drug/label.json` for Structured Product Labeling updates. Extracts key sections:

- **Indications & Usage** — New or changed therapeutic indications
- **Boxed Warnings** — Most serious safety warnings (Black Box)
- **Warnings & Precautions** — Updated safety information
- **Dosage & Administration** — Dosing changes

Tracks 16 drugs: Ozempic, Humira, Keytruda, Dupixent, Metformin, Eliquis, Jardiance, Entresto, Paxlovid, Wegovy, and their generic names.

### 3. NewsAPI — Pharma News

Searches for real-time pharma news using curated keywords (FDA approval, drug recall, clinical trial, pharma merger, biotech, etc.). Each article is:

- **Classified** into 8 event types (approval, recall, launch, partnership, lawsuit, clinical_trial, label_change, news)
- **Sentiment-analyzed** using keyword-based positive/negative detection
- **Entity-extracted** against 18 companies and 16 drugs

### 4. ClinicalTrials.gov

Polls the v2 API for clinical trial updates across therapeutic areas (oncology, diabetes, cardiology, immunology, neurology). Extracts trial phase, status, sponsor, and conditions.

---

## 🤖 Agentic Pipeline

This is the core differentiator. The agentic pipeline runs autonomously in three stages:

### Stage 1: Signal Clustering (`detect_signal_clusters`)

```
Input:  All events from the last 24 hours
Logic:  Group events by entity name overlap
        → Pfizer recall + Pfizer news + Pfizer trial = 1 cluster
Output: List of SignalClusters with severity scores
```

**Severity Assignment:**

| Condition                             | Severity |
| ------------------------------------- | -------- |
| 5+ signals in cluster                 | CRITICAL |
| 3+ signals or contains recall/lawsuit | HIGH     |
| 2+ event types                        | MEDIUM   |
| Default                               | LOW      |

### Stage 2: Strategic Brief Generation (`generate_brief_from_cluster`)

```
Input:  A SignalCluster + its associated Events
Prompt: Structured system prompt enforcing neutral analyst perspective + JSON schema
Model:  Groq Llama 3.3 70B Versatile (temp: 0.4)
Output: Full strategic MarketingBrief (SWOT + Porter's + phased GTM + actions)
```

The LLM receives a structured event digest:

```
[RECALL] Pfizer Voluntary Recall of Blood Pressure Drug
Sentiment: negative | Source: fda | Relevance: 90%
Summary: Pfizer has issued a voluntary recall for select lots of...
Entities: Pfizer (company), Amlodipine (drug)

[NEWS] Pfizer Expands mRNA Cancer Vaccine Program
Sentiment: positive | Source: news | Relevance: 85%
...
```

And returns a structured strategic brief with situation analysis, SWOT, Porter's Five Forces, phased GTM implications, action priorities, and risk assessment — all from a neutral market analyst perspective.

### Stage 3: Agentic Scan Loop (`agentic_scan`)

```
Trigger:  Every 20 minutes (via APScheduler)
Logic:    1. Detect signal clusters
          2. Skip already-briefed entities (12h cooldown)
          3. Generate briefs for top 3 un-briefed clusters
          4. Store briefs to Supabase
Output:   0-3 new MarketingBriefs per scan
```

This is what makes Synapse truly **agentic** — it doesn't wait for a human to click "generate." It continuously scans, decides what's important, and produces actionable output.

---

## 📋 Strategic Brief Framework

Each AI-generated brief follows a comprehensive strategic analysis framework:

```
┌─────────────────────────────────────────┐
│           SITUATION ANALYSIS            │
│  What happened │ Why it matters │ Window │
├─────────────────────────────────────────┤
│          STRATEGIC OBJECTIVE            │
│  Primary │ Secondary │ Definition of    │
│  Objective│ Objective │ Success          │
├─────────────────────────────────────────┤
│         STRATEGIC FRAMEWORKS            │
│  ┌─────────────┐  ┌──────────────────┐  │
│  │    SWOT     │  │  PORTER'S FIVE   │  │
│  │  Analysis   │  │     FORCES       │  │
│  │ S│W│O│T     │  │ Entrants│Buyers  │  │
│  │ per quadrant│  │ Suppliers│Subs   │  │
│  │ + synthesis │  │ Rivalry│Overall  │  │
│  └─────────────┘  └──────────────────┘  │
├─────────────────────────────────────────┤
│  TARGET AUDIENCES (3-5 segments)        │
│  Who │ Why they matter │ Strategic      │
│       │                │ Intent         │
├─────────────────────────────────────────┤
│         MESSAGING STRATEGY              │
│  Narrative shifts │ Key themes │        │
│  Objections to anticipate               │
├─────────────────────────────────────────┤
│          GTM IMPLICATIONS               │
│  ┌──────────┬──────────┬──────────┐     │
│  │Immediate │Short-Term│Long-Term │     │
│  │ 0-30 days│ 1-6 mo   │ 6-18 mo  │     │
│  ├──────────┼──────────┼──────────┤     │
│  │Market    │Market    │Market    │     │
│  │Access    │Access    │Access    │     │
│  │Prescriber│Prescriber│Prescriber│     │
│  │Channel   │Channel   │Channel   │     │
│  │Comp.Pos. │Comp.Pos. │Comp.Pos. │     │
│  │Patient   │Patient   │Patient   │     │
│  └──────────┴──────────┴──────────┘     │
├─────────────────────────────────────────┤
│  ACTION PRIORITIES (4-6 items)          │
│  Owner │ Action │ Timeframe             │
├─────────────────────────────────────────┤
│  RISK & UNCERTAINTY ASSESSMENT          │
│  Unknowns │ Leading indicators │        │
│  Triggers for reassessment              │
└─────────────────────────────────────────┘
```

**Key Design Principle:** Briefs are written from a **neutral market analyst** perspective — they analyze market-wide impact rather than advising any specific company. This makes them universally applicable for any brand team reading the same market signals.

---

## 📖 API Reference

### Events

| Method  | Endpoint                    | Description                                                   |
| ------- | --------------------------- | ------------------------------------------------------------- |
| `GET` | `/api/v1/events`          | List events (filterable by type, source, sentiment, limit, offset) |
| `GET` | `/api/v1/events/{id}`     | Get a specific event by ID                                    |
| `GET` | `/api/v1/events/stats`    | Dashboard statistics (events today, alerts, entity coverage)  |
| `GET` | `/api/v1/search?q=`       | Semantic search with LLM reranking across all events          |
| `GET` | `/api/v1/trends?range=7d` | Trend data (event volume, sentiment, top entities)            |

### Alerts

| Method    | Endpoint                        | Description                |
| --------- | ------------------------------- | -------------------------- |
| `GET`   | `/api/v1/alerts`              | List active alerts         |
| `POST`  | `/api/v1/alerts/rules`        | Create an alert rule       |
| `PATCH` | `/api/v1/alerts/{id}/dismiss` | Dismiss an alert           |

### Entities

| Method   | Endpoint                            | Description                                      |
| -------- | ----------------------------------- | ------------------------------------------------ |
| `GET`  | `/api/v1/entities`                | List tracked entities (filterable by type)        |
| `POST` | `/api/v1/entities`                | Add a new entity to track                         |
| `GET`  | `/api/v1/entities/{id}`           | Get a specific entity                             |
| `GET`  | `/api/v1/entities/{id}/analysis`  | Deep-dive entity analysis (sentiment, timeline, co-entities, events) |

### Marketing Briefs (Agentic)

| Method   | Endpoint                    | Description                                  |
| -------- | --------------------------- | -------------------------------------------- |
| `GET`  | `/api/v1/briefs`          | List all generated strategic briefs          |
| `GET`  | `/api/v1/briefs/{id}`     | Get a specific brief (full SWOT/Porter's/GTM) |
| `POST` | `/api/v1/briefs/generate` | Manually generate a brief from events        |
| `POST` | `/api/v1/briefs/scan`     | Manually trigger an agentic scan             |
| `GET`  | `/api/v1/clusters`        | List detected signal clusters                |

### Sources & System

| Method   | Endpoint                   | Description                                    |
| -------- | -------------------------- | ---------------------------------------------- |
| `GET`  | `/api/v1/sources/status` | Data source connection status                  |
| `GET`  | `/`                      | Health check                                   |
| `GET`  | `/health`                | System health with event count + WS connections |
| `GET`  | `/api/v1/diagnostics`    | API key status, source poll times, scheduler jobs |
| `POST` | `/api/v1/poll-now`       | Trigger all source polls immediately (parallel) |
| `WS`   | `/ws/feed`               | WebSocket live event feed                      |

---

## 🖥 Frontend Pages

| Page                     | Route              | Description                                                                                       |
| ------------------------ | ------------------ | ------------------------------------------------------------------------------------------------- |
| **Dashboard**      | `/`              | KPI cards, trend area chart (24h/7d/30d), sentiment analysis, category breakdown, top entities, live intelligence feed |
| **Briefs**         | `/briefs`        | Strategic brief cards with cluster filter, agentic scan trigger, manual brief generation          |
| **Brief Detail**   | `/briefs/[id]`   | Full strategic brief — SWOT matrix, Porter's Five Forces, phased GTM timelines, action priorities, risk assessment |
| **Search**         | `/search`        | Semantic search with instant results and event cards                                              |
| **Alerts**         | `/alerts`        | Alert list with dismiss, rule creation (keyword + event type + severity filter)                   |
| **Entities**       | `/entities`      | Tracked companies and drugs with sentiment and mention counts, add new entities                   |
| **Entity Analysis** | `/entities/[id]` | Deep-dive entity analytics — sentiment breakdown, event type distribution, timeline chart, co-occurring entities, recent events |
| **Event Detail**   | `/events/[id]`   | Full event detail — raw API data viewer, source links, entity tags, metadata                      |

---

## 🚀 Getting Started

### Prerequisites

- **Python 3.11+**
- **Node.js 18+**
- **Groq API Key** — Free at [console.groq.com](https://console.groq.com)
- **NewsAPI Key** — Free at [newsapi.org](https://newsapi.org)
- **Supabase Project** *(optional)* — Free at [supabase.com](https://supabase.com) — the app works without it using in-memory storage

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/synapse.git
cd synapse
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate (macOS/Linux)
source venv/bin/activate

# Activate (Windows)
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env and add your API keys (see Configuration section)
```

### 3. Supabase Setup (Optional)

If using Supabase for persistent storage:

1. Create a project at [supabase.com](https://supabase.com)
2. Run the schema in the SQL Editor:
   ```sql
   -- Copy and run the contents of backend/supabase_schema.sql
   ```
3. Add `SUPABASE_URL` and `SUPABASE_KEY` to your `.env`

> Without Supabase, the app runs with in-memory storage — all data resets on restart.

### 4. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install
```

### 5. Start the Application

**Terminal 1 — Backend:**

```bash
cd backend
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

**Terminal 2 — Frontend:**

```bash
cd frontend
npm run dev
```

### 6. Open in Browser

- **Frontend:** [http://localhost:3000](http://localhost:3000)
- **Backend API:** [http://localhost:8000](http://localhost:8000)
- **API Docs:** [http://localhost:8000/docs](http://localhost:8000/docs) (Swagger UI)
- **Diagnostics:** [http://localhost:8000/api/v1/diagnostics](http://localhost:8000/api/v1/diagnostics)

The backend will immediately start polling all data sources and the agentic scan will begin generating briefs within 20 minutes.

---

## ⚙️ Configuration

All configuration is done via environment variables in `backend/.env`:

| Variable                          | Default     | Description                                        |
| --------------------------------- | ----------- | -------------------------------------------------- |
| `GROQ_API_KEY`                  | —          | Groq Cloud API key (required for LLM briefs)       |
| `NEWS_API_KEY`                  | —          | NewsAPI.org key (required for news monitoring)     |
| `SUPABASE_URL`                  | —          | Supabase project URL (optional — enables persistence) |
| `SUPABASE_KEY`                  | —          | Supabase service key (optional — enables persistence) |
| `HOST`                          | `0.0.0.0` | Server bind address                                |
| `PORT`                          | `8000`    | Server port                                        |
| `DEBUG`                         | `true`    | Debug mode                                         |
| `FDA_POLL_INTERVAL`             | `300`     | FDA polling interval (seconds)                     |
| `NEWS_POLL_INTERVAL`            | `300`     | News polling interval (seconds)                    |
| `CLINICAL_TRIALS_POLL_INTERVAL` | `600`     | Clinical trials polling interval (seconds)         |

The agentic scan interval is hardcoded at **1200 seconds (20 minutes)** in `scheduler.py`.

Frontend environment variables (optional, in `frontend/.env.local`):

| Variable                  | Default                          | Description          |
| ------------------------- | -------------------------------- | -------------------- |
| `NEXT_PUBLIC_API_URL`   | `http://localhost:8000`        | Backend API base URL |
| `NEXT_PUBLIC_WS_URL`    | `ws://localhost:8000/ws/feed`  | WebSocket feed URL   |

---

## 🎨 Design

Synapse uses a **Bloomberg Terminal-inspired** dark-mode design language:

- **Background:** `slate-950` (#020617)
- **Primary Accent:** `cyan-500` (#06b6d4)
- **Cards:** Glassmorphism with `backdrop-blur` and subtle borders
- **Typography:** Geist font family (sans + mono) via Next.js Font
- **Animations:** Framer Motion for smooth card entrances and transitions
- **Responsive:** Collapsible sidebar for small screens

---

## 🏆 What Makes Synapse Unique

1. **Truly Agentic** — Not just a dashboard. The system autonomously detects patterns and generates briefs without human prompting
2. **Signal Clustering** — Individual events are meaningless; clustered signals become actionable intelligence
3. **Strategic Framework Briefs** — Full SWOT + Porter's Five Forces + phased GTM analysis, written from a neutral market analyst perspective for universal applicability
4. **Supabase Persistence** — Durable state across restarts with seamless in-memory fallback
5. **Label Monitoring** — Dedicated SPL API integration for the specific use case of tracking drug labeling changes
6. **Real-Time** — WebSocket live feed ensures marketers see signals as they happen, not hours later
7. **Deep Entity Analytics** — Entity drill-down with sentiment trends, event timelines, co-entity networks, and source distribution
8. **Production-Ready Architecture** — Clean separation of ingestion, intelligence, persistence, API, and presentation layers

---

## 👥 Team

**Team Synapse** — Plaksha MediThon 2025, Track 3

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<p align="center">
  <strong>⚡ SYNAPSE — Always on. Always ahead.</strong>
</p>
