"use client";

import React, { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import { DemoItem, SimulationMeta } from "./types";
import * as owg from "order-with-group";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Thermometer,
  Clock,
  ChevronRight,
  CheckCircle2,
  Circle,
  Gauge,
  Flame,
} from "lucide-react";

interface SimulationViewProps {
  items: DemoItem[];
  simulation: Record<number, SimulationMeta>;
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

/** SVG temperature curve chart */
function TempCurve({
  items,
  simulation,
  traversalOrder,
  currentStep,
}: {
  items: DemoItem[];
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

  // Build data points: each stage has a start and end point
  const points: { x: number; y: number; label: string; isEnd: boolean; stepIdx: number }[] = [];
  let cumulativeTime = 0;
  const totalTime = traversalOrder.reduce((sum, id) => sum + (simulation[id]?.duration ?? 0), 0);

  traversalOrder.forEach((id, idx) => {
    const meta = simulation[id];
    if (!meta || meta.temp == null) return;

    // Start point of this stage
    points.push({
      x: (cumulativeTime / totalTime) * chartW,
      y: chartH - ((meta.temp ?? 20) / 900) * chartH,
      label: "",
      isEnd: false,
      stepIdx: idx,
    });

    cumulativeTime += meta.duration ?? 0;

    // End point of this stage
    points.push({
      x: (cumulativeTime / totalTime) * chartW,
      y: chartH - ((meta.temp ?? 20) / 900) * chartH,
      label: "",
      isEnd: true,
      stepIdx: idx,
    });
  });

  // Build SVG path
  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");

  // Y-axis labels
  const yTicks = [0, 200, 400, 600, 850];
  const xTicks = traversalOrder.filter((id, idx) => idx <= currentStep).map((id, idx) => {
    const meta = simulation[id];
    if (!meta) return null;
    let timeBefore = 0;
    for (let i = 0; i < idx; i++) {
      timeBefore += simulation[traversalOrder[i]]?.duration ?? 0;
    }
    return { x: (timeBefore / totalTime) * chartW, label: meta.icon ?? "", idx };
  }).filter(Boolean) as { x: number; label: string; idx: number }[];

  // Current position marker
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
      {/* Grid lines */}
      {yTicks.map((t) => {
        const y = padTop + chartH - (t / 900) * chartH;
        return (
          <g key={`y-${t}`}>
            <line x1={padLeft} y1={y} x2={padLeft + chartW} y2={y} stroke="hsl(var(--border))" strokeWidth="0.5" />
            <text x={padLeft - 6} y={y + 4} textAnchor="end" className="text-[9px] fill-muted-foreground">
              {t}°
            </text>
          </g>
        );
      })}

      {/* X axis */}
      <line x1={padLeft} y1={padTop + chartH} x2={padLeft + chartW} y2={padTop + chartH} stroke="hsl(var(--border))" strokeWidth="1" />

      {/* Temperature curve */}
      <defs>
        <linearGradient id="tempGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="hsl(25, 95%, 53%)" />
          <stop offset="50%" stopColor="hsl(35, 90%, 50%)" />
          <stop offset="100%" stopColor="hsl(200, 60%, 50%)" />
        </linearGradient>
      </defs>

      {/* Area fill under curve */}
      {points.length > 0 && (
        <path
          d={`${pathD} L ${points[points.length - 1].x.toFixed(1)} ${padTop + chartH} L ${points[0].x.toFixed(1)} ${padTop + chartH} Z`}
          fill="url(#tempGradient)"
          opacity="0.12"
        />
      )}

      {/* Curve line */}
      <path d={pathD} fill="none" stroke="hsl(25, 95%, 53%)" strokeWidth="2" strokeLinejoin="round" />

      {/* Stage markers */}
      {traversalOrder.map((id, idx) => {
        const meta = simulation[id];
        if (!meta || meta.temp == null) return null;

        let timeBefore = 0;
        for (let i = 0; i < idx; i++) {
          timeBefore += simulation[traversalOrder[i]]?.duration ?? 0;
        }
        const x = padLeft + (timeBefore / totalTime) * chartW;
        const y = padTop + chartH - ((meta.temp ?? 20) / 900) * chartH;
        const isActive = idx === currentStep;
        const isDone = idx < currentStep;

        return (
          <g key={`marker-${id}`}>
            {/* Vertical dashed line */}
            <line
              x1={x} y1={y} x2={x} y2={padTop + chartH}
              stroke={isActive ? "hsl(25, 95%, 53%)" : isDone ? "hsl(var(--muted-foreground))" : "transparent"}
              strokeWidth={isActive ? "1" : "0.5"}
              strokeDasharray="3 3"
              opacity={isActive ? 1 : 0.3}
            />
            {/* Dot */}
            <circle
              cx={x} cy={y} r={isActive ? 5 : 3}
              fill={isActive ? "hsl(25, 95%, 53%)" : isDone ? "hsl(var(--muted-foreground))" : "hsl(var(--border))"}
              stroke={isActive ? "white" : "none"}
              strokeWidth="2"
            />
            {/* Label */}
            {isActive && (
              <text x={x} y={y - 10} textAnchor="middle" className="text-[10px] font-semibold fill-orange-600 dark:fill-orange-400">
                {meta.temp}°C
              </text>
            )}
          </g>
        );
      })}

      {/* Current position line */}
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

      {/* X axis labels */}
      <text x={padLeft + chartW / 2} y={svgHeight - 4} textAnchor="middle" className="text-[10px] fill-muted-foreground">
        Time →
      </text>
      <text x={padLeft - 10} y={12} textAnchor="start" className="text-[10px] fill-muted-foreground">
        °C
      </text>
    </svg>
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
}: {
  item: DemoItem;
  meta: SimulationMeta | undefined;
  isActive: boolean;
  isDone: boolean;
  isNext: boolean;
  stepNumber: number;
}) {
  return (
    <div
      className={cn(
        "relative flex gap-3 p-3 rounded-lg border transition-all duration-300",
        isActive && "border-orange-400 bg-orange-50 dark:bg-orange-950/20 shadow-md scale-[1.02]",
        isDone && "border-green-200 bg-green-50/50 dark:bg-green-950/10 opacity-80",
        !isActive && !isDone && "border-border bg-card opacity-50"
      )}
    >
      {/* Step number / status */}
      <div className="flex flex-col items-center shrink-0">
        <div
          className={cn(
            "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold",
            isActive && "bg-orange-500 text-white",
            isDone && "bg-green-500 text-white",
            !isActive && !isDone && "bg-muted text-muted-foreground"
          )}
        >
          {isDone ? <CheckCircle2 className="h-4 w-4" /> : stepNumber}
        </div>
        {/* Connector line */}
        {!isDone && !isActive && <div className="w-0.5 flex-1 bg-border mt-1" />}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={cn("text-sm font-medium", isActive && "text-orange-700 dark:text-orange-300")}>
            {meta?.icon} {item.title}
          </span>
          {isActive && (
            <Badge variant="default" className="text-[10px] bg-orange-500 hover:bg-orange-500">
              ACTIVE
            </Badge>
          )}
          {isNext && !isActive && (
            <Badge variant="outline" className="text-[10px]">
              NEXT
            </Badge>
          )}
        </div>

        {meta && (
          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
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
          </div>
        )}

        {isActive && meta?.detail && (
          <p className="text-xs text-muted-foreground mt-2 leading-relaxed border-l-2 border-orange-300 pl-2 dark:border-orange-700">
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
}: {
  items: DemoItem[];
  simulation: Record<number, SimulationMeta>;
  traversalOrder: number[];
  currentStep: number;
}) {
  const totalDuration = traversalOrder.reduce((sum, id) => sum + (simulation[id]?.duration ?? 0), 0);
  const elapsedDuration = traversalOrder.slice(0, currentStep + 1).reduce((sum, id) => sum + (simulation[id]?.duration ?? 0), 0);
  const maxTemp = Math.max(...traversalOrder.map((id) => simulation[id]?.temp ?? 0));
  const currentMeta = currentStep >= 0 ? simulation[traversalOrder[currentStep]] : null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <StatBox
        icon={<Thermometer className="h-4 w-4" />}
        label="Current Temp"
        value={currentMeta?.temp != null ? `${currentMeta.temp}°C` : "—"}
        sub={`Max: ${maxTemp}°C`}
      />
      <StatBox
        icon={<Clock className="h-4 w-4" />}
        label="Elapsed Time"
        value={`${elapsedDuration} min`}
        sub={`Total: ${totalDuration} min`}
      />
      <StatBox
        icon={<Gauge className="h-4 w-4" />}
        label="Progress"
        value={`${Math.round((elapsedDuration / totalDuration) * 100)}%`}
        sub={`Step ${currentStep + 1}/${traversalOrder.length}`}
      />
      <StatBox
        icon={<Flame className="h-4 w-4" />}
        label="Process"
        value="Annealing"
        sub="AISI 4140 Steel"
      />
    </div>
  );
}

function StatBox({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="border rounded-lg p-3 flex items-start gap-2">
      <div className="text-orange-500 mt-0.5">{icon}</div>
      <div>
        <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
        <p className="text-sm font-semibold">{value}</p>
        <p className="text-[10px] text-muted-foreground">{sub}</p>
      </div>
    </div>
  );
}

export function SimulationView({ items, simulation }: SimulationViewProps) {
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
      <StatsBar items={items} simulation={simulation} traversalOrder={traversalOrder} currentStep={currentStep} />

      {/* Temperature curve */}
      <div className="border rounded-lg p-4 bg-card">
        <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
          <Thermometer className="h-4 w-4 text-orange-500" />
          Temperature Profile
        </h4>
        <TempCurve
          items={items}
          simulation={simulation}
          traversalOrder={traversalOrder}
          currentStep={currentStep}
        />
      </div>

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
        <div className="border rounded-lg p-4 bg-orange-50/50 dark:bg-orange-950/10 border-orange-200 dark:border-orange-800">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="default" className="bg-orange-500 hover:bg-orange-500 text-[10px]">
              CURRENT STAGE
            </Badge>
            <span className="text-sm font-semibold">
              {simulation[currentItem.id]?.icon} {currentItem.title}
            </span>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {simulation[currentItem.id]?.detail ?? "No details available."}
          </p>
          <div className="flex gap-4 mt-3 text-xs text-muted-foreground">
            {simulation[currentItem.id]?.temp != null && (
              <span className="flex items-center gap-1">
                <Thermometer className="h-3 w-3 text-orange-500" />
                Temperature: <strong>{simulation[currentItem.id]?.temp}°C</strong>
              </span>
            )}
            {simulation[currentItem.id]?.duration != null && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3 text-orange-500" />
                Duration: <strong>{simulation[currentItem.id]?.duration} min</strong>
              </span>
            )}
          </div>
        </div>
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
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
