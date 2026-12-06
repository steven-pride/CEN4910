"use client";

import { PolarAngleAxis, RadialBar, RadialBarChart } from "recharts";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { useEffect, useState } from "react";

const config = { score: { label: "Score", color: "var(--brand-teal)" } } satisfies ChartConfig;

export interface PropertyData {
    property: {
        sqft: number,
        weekly_hours: number,
        workers: number,
        computers: number,
        percent_cooled: number,
        percent_heated: number,
    },
    weather?: {
        source: "noaa_gsod",
        address: string
    }
}

export interface EnergyStarProps {
  payload: PropertyData;
  kwh: number;
}

export function EnergyStarGauge({ payload, kwh }: EnergyStarProps) {

  const siteKbtu = kwh * 3.41214;
  const actEui = (siteKbtu * 2.8) / payload.property.sqft;
  const [predEui, setPredEui] = useState<number | null>(null);

  useEffect(() => {
    const fetchPredEui = async () => {
      try {
        const res = await fetch('/api/math/predeui', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        setPredEui(res.ok && typeof data.value === "number" && data.value > 0 ? data.value : -1);
      } catch {
        setPredEui(-1);
      }
    };

    fetchPredEui();
  }, [JSON.stringify(payload)]);

  const displayValue = predEui === null
    ? "Loading..."
    : predEui < 0 ? "Failed" : (actEui / predEui).toFixed(4);

  return (
    <div className="relative mx-auto size-44">
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-6xl font-bold tabular-nums">{displayValue}</span>
      </div>
    </div>
  );
}
