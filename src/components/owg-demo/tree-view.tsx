"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { DemoItem } from "./types";
import * as owg from "order-with-group";
import {
  ChevronRight,
  Circle,
  CircleDot,
} from "lucide-react";

interface TreeViewProps {
  items: DemoItem[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

type TreeNode = DemoItem & { children: TreeNode[] };

/** Build a tree structure from flat items */
function buildTree(items: DemoItem[]): TreeNode[] {
  const map = new Map<number, TreeNode>();
  const roots: TreeNode[] = [];

  for (const item of items) {
    map.set(item.id, { ...item, children: [] });
  }

  for (const item of items) {
    const node = map.get(item.id)!;
    if (item.parentId != null && map.has(item.parentId)) {
      map.get(item.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  // Sort children by order
  const sortChildren = (node: TreeNode) => {
    node.children.sort((a, b) => a.order - b.order);
    node.children.forEach(sortChildren);
  };
  roots.forEach(sortChildren);

  return roots;
}

function TreeNode({
  node,
  depth,
  selectedId,
  siblingIds,
  prevId,
  nextId,
  onSelect,
}: {
  node: TreeNode;
  depth: number;
  selectedId: number | null;
  siblingIds: Set<number>;
  prevId: number | null;
  nextId: number | null;
  onSelect: (id: number) => void;
}) {
  const isSelected = node.id === selectedId;
  const isSibling = siblingIds.has(node.id);
  const isPrev = node.id === prevId;
  const isNext = node.id === nextId;
  const hasChildren = node.children.length > 0;

  return (
    <div>
      <div
        onClick={() => onSelect(node.id)}
        className={cn(
          "flex items-center gap-1.5 px-2 py-1 rounded-md cursor-pointer",
          "transition-colors duration-100 border border-transparent",
          "hover:bg-accent/50",
          isSelected && "bg-primary/10 border-primary/30 font-medium",
          isPrev && "border-amber-400 bg-amber-50 dark:bg-amber-950/20",
          isNext && "border-green-400 bg-green-50 dark:bg-green-950/20",
          isSibling && !isSelected && "bg-blue-50/50 dark:bg-blue-950/10"
        )}
        style={{ paddingLeft: `${depth * 20 + 8}px` }}
      >
        {/* Indent guides */}
        {hasChildren ? (
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        ) : (
          <span className="w-3.5 shrink-0" />
        )}

        {/* Order badge */}
        <span className="text-[10px] text-muted-foreground w-5 text-right shrink-0 font-mono">
          {node.order}
        </span>

        {/* Selection indicator */}
        {isSelected ? (
          <CircleDot className="h-3 w-3 text-primary shrink-0" />
        ) : (
          <Circle className="h-3 w-3 text-muted-foreground/40 shrink-0" />
        )}

        {/* Title */}
        <span className="text-sm truncate">{node.title}</span>

        {/* Badges */}
        <span className="flex gap-1 ml-auto shrink-0">
          {isPrev && (
            <span className="text-[10px] px-1 rounded bg-amber-200 dark:bg-amber-800 text-amber-800 dark:text-amber-200 font-medium">
              PREV
            </span>
          )}
          {isNext && (
            <span className="text-[10px] px-1 rounded bg-green-200 dark:bg-green-800 text-green-800 dark:text-green-200 font-medium">
              NEXT
            </span>
          )}
          {isSibling && (
            <span className="text-[10px] px-1 rounded bg-blue-200 dark:bg-blue-800 text-blue-800 dark:text-blue-200 font-medium">
              SIB
            </span>
          )}
        </span>
      </div>

      {/* Children */}
      {node.children.map((child: TreeNode) => (
        <TreeNode
          key={child.id}
          node={child}
          depth={depth + 1}
          selectedId={selectedId}
          siblingIds={siblingIds}
          prevId={prevId}
          nextId={nextId}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}

export function TreeView({ items, selectedId, onSelect }: TreeViewProps) {
  const tree: TreeNode[] = React.useMemo(() => buildTree(items), [items]);

  // Compute siblings and next item for the selected node
  const siblingIds = React.useMemo(() => {
    if (selectedId == null) return new Set<number>();
    try {
      const siblings = owg.getSiblings(items, selectedId);
      return new Set(siblings.map((s) => s.id));
    } catch {
      return new Set<number>();
    }
  }, [items, selectedId]);

  const prevId = React.useMemo(() => {
    if (selectedId == null) return null;
    try {
      const prev = owg.getPrevItem(items, selectedId);
      return prev?.id ?? null;
    } catch {
      return null;
    }
  }, [items, selectedId]);

  const nextId = React.useMemo(() => {
    if (selectedId == null) return null;
    try {
      const next = owg.getNextItem(items, selectedId);
      return next?.id ?? null;
    } catch {
      return null;
    }
  }, [items, selectedId]);

  return (
    <div className="border rounded-lg p-2 min-h-[300px] max-h-[500px] overflow-auto">
      {tree.length === 0 && (
        <p className="text-sm text-muted-foreground p-4 text-center">
          No items to display
        </p>
      )}
      {tree.map((node) => (
        <TreeNode
          key={node.id}
          node={node}
          depth={0}
          selectedId={selectedId}
          siblingIds={siblingIds}
          prevId={prevId}
          nextId={nextId}
          onSelect={onSelect}
        />
      ))}

      {/* Legend */}
      <div className="flex flex-wrap gap-4 mt-3 pt-2 border-t text-[11px] text-muted-foreground px-2">
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm bg-primary/10 border border-primary/30" /> Selected
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm bg-blue-50 dark:bg-blue-950/10 border border-blue-200" /> Siblings
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-50 dark:bg-amber-950/20 border border-amber-400" /> Prev Item
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm bg-green-50 dark:bg-green-950/20 border border-green-400" /> Next Item
        </span>
      </div>
    </div>
  );
}
