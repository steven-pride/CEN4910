
"use client";

import { BuildingOfficeIcon } from "@heroicons/react/24/outline";
import { Fragment } from "react";
import {
  benchmarks as defaultBenchmarks,
  type Benchmark,
} from "@/data/mockAnalytics";

export interface BuildingBenchmarkCardProps {
  benchmarks?: Benchmark[];
  targetValue?: number;
  targetLabel?: string;
  showTarget?: boolean;
  heading?: string;
  note?: string;
}

export function BuildingBenchmarkCard({
  benchmarks = defaultBenchmarks,
  targetValue = 65,
  targetLabel,
  showTarget = true,
  heading,
  note,
}: BuildingBenchmarkCardProps) {
  const scaleMax = Math.max(
    showTarget ? 120 : 1,
    showTarget ? targetValue : 0,
    ...benchmarks.map((item) => showTarget ? item.value : item.value * 1.15)
  );

  const targetPosition = Math.min(
    100,
    Math.max(0, (targetValue / scaleMax) * 100)
  );

  return (
    <section className="mt-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-start">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {heading ?? "Building Comparison Benchmark (Energy Use Intensity - kBtu/sq ft)"}
          </h2>

          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
              {showTarget ? "Building EUI" : "Observed (partial-period) EUI"}
            </span>

            {showTarget && (
              <span className="flex items-center gap-1.5">
                <span className="h-[3px] w-4 rounded bg-slate-900 ring-2 ring-slate-50" />
                {targetLabel ?? `Target Benchmark (${targetValue} kBtu/sq ft)`}
              </span>
            )}
          </div>
          {note && <p className="mt-2 text-xs text-slate-500">{note}</p>}
        </div>
      </div>

      <div className="mt-6 rounded-lg bg-slate-50 p-4">
        <div className="mb-5 flex items-center justify-between gap-4">
          <p className="text-[11px] font-bold text-slate-500">
            Building Identity
          </p>

          <p className="text-xs font-medium text-slate-500">
            Scale: 0 - {scaleMax.toFixed(1)} kBtu/sq ft
          </p>
        </div>

        <div
          className="relative grid grid-cols-1"
          style={{
            gridTemplateRows: benchmarks.flatMap((_, index) =>
              index < benchmarks.length - 1
                ? ["auto", "auto", "1.25rem"]
                : ["auto", "auto"],
            ).join(" "),
          }}
        >
          {showTarget && benchmarks.length > 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none relative z-10 col-start-1"
              style={{
                gridRow: `2 / ${benchmarks.length * 3}`,
              }}
            >
              <div
                className="absolute inset-y-0 w-[3px] bg-slate-900 shadow-[0_0_0_2px_#f8fafc]"
                style={{
                  left: `${targetPosition}%`,
                  transform: targetPosition === 100 ? "translateX(-100%)" : undefined,
                }}
              />
            </div>
          )}

          {benchmarks.map((item, index) => {
            const eui = item.value;

            const deviation =
              targetValue > 0
                ? ((eui - targetValue) / targetValue) * 100
                : null;

            const danger = showTarget && eui > targetValue;

            const good =
              showTarget && deviation !== null && deviation <= -10;

            const barWidth = Math.min(
              100,
              Math.max(0, (eui / scaleMax) * 100)
            );

            const barColor = danger
              ? "bg-red-600"
              : good
                ? "bg-cyan-600"
                : "bg-blue-600";

            return (
              <Fragment key={`${item.name}-${index}`}>
                <div
                  className="flex flex-wrap items-center justify-between gap-2 pb-2 text-sm"
                  style={{ gridRow: `${index * 3 + 1}`, gridColumn: "1" }}
                >
                  <div className="relative z-20 inline-flex min-w-0 items-center gap-2 rounded-sm bg-slate-50 px-1 font-medium text-slate-800">
                    <BuildingOfficeIcon className="h-4 w-4 text-blue-600" />
                    <span className="break-words">{item.name}</span>
                  </div>

                  <div
                    className={`relative z-20 rounded-sm bg-slate-50 px-1 text-xs font-medium ${
                      danger
                        ? "text-red-600"
                        : "text-cyan-700"
                    }`}
                  >
                    {eui.toFixed(1)} kBtu/sq ft
                    {showTarget && (
                      <>
                        {" ("}
                        {deviation === null ? "No valid target"
                          : `${deviation > 0 ? "+" : ""}${deviation.toFixed(1)}% vs Target`}
                        {")"}
                      </>
                    )}
                  </div>
                </div>

                <div
                  className="relative h-4 overflow-hidden rounded-full bg-slate-200"
                  style={{ gridRow: `${index * 3 + 2}`, gridColumn: "1" }}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{
                      width: `${barWidth}%`,
                    }}
                  />
                </div>
              </Fragment>
            );
          })}

          {benchmarks.length === 0 && (
            <p className="py-5 text-center text-sm text-slate-500">
              No building energy data available.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export default BuildingBenchmarkCard;
