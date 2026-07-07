"use client";

import React, { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import { DemoItem, SimulationMeta, SimulationType } from "./types";
import * as owg from "order-with-group";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Thermometer,
  Clock,
  CheckCircle2,
  Circle,
  Gauge,
  Flame,
  ArrowRight,
  ChefHat,
  ClipboardCheck,
  Package,
  AlertCircle,
  XCircle,
} from "lucide-react";

interface SimulationViewProps {
  items: DemoItem[];
  simulation: Record<number, SimulationMeta>;
  simulationType?: SimulationType;
}

/** Build the traversal order for the simulation */
function useTraversalOrder(items: DemoItem[]): number[] {
  return useMemo(() => {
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
}

/** Theme helpers per simulation type */
function useTheme(simulationType: SimulationType) {
  return {
    temperature: {
      color: "orange",
      icon: <Thermometer className="h-4 w-4" />,
      title: "Temperature Profile",
      activeBg: "bg-orange-50/50 dark:bg-orange-950/10",
      activeBorder: "border-orange-200 dark:border-orange-800",
      activeBadge: "bg-orange-500 hover:bg-orange-500",
      activeText: "text-orange-500",
      detailIcon: <Thermometer className="h-3 w-3 text-orange-500" />,
    },
    station: {
      color: "emerald",
      icon: <ChefHat className="h-4 w-4" />,
      title: "Station Hand-off Timeline",
      activeBg: "bg-emerald-50/50 dark:bg-emerald-950/10",
      activeBorder: "border-emerald-200 dark:border-emerald-800",
      activeBadge: "bg-emerald-500 hover:bg-emerald-500",
      activeText: "text-emerald-500",
      detailIcon: <ChefHat className="h-3 w-3 text-emerald-500" />,
    },
    checklist: {
      color: "blue",
      icon: <ClipboardCheck className="h-4 w-4" />,
      title: "HACCP Checklist Gates",
      activeBg: "bg-blue-50/50 dark:bg-blue-950/10",
      activeBorder: "border-blue-200 dark:border-blue-800",
      activeBadge: "bg-blue-500 hover:bg-blue-500",
      activeText: "text-blue-500",
      detailIcon: <ClipboardCheck className="h-3 w-3 text-blue-500" />,
    },
    batch: {
      color: "violet",
      icon: <Package className="h-4 w-4" />,
      title: "Batch Yield Progress",
      activeBg: "bg-violet-50/50 dark:bg-violet-950/10",
      activeBorder: "border-violet-200 dark:border-violet-800",
      activeBadge: "bg-violet-500 hover:bg-violet-500",
      activeText: "text-violet-500",
      detailIcon: <Package className="h-3 w-3 text-violet-500" />,
    },
  }[simulationType];
}

/** SVG temperature curve chart */
function TempCurve({
  simulation,
  traversalOrder,
  currentStep,
}: {
  simulation: Record<number, SimulationMeta>;
  traversalOrder: number[];
  currentStep: number;
}) {
  const svgWidth = 600;
  const svgHeight = 220;
  const padLeft = 50;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 35;
  const chartW = svgWidth - padLeft - padRight;
  const chartH = svgHeight - padTop - padBottom;

  const temps = traversalOrder.map((id) => simulation[id]?.temp ?? 0).filter((t) => t > 0);
  const maxTemp = Math.max(...temps, 900);

  const points: { x: number; y: number; stepIdx: number }[] = [];
  let cumulativeTime = 0;
  const totalTime = traversalOrder.reduce((sum, id) => sum + (simulation[id]?.duration ?? 0), 0);

  traversalOrder.forEach((id) => {
    const meta = simulation[id];
    if (!meta || meta.temp == null) return;

    points.push({
      x: (cumulativeTime / totalTime) * chartW,
      y: chartH - (meta.temp / maxTemp) * chartH,
      stepIdx: 0,
    });

    cumulativeTime += meta.duration ?? 0;

    points.push({
      x: (cumulativeTime / totalTime) * chartW,
      y: chartH - (meta.temp / maxTemp) * chartH,
      stepIdx: 0,
    });
  });

  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const yTicks = [0, Math.round(maxTemp * 0.25), Math.round(maxTemp * 0.5), Math.round(maxTemp * 0.75), maxTemp];

  let currentX = 0;
  for (let i = 0; i <= currentStep && i < traversalOrder.length; i++) {
    currentX += (simulation[traversalOrder[i]]?.duration ?? 0) / totalTime * chartW;
  }

  return (
    <svg
      viewBox={`0 0 ${svgWidth} ${svgHeight}`}
      className="w-full h-auto max-w-full"
      preserveAspectRatio="xMidYMid meet"
    >
      {yTicks.map((t) => {
        const y = padTop + chartH - (t / maxTemp) * chartH;
        return (
          <g key={`y-${t}`}>
            <line x1={padLeft} y1={y} x2={padLeft + chartW} y2={y} stroke="hsl(var(--border))" strokeWidth="0.5" />
            <text x={padLeft - 6} y={y + 4} textAnchor="end" className="text-[9px] fill-muted-foreground">
              {t}°
            </text>
          </g>
        );
      })}

      <line x1={padLeft} y1={padTop + chartH} x2={padLeft + chartW} y2={padTop + chartH} stroke="hsl(var(--border))" strokeWidth="1" />

      <defs>
        <linearGradient id="tempGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="hsl(25, 95%, 53%)" />
          <stop offset="50%" stopColor="hsl(35, 90%, 50%)" />
          <stop offset="100%" stopColor="hsl(200, 60%, 50%)" />
        </linearGradient>
      </defs>

      {points.length > 0 && (
        <path
          d={`${pathD} L ${points[points.length - 1].x.toFixed(1)} ${padTop + chartH} L ${points[0].x.toFixed(1)} ${padTop + chartH} Z`}
          fill="url(#tempGradient)"
          opacity="0.12"
        />
      )}

      <path d={pathD} fill="none" stroke="hsl(25, 95%, 53%)" strokeWidth="2" strokeLinejoin="round" />

      {traversalOrder.map((id, idx) => {
        const meta = simulation[id];
        if (!meta || meta.temp == null) return null;

        let timeBefore = 0;
        for (let i = 0; i < idx; i++) {
          timeBefore += simulation[traversalOrder[i]]?.duration ?? 0;
        }
        const x = padLeft + (timeBefore / totalTime) * chartW;
        const y = padTop + chartH - (meta.temp / maxTemp) * chartH;
        const isActive = idx === currentStep;
        const isDone = idx < currentStep;

        return (
          <g key={`marker-${id}`}>
            <line
              x1={x} y1={y} x2={x} y2={padTop + chartH}
              stroke={isActive ? "hsl(25, 95%, 53%)" : isDone ? "hsl(var(--muted-foreground))" : "transparent"}
              strokeWidth={isActive ? "1" : "0.5"}
              strokeDasharray="3 3"
              opacity={isActive ? 1 : 0.3}
            />
            <circle
              cx={x} cy={y} r={isActive ? 5 : 3}
              fill={isActive ? "hsl(25, 95%, 53%)" : isDone ? "hsl(var(--muted-foreground))" : "hsl(var(--border))"}
              stroke={isActive ? "white" : "none"}
              strokeWidth="2"
            />
            {isActive && (
              <text x={x} y={y - 10} textAnchor="middle" className="text-[10px] font-semibold fill-orange-600 dark:fill-orange-400">
                {meta.temp}°C
              </text>
            )}
          </g>
        );
      })}

      {currentStep >= 0 && currentStep < traversalOrder.length && (
        <line
          x1={padLeft + currentX} y1={padTop}
          x2={padLeft + currentX} y2={padTop + chartH}
          stroke="hsl(25, 95%, 53%)"
          strokeWidth="2"
          strokeDasharray="6 3"
          opacity="0.7"
        />
      )}

      <text x={padLeft + chartW / 2} y={svgHeight - 4} textAnchor="middle" className="text-[10px] fill-muted-foreground">
        Time →
      </text>
      <text x={padLeft - 10} y={12} textAnchor="start" className="text-[10px] fill-muted-foreground">
        °C
      </text>
    </svg>
  );
}

/** Station hand-off timeline */
function StationTimeline({
  simulation,
  traversalOrder,
  currentStep,
}: {
  simulation: Record<number, SimulationMeta>;
  traversalOrder: number[];
  currentStep: number;
}) {
  const totalDuration = traversalOrder.reduce((sum, id) => sum + (simulation[id]?.duration ?? 0), 0);

  return (
    <div className="space-y-3">
      {traversalOrder.map((id, idx) => {
        const meta = simulation[id];
        if (!meta) return null;
        const duration = meta.duration ?? 0;
        const width = totalDuration > 0 ? (duration / totalDuration) * 100 : 0;
        const isActive = idx === currentStep;
        const isDone = idx < currentStep;

        return (
          <div key={id} className="flex items-center gap-3">
            <div className="w-24 shrink-0 text-xs font-medium truncate">{meta.station ?? "Station"}</div>
            <div className="flex-1 h-8 bg-muted rounded-md overflow-hidden relative">
              <div
                className={cn(
                  "h-full transition-all duration-500 flex items-center px-2",
                  isActive && "bg-emerald-500",
                  isDone && "bg-emerald-300 dark:bg-emerald-800",
                  !isActive && !isDone && "bg-muted-foreground/20"
                )}
                style={{ width: `${width}%` }}
              >
                <span className="text-[10px] text-white font-medium truncate">{meta.icon} {duration} min</span>
              </div>
            </div>
            <div className="w-16 shrink-0 text-[10px] text-muted-foreground text-right">{meta.icon}</div>
          </div>
        );
      })}
    </div>
  );
}

/** HACCP checklist gate visualization */
function ChecklistGates({
  simulation,
  traversalOrder,
  currentStep,
}: {
  simulation: Record<number, SimulationMeta>;
  traversalOrder: number[];
  currentStep: number;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {traversalOrder.map((id, idx) => {
        const meta = simulation[id];
        if (!meta) return null;
        const isActive = idx === currentStep;
        const isDone = idx < currentStep;
        const status = meta.status ?? "pending";

        return (
          <div
            key={id}
            className={cn(
              "border rounded-lg p-3 transition-all duration-300",
              isActive && "border-blue-400 bg-blue-50 dark:bg-blue-950/20 shadow-md",
              isDone && status === "pass" && "border-green-200 bg-green-50/50 dark:bg-green-950/10",
              isDone && status === "fail" && "border-red-200 bg-red-50/50 dark:bg-red-950/10",
              !isActive && !isDone && "border-border bg-card opacity-60"
            )}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium">{meta.icon} Gate {idx + 1}</span>
              {status === "pass" ? (
                <CheckCircle2 className="h-4 w-4 text-green-500" />
              ) : status === "fail" ? (
                <XCircle className="h-4 w-4 text-red-500" />
              ) : (
                <Circle className="h-4 w-4 text-muted-foreground" />
              )}
            </div>
            <p className="text-sm font-semibold truncate">{meta.detail}</p>
            <p className="text-[10px] text-muted-foreground mt-1">{meta.duration ?? 0} min hold</p>
          </div>
        );
      })}
    </div>
  );
}

/** Batch yield progress */
function BatchProgress({
  simulation,
  traversalOrder,
  currentStep,
}: {
  simulation: Record<number, SimulationMeta>;
  traversalOrder: number[];
  currentStep: number;
}) {
  const batches = Array.from(new Set(traversalOrder.map((id) => simulation[id]?.batch).filter(Boolean)));

  return (
    <div className="space-y-4">
      {batches.map((batch) => {
        const batchSteps = traversalOrder.filter((id) => simulation[id]?.batch === batch);
        const totalDuration = batchSteps.reduce((sum, id) => sum + (simulation[id]?.duration ?? 0), 0);
        const elapsedDuration = batchSteps
          .filter((_, idx) => traversalOrder.indexOf(batchSteps[idx]) <= currentStep)
          .reduce((sum, id) => sum + (simulation[id]?.duration ?? 0), 0);
        const currentStepInBatch = batchSteps.find((id) => traversalOrder.indexOf(id) === currentStep);
        const yieldValue = currentStepInBatch ? (simulation[currentStepInBatch]?.yield ?? 0) : 0;
        const target = currentStepInBatch ? (simulation[currentStepInBatch]?.target ?? 0) : 0;
        const progress = totalDuration > 0 ? Math.round((elapsedDuration / totalDuration) * 100) : 0;

        return (
          <div key={batch} className="border rounded-lg p-4 bg-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold flex items-center gap-2">
                <Package className="h-4 w-4 text-violet-500" />
                {batch}
              </span>
              <Badge variant="outline" className="text-[10px]">{progress}% complete</Badge>
            </div>
            <Progress value={progress} className="h-2 mb-3" />
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-[10px] text-muted-foreground uppercase">Current Yield</p>
                <p className="font-semibold text-violet-600 dark:text-violet-400">{yieldValue}%</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase">Target</p>
                <p className="font-semibold">{target}%</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Branded main simulation panel */
function SimulationPanel({
  items,
  simulation,
  traversalOrder,
  currentStep,
  simulationType,
}: {
  items: DemoItem[];
  simulation: Record<number, SimulationMeta>;
  traversalOrder: number[];
  currentStep: number;
  simulationType: SimulationType;
}) {
  const theme = useTheme(simulationType);

  return (
    <div className={cn("border rounded-lg p-4 bg-card", theme.activeBorder)}>
      <h4 className={cn("text-sm font-medium mb-3 flex items-center gap-2", theme.activeText)}>
        {theme.icon}
        {theme.title}
      </h4>
      {simulationType === "temperature" && (
        <TempCurve simulation={simulation} traversalOrder={traversalOrder} currentStep={currentStep} />
      )}
      {simulationType === "station" && (
        <StationTimeline simulation={simulation} traversalOrder={traversalOrder} currentStep={currentStep} />
      )}
      {simulationType === "checklist" && (
        <ChecklistGates simulation={simulation} traversalOrder={traversalOrder} currentStep={currentStep} />
      )}
      {simulationType === "batch" && (
        <BatchProgress simulation={simulation} traversalOrder={traversalOrder} currentStep={currentStep} />
      )}
    </div>
  );
}

/** Current stage detail panel */
function CurrentStageDetail({
  item,
  meta,
  simulationType,
}: {
  item: DemoItem;
  meta: SimulationMeta | undefined;
  simulationType: SimulationType;
}) {
  const theme = useTheme(simulationType);

  return (
    <div className={cn("border rounded-lg p-4", theme.activeBg, theme.activeBorder)}>
      <div className="flex items-center gap-2 mb-2">
        <Badge variant="default" className={cn("text-[10px]", theme.activeBadge, "text-white")}>
          CURRENT STAGE
        </Badge>
        <span className="text-sm font-semibold">
          {meta?.icon} {item.title}
        </span>
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed">
        {meta?.detail ?? "No details available."}
      </p>
      <div className="flex gap-4 mt-3 text-xs text-muted-foreground flex-wrap">
        {meta?.station && (
          <span className="flex items-center gap-1">
            {theme.detailIcon}
            Station: <strong>{meta.station}</strong>
          </span>
        )}
        {meta?.batch && (
          <span className="flex items-center gap-1">
            {theme.detailIcon}
            Batch: <strong>{meta.batch}</strong>
          </span>
        )}
        {meta?.temp != null && (
          <span className="flex items-center gap-1">
            {theme.detailIcon}
            Temperature: <strong>{meta.temp}°C</strong>
          </span>
        )}
        {meta?.duration != null && (
          <span className="flex items-center gap-1">
            <Clock className={cn("h-3 w-3", theme.activeText)} />
            Duration: <strong>{meta.duration} min</strong>
          </span>
        )}
        {meta?.yield != null && (
          <span className="flex items-center gap-1">
            <Gauge className={cn("h-3 w-3", theme.activeText)} />
            Yield: <strong>{meta.yield}%</strong>
          </span>
        )}
        {meta?.target != null && (
          <span className="flex items-center gap-1">
            <CheckCircle2 className={cn("h-3 w-3", theme.activeText)} />
            Target: <strong>{meta.target}%</strong>
          </span>
        )}
        {meta?.status && (
          <span className="flex items-center gap-1">
            {meta.status === "pass" ? <CheckCircle2 className="h-3 w-3 text-green-500" /> : <XCircle className="h-3 w-3 text-red-500" />}
            Status: <strong>{meta.status.toUpperCase()}</strong>
          </span>
        )}
      </div>
    </div>
  );
}

/** Single stage card in the process flow */
function StageCard({
  item,
  meta,
  isActive,
  isDone,
  isNext,
  stepNumber,
  simulationType,
}: {
  item: DemoItem;
  meta: SimulationMeta | undefined;
  isActive: boolean;
  isDone: boolean;
  isNext: boolean;
  stepNumber: number;
  simulationType: SimulationType;
}) {
  const theme = {
    temperature: { activeBorder: "border-orange-400", activeBg: "bg-orange-50 dark:bg-orange-950/20", activeText: "text-orange-700 dark:text-orange-300", activeBadge: "bg-orange-500", doneBorder: "border-green-200", doneBg: "bg-green-50/50 dark:bg-green-950/10", doneBadge: "bg-green-500", detailBorder: "border-orange-300 dark:border-orange-700" },
    station: { activeBorder: "border-emerald-400", activeBg: "bg-emerald-50 dark:bg-emerald-950/20", activeText: "text-emerald-700 dark:text-emerald-300", activeBadge: "bg-emerald-500", doneBorder: "border-green-200", doneBg: "bg-green-50/50 dark:bg-green-950/10", doneBadge: "bg-green-500", detailBorder: "border-emerald-300 dark:border-emerald-700" },
    checklist: { activeBorder: "border-blue-400", activeBg: "bg-blue-50 dark:bg-blue-950/20", activeText: "text-blue-700 dark:text-blue-300", activeBadge: "bg-blue-500", doneBorder: "border-green-200", doneBg: "bg-green-50/50 dark:bg-green-950/10", doneBadge: "bg-green-500", detailBorder: "border-blue-300 dark:border-blue-700" },
    batch: { activeBorder: "border-violet-400", activeBg: "bg-violet-50 dark:bg-violet-950/20", activeText: "text-violet-700 dark:text-violet-300", activeBadge: "bg-violet-500", doneBorder: "border-green-200", doneBg: "bg-green-50/50 dark:bg-green-950/10", doneBadge: "bg-green-500", detailBorder: "border-violet-300 dark:border-violet-700" },
  }[simulationType];

  const statusIcon = meta?.status === "pass" ? <CheckCircle2 className="h-4 w-4" /> : meta?.status === "fail" ? <XCircle className="h-4 w-4" /> : stepNumber;

  return (
    <div
      className={cn(
        "relative flex gap-3 p-3 rounded-lg border transition-all duration-300",
        isActive && [theme.activeBorder, theme.activeBg, "shadow-md scale-[1.02]"].join(" "),
        isDone && [theme.doneBorder, theme.doneBg, "opacity-80"].join(" "),
        !isActive && !isDone && "border-border bg-card opacity-50"
      )}
    >
      {/* Step number / status */}
      <div className="flex flex-col items-center shrink-0">
        <div
          className={cn(
            "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold",
            isActive && [theme.activeBadge, "text-white"].join(" "),
            isDone && [theme.doneBadge, "text-white"].join(" "),
            !isActive && !isDone && "bg-muted text-muted-foreground"
          )}
        >
          {isDone ? <CheckCircle2 className="h-4 w-4" /> : statusIcon}
        </div>
        {!isDone && !isActive && <div className="w-0.5 flex-1 bg-border mt-1" />}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={cn("text-sm font-medium", isActive && theme.activeText)}>
            {meta?.icon} {item.title}
          </span>
          {isActive && (
            <Badge variant="default" className={cn("text-[10px] hover:opacity-90", theme.activeBadge.replace("bg-", "bg-").replace("text-white", ""), "text-white")}>
              ACTIVE
            </Badge>
          )}
          {isNext && !isActive && (
            <Badge variant="outline" className="text-[10px]">
              NEXT
            </Badge>
          )}
          {meta?.status && !isActive && (
            <Badge variant={meta.status === "pass" ? "default" : "destructive"} className="text-[10px]">
              {meta.status.toUpperCase()}
            </Badge>
          )}
        </div>

        {meta && (
          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
            {meta.station && (
              <span className="flex items-center gap-1">
                <ChefHat className="h-3 w-3" />
                {meta.station}
              </span>
            )}
            {meta.batch && (
              <span className="flex items-center gap-1">
                <Package className="h-3 w-3" />
                {meta.batch}
              </span>
            )}
            {meta.temp != null && (
              <span className="flex items-center gap-1">
                <Thermometer className="h-3 w-3" />
                {meta.temp}°C
              </span>
            )}
            {meta.duration != null && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {meta.duration} min
              </span>
            )}
            {meta.yield != null && (
              <span className="flex items-center gap-1">
                <Gauge className="h-3 w-3" />
                Yield {meta.yield}%
              </span>
            )}
            {meta.target != null && (
              <span className="flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Target {meta.target}%
              </span>
            )}
          </div>
        )}

        {isActive && meta?.detail && (
          <p className={cn("text-xs text-muted-foreground mt-2 leading-relaxed border-l-2 pl-2", theme.detailBorder)}>
            {meta.detail}
          </p>
        )}
      </div>
    </div>
  );
}

/** Stats bar showing overall process metrics */
function StatsBar({
  items,
  simulation,
  traversalOrder,
  currentStep,
  simulationType,
}: {
  items: DemoItem[];
  simulation: Record<number, SimulationMeta>;
  traversalOrder: number[];
  currentStep: number;
  simulationType: SimulationType;
}) {
  const totalDuration = traversalOrder.reduce((sum, id) => sum + (simulation[id]?.duration ?? 0), 0);
  const elapsedDuration = traversalOrder.slice(0, currentStep + 1).reduce((sum, id) => sum + (simulation[id]?.duration ?? 0), 0);
  const maxTemp = Math.max(...traversalOrder.map((id) => simulation[id]?.temp ?? 0));
  const currentMeta = currentStep >= 0 ? simulation[traversalOrder[currentStep]] : null;
  const progress = totalDuration > 0 ? Math.round((elapsedDuration / totalDuration) * 100) : 0;

  if (simulationType === "station") {
    const currentStation = currentMeta?.station ?? "—";
    const stations = Array.from(new Set(traversalOrder.map((id) => simulation[id]?.station).filter(Boolean)));
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatBox icon={<ChefHat className="h-4 w-4" />} label="Current Station" value={currentStation} sub={`${stations.length} total`} color="emerald" />
        <StatBox icon={<Clock className="h-4 w-4" />} label="Elapsed Time" value={`${elapsedDuration} min`} sub={`Total: ${totalDuration} min`} color="emerald" />
        <StatBox icon={<Gauge className="h-4 w-4" />} label="Progress" value={`${progress}%`} sub={`Step ${currentStep + 1}/${traversalOrder.length}`} color="emerald" />
        <StatBox icon={<ArrowRight className="h-4 w-4" />} label="Process" value="Kitchen Line" sub="Production flow" color="emerald" />
      </div>
    );
  }

  if (simulationType === "checklist") {
    const checks = traversalOrder.map((id) => simulation[id]?.status);
    const passed = checks.filter((s) => s === "pass").length;
    const failed = checks.filter((s) => s === "fail").length;
    const currentStatus = currentMeta?.status ?? "pending";
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatBox icon={<ClipboardCheck className="h-4 w-4" />} label="Current Gate" value={currentStatus.toUpperCase()} sub={currentMeta?.detail ?? "—"} color="blue" />
        <StatBox icon={<CheckCircle2 className="h-4 w-4" />} label="Passed" value={String(passed)} sub={`${checks.length} total checks`} color="blue" />
        <StatBox icon={<Gauge className="h-4 w-4" />} label="Progress" value={`${progress}%`} sub={`Step ${currentStep + 1}/${traversalOrder.length}`} color="blue" />
        <StatBox icon={<AlertCircle className="h-4 w-4" />} label="Failed" value={String(failed)} sub="Critical gates" color="blue" />
      </div>
    );
  }

  if (simulationType === "batch") {
    const currentBatch = currentMeta?.batch ?? "—";
    const yieldValue = currentMeta?.yield ?? 0;
    const target = currentMeta?.target ?? 0;
    const batches = Array.from(new Set(traversalOrder.map((id) => simulation[id]?.batch).filter(Boolean)));
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatBox icon={<Package className="h-4 w-4" />} label="Current Batch" value={currentBatch} sub={`${batches.length} batches`} color="violet" />
        <StatBox icon={<Gauge className="h-4 w-4" />} label="Yield" value={`${yieldValue}%`} sub={`Target: ${target}%`} color="violet" />
        <StatBox icon={<Clock className="h-4 w-4" />} label="Elapsed Time" value={`${elapsedDuration} min`} sub={`Total: ${totalDuration} min`} color="violet" />
        <StatBox icon={<CheckCircle2 className="h-4 w-4" />} label="Progress" value={`${progress}%`} sub={`Step ${currentStep + 1}/${traversalOrder.length}`} color="violet" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <StatBox icon={<Thermometer className="h-4 w-4" />} label="Current Temp" value={currentMeta?.temp != null ? `${currentMeta.temp}°C` : "—"} sub={`Max: ${maxTemp}°C`} color="orange" />
      <StatBox icon={<Clock className="h-4 w-4" />} label="Elapsed Time" value={`${elapsedDuration} min`} sub={`Total: ${totalDuration} min`} color="orange" />
      <StatBox icon={<Gauge className="h-4 w-4" />} label="Progress" value={`${progress}%`} sub={`Step ${currentStep + 1}/${traversalOrder.length}`} color="orange" />
      <StatBox icon={<Flame className="h-4 w-4" />} label="Process" value="Annealing" sub="AISI 4140 Steel" color="orange" />
    </div>
  );
}

function StatBox({
  icon,
  label,
  value,
  sub,
  color = "orange",
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  color?: "orange" | "emerald" | "blue" | "violet";
}) {
  const colorClass = {
    orange: "text-orange-500",
    emerald: "text-emerald-500",
    blue: "text-blue-500",
    violet: "text-violet-500",
  }[color];

  return (
    <div className="border rounded-lg p-3 flex items-start gap-2">
      <div className={cn("mt-0.5", colorClass)}>{icon}</div>
      <div>
        <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
        <p className="text-sm font-semibold">{value}</p>
        <p className="text-[10px] text-muted-foreground">{sub}</p>
      </div>
    </div>
  );
}

export function SimulationView({ items, simulation, simulationType = "temperature" }: SimulationViewProps) {
  const traversalOrder = useTraversalOrder(items);
  const [currentStep, setCurrentStep] = useState(-1);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const autoPlayRef = React.useRef<ReturnType<typeof setInterval> | null>(null);

  const totalSteps = traversalOrder.length;

  function stepForward() {
    setCurrentStep((prev) => {
      const next = prev + 1;
      if (next >= totalSteps) {
        stopAutoPlay();
        return prev;
      }
      return next;
    });
  }

  function stepBack() {
    setCurrentStep((prev) => Math.max(-1, prev - 1));
  }

  function reset() {
    stopAutoPlay();
    setCurrentStep(-1);
  }

  function toggleAutoPlay() {
    if (isAutoPlaying) {
      stopAutoPlay();
    } else {
      setIsAutoPlaying(true);
      autoPlayRef.current = setInterval(() => {
        setCurrentStep((prev) => {
          const next = prev + 1;
          if (next >= totalSteps) {
            stopAutoPlay();
            return prev;
          }
          return next;
        });
      }, 1800);
    }
  }

  function stopAutoPlay() {
    setIsAutoPlaying(false);
    if (autoPlayRef.current) {
      clearInterval(autoPlayRef.current);
      autoPlayRef.current = null;
    }
  }

  // Cleanup on unmount
  React.useEffect(() => {
    return () => {
      if (autoPlayRef.current) clearInterval(autoPlayRef.current);
    };
  }, []);

  const currentItem = currentStep >= 0 ? owg.getItem(items, traversalOrder[currentStep]) : null;
  const nextItem = currentStep >= 0 && currentStep < totalSteps - 1
    ? owg.getItem(items, traversalOrder[currentStep + 1])
    : null;

  return (
    <div className="space-y-4">
      {/* Stats bar */}
      <StatsBar items={items} simulation={simulation} traversalOrder={traversalOrder} currentStep={currentStep} simulationType={simulationType} />

      {/* Main simulation panel — branched by simulation type */}
      <SimulationPanel
        items={items}
        simulation={simulation}
        traversalOrder={traversalOrder}
        currentStep={currentStep}
        simulationType={simulationType}
      />

      {/* Controls */}
      <div className="flex items-center gap-2 flex-wrap">
        <Button size="sm" variant="outline" onClick={stepBack} disabled={currentStep < 0}>
          <SkipForward className="h-3.5 w-3.5 rotate-180" />
          Back
        </Button>
        <Button
          size="sm"
          variant={isAutoPlaying ? "default" : "outline"}
          onClick={toggleAutoPlay}
          disabled={currentStep >= totalSteps - 1}
        >
          {isAutoPlaying ? (
            <><Pause className="h-3.5 w-3.5" /> Pause</>
          ) : (
            <><Play className="h-3.5 w-3.5" /> Auto Play</>
          )}
        </Button>
        <Button size="sm" variant="outline" onClick={stepForward} disabled={currentStep >= totalSteps - 1}>
          Step Forward
          <SkipForward className="h-3.5 w-3.5" />
        </Button>
        <Button size="sm" variant="ghost" onClick={reset} disabled={currentStep < 0}>
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </Button>
        <span className="text-xs text-muted-foreground ml-auto">
          Step {currentStep + 1} of {totalSteps}
        </span>
      </div>

      {/* Current stage detail */}
      {currentItem && (
        <CurrentStageDetail
          item={currentItem}
          meta={simulation[currentItem.id]}
          simulationType={simulationType}
        />
      )}

      {/* Process flow — all stages */}
      <div>
        <h4 className="text-sm font-medium mb-3">Process Flow</h4>
        <div className="space-y-2 max-h-[400px] overflow-auto pr-1">
          {traversalOrder.map((id, idx) => {
            const item = owg.getItem(items, id);
            if (!item) return null;
            return (
              <StageCard
                key={id}
                item={item}
                meta={simulation[id]}
                isActive={idx === currentStep}
                isDone={idx < currentStep}
                isNext={idx === currentStep + 1}
                stepNumber={idx + 1}
                simulationType={simulationType}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
