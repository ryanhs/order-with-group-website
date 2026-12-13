"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { DemoItem } from "./types";
import * as owg from "order-with-group";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ArrowRight,
  Users,
  ChevronRight,
  Network,
  FolderTree,
  GitFork,
} from "lucide-react";

interface InfoPanelProps {
  items: DemoItem[];
  selectedId: number | null;
  onSelect?: (id: number) => void;
}

export function InfoPanel({ items, selectedId, onSelect }: InfoPanelProps) {
  if (selectedId == null) {
    return (
      <div className="border rounded-lg p-6 min-h-[300px] flex items-center justify-center">
        <p className="text-sm text-muted-foreground text-center">
          Click a node in the tree to see<br />
          API results for that item.
        </p>
      </div>
    );
  }

  const current = owg.getItem(items, selectedId);
  if (!current) {
    return (
      <div className="border rounded-lg p-6 min-h-[300px] flex items-center justify-center">
        <p className="text-sm text-destructive">Item not found</p>
      </div>
    );
  }

  const siblings = owg.getSiblings(items, selectedId);
  const prevItem = owg.getPrevItem(items, selectedId);
  const nextItem = owg.getNextItem(items, selectedId);
  const parent = owg.getParent(items, selectedId);
  const children = owg.getChildren(items, selectedId);
  const first = owg.isFirst(items, selectedId);
  const last = owg.isLast(items, selectedId);
  const ancestors = owg.getAncestors(items, selectedId);

  return (
    <div className="border rounded-lg p-4 space-y-4 min-h-[300px] max-h-[500px] overflow-auto">
      {/* Selected Item */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
          getItem
        </h4>
        <div className="bg-muted/50 rounded-md p-3 font-mono text-sm">
          <div>
            <span className="text-muted-foreground">id:</span>{" "}
            <span className="font-semibold">{current.id}</span>
          </div>
          <div>
            <span className="text-muted-foreground">order:</span>{" "}
            {current.order}
          </div>
          <div>
            <span className="text-muted-foreground">title:</span>{" "}
            &ldquo;{current.title}&rdquo;
          </div>
          <div>
            <span className="text-muted-foreground">parentId:</span>{" "}
            {current.parentId == null ? (
              <Badge variant="secondary" className="text-[10px] px-1 py-0">
                null (root)
              </Badge>
            ) : (
              <span className="text-primary">{current.parentId}</span>
            )}
          </div>
        </div>
      </div>

      <Separator />

      {/* Position */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
          isFirst / isLast
        </h4>
        <div className="flex gap-3">
          <StatusBadge
            label="isFirst"
            value={first}
            trueLabel="First among siblings"
            falseLabel="Not first"
          />
          <StatusBadge
            label="isLast"
            value={last}
            trueLabel="Last among siblings"
            falseLabel="Not last"
          />
        </div>
      </div>

      <Separator />

      {/* Siblings */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
          <Users className="h-3 w-3" />
          getSiblings ({siblings.length})
        </h4>
        <div className="flex flex-wrap gap-1">
          {siblings.map((s) => (
            <Badge
              key={s.id}
              variant={s.id === selectedId ? "default" : "secondary"}
              onClick={s.id === selectedId ? undefined : () => onSelect?.(s.id)}
              className={cn(
                "text-[11px]",
                s.id !== selectedId &&
                  onSelect &&
                  "cursor-pointer hover:opacity-80 transition-opacity"
              )}
            >
              {s.id}: {s.title}
            </Badge>
          ))}
        </div>
      </div>

      <Separator />

      {/* Prev / Next Item */}
      <div className="space-y-3">
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
            <ArrowLeft className="h-3 w-3" />
            getPrevItem
          </h4>
          {prevItem ? (
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                onClick={() => onSelect?.(prevItem.id)}
                className={cn(
                  "text-[11px] border-amber-400 text-amber-700 dark:text-amber-300",
                  onSelect && "cursor-pointer hover:opacity-80 transition-opacity"
                )}
              >
                {prevItem.id}: {prevItem.title}
              </Badge>
              <span className="text-[10px] text-muted-foreground">
                (group-aware traversal)
              </span>
            </div>
          ) : (
            <Badge variant="secondary" className="text-[11px]">
              undefined (start of tree)
            </Badge>
          )}
        </div>

        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
            <ArrowRight className="h-3 w-3" />
            getNextItem
          </h4>
          {nextItem ? (
            <div className="flex items-center gap-2">
              <Badge
                variant="default"
                onClick={() => onSelect?.(nextItem.id)}
                className={cn(
                  "text-[11px]",
                  onSelect && "cursor-pointer hover:opacity-80 transition-opacity"
                )}
              >
                {nextItem.id}: {nextItem.title}
              </Badge>
              <span className="text-[10px] text-muted-foreground">
                (group-aware traversal)
              </span>
            </div>
          ) : (
            <Badge variant="secondary" className="text-[11px]">
              undefined (end of tree)
            </Badge>
          )}
        </div>
      </div>

      <Separator />

      {/* Parent & Children */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
            <FolderTree className="h-3 w-3" />
            getParent
          </h4>
          {parent ? (
            <Badge
              variant="secondary"
              onClick={() => onSelect?.(parent.id)}
              className={cn(
                "text-[11px]",
                onSelect && "cursor-pointer hover:opacity-80 transition-opacity"
              )}
            >
              {parent.id}: {parent.title}
            </Badge>
          ) : (
            <Badge variant="outline" className="text-[11px] text-muted-foreground">
              undefined (root)
            </Badge>
          )}
        </div>

        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
            <GitFork className="h-3 w-3" />
            getChildren ({children.length})
          </h4>
          {children.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {children.map((c) => (
                <Badge
                  key={c.id}
                  variant="secondary"
                  onClick={() => onSelect?.(c.id)}
                  className={cn(
                    "text-[11px]",
                    onSelect && "cursor-pointer hover:opacity-80 transition-opacity"
                  )}
                >
                  {c.id}: {c.title}
                </Badge>
              ))}
            </div>
          ) : (
            <Badge variant="outline" className="text-[11px] text-muted-foreground">
              [] (leaf)
            </Badge>
          )}
        </div>
      </div>

      <Separator />

      {/* getAncestors + hasAncestor */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
          <Network className="h-3 w-3" />
          getAncestors / hasAncestor
        </h4>
        {ancestors.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Root item — no ancestors
          </p>
        ) : (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1 text-xs">
              {ancestors.map((anc) => (
                <React.Fragment key={anc.id}>
                  <Badge
                    variant="outline"
                    onClick={() => onSelect?.(anc.id)}
                    className={cn(
                      "text-[11px]",
                      onSelect && "cursor-pointer hover:opacity-80 transition-opacity"
                    )}
                  >
                    {anc.title}
                  </Badge>
                  <ChevronRight className="h-3 w-3 text-muted-foreground" />
                </React.Fragment>
              ))}
              <Badge variant="default" className="text-[11px]">
                {current.title}
              </Badge>
            </div>
            <div className="space-y-1">
              {ancestors.map((anc) => (
                <div key={anc.id} className="flex items-center gap-2 text-xs">
                  <ChevronRight className="h-3 w-3 text-muted-foreground" />
                  <span className="text-muted-foreground">
                    hasAncestor({selectedId}, {anc.id})
                  </span>
                  <span className="font-mono">→</span>
                  <Badge
                    variant="default"
                    className="text-[10px] px-1 py-0 bg-green-600"
                  >
                    true
                  </Badge>
                  <span className="text-muted-foreground truncate">
                    ({anc.title})
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatusBadge({
  label,
  value,
  trueLabel,
  falseLabel,
}: {
  label: string;
  value: boolean;
  trueLabel: string;
  falseLabel: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs",
        value
          ? "bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-300"
          : "bg-muted text-muted-foreground"
      )}
    >
      {value ? (
        <CheckCircle2 className="h-3.5 w-3.5" />
      ) : (
        <XCircle className="h-3.5 w-3.5" />
      )}
      <span>
        <span className="font-mono font-semibold">{label}</span>{" "}
        <span className="opacity-70">{value ? trueLabel : falseLabel}</span>
      </span>
    </div>
  );
}
