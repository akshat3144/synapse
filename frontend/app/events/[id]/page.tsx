"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { getEvent } from "@/lib/api";
import type { Event } from "@/lib/types";
import { EventTypeBadge } from "@/components/shared/event-type-badge";
import { SentimentBadge } from "@/components/shared/sentiment-badge";
import { SourceBadge } from "@/components/shared/source-badge";
import { formatRelativeTime } from "@/lib/utils";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ExternalLink,
  Clock,
  Tag,
  BarChart3,
  Database,
  Globe,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  Pill,
  Building2,
  MapPin,
  FileText,
} from "lucide-react";

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rawExpanded, setRawExpanded] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getEvent(id)
      .then((ev) => setEvent(ev))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-muted">
          <div className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          Loading event…
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-red-400 text-sm">{error || "Event not found"}</p>
        <button
          onClick={() => router.back()}
          className="text-sm text-accent hover:underline flex items-center gap-1"
        >
          <ArrowLeft className="w-4 h-4" /> Go back
        </button>
      </div>
    );
  }

  const isFdaSource = event.source === "fda";

  // For FDA events, the url is the JSON API link directly
  // For non-FDA events, determine if it's a valid external URL
  const isExternalUrl =
    !isFdaSource &&
    event.url &&
    (event.url.startsWith("http://") || event.url.startsWith("https://"));

  // FDA JSON link: prefer _api_url from raw_data, then event.url if it's an API link
  const rawApiUrl = isFdaSource
    ? ((event.raw_data as Record<string, unknown> | null)?._api_url as
        | string
        | undefined)
    : undefined;
  const fdaJsonUrl = isFdaSource
    ? rawApiUrl ||
      (event.url?.includes("api.fda.gov") ? event.url : undefined) ||
      undefined
    : undefined;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="max-w-4xl mx-auto space-y-6"
    >
      {/* Back button */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1.5 text-sm text-muted hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      {/* Main card */}
      <div className="glass-card p-4 sm:p-6 space-y-5">
        {/* Badges row */}
        <div className="flex items-center gap-2 flex-wrap">
          <EventTypeBadge type={event.event_type} />
          <SentimentBadge sentiment={event.sentiment} />
          <SourceBadge source={event.source} />
        </div>

        {/* Title */}
        <h1 className="text-xl font-semibold text-foreground leading-tight">
          {event.title}
        </h1>

        {/* Meta row */}
        <div className="flex items-center gap-2 sm:gap-4 text-xs text-muted flex-wrap">
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {formatRelativeTime(event.created_at)}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {new Date(event.created_at).toLocaleString()}
          </span>
          <span className="flex items-center gap-1 font-mono">
            <BarChart3 className="w-3.5 h-3.5" />
            Relevance {(event.relevance_score * 100).toFixed(0)}%
          </span>
        </div>

        {/* Summary */}
        <div>
          <h2 className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">
            Summary
          </h2>
          <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-line">
            {event.summary}
          </p>
        </div>

        {/* Entities */}
        {event.entities.length > 0 && (
          <div>
            <h2 className="text-xs font-semibold text-muted uppercase tracking-wider mb-2 flex items-center gap-1">
              <Tag className="w-3.5 h-3.5" />
              Entities
            </h2>
            <div className="flex items-center gap-2 flex-wrap">
              {event.entities.map((e, idx) => (
                <span
                  key={`${e.name}-${idx}`}
                  className="text-xs px-2.5 py-1 rounded-lg bg-accent/10 text-accent font-medium border border-accent/20"
                >
                  {e.name}
                  <span className="ml-1 text-muted text-[10px]">
                    ({e.type})
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Source link */}
        {(event.url || isFdaSource) && (
          <div>
            <h2 className="text-xs font-semibold text-muted uppercase tracking-wider mb-2 flex items-center gap-1">
              <Globe className="w-3.5 h-3.5" />
              Source
            </h2>
            {isExternalUrl ? (
              <a
                href={event.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-accent hover:underline break-all"
              >
                {event.url}
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            ) : isFdaSource && fdaJsonUrl ? (
              <a
                href={fdaJsonUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-blue-400 hover:underline break-all"
              >
                <Database className="w-3.5 h-3.5 shrink-0" />
                FDA JSON Data
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            ) : isFdaSource ? (
              <span className="text-sm text-muted">
                Data sourced from the U.S. Food &amp; Drug Administration (FDA)
              </span>
            ) : null}
          </div>
        )}
      </div>

      {/* FDA Detail Card — rich extracted info from raw_data for FDA events */}
      {isFdaSource && event.raw_data && (
        <FdaDetailCard
          eventType={event.event_type}
          rawData={event.raw_data as Record<string, unknown>}
        />
      )}

      {/* Raw data card — only for non-FDA sources */}
      {!isFdaSource &&
        event.raw_data &&
        Object.keys(event.raw_data).length > 0 && (
          <div className="glass-card overflow-hidden">
            <button
              onClick={() => setRawExpanded(!rawExpanded)}
              className="w-full flex items-center justify-between p-4 hover:bg-surface-hover transition-colors"
            >
              <h2 className="text-xs font-semibold text-muted uppercase tracking-wider flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5" />
                Raw Data
              </h2>
              {rawExpanded ? (
                <ChevronDown className="w-4 h-4 text-muted" />
              ) : (
                <ChevronRight className="w-4 h-4 text-muted" />
              )}
            </button>
            {rawExpanded && (
              <div className="p-4 pt-0 border-t border-border">
                <RawDataViewer data={event.raw_data} />
              </div>
            )}
          </div>
        )}

      {/* Event ID footer */}
      <p className="text-[10px] text-muted/50 font-mono text-center">
        Event ID: {event.id}
      </p>
    </motion.div>
  );
}

/* ── FDA Detail Card ────────────────────────────────────── */

import type { EventType } from "@/lib/types";

function FdaDetailCard({
  eventType,
  rawData,
}: {
  eventType: EventType;
  rawData: Record<string, unknown>;
}) {
  if (eventType === "recall") {
    return <FdaRecallDetail data={rawData} />;
  }
  if (eventType === "news" || eventType === "clinical_trial") {
    // Adverse events are stored as event_type "news" from FDA source
    const patient = rawData.patient as Record<string, unknown> | undefined;
    if (patient?.drug || patient?.reaction) {
      return <FdaAdverseEventDetail data={rawData} />;
    }
  }
  if (eventType === "label_change") {
    return <FdaLabelDetail data={rawData} />;
  }
  return null;
}

function DetailRow({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
}) {
  if (!value) return null;
  return (
    <div className="flex flex-col sm:flex-row gap-1 sm:gap-3 py-1.5">
      <div className="flex items-start gap-1.5 text-muted shrink-0 sm:w-36">
        {icon}
        <span className="text-xs font-medium uppercase tracking-wide">
          {label}
        </span>
      </div>
      <span className="text-sm text-foreground/90 leading-relaxed break-words">
        {value}
      </span>
    </div>
  );
}

function FdaRecallDetail({ data }: { data: Record<string, unknown> }) {
  const product = (data.product_description as string) || "";
  const reason = (data.reason_for_recall as string) || "";
  const classification = (data.classification as string) || "";
  const status = (data.status as string) || "";
  const firm = (data.recalling_firm as string) || "";
  const recallNumber = (data.recall_number as string) || "";
  const voluntary = (data.voluntary_mandated as string) || "";
  const distribution = (data.distribution_pattern as string) || "";
  const codeInfo = (data.code_info as string) || "";
  const city = (data.city as string) || "";
  const state = (data.state as string) || "";
  const initDate = (data.recall_initiation_date as string) || "";
  const notification = (data.initial_firm_notification as string) || "";

  const formattedDate =
    initDate.length === 8
      ? `${initDate.slice(0, 4)}-${initDate.slice(4, 6)}-${initDate.slice(6)}`
      : initDate;

  return (
    <div className="glass-card p-5 space-y-1">
      <h2 className="text-xs font-semibold text-muted uppercase tracking-wider mb-3 flex items-center gap-1.5">
        <AlertTriangle className="w-3.5 h-3.5" />
        FDA Recall Details
      </h2>
      <div className="divide-y divide-border/30">
        <DetailRow
          label="Recall #"
          value={recallNumber}
          icon={<FileText className="w-3.5 h-3.5" />}
        />
        <DetailRow
          label="Classification"
          value={classification}
          icon={<AlertTriangle className="w-3.5 h-3.5" />}
        />
        <DetailRow label="Status" value={status} />
        <DetailRow
          label="Product"
          value={product}
          icon={<Pill className="w-3.5 h-3.5" />}
        />
        <DetailRow label="Reason" value={reason} />
        <DetailRow
          label="Recalling Firm"
          value={firm}
          icon={<Building2 className="w-3.5 h-3.5" />}
        />
        <DetailRow
          label="Location"
          value={[city, state].filter(Boolean).join(", ")}
          icon={<MapPin className="w-3.5 h-3.5" />}
        />
        <DetailRow
          label="Initiation Date"
          value={formattedDate}
          icon={<Clock className="w-3.5 h-3.5" />}
        />
        <DetailRow label="Type" value={voluntary} />
        <DetailRow label="Distribution" value={distribution} />
        <DetailRow label="Lot / Code Info" value={codeInfo} />
        <DetailRow label="Notification" value={notification} />
      </div>
    </div>
  );
}

function FdaAdverseEventDetail({ data }: { data: Record<string, unknown> }) {
  const patient = (data.patient as Record<string, unknown>) || {};
  const drugs = (patient.drug as Array<Record<string, unknown>>) || [];
  const reactions = (patient.reaction as Array<Record<string, unknown>>) || [];
  const serious = data.serious;
  const safetyReportId = (data.safetyreportid as string) || "";
  const receiveDate = (data.receivedate as string) || "";
  const senderOrg =
    ((data.sender as Record<string, unknown>)?.senderorganization as string) ||
    "";
  const narrative =
    ((patient.summary as Record<string, unknown>)
      ?.narrativeincludeclinical as string) || "";
  const age = (patient.patientonsetage as string) || "";
  const sexCode = String(patient.patientsex || "");
  const sex = sexCode === "1" ? "Male" : sexCode === "2" ? "Female" : "";

  const outcomeMap: Record<string, string> = {
    "1": "Recovered",
    "2": "Recovering",
    "3": "Not recovered",
    "4": "Resolved with sequelae",
    "5": "Fatal",
    "6": "Unknown",
  };

  const formattedDate =
    receiveDate.length === 8
      ? `${receiveDate.slice(0, 4)}-${receiveDate.slice(4, 6)}-${receiveDate.slice(6)}`
      : receiveDate;

  return (
    <div className="glass-card p-5 space-y-4">
      <h2 className="text-xs font-semibold text-muted uppercase tracking-wider flex items-center gap-1.5">
        <AlertTriangle className="w-3.5 h-3.5" />
        FDA Adverse Event Details
      </h2>

      <div className="divide-y divide-border/30">
        <DetailRow
          label="Report ID"
          value={safetyReportId}
          icon={<FileText className="w-3.5 h-3.5" />}
        />
        <DetailRow
          label="Serious"
          value={serious ? "Yes" : "No"}
          icon={<AlertTriangle className="w-3.5 h-3.5" />}
        />
        <DetailRow
          label="Received"
          value={formattedDate}
          icon={<Clock className="w-3.5 h-3.5" />}
        />
        <DetailRow
          label="Patient"
          value={[sex, age ? `Age ${age}` : ""].filter(Boolean).join(", ")}
        />
        <DetailRow
          label="Reported By"
          value={senderOrg}
          icon={<Building2 className="w-3.5 h-3.5" />}
        />
      </div>

      {/* Drugs */}
      {drugs.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-muted uppercase tracking-wider mb-2 flex items-center gap-1">
            <Pill className="w-3.5 h-3.5" />
            Drugs Involved
          </h3>
          <div className="space-y-2">
            {drugs.slice(0, 5).map((drug, idx) => {
              const openfda = (drug.openfda as Record<string, unknown>) || {};
              const brand = ((openfda.brand_name as string[]) || [])[0] || "";
              const generic =
                ((openfda.generic_name as string[]) || [])[0] || "";
              const route = ((openfda.route as string[]) || [])[0] || "";
              const pharmClass =
                ((openfda.pharm_class_epc as string[]) || [])[0] || "";
              const mfr =
                ((openfda.manufacturer_name as string[]) || [])[0] || "";
              const indication = (drug.drugindication as string) || "";
              const name = (drug.medicinalproduct as string) || "Unknown";

              return (
                <div
                  key={idx}
                  className="text-sm bg-surface/50 rounded-lg p-3 border border-border/30"
                >
                  <p className="font-medium text-accent">{name}</p>
                  {brand && generic && (
                    <p className="text-xs text-muted mt-0.5">
                      {brand} ({generic})
                    </p>
                  )}
                  <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-1 text-xs text-foreground/70">
                    {route && <span>Route: {route}</span>}
                    {pharmClass && <span>Class: {pharmClass}</span>}
                    {mfr && <span>Mfr: {mfr}</span>}
                    {indication && <span>Indication: {indication}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Reactions */}
      {reactions.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">
            Reactions
          </h3>
          <div className="flex flex-wrap gap-2">
            {reactions.slice(0, 10).map((r, idx) => {
              const name = (r.reactionmeddrapt as string) || "";
              const outcome = outcomeMap[String(r.reactionoutcome || "")] || "";
              return (
                <span
                  key={idx}
                  className="text-xs px-2.5 py-1 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20"
                >
                  {name}
                  {outcome && (
                    <span className="ml-1 text-muted text-[10px]">
                      ({outcome})
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Clinical narrative */}
      {narrative && (
        <div>
          <h3 className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">
            Clinical Narrative
          </h3>
          <p className="text-sm text-foreground/80 leading-relaxed bg-surface/50 p-3 rounded-lg border border-border/30">
            {narrative}
          </p>
        </div>
      )}
    </div>
  );
}

function FdaLabelDetail({ data }: { data: Record<string, unknown> }) {
  const brand = (data.brand_name as string) || "";
  const generic = (data.generic_name as string) || "";
  const manufacturer = (data.manufacturer as string) || "";
  const sections = (data.sections_changed as string[]) || [];
  const hasBoxedWarning = data.has_boxed_warning as boolean;

  return (
    <div className="glass-card p-5 space-y-1">
      <h2 className="text-xs font-semibold text-muted uppercase tracking-wider mb-3 flex items-center gap-1.5">
        <FileText className="w-3.5 h-3.5" />
        FDA Label Change Details
      </h2>
      <div className="divide-y divide-border/30">
        <DetailRow
          label="Brand Name"
          value={brand}
          icon={<Pill className="w-3.5 h-3.5" />}
        />
        <DetailRow label="Generic Name" value={generic} />
        <DetailRow
          label="Manufacturer"
          value={manufacturer}
          icon={<Building2 className="w-3.5 h-3.5" />}
        />
        <DetailRow
          label="Sections Changed"
          value={sections.join(", ")}
          icon={<FileText className="w-3.5 h-3.5" />}
        />
        <DetailRow
          label="Boxed Warning"
          value={hasBoxedWarning ? "⚠ Yes" : "No"}
          icon={<AlertTriangle className="w-3.5 h-3.5" />}
        />
      </div>
    </div>
  );
}

/* ── Recursive JSON viewer ─────────────────────────────── */

function RawDataViewer({ data }: { data: Record<string, unknown> }) {
  return (
    <div className="space-y-1 text-xs font-mono">
      {Object.entries(data).map(([key, value]) => (
        <DataRow key={key} label={key} value={value} depth={0} />
      ))}
    </div>
  );
}

function DataRow({
  label,
  value,
  depth,
}: {
  label: string;
  value: unknown;
  depth: number;
}) {
  const [expanded, setExpanded] = useState(depth < 1);

  if (value === null || value === undefined) {
    return (
      <div className="flex gap-2" style={{ paddingLeft: depth * 16 }}>
        <span className="text-accent/80 shrink-0">{label}:</span>
        <span className="text-muted italic">null</span>
      </div>
    );
  }

  if (typeof value === "object" && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    const entries = Object.entries(obj);
    return (
      <div style={{ paddingLeft: depth * 16 }}>
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 text-accent/80 hover:text-accent transition-colors"
        >
          {expanded ? (
            <ChevronDown className="w-3 h-3" />
          ) : (
            <ChevronRight className="w-3 h-3" />
          )}
          {label}
          <span className="text-muted/60 ml-1">{`{${entries.length}}`}</span>
        </button>
        {expanded && (
          <div className="ml-2 border-l border-border/40 pl-2 mt-0.5 space-y-0.5">
            {entries.map(([k, v]) => (
              <DataRow key={k} label={k} value={v} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (Array.isArray(value)) {
    return (
      <div style={{ paddingLeft: depth * 16 }}>
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 text-accent/80 hover:text-accent transition-colors"
        >
          {expanded ? (
            <ChevronDown className="w-3 h-3" />
          ) : (
            <ChevronRight className="w-3 h-3" />
          )}
          {label}
          <span className="text-muted/60 ml-1">[{value.length}]</span>
        </button>
        {expanded && (
          <div className="ml-2 border-l border-border/40 pl-2 mt-0.5 space-y-0.5">
            {value.map((item, idx) => (
              <DataRow
                key={idx}
                label={String(idx)}
                value={item}
                depth={depth + 1}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // Primitive: string / number / boolean
  const display = String(value);
  const isUrl =
    typeof value === "string" &&
    (value.startsWith("http://") || value.startsWith("https://"));

  return (
    <div
      className="flex gap-2 leading-relaxed"
      style={{ paddingLeft: depth * 16 }}
    >
      <span className="text-accent/80 shrink-0">{label}:</span>
      {isUrl ? (
        <a
          href={value as string}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-400 hover:underline break-all"
        >
          {display}
        </a>
      ) : (
        <span className="text-foreground/70 break-all">{display}</span>
      )}
    </div>
  );
}
