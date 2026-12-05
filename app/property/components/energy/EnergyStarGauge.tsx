"use client";

import { PolarAngleAxis, RadialBar, RadialBarChart } from "recharts";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";

const config = { score: { label: "Score", color: "var(--brand-teal)" } } satisfies ChartConfig;

export function EnergyStarGauge({ score }: { score: number }) {
  return (
    <div className="relative mx-auto size-44">
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-6xl font-bold tabular-nums">{score.toFixed(4)}</span>
      </div>
    </div>
  );
}
