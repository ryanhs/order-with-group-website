"use client";

import React, { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { TreeView } from "./tree-view";
import { InfoPanel } from "./info-panel";
import { SimulationView } from "./simulation-view";
import { examples } from "./examples";
import { DemoItem } from "./types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Play, RotateCcw, SkipBack, TreePine, FlaskConical, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import * as owg from "order-with-group";

type ViewMode = "tree" | "simulation";

export function OWGDemo() {
  const [activeExampleIdx, setActiveExampleIdx] = useState(0);
  const [items, setItems] = useState<DemoItem[]>(examples[0].items);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [traversalIndex, setTraversalIndex] = useState(-1);
  const [viewMode, setViewMode] = useState<ViewMode>(
    examples[0].simulation ? "simulation" : "tree"
  );

  const activeExample = examples[activeExampleIdx];
  const hasSimulation = !!activeExample.simulation;

  // Compute full traversal order
  const traversalOrder = React.useMemo(() => {
    if (items.length === 0) return [];
    const order: number[] = [];
    const roots = items
      .filter((i) => i.parentId == null)
      .sort((a, b) => a.order - b.order);
    if (roots.length === 0) return order;

    let current: DemoItem | undefined = roots[0];
    while (current) {
      order.push(current.id);
      current = owg.getNextItem(items, current.id);
    }
    return order;
  }, [items]);

  function setExample(index: number) {
    const exp = examples[index];
    setActiveExampleIdx(index);
    setItems([...exp.items]);
    setSelectedId(null);
    setTraversalIndex(-1);
    setViewMode(exp.simulation ? "simulation" : "tree");
    toast.info(`Loaded: ${exp.label}`);
  }

  function stepTraversal() {
    const nextIdx = (traversalIndex + 1) % traversalOrder.length;
    setTraversalIndex(nextIdx);
    setSelectedId(traversalOrder[nextIdx]);
  }

  function handleSelect(id: number) {
    setSelectedId(id);
    const idx = traversalOrder.indexOf(id);
    if (idx >= 0) setTraversalIndex(idx);
  }

  function stepBackTraversal() {
    if (traversalIndex <= 0) return;
    const prevIdx = traversalIndex - 1;
    setTraversalIndex(prevIdx);
    setSelectedId(traversalOrder[prevIdx]);
  }

  function resetTraversal() {
    setTraversalIndex(-1);
    setSelectedId(null);
  }

  return (
    <div className="container mx-auto p-4 space-y-6 max-w-5xl">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <img
                src="/logo.svg"
                alt="order-with-group logo"
                className="h-7 w-7 shrink-0"
              />
              order-with-group — Interactive Demo
              <Badge variant="secondary" className="text-xs font-mono">
                v0.2.1
              </Badge>
            </CardTitle>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <a
                href="https://github.com/ryanhs/order-with-group"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
              >
                GitHub <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://www.npmjs.com/package/order-with-group"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
              >
                npm <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
          <CardDescription className="flex flex-wrap gap-1.5 pt-1">
            {examples.map((exp, i) => (
              <Badge
                key={exp.label}
                variant="outline"
                onClick={() => setExample(i)}
                className={cn(
                  "hover:cursor-pointer transition-colors",
                  i === activeExampleIdx
                    ? exp.badgeClass?.active
                    : exp.badgeClass?.inactive
                )}
              >
                {exp.label}
              </Badge>
            ))}
          </CardDescription>
          <p className="text-xs text-muted-foreground pt-1">
            {activeExample.description}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Mode toggle + traversal controls */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Mode toggle */}
            {hasSimulation && (
              <div className="flex items-center border rounded-md overflow-hidden mr-2">
                <button
                  onClick={() => setViewMode("simulation")}
                  className={cn(
                    "flex items-center gap-1 px-3 py-1.5 text-xs font-medium transition-colors",
                    viewMode === "simulation"
                      ? "bg-orange-500 text-white"
                      : "bg-background text-muted-foreground hover:bg-accent"
                  )}
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  Simulation
                </button>
                <button
                  onClick={() => setViewMode("tree")}
                  className={cn(
                    "flex items-center gap-1 px-3 py-1.5 text-xs font-medium transition-colors",
                    viewMode === "tree"
                      ? "bg-primary text-primary-foreground"
                      : "bg-background text-muted-foreground hover:bg-accent"
                  )}
                >
                  <TreePine className="h-3.5 w-3.5" />
                  Tree View
                </button>
              </div>
            )}

            {/* Tree traversal controls (only in tree mode) */}
            {viewMode === "tree" && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={stepBackTraversal}
                  disabled={traversalIndex <= 0}
                >
                  <SkipBack className="h-3.5 w-3.5" />
                  Step Back
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={stepTraversal}
                  disabled={traversalOrder.length === 0}
                >
                  <Play className="h-3.5 w-3.5" />
                  Step Through ({traversalIndex + 1}/{traversalOrder.length})
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={resetTraversal}
                  disabled={traversalIndex < 0}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
                <span className="text-xs text-muted-foreground ml-2">
                  Uses <code className="bg-muted px-1 rounded">getNextItem()</code>{" "}
                  / <code className="bg-muted px-1 rounded">getPrevItem()</code>{" "}
                  group-aware traversal
                </span>
              </>
            )}
          </div>

          {/* Simulation View */}
          {viewMode === "simulation" && hasSimulation && (
            <SimulationView
              key={activeExample.label}
              items={items}
              simulation={activeExample.simulation!}
              simulationType={activeExample.simulationType}
            />
          )}

          {/* Tree View */}
          {viewMode === "tree" && (
            <div className="grid gap-6 md:grid-cols-2">
              {/* Left: Tree View */}
              <div>
                <h4 className="text-sm font-medium mb-2">Tree View</h4>
                <TreeView
                  items={items}
                  selectedId={selectedId}
                  onSelect={handleSelect}
                />
              </div>

              {/* Separator for mobile */}
              <Separator className="md:hidden" />

              {/* Right: Info Panel */}
              <div>
                <h4 className="text-sm font-medium mb-2">API Results</h4>
                <InfoPanel
                  items={items}
                  selectedId={selectedId}
                  onSelect={handleSelect}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* API Reference */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">API Reference</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <ApiItem
              name="getItem"
              sig="(items, id) → OWG_Item | undefined"
              desc="Find an item by its id"
            />
            <ApiItem
              name="getSiblings"
              sig="(items, currentId) → OWG_Item[]"
              desc="All siblings sorted by order"
            />
            <ApiItem
              name="getNextItem"
              sig="(items, currentId) → OWG_Item | undefined"
              desc="Next in group-aware traversal"
            />
            <ApiItem
              name="getPrevItem"
              sig="(items, currentId) → OWG_Item | undefined"
              desc="Previous in group-aware traversal"
            />
            <ApiItem
              name="getParent"
              sig="(items, currentId) → OWG_Item | undefined"
              desc="Direct parent item"
            />
            <ApiItem
              name="getChildren"
              sig="(items, currentId) → OWG_Item[]"
              desc="Direct children sorted by order"
            />
            <ApiItem
              name="getAncestors"
              sig="(items, currentId) → OWG_Item[]"
              desc="Ancestors from root to parent"
            />
            <ApiItem
              name="getFirstChildren"
              sig="(items, currentId) → OWG_Item | undefined"
              desc="First direct child"
            />
            <ApiItem
              name="getFirstChildrenOrSelf"
              sig="(items, currentId) → OWG_Item | undefined"
              desc="First child, or self if none"
            />
            <ApiItem
              name="isFirst"
              sig="(items, currentId, amongSiblings?) → boolean"
              desc="First among siblings?"
            />
            <ApiItem
              name="isLast"
              sig="(items, currentId, amongSiblings?) → boolean"
              desc="Last among siblings?"
            />
            <ApiItem
              name="isFirstInSiblings"
              sig="(items, currentId) → boolean"
              desc="Explicit sibling-only first"
            />
            <ApiItem
              name="isLastInSiblings"
              sig="(items, currentId) → boolean"
              desc="Explicit sibling-only last"
            />
            <ApiItem
              name="hasAncestor"
              sig="(items, descendantId, ancestorId) → boolean"
              desc="Is descendant of ancestor?"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ApiItem({
  name,
  sig,
  desc,
}: {
  name: string;
  sig: string;
  desc: string;
}) {
  return (
    <div className="border rounded-md p-3 space-y-1">
      <code className="text-xs font-semibold text-primary">{name}</code>
      <code className="block text-[11px] text-muted-foreground break-all">
        {sig}
      </code>
      <p className="text-xs text-muted-foreground">{desc}</p>
    </div>
  );
}
