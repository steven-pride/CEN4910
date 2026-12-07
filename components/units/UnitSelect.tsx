"use client";

import type { ChangeEvent } from "react";
import type { Unit } from "@/lib/units";

export function UnitSelect({
  id,
  value,
  onChange,
  units,
  loading,
  error,
  className,
  blankLabel = "Select a unit",
}: {
  id: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLSelectElement>) => void;
  units: Unit[];
  loading: boolean;
  error: string;
  className: string;
  blankLabel?: string;
}) {
  const hasSelectedUnit = units.some(
    (unit) => String(unit.unitId) === value
  );

  return (
    <>
      <select
        id={id}
        name={id}
        value={value}
        onChange={onChange}
        disabled={loading || Boolean(error)}
        className={className}
      >
        <option value="">
          {loading
            ? "Loading units..."
            : error
              ? "Unit options unavailable"
              : blankLabel}
        </option>
        {value && !hasSelectedUnit && (
          <option value={value}>Unknown unit (preserved)</option>
        )}
        {units.map((unit) => (
          <option key={unit.unitId} value={unit.unitId}>
            {unit.name}
          </option>
        ))}
      </select>
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </>
  );
}