export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
export const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000/ws/feed";

export const EVENT_TYPE_CONFIG: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  approval: {
    label: "Approval",
    color: "text-emerald-400",
    bg: "bg-emerald-500/20",
  },
  recall: { label: "Recall", color: "text-red-400", bg: "bg-red-500/20" },
  launch: { label: "Launch", color: "text-blue-400", bg: "bg-blue-500/20" },
  partnership: {
    label: "Partnership",
    color: "text-purple-400",
    bg: "bg-purple-500/20",
  },
  lawsuit: {
    label: "Lawsuit",
    color: "text-orange-400",
    bg: "bg-orange-500/20",
  },
  clinical_trial: {
    label: "Clinical Trial",
    color: "text-cyan-400",
    bg: "bg-cyan-500/20",
  },
  label_change: {
    label: "Label Change",
    color: "text-amber-400",
    bg: "bg-amber-500/20",
  },
  news: { label: "News", color: "text-slate-400", bg: "bg-slate-500/20" },
};

export const SENTIMENT_CONFIG: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  positive: {
    label: "Positive",
    color: "text-emerald-400",
    bg: "bg-emerald-500/20",
  },
  negative: { label: "Negative", color: "text-red-400", bg: "bg-red-500/20" },
  neutral: { label: "Neutral", color: "text-slate-400", bg: "bg-slate-500/20" },
};

export const SOURCE_CONFIG: Record<string, { label: string; color: string }> = {
  fda: { label: "FDA", color: "text-blue-400" },
  news: { label: "News", color: "text-amber-400" },
  clinical_trials: { label: "ClinicalTrials.gov", color: "text-teal-400" },
  sec: { label: "SEC", color: "text-violet-400" },
  press_release: { label: "Press Release", color: "text-pink-400" },
};
