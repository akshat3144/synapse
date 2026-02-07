"use client";
import { useEntities } from "@/lib/hooks";
import { useState } from "react";
import { LoadingSkeleton } from "@/components/shared/loading";
import { EmptyState } from "@/components/shared/empty-state";
import { Building2, Pill, User, Stethoscope } from "lucide-react";
import { cn, formatRelativeTime } from "@/lib/utils";
import { motion } from "framer-motion";
import * as api from "@/lib/api";

const ENTITY_TYPES = [
  { value: undefined, label: "All", icon: Building2 },
  { value: "company", label: "Companies", icon: Building2 },
  { value: "drug", label: "Drugs", icon: Pill },
  { value: "person", label: "People", icon: User },
  { value: "indication", label: "Indications", icon: Stethoscope },
];

export default function EntitiesPage() {
  const [typeFilter, setTypeFilter] = useState<string | undefined>(undefined);
  const { data: entities, loading, refetch } = useEntities(typeFilter);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState("company");

  const handleAdd = async () => {
    if (!newName.trim()) return;
    await api.addEntity({ name: newName.trim(), entity_type: newType });
    setNewName("");
    setShowAdd(false);
    refetch();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            Tracked Entities
          </h1>
          <p className="text-xs text-muted mt-0.5">
            Companies, drugs, and people being monitored
          </p>
        </div>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="px-3 py-1.5 text-xs font-medium rounded-lg bg-accent/20 text-accent hover:bg-accent/30 transition-colors"
        >
          + Add Entity
        </button>
      </div>

      {/* Add form */}
      {showAdd && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="glass-card p-4 flex items-end gap-3"
        >
          <div className="flex-1">
            <label className="text-xs text-muted mb-1 block">Name</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Moderna"
              className="w-full px-3 py-2 rounded-lg bg-surface border border-border text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-accent/50"
            />
          </div>
          <div>
            <label className="text-xs text-muted mb-1 block">Type</label>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
              className="px-3 py-2 rounded-lg bg-surface border border-border text-sm text-foreground focus:outline-none focus:border-accent/50"
            >
              <option value="company">Company</option>
              <option value="drug">Drug</option>
              <option value="person">Person</option>
              <option value="indication">Indication</option>
            </select>
          </div>
          <button
            onClick={handleAdd}
            className="px-4 py-2 rounded-lg bg-accent text-background text-sm font-medium hover:bg-accent-dim transition-colors"
          >
            Add
          </button>
        </motion.div>
      )}

      {/* Type filter */}
      <div className="flex items-center gap-1 bg-card rounded-lg p-1 border border-border w-fit">
        {ENTITY_TYPES.map((et) => (
          <button
            key={et.label}
            onClick={() => setTypeFilter(et.value)}
            className={cn(
              "px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5",
              typeFilter === et.value
                ? "bg-accent/20 text-accent"
                : "text-muted hover:text-foreground",
            )}
          >
            <et.icon className="w-3.5 h-3.5" />
            {et.label}
          </button>
        ))}
      </div>

      {/* Entity grid */}
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : !entities || entities.length === 0 ? (
        <EmptyState message="No entities tracked" icon={Building2} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {entities.map((entity, i) => {
            const typeIcon =
              entity.entity_type === "drug"
                ? Pill
                : entity.entity_type === "person"
                  ? User
                  : entity.entity_type === "indication"
                    ? Stethoscope
                    : Building2;
            const TypeIcon = typeIcon;

            return (
              <motion.div
                key={entity.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="glass-card p-4 hover:glow-cyan transition-all"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-accent/10">
                    <TypeIcon className="w-4 h-4 text-accent" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium text-foreground">
                      {entity.name}
                    </h3>
                    <span className="text-xs text-muted capitalize">
                      {entity.entity_type}
                    </span>
                    <div className="flex items-center gap-3 mt-2 text-[10px] text-muted">
                      <span className="font-mono">
                        {entity.mention_count} mentions
                      </span>
                      {entity.last_seen && (
                        <span>
                          Last: {formatRelativeTime(entity.last_seen)}
                        </span>
                      )}
                    </div>
                    {entity.aliases.length > 0 && (
                      <div className="flex gap-1 mt-2 flex-wrap">
                        {entity.aliases.map((a) => (
                          <span
                            key={a}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-surface-hover text-muted"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
