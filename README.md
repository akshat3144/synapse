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
- [API Reference](#-api-reference)
- [Frontend Pages](#-frontend-pages)
- [Getting Started](#-getting-started)
- [Configuration](#%EF%B8%8F-configuration)
- [Screenshots](#-screenshots)
- [Team](#-team)

---

## 🧠 Overview

**Synapse** is an AI-powered, always-on market intelligence agent built for pharmaceutical brand teams. It continuously monitors regulatory updates, news, clinical trials, and drug label changes across the pharma landscape — then autonomously clusters related signals and generates LLM-powered marketing briefs that brand managers can immediately act upon.

Unlike traditional dashboards that just display data, Synapse is **agentic** — it thinks, detects patterns, and proactively generates strategic recommendations without human prompting.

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

- **Listens always** — Polls 3 live data sources every 5–10 minutes
- **Clusters signals** — Groups related events by entity overlap and assigns severity
- **Generates briefs** — Uses Groq LLM (Llama 3.3 70B) to produce structured marketing briefs
- **Acts autonomously** — The agentic scan runs every 10 minutes without human trigger

---

## 🏗 Solution Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        SYNAPSE ARCHITECTURE                         │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌───────────────────── DATA SOURCES ──────────────────────┐        │
│  │  openFDA (Recalls + Adverse Events + Drug Labels/SPL)   │        │
│  │  NewsAPI (Real-time pharma news)                        │        │
│  │  ClinicalTrials.gov (Trial updates)                     │        │
│  └──────────────────────┬──────────────────────────────────┘        │
│                         │ Poll every 5-10 min                       │
│  ┌──────────────────────▼──────────────────────────────────┐        │
│  │              INGESTION LAYER (Services)                 │        │
│  │  fda_monitor.py │ news_crawler.py │ clinical_trials.py  │        │
│  │  label_monitor.py │ summarizer.py                       │        │
│  └──────────────────────┬──────────────────────────────────┘        │
│                         │ Normalized Events                         │
│  ┌──────────────────────▼──────────────────────────────────┐        │
│  │             INTELLIGENCE LAYER (Agentic Core)           │        │
│  │                                                         │        │
│  │  ┌─────────────┐  ┌──────────────┐  ┌────────────────┐  │        │
│  │  │  Signal     │  │   Brief      │  │   Agentic      │  │        │
│  │  │  Clustering │─▶│  Generator  │─▶│ Scan Loop    │  │        │
│  │  │             │  │   (Groq LLM) │  │  (Autonomous)  │  │        │
│  │  └─────────────┘  └──────────────┘  └────────────────┘  │        │
│  └──────────────────────┬──────────────────────────────────┘        │
│                         │                                           │
│  ┌──────────────────────▼──────────────────────────────────┐        │
│  │           API LAYER (FastAPI + WebSocket)               │        │
│  │  /events │ /alerts │ /entities │ /briefs │ /clusters    │        │
│  │  /trends │ /search │ /sources │ /ws/feed                │        │
│  └──────────────────────┬──────────────────────────────────┘        │
│                         │                                           │
│  ┌──────────────────────▼──────────────────────────────────┐        │
│  │           FRONTEND (Next.js 16 + React 19)              │        │
│  │ Dashboard │ Briefs │ Search │ Alerts │ Trends │ Entities│        │
│  └─────────────────────────────────────────────────────────┘        │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## ✨ Key Features

### 🔴 Always-On Monitoring

- **FDA Recall & Adverse Event Tracker** — Polls openFDA every 5 minutes for drug recalls, safety alerts, and adverse event reports
- **Drug Label Monitor** — Watches FDA Structured Product Labeling (SPL) API for label updates (indications, boxed warnings, dosage changes)
- **Pharma News Crawler** — Scans NewsAPI for breaking pharma news with smart event classification (approvals, launches, partnerships, lawsuits)
- **Clinical Trial Tracker** — Monitors ClinicalTrials.gov for new and updated trials across tracked therapeutic areas
- **WebSocket Live Feed** — Real-time push of new events to the frontend as they arrive

### 🤖 Agentic Intelligence

- **Signal Clustering** — Automatically groups related events by entity overlap (when Pfizer has a recall + a news mention + a trial update, they form one cluster)
- **Severity Assignment** — Clusters are scored as Critical / High / Medium / Low based on signal count and event types
- **Autonomous Brief Generation** — Every 10 minutes, the agentic loop scans for un-briefed clusters and generates marketing briefs without human intervention
- **Deduplication** — Smart skip logic prevents re-briefing the same entity cluster within 12 hours

### 📝 Marketing Brief Generator

- **LLM-Powered** — Uses Groq's Llama 3.3 70B Versatile model for high-quality, structured brief generation
- **Six-Section Briefs** — Each brief includes:
  - **Executive Summary** — C-suite overview of what happened and why it matters
  - **Competitive Landscape** — How signals affect market positioning and brand differentiation
  - **Messaging Recommendations** — Specific pivots for sales reps and medical affairs (what to say to physicians)
  - **GTM Implications** — Go-to-market strategy adjustments (targeting, positioning, timing)
  - **Action Items** — 5 concrete next steps for the brand team
  - **Risk Assessment** — Key risks and monitoring points going forward
- **Confidence Scoring** — Each brief includes a 0–100% confidence score
- **Fallback Generation** — If the LLM is unavailable, a rule-based brief is generated from signal analysis

### 📊 Analytics Dashboard

- **KPI Cards** — Events today, active alerts, sources monitored, average response time
- **Event Volume Trends** — Line chart showing event volume over past 7/14/30 days
- **Sentiment Analysis** — Stacked bar chart of positive/negative/neutral sentiment over time
- **Category Breakdown** — Donut chart of event type distribution
- **Top Entities** — Most mentioned companies and drugs with event counts and sentiment
- **Live Intelligence Feed** — Scrollable, real-time feed of all incoming events

### 🔍 Additional Features

- **Full-Text Search** — Search across all events with instant results
- **Smart Alerts** — Rule-based alerting system with keyword matching, event type filters, and severity thresholds
- **Entity Tracking** — Track 20+ pharma companies and drugs with mention counts and sentiment trends
- **Source Monitoring** — Live status of all data source connections

---

## 🛠 Tech Stack

### Backend

| Technology              | Purpose                                         |
| ----------------------- | ----------------------------------------------- |
| **Python 3.12**   | Core backend language                           |
| **FastAPI 0.109** | High-performance async API framework            |
| **Groq SDK**      | LLM inference via Llama 3.3 70B Versatile       |
| **httpx**         | Async HTTP client for API polling               |
| **APScheduler**   | Background job scheduling for always-on polling |
| **Pydantic v2**   | Data validation and serialization               |
| **WebSockets**    | Real-time event broadcasting                    |
| **uvicorn**       | ASGI server                                     |

### Frontend

| Technology                | Purpose                      |
| ------------------------- | ---------------------------- |
| **Next.js 16.1.6**  | React framework (App Router) |
| **React 19.2**      | UI rendering                 |
| **TypeScript 5**    | Type-safe frontend code      |
| **Tailwind CSS v4** | Utility-first styling        |
| **Recharts**        | Data visualization (charts)  |
| **Framer Motion**   | Smooth animations            |
| **Lucide React**    | Icon system                  |
| **date-fns**        | Date formatting              |

### External APIs

| Source                       | API                                   | Data                          |
| ---------------------------- | ------------------------------------- | ----------------------------- |
| **openFDA**            | `api.fda.gov/drug/enforcement`      | Drug recalls, safety alerts   |
| **openFDA**            | `api.fda.gov/drug/event`            | Adverse event reports         |
| **openFDA**            | `api.fda.gov/drug/label`            | Drug labeling (SPL) changes   |
| **NewsAPI**            | `newsapi.org/v2/everything`         | Real-time pharma news         |
| **ClinicalTrials.gov** | `clinicaltrials.gov/api/v2/studies` | Clinical trial updates        |
| **Groq Cloud**         | `api.groq.com`                      | LLM inference (Llama 3.3 70B) |

---

## 📁 Project Structure

```
synapse/
├── backend/
│   ├── main.py                    # FastAPI app entry point + lifespan
│   ├── config.py                  # Pydantic settings (env vars)
│   ├── models.py                  # All data models (Event, Alert, Brief, Cluster...)
│   ├── store.py                   # In-memory data store (events, briefs, entities)
│   ├── scheduler.py               # APScheduler — poll jobs + agentic scan scheduling
│   ├── ws_manager.py              # WebSocket connection manager
│   ├── requirements.txt           # Python dependencies
│   ├── .env.example               # Environment variable template
│   │
│   ├── services/                  # Data ingestion & intelligence services
│   │   ├── fda_monitor.py         # Polls openFDA for recalls & adverse events
│   │   ├── news_crawler.py        # Polls NewsAPI with event classification
│   │   ├── clinical_trials.py     # Polls ClinicalTrials.gov
│   │   ├── label_monitor.py       # Polls openFDA Drug Labeling (SPL) API
│   │   ├── brief_generator.py     # Signal clustering + LLM brief generation + agentic scan
│   │   └── summarizer.py          # Groq-powered event summarization
│   │
│   └── routes/                    # API route handlers
│       ├── events.py              # /events, /events/stats, /search, /trends
│       ├── alerts.py              # /alerts, /alerts/rules
│       ├── entities.py            # /entities
│       ├── sources.py             # /sources/status
│       └── briefs.py              # /briefs, /briefs/generate, /briefs/scan, /clusters
│
├── frontend/
│   ├── app/                       # Next.js App Router pages
│   │   ├── page.tsx               # Root → renders DashboardPage
│   │   ├── layout.tsx             # Root layout (Sidebar + Header + StatusBar)
│   │   ├── globals.css            # Tailwind v4 theme (dark mode, cyan accent)
│   │   ├── dashboard-page.tsx     # Main dashboard with KPIs, charts, feed
│   │   ├── briefs/page.tsx        # Marketing briefs page (agentic output)
│   │   ├── search/page.tsx        # Full-text event search
│   │   ├── alerts/page.tsx        # Alert management + rule creation
│   │   ├── trends/page.tsx        # Trend analytics with configurable range
│   │   ├── entities/page.tsx      # Tracked entity management
│   │   └── settings/page.tsx      # System config + source status
│   │
│   ├── components/
│   │   ├── layout/                # App shell components
│   │   │   ├── sidebar.tsx        # Navigation sidebar (7 items)
│   │   │   ├── header.tsx         # Search bar + connection indicator
│   │   │   └── status-bar.tsx     # Bottom bar with live event count
│   │   │
│   │   ├── dashboard/             # Dashboard-specific widgets
│   │   │   ├── kpi-card.tsx       # Animated KPI stat cards
│   │   │   ├── trend-chart.tsx    # Event volume line chart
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
│       ├── types.ts               # TypeScript types matching backend models
│       ├── api.ts                 # API client functions (fetch wrappers)
│       ├── hooks.ts               # React hooks (useLiveEvents, useBriefs, etc.)
│       ├── constants.ts           # Event type / sentiment / source config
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

### Stage 2: Brief Generation (`generate_brief_from_cluster`)

```
Input:  A SignalCluster + its associated Events
Prompt: Structured system prompt with JSON output format
Model:  Groq Llama 3.3 70B Versatile (temp: 0.4, max_tokens: 1500)
Output: MarketingBrief with 6 sections + metadata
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

And returns a structured brief with executive summary, competitive landscape, messaging recommendations, GTM implications, action items, and risk assessment.

### Stage 3: Agentic Scan Loop (`agentic_scan`)

```
Trigger:  Every 10 minutes (via APScheduler)
Logic:    1. Detect signal clusters
          2. Skip already-briefed entities (12h cooldown)
          3. Generate briefs for top 3 un-briefed clusters
          4. Store briefs in data store
Output:   0-3 new MarketingBriefs per scan
```

This is what makes Synapse truly **agentic** — it doesn't wait for a human to click "generate." It continuously scans, decides what's important, and produces actionable output.

---

## 📖 API Reference

### Events

| Method  | Endpoint                    | Description                                         |
| ------- | --------------------------- | --------------------------------------------------- |
| `GET` | `/api/v1/events`          | List events (filterable by type, source, sentiment) |
| `GET` | `/api/v1/events/{id}`     | Get a specific event                                |
| `GET` | `/api/v1/events/stats`    | Dashboard statistics (events today, alerts, trends) |
| `GET` | `/api/v1/search?q=`       | Full-text search across all events                  |
| `GET` | `/api/v1/trends?range=7d` | Trend data (event volume, sentiment, top entities)  |

### Alerts

| Method    | Endpoint                        | Description          |
| --------- | ------------------------------- | -------------------- |
| `GET`   | `/api/v1/alerts`              | List active alerts   |
| `POST`  | `/api/v1/alerts/rules`        | Create an alert rule |
| `PATCH` | `/api/v1/alerts/{id}/dismiss` | Dismiss an alert     |

### Entities

| Method   | Endpoint             | Description               |
| -------- | -------------------- | ------------------------- |
| `GET`  | `/api/v1/entities` | List tracked entities     |
| `POST` | `/api/v1/entities` | Add a new entity to track |

### Marketing Briefs (Agentic)

| Method   | Endpoint                    | Description                           |
| -------- | --------------------------- | ------------------------------------- |
| `GET`  | `/api/v1/briefs`          | List all generated marketing briefs   |
| `GET`  | `/api/v1/briefs/{id}`     | Get a specific brief                  |
| `POST` | `/api/v1/briefs/generate` | Manually generate a brief from events |
| `POST` | `/api/v1/briefs/scan`     | Manually trigger an agentic scan      |
| `GET`  | `/api/v1/clusters`        | List detected signal clusters         |

### Sources & System

| Method  | Endpoint                   | Description                    |
| ------- | -------------------------- | ------------------------------ |
| `GET` | `/api/v1/sources/status` | Data source connection status  |
| `GET` | `/`                      | Health check                   |
| `GET` | `/health`                | System health with event count |
| `WS`  | `/ws/feed`               | WebSocket live event feed      |

---

## 🖥 Frontend Pages

| Page                | Route         | Description                                                                                       |
| ------------------- | ------------- | ------------------------------------------------------------------------------------------------- |
| **Dashboard** | `/`         | KPI cards, trend chart, sentiment analysis, category breakdown, top entities, live feed           |
| **Briefs**    | `/briefs`   | AI-generated marketing briefs with expandable cards, agentic scan trigger, signal clusters banner |
| **Search**    | `/search`   | Full-text event search with instant results                                                       |
| **Alerts**    | `/alerts`   | Alert list with dismiss, rule creation (keyword + event type + severity filter)                   |
| **Trends**    | `/trends`   | Configurable trend analytics (7d/14d/30d), event volume, sentiment, top entities                  |
| **Entities**  | `/entities` | Tracked companies and drugs with sentiment and mention counts, add new entities                   |
| **Settings**  | `/settings` | System info, data source status, API endpoint reference                                           |

---

## 🚀 Getting Started

### Prerequisites

- **Python 3.11+**
- **Node.js 18+**
- **Groq API Key** — Free at [console.groq.com](https://console.groq.com)
- **NewsAPI Key** — Free at [newsapi.org](https://newsapi.org)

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

# Activate (Windows)
venv\Scripts\activate

# Activate (macOS/Linux)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env and add your GROQ_API_KEY and NEWS_API_KEY
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install
```

### 4. Start the Application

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

### 5. Open in Browser

- **Frontend:** [http://localhost:3000](http://localhost:3000)
- **Backend API:** [http://localhost:8000](http://localhost:8000)
- **API Docs:** [http://localhost:8000/docs](http://localhost:8000/docs) (Swagger UI)

The backend will immediately start polling all data sources and the agentic scan will begin generating briefs within 10 minutes.

---

## ⚙️ Configuration

All configuration is done via environment variables in `backend/.env`:

| Variable                          | Default     | Description                                    |
| --------------------------------- | ----------- | ---------------------------------------------- |
| `GROQ_API_KEY`                  | —          | Groq Cloud API key (required for LLM briefs)   |
| `NEWS_API_KEY`                  | —          | NewsAPI.org key (required for news monitoring) |
| `HOST`                          | `0.0.0.0` | Server bind address                            |
| `PORT`                          | `8000`    | Server port                                    |
| `DEBUG`                         | `true`    | Debug mode                                     |
| `FDA_POLL_INTERVAL`             | `300`     | FDA polling interval (seconds)                 |
| `NEWS_POLL_INTERVAL`            | `300`     | News polling interval (seconds)                |
| `CLINICAL_TRIALS_POLL_INTERVAL` | `600`     | Clinical trials polling interval (seconds)     |

The agentic scan interval is hardcoded at **600 seconds (10 minutes)** in `scheduler.py`.

---

## 🎨 Design

Synapse uses a **Bloomberg Terminal-inspired** dark-mode design language:

- **Background:** `slate-950` (#020617)
- **Primary Accent:** `cyan-500` (#06b6d4)
- **Cards:** Glassmorphism with `backdrop-blur` and subtle borders
- **Typography:** System font stack with monospace accents for data
- **Animations:** Framer Motion for smooth card entrances and transitions
- **Responsive:** Collapsible sidebar for small screens

---

## 🏆 What Makes Synapse Unique

1. **Truly Agentic** — Not just a dashboard. The system autonomously detects patterns and generates briefs without human prompting
2. **Signal Clustering** — Individual events are meaningless; clustered signals become actionable intelligence
3. **Pharma-Specific Briefs** — LLM briefs are specifically prompted for physician messaging, GTM strategy, and competitive positioning
4. **Label Monitoring** — Dedicated SPL API integration for the specific use case of tracking drug labeling changes
5. **Real-Time** — WebSocket live feed ensures marketers see signals as they happen, not hours later
6. **Production-Ready Architecture** — Clean separation of ingestion, intelligence, API, and presentation layers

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
